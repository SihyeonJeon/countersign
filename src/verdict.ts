import path from 'node:path'
import { quote } from './runner.ts'
import type { ClerkResult, Context, Evidence, Verdict } from './contracts.ts'

export function verdict(ctx: Context, clerk: ClerkResult, evidence: Evidence | null, claim?: string): Verdict {
  const decision = clerk.status !== 'ready' ? clerk.status : !evidence?.ok ? 'cannot tell'
    : evidence.head && !evidence.head.ok ? 'changed' : 'kept'
  return { verdict: decision, reason: clerk.reason ?? evidence?.reason, pr: ctx.pr, base: clerk.base, head: clerk.head,
    failures: evidence?.head?.failures ?? [], evidence, noFault: [...clerk.lines.filter(l => l.noFault), ...(evidence?.noFault ?? [])],
    reproduce: ctx.reproduce ?? `node --test ${[ctx.target.publicTest, ctx.target.directTest].filter(f => evidence?.present.includes(f === ctx.target.publicTest ? 'public' : 'direct')).map(quote).join(' ')}`, claim }
}

export function report(ctx: Context, result: Verdict): string {
  const e = result.evidence
  const lines = [`# ${result.verdict}`, '', result.reason ?? '', '## What the change claims', '', result.claim ?? 'Claim not supplied.', '',
    `PR: ${result.pr} · base: ${result.base} · head: ${result.head}`, '', '## Differences', '']
  const reproduce = (revision: string) => {
    const files = [ctx.target.publicTest, ctx.target.directTest].filter(f => e?.present.includes(f === ctx.target.publicTest ? 'public' : 'direct'))
    const copies = files.map(f => `mkdir -p ${quote(path.join(ctx.referee, path.dirname(f)))} && cp ${quote(path.join(ctx.artifacts, 'tests', e!.fingerprint!, f))} ${quote(path.join(ctx.referee, f))}`)
    return [`git -C ${quote(ctx.referee)} reset --hard ${quote(revision)}`, ...copies,
      `cd ${quote(ctx.referee)}`, ...(ctx.target.install.length ? [ctx.target.install.map(quote).join(' ')] : []), result.reproduce].join(' && ')
  }
  for (const failure of result.failures) {
    lines.push(`### ${failure.level}: ${failure.input}`, '', `Before: ${failure.before ?? 'file loaded and tests passed on base'}`,
      `After: ${failure.after ?? failure.error}`, ...(failure.kind === 'load' ? [`Failed import: ${failure.import ?? '(unknown)'} (${failure.level === 'public' ? 'public entry' : 'internal path'})`] : []), '',
      ctx.reproduce ? 'Reproduce:' : 'Reproduce (prepared checkout; resets source):', '```sh', ...(ctx.reproduce ? [ctx.reproduce] : [reproduce(result.base), reproduce(result.head)]), '```', '')
  }
  if (!result.failures.length) lines.push('No differing observations recorded.', '')
  lines.push('## Executed evidence', '', `Levels: ${e?.present.join(', ') || 'none'}. Omitted: ${e?.omitted.join(', ') || 'none'}.`,
    'A kept verdict is bounded evidence for these inputs, not proof for every input.', '')
  for (const [label, run] of [...(e?.baseRuns ?? []).map((run, i) => [`base ${i + 1}`, run] as const), ...(e?.head ? [['head', e.head] as const] : [])]) {
    lines.push(`- ${label}: ${run.ok ? 'passed' : 'failed'}, ${run.tests} tests, ${run.durationMs} ms`, ...run.names.map(name => `  - ${name}`))
    for (const [level, files] of Object.entries(run.coverageByLevel ?? {})) for (const [file, covered] of Object.entries(files)) {
      lines.push(`  - ${level} coverage ${file}: ${covered.join(', ')}`)
    }
  }
  if (e?.missing.length) lines.push('', `Not executed: ${e.missing.map(l => `${l.side} ${l.file}:${l.line}`).join(', ')}`)
  lines.push('', '## Planted faults', '')
  for (const fault of e?.faults ?? []) {
    lines.push(`- ${fault.fault.side} ${fault.fault.file}:${fault.fault.line}: ${fault.status}`)
    for (const attempt of fault.attempts) lines.push(`  - ${JSON.stringify(fault.fault.original)} → ${JSON.stringify(attempt.replacement)}: ${attempt.run.ok ? 'passed (miss)' : 'failed'}`,
      ...attempt.run.failures.map(f => `    - ${f.level} ${f.input}: ${f.before ?? '?'} → ${f.after ?? f.error}`))
  }
  for (const line of result.noFault) lines.push(`- ${line.side} ${line.file}:${line.line}: ${line.noFault}`)
  lines.push('', '## Commands executed', '', '```sh', ...(e?.commands ?? []), '```', '')
  return lines.filter((line, i) => line !== '' || lines[i - 1] !== '').join('\n')
}
