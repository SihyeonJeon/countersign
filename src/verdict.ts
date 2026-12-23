import { quote, refusedText } from './runner.ts'
import { clip as oneLine, count } from './log.ts'
import { unchecked, uncheckedText } from './files.ts'
import type { CaseFailure, ChangedFile, ClerkResult, Context, Evidence, Refusal, Verdict } from './contracts.ts'

export function verdict(ctx: Context, clerk: ClerkResult, evidence: Evidence | null, claim?: string): Verdict {
  const open = unchecked(clerk.changed)
  const decision = clerk.status !== 'ready' ? clerk.status : !evidence?.ok ? 'cannot tell'
    : evidence.head && !evidence.head.ok ? 'changed' : evidence.noFault?.length || evidence.head?.refusals?.length || open.length ? 'cannot tell' : 'kept'
  const reason = clerk.reason ?? evidence?.reason ?? (decision === 'cannot tell' && open.length ? uncheckedText(open) : undefined)
  return { verdict: decision, reason, ...(clerk.changed ? { files: clerk.changed } : {}), pr: ctx.pr, base: clerk.base, head: clerk.head,
    failures: evidence?.head?.failures ?? [], evidence, noFault: [...clerk.lines.filter(l => l.noFault), ...(evidence?.noFault ?? [])],
    origin: ctx.origin, reproduce: ctx.reproduce ?? `node --test ${[ctx.target.publicTest, ctx.target.directTest].filter(f => evidence?.present.includes(f === ctx.target.publicTest ? 'public' : 'direct')).map(quote).join(' ')}`, claim }
}

const firstLine = (text: string) => text.split(/\r?\n/)[0]!
// Everything the restricted process refused, with the run it happened in.
export const refusals = (e: Evidence | null): (Refusal & { run: string })[] => [...(e?.baseRuns ?? []).map((run, i) => ({ name: `base run ${i + 1}`, run })), ...(e?.head ? [{ name: 'head', run: e.head }] : []),
  ...(e?.faults ?? []).flatMap(f => f.attempts.map(a => ({ name: `planted fault, ${f.fault.side} ${f.fault.file}:${f.fault.line}`, run: a.run })))].flatMap(({ name, run }) => (run.refusals ?? []).map(r => ({ run: name, ...r })))
// Code in Markdown whose own backticks stay visible.
export function fenced(line: string) {
  const fence = '`'.repeat(1 + Math.max(0, ...(line.match(/`+/g) ?? []).map(run => run.length)))
  return fence.length > 1 ? `${fence} ${line} ${fence}` : fence + line + fence
}
const code = (text: string) => fenced(oneLine(text).replaceAll('|', '\\|') || ' ')

export interface Example { input: string; level: CaseFailure['level']; before: string; after: string }
export interface FailureGroup { results: number; public: number; examples: Example[] }
// At most twelve groups; the rest only as numbers.
export interface GroupedFailures { groups: FailureGroup[]; otherGroups: number; otherResults: number }

const tokens = (text: string) => text.match(/"[^"]*"|'[^']*'|`[^`]*`|[\w$]+|\s+|./gs) ?? []
// Details such as "(expected: Array, actual: Unit, index: 1)" describe the input. A saved
// verdict may cut them, so the last one may be open. Reads the text once, bracket by bracket.
function withoutDetails(text: string): string {
  const [start = '', ...parts] = text.split('(')
  return parts.reduce((out, part, i) => {
    const end = part.indexOf(')'), open = end < 0
    if (open && i < parts.length - 1 || !/\w: /.test(open ? part : part.slice(0, end))) return `${out}(${part}`
    return out.trimEnd() + (open ? '' : part.slice(end + 1))
  }, start)
}
// The kind of a recorded result: the type of a value, or an error whose message is compared apart.
function shape(text: string): { kind: string; message: string[] } {
  const error = /^throws ([^:]*)(?:: ?([\s\S]*))?$/.exec(text)
  if (error) return { kind: `throws ${error[1]}`, message: tokens(withoutDetails(error[2] ?? '')) }
  const kind = /^(?:NaN|undefined|null)$/.test(text) ? text : /^(?:true|false)$/.test(text) ? 'boolean' : /^['"`]/.test(text) ? 'string'
    : /^-?\d+n$/.test(text) ? 'bigint' : /^-?(?:\d[\d.]*(?:e[+-]?\d+)?|Infinity)$/.test(text) ? 'number' : /^\d{4}-\d\d-\d\dT/.test(text) ? 'Date'
    : /^\[(?:\s|\]$)/.test(text) ? 'array' : text.startsWith('{') ? 'object' : /^\[?([A-Za-z_$][\w$]*)/.exec(text)?.[1] ?? 'other'
  return { kind, message: [] }
}
function alike(a: string[], inputA: string, b: string[], inputB: string) {
  const repeats = (token: string, input: string) => /^["'`]/.test(token) ? input.includes(token.slice(1, -1)) : /^[\w$]/.test(token) && !!input.match(/[\w$]+/g)?.includes(token)
  return a.length === b.length && a.every((token, i) => token === b[i] || repeats(token, inputA) && repeats(b[i]!, inputB))
}
// Ordinary values first, then edge values, then objects and functions, then what is made to misbehave.
export const oddness = (input: string) => /\bSymbol\b|\bthrow\b|\bProxy\b|\bvalueOf\b|\btoString\b|toPrimitive/.test(input) ? 3 : /=>|\bfunction\b|\bnew\b|\bObject\b|[{;]/.test(input) ? 2 : /\b(?:NaN|Infinity|undefined|null|true|false)\b|-0\b|''|""|``/.test(input) ? 1 : 0

// Results that differ in the same way are one group: the same kind before and the same
// kind after. For the comment, report.md and, through verdict.json, later readers.
export function groupFailures(failures: CaseFailure[]): GroupedFailures {
  const groups: { before: ReturnType<typeof shape>; after: ReturnType<typeof shape>; input: string; all: Example[] }[] = []
  for (const f of failures) {
    const example = { input: f.input, level: f.level, before: f.before ?? 'the test file runs', after: f.after ?? firstLine(f.error) }
    const before = f.before === undefined ? { kind: f.kind ?? '', message: [] } : shape(f.before)
    const after = f.after === undefined ? { kind: firstLine(f.error), message: [] } : shape(f.after)
    const group = groups.find(g => g.before.kind === before.kind && g.after.kind === after.kind
      && alike(g.before.message, g.input, before.message, f.input) && alike(g.after.message, g.input, after.message, f.input))
    if (group) group.all.push(example)
    else groups.push({ before, after, input: f.input, all: [example] })
  }
  const ordered = groups.map(({ all, after }): FailureGroup => {
    // Of inputs about as odd and as long, the one the tests list first.
    const rank = (e: Example) => [oddness(e.input), Number(e.level !== 'public'), Math.floor(e.input.length / 20)]
    const [first, ...rest] = all.map(e => ({ e, r: rank(e) })).sort((a, b) => a.r.map((n, i) => n - b.r[i]!).find(Boolean) ?? 0).map(x => x.e)
    // A second value tells more; a second wording of the same error does not.
    const same = (e: Example) => e.before === first!.before && e.after === first!.after
    const second = rest.find(e => e.input !== first!.input && oddness(e.input) <= oddness(first!.input) && same(e) === after.kind.startsWith('throws ')) ?? rest.find(e => e.input !== first!.input)
    return { results: all.length, public: all.filter(e => e.level === 'public').length, examples: second ? [first!, second] : [first!] }
  }).sort((a, b) => Number(b.public > 0) - Number(a.public > 0) || b.results - a.results)
  const others = ordered.splice(12)
  return { groups: ordered, otherGroups: others.length, otherResults: others.reduce((sum, g) => sum + g.results, 0) }
}
export function groupTable({ groups, otherGroups, otherResults }: GroupedFailures): string[] {
  const cells = (g: FailureGroup, key: 'input' | 'before' | 'after') => [...new Set(g.examples.map(e => code(e[key])))].join('<br>')
  return ['| Results | For example | Before | After | Through the public entry |', '| ---: | --- | --- | --- | ---: |',
    ...groups.map(g => `| ${g.results} | ${cells(g, 'input')} | ${cells(g, 'before')} | ${cells(g, 'after')} | ${g.public} |`),
    ...(otherGroups ? ['', `${count(otherGroups, 'smaller group')} hold${otherGroups === 1 ? 's' : ''} the other ${count(otherResults, 'result')}.`] : [])]
}
const cell = (text: unknown) => {
  const line = String(text ?? '').replaceAll('|', '\\|').replaceAll(/\r?\n/g, ' ')
  return line.includes('`') ? fenced(line) : line
}
// In place of the table of differing results, when there are none.
function noDifference(e: Evidence | null): string {
  if (!e?.fingerprint) return 'No tests ran for this verdict, so there are no results to compare or to run again.'
  return e.head ? 'No recorded result differs between the old and the new code.' : "The tests didn't run on the new code, so there are no results to compare."
}
const did = ({ status, why }: ChangedFile, ran: boolean) => {
  if (status === 'checked') return ran ? 'checked: the evidence below is about its changed lines' : 'source code to check, but no tests ran'
  return { 'no executable change': 'no executable change: only comments, white space or types', excluded: 'excluded by the settings', documentation: 'documentation',
    'not checkable': `not checkable${why ? `: ${why}` : ''}` }[status]
}
// Records of earlier versions have no such list.
const fileTable = (files: ChangedFile[] | undefined, ran: boolean) => files?.length
  ? ['', '## Changed files', '', '| File | What was done with it |', '| --- | --- |', ...files.map(f => `| ${cell(f.file)} | ${cell(did(f, ran))} |`)] : []
export function report(_ctx: Context, result: Verdict): string {
  const e = result.evidence, accepted = !!e?.fingerprint // only accepted tests get one
  const lines = [`# ${result.verdict}`, '', ...(result.reason ? [firstLine(result.reason), ''] : []),
    ...(result.origin ? [`Original: [${result.origin.repository} pull request ${result.origin.number}](${result.origin.url}) · account: ${result.origin.account} · commit: ${result.origin.commit}`, ''] : []),
    ...(result.failures.length ? [`## What differs: ${count(result.failures.length, 'result')}`, '', ...groupTable(groupFailures(result.failures)), ''] : []),
    '## What the change claims', '', result.claim ?? 'Claim not supplied.', '',
    ...(result.failures.length ? ['## Every differing result', '', '| Level | Input | Before | After |', '| --- | --- | --- | --- |']
      : [noDifference(e)])]
  // A public observation subsumes the same input via the direct route. Keep all
  // observations in verdict.json, but one row per input in the reading view.
  const seen = new Set<string>()
  for (const f of [...result.failures].sort((a, b) => Number(b.level === 'public') - Number(a.level === 'public'))) {
    if (seen.has(f.input)) continue
    seen.add(f.input)
    lines.push(`| ${f.level} | ${cell(f.input)} | ${cell(f.before?.startsWith('throws ') ? firstLine(f.before) : f.before ?? 'loaded and passed on base')} | ${cell(f.after?.startsWith('throws ') ? firstLine(f.after) : f.after ?? firstLine(f.error) + (f.kind === 'load' ? ` (${f.level === 'public' ? 'public entry' : 'direct test file'})` : ''))} |`)
  }
  const refused = refusals(e)
  if (refused.length) lines.push('', '## Refused by the restriction', '', "The code asked for this and didn't get it, whether or not it caught the error.", '', '| Run | Test | Asked for |', '| --- | --- | --- |',
    ...refused.slice(0, 20).map(r => `| ${cell(r.run)} | ${cell(r.test ?? `${r.file}, outside a test`)} | ${cell(refusedText(r))} |`), ...(refused.length > 20 ? ['', `${count(refused.length - 20, 'more refusal')}, not listed here.`] : []))
  if (accepted) lines.push('', '## Reproduce', '', '```sh', result.reproduce, '```')
  lines.push(...fileTable(result.files, accepted), '', '## Executed evidence', '')
  const base = e?.baseRuns?.[0]
  const whole = e?.head?.failures.filter(f => f.kind === 'hang' || f.kind === 'load').length ?? 0
  const levels = (['public', 'direct'] as const).map(level => `${level}: ${base?.names.filter(n => n.startsWith(level + ':')).length ?? 0} tests`)
  lines.push(`${levels.join('; ')}. Base: ${e?.baseRuns?.length ?? 0} runs${e?.baseRuns?.length ? (e.baseRuns.every(r => r.ok) ? ', passed' : ', failed') : ''}. Head: ${e?.head ? `${e.head.tests} tests, ${e.head.ok ? 'passed' : 'differed'}${whole ? ` (${whole} of them a whole test file that hung or didn't load)` : ''}` : 'not run'}.`,
    `Changed lines: ${e?.lines?.base ?? 0} on base, ${e?.lines?.head ?? 0} on head.${e?.missing.length ? ` Not executed: ${e.missing.map(l => `${l.side} ${l.file}:${l.line}`).join(', ')}.` : base ? ' Every required line reached on each completed passing side.' : ''}`,
    `Omitted levels: ${e?.omitted.join(', ') || 'none'}. A kept verdict covers these inputs, not every input.`)
  const faults: string[] = []
  for (const f of e?.faults ?? []) faults.push(`| ${f.fault.side} ${cell(f.fault.file)}:${f.fault.line} | ${cell(f.fault.original.length > 120 ? f.fault.original.slice(0, 117) + '…' : f.fault.original)} → ${cell(f.attempts.map(a => a.replacement || '(remove)').join(', '))} | ${f.status === 'miss' ? 'not noticed' : f.status} |`)
  const noFault = new Map(result.noFault.map(l => [`${l.side} ${l.file}:${l.line}`, l.noFault]))
  for (const [line, why] of noFault) faults.push(`| ${cell(line)} | no fault planted | ${cell(why)} |`)
  if (accepted || faults.length) lines.push('', '## Planted faults', '', '| Line | Original → planted | Result |', '| --- | --- | --- |', ...faults)
  lines.push('', 'Test names, executed lines and commands: verdict.json.', '')
  return lines.join('\n')
}
