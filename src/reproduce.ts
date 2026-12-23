import path from 'node:path'
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { binaries } from './binaries.ts'
import { checkout, git } from './clerk.ts'
import { refusedCases, runTests } from './runner.ts'
import { makeContext, readJSON } from './state.ts'
import type { Request } from './state.ts'
import { Recovery } from './recovery.ts'
import { atomic, count, logger, relativeText } from './log.ts'
import { plainReason, unavailable } from './outside.ts'
import { workflowVersion } from './workflow.ts'
import type { OwnCommit } from './own-commit.ts'
import type { CaseFailure, Context, Refusal, Target, Verdict, TestRun } from './contracts.ts'

interface Replay { id: string; version: string; state: string; root: string; tests: Record<string, string>; base: string; head: string; countersign?: OwnCommit }
// verdict.json: the list of differing results, and long values in it, may be shortened.
type SavedVerdict = Verdict & { failuresNotListed?: number; evidence: { refused?: (Refusal & { run: string })[] } | null }
const noTests = 'This review accepted no tests, so there is nothing to run again.'

async function frozenTests(artifacts: string, tests: Record<string, string>) {
  const files: Record<string, string> = {}
  for (const [file, hash] of Object.entries(tests)) {
    if (path.isAbsolute(file) || file.split('/').includes('..')) throw new Error('unsafe replay test path')
    const text = await readFile(path.join(artifacts, file), 'utf8')
    if (createHash('sha256').update(text).digest('hex') !== hash) throw new Error(`frozen test changed: ${file}`)
    files[file] = text
  }
  return files
}
async function runOn(ctx: Context, revision: string, cwd: string, files: Record<string, string>): Promise<TestRun> {
  await checkout(ctx, revision, cwd)
  for (const [file, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(cwd, file)), { recursive: true }); await writeFile(path.join(cwd, file), text)
  }
  return runTests(ctx, cwd, Object.keys(files), { coverage: false })
}
// One row per saved difference; `now` finds what this run saw for it.
function table(previous: Verdict, head: TestRun, now: (saved: CaseFailure) => CaseFailure | undefined): string {
  const rows = previous.failures.map(before => {
    const after = now(before), passed = head.names.includes(`${before.level}:${before.input}`)
    const observed = after?.after ?? after?.error ?? (passed ? before.before : head.ok && before.kind === 'load' ? 'file loads' : undefined)
    return { level: before.level, input: before.input, before: before.before ?? 'file loaded on base', after: observed ?? 'not observed: case missing or head runner failed' }
  })
  return ['level | input | base | head', ...rows.map(r => `${r.level} | ${r.input} | ${r.before} | ${r.after}`)].join('\n')
}
const kept = (base: TestRun) => `${count(base.tests, 'test')}: the same results on base and head.`
const baseFails = (base: TestRun) => `frozen tests no longer pass on base: ${base.failures.map(f => f.error).join('; ')}`

// ---- which Countersign made the record ----
const commitName = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/
// The commit in which the shift first published its log. It's one of the log's branch, not
// the one of the code, but it's all that an older record has.
async function publishedLog(artifacts: string): Promise<string | undefined> {
  const log = await readFile(path.join(path.dirname(artifacts), 'events.jsonl'), 'utf8').catch(() => '')
  for (const line of log.split('\n').filter(line => line.includes('"published '))) {
    try {
      const { role, message, data } = JSON.parse(line)
      if (role === 'crew' && String(message).startsWith('published ') && commitName.test(data?.commit)) return data.commit
    } catch { /* a line cut off by a stop */ }
  }
  return undefined
}
async function madeBy(artifacts: string, { countersign, version }: Replay): Promise<string> {
  if (commitName.test(countersign?.commit ?? '')) return `this record was made by Countersign at commit ${countersign!.commit}${countersign!.changes ? ', with uncommitted changes' : ''}`
  const log = await publishedLog(artifacts)
  if (log) return `this record doesn't name the commit of Countersign that made it; the branch with its shift's log began with commit ${log}`
  return `this record doesn't name the commit of Countersign that made it, only its format, ${version ?? 'without a version'}`
}
const rulesNote = async (artifacts: string, replay: Replay) => `Planted faults aren't tried again here, so today's rules for them might decide otherwise; ${await madeBy(artifacts, replay)}.`

// same: whether this run gave the results of the saved verdict. note: the last sentence.
export interface Reproduced { text: string; same: boolean; why?: string; note?: string }
export async function reproduce(folder: string, print: (line: string) => void = () => {}): Promise<Reproduced> {
  const artifacts = path.resolve(folder)
  const saved = await readJSON<Replay>(path.join(artifacts, 'replay.json'))
  if (!saved) throw new Error('missing replay.json; the review must finish first')
  const text = (value: unknown) => typeof value === 'string' ? value : ''
  const state = path.resolve(artifacts, text(saved.state)), root = path.resolve(artifacts, text(saved.root))
  const request = saved.version === workflowVersion && text(saved.state) && text(saved.id) ? await readJSON<Request>(path.join(state, 'reviews', saved.id, 'request.json')) : undefined
  if (!request) return fromRecords(artifacts, print)
  const previous = await readJSON<Verdict>(path.join(artifacts, 'verdict.json'))
  if (!previous) throw new Error('missing pinned review inputs')
  const files = await frozenTests(artifacts, saved.tests)
  const recovery = new Recovery(state, request.bins, request.pr, request.run)
  const ctx = makeContext(root, state, request, recovery); ctx.artifacts = artifacts
  const note = await rulesNote(artifacts, saved)
  return supervised(ctx, recovery, async () => {
    if (!Object.keys(files).length) return { text: noTests, same: true }
    const folders = ['base', 'head'].map(side => path.join(state, 'reproductions', saved.id, side)) as [string, string]
    const base = await runOn(ctx, saved.base, folders[0], files), head = await runOn(ctx, saved.head, folders[1], files)
    if (!base.ok) throw new Error(baseFails(base))
    if (!previous.failures.length) return { note, same: head.ok, text: relativeText(head.ok ? kept(base) : `Differs from the saved verdict, head now fails: ${head.failures.map(f => `${f.input}: ${f.error.split('\n')[0]}`).join('; ')}`, ctx) }
    // The saved texts name the Referee's checkout where these name their own.
    const { differences } = compare(previous, base, head, text => plainSaved(relativeText(folders.reduce((text, folder) => text.replaceAll(folder, ctx.referee), text), ctx)))
    return { note, same: !differences.length, text: relativeText(table(previous, head, before => head.failures.find(f => f.input === before.input && f.level === before.level)), ctx),
      ...(differences.length ? { why: relativeText(conclusion(previous, base, head, differences), ctx) } : {}) }
  })
}
async function supervised(ctx: Context, recovery: Recovery, work: () => Promise<Reproduced>): Promise<Reproduced> {
  const log = logger(ctx); log.state.step = 'reproduce'; ctx.event = log.event; recovery.event = log.event
  const stop = () => recovery.abort('reproduce interrupted')
  process.on('SIGINT', stop); process.on('SIGTERM', stop)
  try { await recovery.recover([ctx.pinner, ctx.referee, ctx.mirror]); return await work() }
  finally { process.off('SIGINT', stop); process.off('SIGTERM', stop); await recovery.close() }
}

// ---- without the state folder of the review, as in a fresh clone ----
const minutes = (n: number) => n * 60000

// What a published run folder has to say. Its version doesn't matter, its fields do.
async function records(artifacts: string) {
  const replay = await readJSON<Partial<Replay>>(path.join(artifacts, 'replay.json')), verdict = await readJSON<Partial<SavedVerdict>>(path.join(artifacts, 'verdict.json'))
  if (!verdict) throw new Error("This run folder has no verdict.json, so there's nothing to compare with.")
  const need = (file: string, field: string, good: boolean) => { if (!good) throw new Error(`${file} of this run doesn't say ${field}, so its tests can't be run again without the state folder of the review.`) }
  need('replay.json', 'which tests were accepted (tests)', !!replay?.tests && typeof replay.tests === 'object')
  need('replay.json', 'where the crew stood (root)', typeof replay!.root === 'string')
  need('verdict.json', 'which pull request it is about (pr)', /^[\w.-]+\/[\w.-]+#[1-9]\d*$/.test(verdict.pr ?? ''))
  need('verdict.json', 'what the verdict was (verdict)', typeof verdict.verdict === 'string')
  need('verdict.json', 'which results differed (failures)', Array.isArray(verdict.failures))
  if (Object.keys(replay!.tests!).length) {
    for (const side of ['base', 'head'] as const) {
      need('replay.json', `which commit was the ${side} (${side})`, commitName.test(replay![side] ?? ''))
      if (verdict[side] !== replay![side]) throw new Error(`replay.json and verdict.json name different commits as ${side}, so it isn't clear what was tested.`)
    }
    need('verdict.json', 'how many tests ran (evidence)', typeof verdict.evidence?.base?.tests === 'number')
  }
  return { replay: replay as Replay, verdict: verdict as SavedVerdict }
}
async function targetOf(root: string, repository: string): Promise<Target> {
  const folder = path.join(root, 'targets')
  for (const name of (await readdir(folder).catch(() => [])).filter(name => name.endsWith('.json'))) {
    const target = await readJSON<Target>(path.join(folder, name))
    if (target?.pullRequests?.repository.toLowerCase() === repository.toLowerCase()) return target
  }
  throw new Error(`No file in targets/ describes ${repository}, so it isn't known how to install it.`)
}
async function fromRecords(artifacts: string, print: (line: string) => void): Promise<Reproduced> {
  const { replay, verdict } = await records(artifacts)
  const files = await frozenTests(artifacts, replay.tests)
  if (!Object.keys(files).length) return { text: noTests, same: true }
  const root = path.resolve(artifacts, replay.root), [repository = '', number = ''] = verdict.pr.split('#')
  const target = await targetOf(root, repository)
  target.publicTest = target.publicTest.replaceAll('{number}', number); target.directTest = target.directTest.replaceAll('{number}', number)
  const stranger = Object.keys(files).find(file => file !== target.publicTest && file !== target.directTest)
  if (stranger) throw new Error(`The target file for ${repository} doesn't name ${stranger} as a test, so it isn't known which way that test reaches the code.`)
  if (!/^[\w+.-]+:/.test(target.repository) && !target.repository.includes('@')) target.repository = path.resolve(root, target.repository)
  print(`Fetching ${verdict.pr} and its dependencies, then running the ${count(verdict.evidence!.base!.tests, 'recorded test')} on the old and the new code. That takes about half a minute, longer on a slow connection or a busy machine.`)

  // A state folder of its own: another lock, other checkouts and other logs than a crew's.
  const state = path.join(root, '.countersign', 'reproduce', repository.replace('/', '-')), run = path.basename(path.dirname(artifacts))
  await mkdir(state, { recursive: true })
  const bins = await binaries(target, root, ['tirion'])
  target.binaries = bins
  const recovery = new Recovery(state, bins, verdict.pr, run)
  const ctx = makeContext(root, state, { id: createHash('sha256').update(verdict.pr).digest('hex').slice(0, 24), version: replay.version, pr: verdict.pr, run, artifacts: path.join(state, 'runs', run, path.basename(artifacts)), target, bins, workspace: '.' }, recovery)
  // Somebody else's connection may be slow, and nobody waits for the next pull request.
  const exec = ctx.exec
  ctx.exec = (argv, cwd, kind, stdin) => argv === target.install || argv[1] === 'fetch' ? recovery.exec(argv, cwd, kind, stdin, minutes(15)) : exec(argv, cwd, kind, stdin)
  const note = await rulesNote(artifacts, replay)
  try {
    return await supervised(ctx, recovery, async () => {
      await fetchCommits(ctx, number, [replay.base, replay.head])
      // One checkout for both, so that the dependencies are installed once.
      const cwd = path.join(state, 'checkout'), base = await runOn(ctx, replay.base, cwd, files), head = await runOn(ctx, replay.head, cwd, files)
      const { now, differences } = compare(verdict, base, head, text => relativeText(text.replaceAll(cwd, checkoutMark), ctx))
      atomic(path.join(ctx.artifacts, 'reproduced.json'), { pr: verdict.pr, base, head, differences })
      const shown = verdict.failures.length ? table(verdict, head, now) : base.ok && head.ok ? kept(base) : `${count(base.tests, 'test')}: ${count(base.failures.length, 'failure')} on base, ${count(head.failures.length, 'failure')} on head.`
      return { note, same: !differences.length, text: relativeText(`${shown}\n\n${conclusion(verdict, base, head, differences)}`, ctx) }
    })
  } catch (error) {
    if (unavailable(error)) throw new Error(`Couldn't get what the tests need: ${plainReason(error)}. The same command tries again.`)
    throw error
  }
}
// The recorded commits, by the pull request's ref or, where that doesn't lead to them, by name.
async function fetchCommits(ctx: Context, number: string, commits: string[]) {
  await mkdir(ctx.mirror, { recursive: true })
  await git(ctx, ['init', '--bare', '--quiet', ctx.mirror], ctx.root)
  const has = async (commit: string) => (await ctx.exec(['git', 'rev-parse', '--verify', '--quiet', `${commit}^{commit}`], ctx.mirror, 'git')).stdout.trim() === commit
  const missing = async () => { const found = await Promise.all(commits.map(has)); return commits.filter((_, i) => !found[i]) }
  const get = (what: string) => ctx.exec(['git', 'fetch', '--no-tags', '--force', ctx.target.repository, what], ctx.mirror, 'git')
  let said = ''
  if ((await missing()).length) said = (await get(`+refs/pull/${number}/head:refs/heads/pull-${number}`)).stderr
  for (const commit of await missing()) said = (await get(commit)).stderr || said
  const [lost] = await missing()
  if (lost) throw new Error(`Couldn't fetch commit ${lost} of ${ctx.pr} from ${ctx.target.repository}${said.trim() ? `: ${said.trim().split('\n').at(-1)}` : ''}`)
  for (const commit of commits) await git(ctx, ['update-ref', `refs/countersign/${ctx.reviewId}/${commit}`, commit])
}

// ---- the comparison with the saved verdict ----
const checkoutMark = '[checkout]'
// Saved texts have the crew's own checkout, and first records an older wording.
const plainSaved = (text: string) => text.replace(/\.countersign\/(?:targets|reviews)\/[0-9a-f]+\/referee/g, checkoutMark).replace('does not throw', "doesn't throw")
function compare(verdict: SavedVerdict, base: TestRun, head: TestRun, clean: (text: string) => string) {
  const same = (saved: string | undefined, fresh: string | undefined): boolean => {
    if (saved === undefined || fresh === undefined) return saved === fresh
    const was = plainSaved(saved)
    return [fresh, clean(fresh)].some(text => text === was || was.endsWith('…') && text.startsWith(was.slice(0, -1)))
  }
  const before = (f: CaseFailure) => f.before ?? (f.kind === 'throw' ? 'passed' : undefined)
  const sameResult = (saved: CaseFailure, fresh: CaseFailure) => saved.kind === fresh.kind && same(saved.before, before(fresh)) && same(saved.after, fresh.after)
  const left = [...head.failures], found = new Map<CaseFailure, CaseFailure>(), differences: string[] = []
  const result = (f: CaseFailure) => f.after ?? f.error.split('\n')[0]!
  // Shortened inputs can look alike, so those that match in everything are paired first.
  for (const exact of [true, false]) for (const saved of verdict.failures) {
    if (found.has(saved)) continue
    const at = left.findIndex(f => f.level === saved.level && same(saved.input, f.input) && (!exact || sameResult(saved, f)))
    if (at < 0) continue
    const [fresh] = left.splice(at, 1)
    found.set(saved, fresh!)
    if (!exact) differences.push(`${saved.input}: recorded ${before(saved)} → ${result(saved)}, now ${before(fresh!)} → ${result(fresh!)}`)
  }
  for (const saved of verdict.failures) if (!found.has(saved)) differences.push(`${saved.input}: recorded as different on head (${result(saved)}), now it isn't`)
  const unlisted = verdict.failuresNotListed ?? 0, e = verdict.evidence!
  if (e.head && !unlisted) for (const f of left) differences.push(`${f.input}: not recorded as different, now ${before(f)} → ${result(f)}`)
  // Of the results left out of a shortened list only the number is known.
  if (e.head && unlisted && left.length !== unlisted && head.failures.length !== verdict.failures.length + unlisted) differences.push(`${verdict.failures.length + unlisted} results were recorded as different, now ${head.failures.length} are`)
  for (const [side, was, now] of [['base', e.base, base], ['head', e.head, head]] as const) {
    if (was && was.tests !== now.tests) differences.push(`${count(was.tests, 'test')} recorded on ${side}, now ${now.tests}`)
  }
  if (e.base!.ok !== base.ok) differences.push(base.ok ? 'the tests failed on base, now they pass' : baseFails(base))
  if (!e.refused?.some(r => r.run === 'head')) for (const r of refusedCases(head)) differences.push(`${r.input}: ${r.error}, which isn't recorded`)
  return { now: (saved: CaseFailure) => found.get(saved), differences }
}
function conclusion(verdict: SavedVerdict, base: TestRun, head: TestRun, differences: string[]): string {
  if (differences.length) return [`Not the same as the saved verdict, ${verdict.verdict}:`, ...differences.slice(0, 20).map(line => `- ${line}`), ...(differences.length > 20 ? [`- and ${differences.length - 20} more`] : [])].join('\n')
  const same = `The same results as recorded with the verdict "${verdict.verdict}": `
  if (!base.ok) return `${same}the tests don't pass on base.`
  if (!verdict.evidence!.head) return `${same}the tests pass on base. No run on head was recorded, so there's nothing to compare that one with.`
  if (head.ok) return `${same}all ${count(base.tests, 'test')} pass on the old and the new code.`
  const open = head.failures.filter(f => f.level === 'public').length
  return `${same}${head.failures.length} of ${count(head.tests, 'test')} differ, ${open} of them through the public entry.${verdict.failuresNotListed ? ` The record lists ${verdict.failures.length} of them, and each has the same values here; of the others it has only the number.` : ''}`
}
