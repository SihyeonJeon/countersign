import { quote } from './runner.ts'
import type { ClerkResult, Context, Evidence, Verdict } from './contracts.ts'

export function verdict(ctx: Context, clerk: ClerkResult, evidence: Evidence | null, claim?: string): Verdict {
  const decision = clerk.status !== 'ready' ? clerk.status : !evidence?.ok ? 'cannot tell'
    : evidence.head && !evidence.head.ok ? 'changed' : evidence.noFault?.length ? 'cannot tell' : 'kept'
  return { verdict: decision, reason: clerk.reason ?? evidence?.reason, pr: ctx.pr, base: clerk.base, head: clerk.head,
    failures: evidence?.head?.failures ?? [], evidence, noFault: [...clerk.lines.filter(l => l.noFault), ...(evidence?.noFault ?? [])],
    origin: ctx.origin, reproduce: ctx.reproduce ?? `node --test ${[ctx.target.publicTest, ctx.target.directTest].filter(f => evidence?.present.includes(f === ctx.target.publicTest ? 'public' : 'direct')).map(quote).join(' ')}`, claim }
}

const firstLine = (text: string) => text.split(/\r?\n/)[0]!
// Code in Markdown whose own backticks stay visible.
export function fenced(line: string) {
  const fence = '`'.repeat(1 + Math.max(0, ...(line.match(/`+/g) ?? []).map(run => run.length)))
  return fence.length > 1 ? `${fence} ${line} ${fence}` : fence + line + fence
}
const cell = (text: unknown) => {
  const line = String(text ?? '').replaceAll('|', '\\|').replaceAll(/\r?\n/g, ' ')
  return line.includes('`') ? fenced(line) : line
}
export function report(_ctx: Context, result: Verdict): string {
  const e = result.evidence
  const lines = [`# ${result.verdict}`, '', ...(result.reason ? [firstLine(result.reason), ''] : []),
    ...(result.origin ? [`Original: [${result.origin.repository} pull request ${result.origin.number}](${result.origin.url}) · account: ${result.origin.account} · commit: ${result.origin.commit}`, ''] : []),
    '## What the change claims', '', result.claim ?? 'Claim not supplied.', '',
    '## Differences', '', '| Level | Input | Before | After |', '| --- | --- | --- | --- |']
  // A public observation subsumes the same input via the direct route. Keep all
  // observations in verdict.json, but one row per input in the reading view.
  const seen = new Set<string>()
  for (const f of [...result.failures].sort((a, b) => Number(b.level === 'public') - Number(a.level === 'public'))) {
    if (seen.has(f.input)) continue
    seen.add(f.input)
    lines.push(`| ${f.level} | ${cell(f.input)} | ${cell(f.before?.startsWith('throws ') ? firstLine(f.before) : f.before ?? 'loaded and passed on base')} | ${cell(f.after?.startsWith('throws ') ? firstLine(f.after) : f.after ?? firstLine(f.error) + (f.kind === 'load' ? ` (${f.level === 'public' ? 'public entry' : 'direct test file'})` : ''))} |`)
  }
  if (!seen.size) lines.push('| — | No differing observations recorded | — | — |')
  lines.push('', '## Reproduce', '', '```sh', result.reproduce, '```', '', '## Executed evidence', '')
  const base = e?.baseRuns?.[0]
  const whole = e?.head?.failures.filter(f => f.kind === 'hang' || f.kind === 'load').length ?? 0
  const levels = (['public', 'direct'] as const).map(level => `${level}: ${base?.names.filter(n => n.startsWith(level + ':')).length ?? 0} tests`)
  lines.push(`${levels.join('; ')}. Base: ${e?.baseRuns?.length ?? 0} runs${e?.baseRuns?.length ? (e.baseRuns.every(r => r.ok) ? ', passed' : ', failed') : ''}. Head: ${e?.head ? `${e.head.tests} tests, ${e.head.ok ? 'passed' : 'differed'}${whole ? ` (${whole} of them a whole test file that hung or did not load)` : ''}` : 'not run'}.`,
    `Changed lines: ${e?.lines?.base ?? 0} on base, ${e?.lines?.head ?? 0} on head.${e?.missing.length ? ` Not executed: ${e.missing.map(l => `${l.side} ${l.file}:${l.line}`).join(', ')}.` : base ? ' Every required line reached on each completed passing side.' : ''}`,
    `Omitted levels: ${e?.omitted.join(', ') || 'none'}. A kept verdict covers these inputs, not every input.`, '',
    '## Planted faults', '', '| Line | Original → planted | Result |', '| --- | --- | --- |')
  for (const f of e?.faults ?? []) lines.push(`| ${f.fault.side} ${cell(f.fault.file)}:${f.fault.line} | ${cell(f.fault.original.length > 120 ? f.fault.original.slice(0, 117) + '…' : f.fault.original)} → ${cell(f.attempts.map(a => a.replacement || '(remove)').join(', '))} | ${f.status === 'miss' ? 'not noticed' : f.status} |`)
  const noFault = new Map(result.noFault.map(l => [`${l.side} ${l.file}:${l.line}`, l.noFault]))
  for (const [line, why] of noFault) lines.push(`| ${cell(line)} | — | ${cell(why)} |`)
  lines.push('', 'Test names, executed lines and commands: verdict.json.', '')
  return lines.join('\n')
}
