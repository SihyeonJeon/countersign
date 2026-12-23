import { readdir, readFile, rm, stat } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import type { CaseFailure, ClerkResult, Context, TestRun, Verdict } from './contracts.ts'
import { atomic, relativeText } from './log.ts'
import { groupFailures, refusals } from './verdict.ts'
import { SqliteWorkflowRunStore } from './omega.ts'
import { mark } from './runner.ts'
import { valueChange } from './referee.ts'
import type { OwnCommit } from './own-commit.ts'

export interface Origin { repository: string; number: number; account: string; url: string; commit: string; title: string }
const digest = (text: string) => createHash('sha256').update(text).digest('hex')
const cut = (text: string | undefined, max: number) => text === undefined || text.length <= max ? text : text.slice(0, max - 1) + '…'
export const cutText = (text: string, max: number, what: string) => Buffer.byteLength(text) <= max ? text : `${Buffer.from(text).subarray(0, max).toString('utf8')}\n[${what}: ${Buffer.byteLength(text)} bytes, cut here]\n`

// What a review shows the world. Raw output, coverage and every fault run stay,
// compressed, in the state folder. Only unusually large reviews get shorter values.
export function publicVerdict(v: Verdict, clerk: ClerkResult) {
  const e = v.evidence, refused = refusals(e), grouped = groupFailures(v.failures) // over all of them; the list below may be shortened
  const build = (text: number, noticed: number, listed: number) => {
    const failure = (f: CaseFailure) => ({ input: cut(f.input, text), level: f.level, kind: f.kind, ...(f.import ? { import: f.import } : {}), before: cut(f.before, text), after: cut(f.after, text), error: cut(f.error.split(/\r?\n/)[0], text) })
    const run = (r: TestRun | undefined) => r && { ok: r.ok, tests: r.tests, assertions: r.assertions, durationMs: r.durationMs }
    const names = (e?.baseRuns?.[0]?.names ?? e?.head?.names ?? [])
    return { ...v, claim: cut(v.claim, 2000), reason: cut(v.reason, 2000), failures: v.failures.slice(0, listed).map(failure), ...(v.failures.length > listed ? { failuresNotListed: v.failures.length - listed } : {}),
      ...(v.failures.length ? { grouped: { ...grouped, groups: grouped.groups.map(g => ({ ...g, examples: g.examples.map(x => ({ input: cut(x.input, text), level: x.level, before: cut(x.before, text), after: cut(x.after, text) })) })) } } : {}),
      evidence: e && { ok: e.ok, reason: cut(e.reason, 2000), feedback: cut(e.feedback, 2000), fingerprint: e.fingerprint, present: e.present, omitted: e.omitted, lines: e.lines,
        base: run(e.base), head: run(e.head), baseRuns: e.baseRuns?.map(run),
        ...(refused.length ? { refused: refused.slice(0, 50).map(r => ({ ...r, test: cut(r.test, text), target: cut(r.target, text), at: cut(r.at, text) })), ...(refused.length > 50 ? { refusedNotListed: refused.length - 50 } : {}) } : {}), testNames: names.slice(0, listed).map(name => cut(name, text)), commands: [...new Set(e.commands)].slice(0, 6),
        coverage: clerk.lines.map(l => ({ side: l.side, file: l.file, line: l.line, executed: !!(l.side === 'base' ? e.base : e.head)?.covered[l.file]?.includes(l.line) })),
        faults: e.faults?.map(f => ({ side: f.fault.side, file: f.fault.file, line: f.fault.line, original: cut(f.fault.original, text), planted: f.attempts.map(a => cut(a.replacement, text)), result: f.status,
          noticedBy: (f.attempts.at(-1)?.run.failures ?? []).filter(valueChange).slice(0, noticed).map(x => ({ input: cut(x.input, text), level: x.level, before: cut(x.before, text), after: cut(x.after, text) })) })) } }
  }
  for (const [text, noticed, listed] of [[500, 3, 500], [200, 3, 300], [120, 2, 150]] as const) {
    const result = build(text, noticed, listed)
    if (JSON.stringify(result, null, 2).length < 60000) return result
  }
  return build(80, 1, 100)
}

// The reporter's events as a person reads them, without Node's own stack frames. `clean`
// takes local paths out before the text is cut: half a path would no longer be recognised.
export function failureOutput(output: string, clean = (text: string) => text): string {
  const own = (text: unknown) => String(text ?? '').split('\n').filter(line => !/^\s+at .*(?:node:|internal\/)/.test(line)).join('\n')
  const lines = output.split('\n').filter(Boolean).flatMap(line => {
    let event: any
    try { event = JSON.parse(line.startsWith(mark) ? line.slice(mark.length) : line) } catch { return [own(line)] }
    const { type, data } = event ?? {}
    if (type === 'test:fail') {
      const error = data.details?.error?.cause ?? data.details?.error
      return [`✖ ${data.name}`, own(error?.stack ?? error?.message ?? error).replace(/^/gm, '  ')]
    }
    return type === 'test:stderr' || type === 'test:stdout' ? [own(data.message)] : []
  })
  return cutText(clean(lines.join('\n') + '\n'), 12000, 'full output')
}

// Freezes the accepted tests beside the verdict, for `reproduce`.
export async function writeReplay(ctx: Context, result: Verdict, version: string, countersign?: OwnCommit) {
  const tests: Record<string, string> = {}
  for (const [level, name] of [['public', ctx.target.publicTest], ['direct', ctx.target.directTest]] as const) {
    if (!result.evidence?.fingerprint || !result.evidence.present.includes(level)) continue
    const text = await readFile(path.join(ctx.state, 'tests', ctx.reviewId!, result.evidence.fingerprint, name), 'utf8')
    atomic(path.join(ctx.artifacts, name), text, true)
    tests[name] = digest(text)
  }
  atomic(path.join(ctx.artifacts, 'replay.json'), { id: ctx.reviewId, version, countersign, state: path.relative(ctx.artifacts, ctx.state), root: path.relative(ctx.artifacts, ctx.root), tests, base: result.base, head: result.head })
}

async function treeBytes(dir: string): Promise<number> {
  let bytes = 0
  for (const item of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const file = path.join(dir, item.name)
    if (item.isDirectory()) bytes += await treeBytes(file)
    else if (item.isFile()) bytes += (await stat(file)).size
  }
  return bytes
}
// After a review: remove what neither a resume nor `reproduce` needs, and record
// what is left. Runs only while no child of the crew is alive, and may run again.
export async function cleanup(ctx: Context, closed: boolean) {
  const { state } = ctx, id = ctx.reviewId!
  for (const file of await readdir(path.join(state, 'processes')).catch(() => [])) {
    const full = path.join(state, 'processes', file)
    if (file.endsWith('.tmp') || JSON.parse(await readFile(full, 'utf8')).ended) await rm(full, { force: true })
  }
  await rm(path.join(state, 'homes'), { recursive: true, force: true })
  if (closed) {
    await rm(path.join(state, 'sessions', id), { recursive: true, force: true })
    const store = await SqliteWorkflowRunStore.open(path.join(state, 'workflows.sqlite'))
    try { for (const thread of [id, `${id}-failure`]) await store.deleteByThread(thread) } finally { store.close() }
  }
  const outcome = path.join(ctx.artifacts, 'outcome.json'), text = await readFile(outcome, 'utf8').catch(() => undefined)
  if (!text) return
  let stateBytes = 0
  for (const folder of ['reviews', 'objects', 'calls', 'tests', 'sessions']) stateBytes += await treeBytes(path.join(state, folder, id))
  atomic(outcome, JSON.parse(relativeText(JSON.stringify({ ...JSON.parse(text), stateBytes }), ctx)))
}
