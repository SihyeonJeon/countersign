import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { checkout } from './clerk.ts'
import { atomic } from './log.ts'
import { checkPolicy } from './policy.ts'
import { runTests } from './runner.ts'
import type { ClerkResult, CodeLine, Context, Evidence, FaultResult, TestRun } from './contracts.ts'

const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const location = (line: CodeLine) => `${line.side} ${line.file}:${line.line}`
const valueChanged = (run: TestRun) => run.failures.some(f => f.kind === 'assertion' && f.before !== f.after
  && !(f.after?.startsWith('throws ') && !f.before?.startsWith('throws ')))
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
  if (e.missing.length) stop(e, `tests did not execute: ${e.missing.map(location).join(', ')}`)
}
export async function runBase(ctx: Context, clerk: ClerkResult, e: Evidence): Promise<Evidence> {
  await setup(ctx, clerk, e, 'base')
  for (let i = 1; i <= 2; i++) {
    const base = await run(ctx, clerk, e, `base-${i}`)
    e.baseRuns!.push(base); e.base = base
    if (!base.ok) return stop(e, `base run ${i} failed: ${base.failures.map(f => `${f.input}: ${f.error}`).join('\n')}`)
    if (i === 2 && JSON.stringify(base.names) !== JSON.stringify(e.baseRuns![0]!.names)) return stop(e, 'base test inventory is unstable between runs')
  }
  covered(clerk, e, 'base', e.base!)
  return e
}
export async function runHead(ctx: Context, clerk: ClerkResult, e: Evidence): Promise<Evidence> {
  await setup(ctx, clerk, e, 'head')
  e.head = await run(ctx, clerk, e, 'head')
  if (!e.head.ok) {
    if (e.head.failures.some(f => ['assertion', 'load', 'hang'].includes(f.kind ?? ''))) {
      e.ok = true; e.feedback = 'head differs from base'; return e
    }
    return stop(e, 'head runner failed without an interpretable comparison')
  }
  if (JSON.stringify(e.head.names) !== JSON.stringify(e.base!.names)) return stop(e, 'head test inventory differs from base')
  covered(clerk, e, 'head', e.head)
  return e
}
export async function runFaults(ctx: Context, clerk: ClerkResult, e: Evidence, side: 'base' | 'head'): Promise<Evidence> {
  await setup(ctx, clerk, e, side)
  e.noFault!.push(...clerk.lines.filter(l => l.side === side && l.noFault))
  for (const fault of clerk.faults.filter(f => f.side === side)) {
    const result = await ctx.activity<FaultResult>(`referee:${e.fingerprint}:fault:${hash(fault)}`, async () => {
      const file = path.join(ctx.referee, fault.file), source = await readFile(file, 'utf8')
      if (source.slice(fault.start, fault.end) !== fault.original) throw new Error(`fault source does not match: ${fault.id}`)
      const attempts: FaultResult['attempts'] = []
      try {
        for (const replacement of [fault.replacement, ...(fault.alternatives ?? [])]) {
          await writeFile(file, source.slice(0, fault.start) + replacement + source.slice(fault.end))
          const result = await runTests(ctx, ctx.referee, files(ctx, e), { coverage: false })
          attempts.push({ replacement, run: result })
          if (valueChanged(result)) return { fault, status: 'noticed', attempts }
          if (result.ok) return { fault: { ...fault, replacement }, status: 'miss', attempts }
        }
        return { fault, status: 'no value-changing fault possible', attempts }
      } finally { await writeFile(file, source) }
    })
    e.faults!.push(result)
    for (const attempt of result.attempts) e.commands!.push(attempt.run.command ?? '')
    if (result.status === 'miss') {
      e.survivors.push(result.fault)
      return stop(e, `fault not noticed: ${location(fault)}: ${JSON.stringify(fault.original)} -> ${JSON.stringify(result.fault.replacement)}`)
    }
    if (result.status === 'no value-changing fault possible') e.noFault!.push({ file: fault.file, line: fault.line, side, noFault: result.status })
  }
  for (const line of clerk.lines.filter(l => l.side === side)) {
    if (!clerk.faults.some(f => f.side === side && f.file === line.file && f.line === line.line)
      && !e.noFault!.some(l => l.side === side && l.file === line.file && l.line === line.line)) {
      e.noFault!.push({ ...line, noFault: 'no value-changing fault possible: no fault supplied' })
    }
  }
  if (side === 'head') {
    if (e.noFault!.length) return stop(e, e.noFault!.map(l => `${location(l)}: ${l.noFault}`).join('\n'))
    e.ok = true; e.feedback = 'all listed lines executed and faults noticed on base and head'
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
