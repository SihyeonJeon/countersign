import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { checkout } from './clerk.ts'
import { unchecked } from './files.ts'
import { atomic } from './log.ts'
import { checkPolicy } from './policy.ts'
import { needsMore, refusedCases, runTests } from './runner.ts'
import type { CaseFailure, ClerkResult, CodeLine, Context, Evidence, FaultResult, TestRun } from './contracts.ts'

const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const location = (line: CodeLine) => `${line.side} ${line.file}:${line.line}`
// A failed assertion saw something else than on base. A value that became an error does not count.
export const valueChange = (f: CaseFailure) => f.kind === 'assertion' && !(f.after?.startsWith('throws ') && !f.before?.startsWith('throws'))
const valueChanged = (run: TestRun) => run.failures.some(valueChange)
export const emptyEvidence = (): Evidence => ({ ok: false, feedback: '', present: [], omitted: [], missing: [], survivors: [], faults: [], noFault: [], baseRuns: [], commands: [] })
const stop = (e: Evidence, reason: string) => { e.reason = reason; e.feedback = reason; return e }
const files = (ctx: Context, e: Evidence) => [ctx.target.publicTest, ctx.target.directTest].filter(f => e.present.includes(f === ctx.target.publicTest ? 'public' : 'direct'))

export async function checkTests(ctx: Context, clerk: ClerkResult): Promise<Evidence> {
  const e = emptyEvidence()
  e.lines = { base: clerk.lines.filter(l => l.side === 'base').length, head: clerk.lines.filter(l => l.side === 'head').length }
  if (clerk.status !== 'ready') return stop(e, clerk.reason ?? clerk.status)
  const policy = await checkPolicy(ctx, clerk)
  e.present = policy.present; e.omitted = policy.omitted
  if (policy.errors.length) return stop(e, policy.errors.join('\n'))
  e.fingerprint = hash([clerk, ctx.target, policy.files])
  for (const [file, text] of Object.entries(policy.files)) {
    const dest = path.join(ctx.state, 'tests', ctx.reviewId ?? 'standalone', e.fingerprint, file)
    atomic(dest, text, true)
  }
  return e
}
async function setup(ctx: Context, clerk: ClerkResult, e: Evidence, side: 'base' | 'head') {
  await checkout(ctx, clerk[side], ctx.referee)
  for (const file of files(ctx, e)) {
    await mkdir(path.dirname(path.join(ctx.referee, file)), { recursive: true })
    await writeFile(path.join(ctx.referee, file), await readFile(path.join(ctx.state, 'tests', ctx.reviewId ?? 'standalone', e.fingerprint!, file)))
  }
}
async function run(ctx: Context, clerk: ClerkResult, e: Evidence, key: string) {
  const result = await ctx.activity(`referee:${e.fingerprint}:${key}`, () => runTests(ctx, ctx.referee, files(ctx, e), { coverageFiles: clerk.files }))
  e.commands!.push(result.command ?? '')
  return result
}
function covered(clerk: ClerkResult, e: Evidence, side: 'base' | 'head', run: TestRun) {
  e.missing = clerk.lines.filter(l => l.side === side && !run.covered[l.file]?.includes(l.line))
  if (e.missing.length) stop(e, `tests didn't execute: ${e.missing.map(location).join(', ')}`)
}
const told = (cases: { input: string; error: string }[]) => cases.map(f => `${f.input}: ${f.error}`).join('\n')
export async function runBase(ctx: Context, clerk: ClerkResult, e: Evidence): Promise<Evidence> {
  await setup(ctx, clerk, e, 'base')
  for (let i = 1; i <= 2; i++) {
    const base = await run(ctx, clerk, e, `base-${i}`)
    e.baseRuns!.push(base); e.base = base
    const refused = refusedCases(base)
    if (!base.ok || refused.length) return stop(e, `base run ${i} ${base.ok ? 'asked for what a restricted run may not do' : 'failed'}: ${told([...base.failures, ...refused])}${refused.length || base.failures.some(needsMore) ? "\nERR_ACCESS_DENIED: the tests run restricted and can't read outside the checkout, write files, or start processes or workers. A refusal counts also when the code catches the error. Reach the changed lines without that." : ''}`)
    if (i === 2 && JSON.stringify(base.names) !== JSON.stringify(e.baseRuns![0]!.names)) return stop(e, 'base test inventory is unstable between runs')
  }
  covered(clerk, e, 'base', e.base!)
  return e
}
export async function runHead(ctx: Context, clerk: ClerkResult, e: Evidence): Promise<Evidence> {
  await setup(ctx, clerk, e, 'head')
  const head = await run(ctx, clerk, e, 'head')
  // Base passed, so a test that throws here did not throw there, whatever it compares.
  e.head = { ...head, failures: head.failures.map(f => f.kind === 'throw' ? { before: 'passed', ...f } : f) }
  if (!e.head.ok) {
    if (e.head.failures.some(f => ['assertion', 'throw', 'load', 'hang'].includes(f.kind ?? ''))) {
      e.ok = true; e.feedback = 'head differs from base'; return e
    }
    return stop(e, `head runner failed without an interpretable comparison: ${told([...e.head.failures, ...refusedCases(e.head)])}`)
  }
  // The results are the same, but only because the restriction held: what the change does
  // where it is allowed to isn't known. Settled, since other tests can't change that.
  const refused = refusedCases(e.head)
  if (refused.length) { e.ok = true; return stop(e, `the tests gave the same results, but on head the code asked for what a restricted run may not do, and on base it didn't: ${told(refused)}`) }
  if (JSON.stringify(e.head.names) !== JSON.stringify(e.base!.names)) return stop(e, 'head test inventory differs from base')
  covered(clerk, e, 'head', e.head)
  return e
}
export async function runFaults(ctx: Context, clerk: ClerkResult, e: Evidence, side: 'base' | 'head'): Promise<Evidence> {
  // Faults only support "kept". Where that is impossible, equal results on head end it.
  if (unchecked(clerk.changed).length) {
    if (side === 'head') { e.ok = true; e.feedback = 'the same results on base and head, and a changed file that no check covers' }
    return e
  }
  await setup(ctx, clerk, e, side)
  for (const fault of clerk.faults.filter(f => f.side === side)) {
    const result = await ctx.activity<FaultResult>(`referee:${e.fingerprint}:fault:${hash(fault)}`, async () => {
      const file = path.join(ctx.referee, fault.file), source = await readFile(file, 'utf8')
      if (source.slice(fault.start, fault.end) !== fault.original) throw new Error(`fault source doesn't match: ${fault.id}`)
      const attempts: FaultResult['attempts'] = []
      try {
        for (const replacement of [fault.replacement, ...(fault.alternatives ?? [])]) {
          await writeFile(file, source.slice(0, fault.start) + replacement + source.slice(fault.end))
          const result = await runTests(ctx, ctx.referee, files(ctx, e), { coverage: false })
          attempts.push({ replacement, run: result })
          if (valueChanged(result)) return { fault, status: 'noticed', attempts }
          if (result.ok) return { fault: { ...fault, replacement }, status: 'miss', attempts }
        }
        return { fault, status: attempts.every(a => a.run.failures.some(f => f.kind === 'hang')) ? 'left out: only hangs' : 'left out: only throws', attempts }
      } finally { await writeFile(file, source) }
    })
    e.faults!.push(result)
    for (const attempt of result.attempts) e.commands!.push(attempt.run.command ?? '')
    if (result.status === 'miss') {
      e.survivors.push(result.fault)
      return stop(e, `fault not noticed: ${location(fault)}: ${JSON.stringify(fault.original)} -> ${JSON.stringify(result.fault.replacement)}${fault.deciding ? `: ${fault.deciding} never decided a result` : ''}`)
    }
  }
  // A miss has returned above, so one noticed fault covers its line; those left out do not count.
  for (const line of clerk.lines.filter(l => l.side === side)) {
    const planted = e.faults!.filter(({ fault: f }) => f.side === side && f.file === line.file && f.line === line.line)
    if (planted.some(f => f.status === 'noticed')) continue
    e.noFault!.push({ ...line, noFault: planted.length ? 'no value-changing fault possible: every planted fault only throws or hangs' : line.noFault ?? 'no value-changing fault possible: no fault supplied' })
  }
  if (side === 'head') {
    // Settled either way: better tests cannot make a fault possible, so `ok` keeps
    // the job from the Pinner while the verdict reads noFault as "cannot tell".
    e.ok = true
    if (e.noFault!.length) { stop(e, e.noFault!.map(l => `${location(l)}: ${l.noFault}`).join('\n')) }
    else e.feedback = 'all listed lines executed and faults noticed on base and head'
  }
  return e
}

// Convenient standalone entry; the workflow checkpoints these same operations separately.
export async function referee(ctx: Context, clerk: ClerkResult): Promise<Evidence> {
  let e = await checkTests(ctx, clerk)
  if (e.reason) return e
  e = await runBase(ctx, clerk, e); if (e.reason) return e
  e = await runFaults(ctx, clerk, e, 'base'); if (e.reason) return e
  e = await runHead(ctx, clerk, e); if (e.reason || e.ok) return e
  return runFaults(ctx, clerk, e, 'head')
}
