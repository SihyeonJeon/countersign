import { createHash } from 'node:crypto'
import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { answeredEarlier, atomic, count, clip as oneLine, relativeText } from './log.ts'
import { page } from './report-page.ts'
import type { Origin } from './publication.ts'
import type { CaseFailure, ChangedFile } from './contracts.ts'
import { unchecked, uncheckedText } from './files.ts'
import { groupFailures, oddness } from './verdict.ts'
import type { Example, GroupedFailures } from './verdict.ts'
import { copiedLines } from './sonar.ts'

// The report is written once, as blocks; report.md and report.html are two views of it.
export type Inline = string | { code: string } | { text: string; href?: string } // without href: words that are a link elsewhere
export type Rich = Inline[]
export interface Change { input: string; before: string; after: string; note?: string }
// Results that differ in one way; each list holds one or two examples, equal ones once.
export interface ChangeRow { input: Rich[]; before: Rich[]; after: Rich[]; numbers: [name: string, value: string][] }
export type Block =
  | { kind: 'heading'; text: string }
  | { kind: 'paragraph'; text: Rich; quiet?: boolean }
  | { kind: 'entry'; title: Rich; blocks: Block[] }
  | { kind: 'changes'; rows: ChangeRow[] }
  | { kind: 'table'; head: string[]; rows: Rich[][]; inputs?: boolean } // inputs: the second column holds code
  | { kind: 'command'; text: string }
  | { kind: 'fold'; summary: string; blocks: Block[] }
export interface Page { title: string; note: string; blocks: Block[] }
export interface ReportOptions { root: string; run: string; state?: string; shift?: string; publishedList?: string }

// ---- the records, as the crew writes them ----
interface Event { time: string; at: number; pr: string; role: string; step: string; attempt: number; event: string; message: string; data: Record<string, any> }
interface Outcome { action: string; verdict: string; reason?: string; missing?: string; original?: Origin | null; commits?: string[]; gate?: { status: string; commit: string; url: string; issues: number } | null; mergeCommit?: string | null; durationMs?: number; tokens?: { input: number; cached: number; output: number }; finishedAt?: string | null }
interface Evidence { ok: boolean; reason?: string; present?: string[]; omitted?: string[]; base?: { tests: number }; head?: { tests: number }; coverage?: { executed: boolean }[]; faults?: { result: string }[] }
interface PublicVerdict { verdict: string; reason?: string; pr: string; head?: string; failures: CaseFailure[]; failuresNotListed?: number; grouped?: GroupedFailures; evidence?: Evidence | null; reproduce?: string; claim?: string; origin?: Origin; files?: ChangedFile[] }
interface Call { role: string; attempt: number; retry: number; wallMs?: number; peakRssKb?: number; inputTokens?: number | null; cachedTokens?: number | null; outputTokens?: number | null; model?: string | null; status?: string; error?: any }
interface QueueEntry { target: number; number: number; verdict?: string; action?: string; parked?: { reason: string }; deferred?: number }
interface Queue { config: { targets: { target: string }[] }; targets: { standIn?: boolean; pullRequests?: { repository: string } }[]; queue: QueueEntry[]; active?: { target: number; number: number } }
type Kind = 'public' | 'direct' | 'cannot tell' | 'merged' | 'kept' | 'out of scope' | 'working' | 'not reached'
interface Pull {
  key: string; repository: string; number: number; folder: string; kind: Kind
  verdict?: PublicVerdict; outcome?: Outcome; clerk?: { message?: string }; mergeCheck?: { ok: boolean; tests: number }
  calls: Call[]; origin?: Origin; queued?: QueueEntry; last?: Event; waiting: boolean
  standIn: boolean // of the practice repository: its pages don't exist, and it has no originals
  added?: { change: number; tests: number } // new lines in the commit SonarQube read, when duplicated lines failed it
}
interface Night { run: string; pulls: Pull[]; events: Event[]; hasLog: boolean; ended: boolean; missing: string[]; several: boolean }

const minute = 60000
const digest = (text: string) => createHash('sha256').update(text).digest('hex')
const short = (sha: string) => sha.slice(0, 7)
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const date = (at: number) => { const d = new Date(at); return `${d.getUTCDate()} ${months[d.getUTCMonth()]}` }
const day = (at: number) => `${date(at)} ${new Date(at).getUTCFullYear()}`
const clock = (at: number, seconds = false) => new Date(at).toISOString().slice(11, seconds ? 19 : 16)
export function duration(ms: number): string {
  if (ms < 950) return `${Math.max(0, Math.round(ms / 100) / 10)} s`
  const s = Math.round(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60)
  return h ? `${h} h${m ? ` ${m} min` : ''}` : m ? `${m} min${s % 60 ? ` ${s % 60} s` : ''}` : `${s} s`
}
const number = (n: number) => n.toLocaleString('en-US')
const sentence = (text: string, max = 400) => { const line = oneLine(text, max); return (/^[a-z]+(?:['’]s)?(?=[\s:,]|$)/.test(line) ? line.charAt(0).toUpperCase() + line.slice(1) : line) + (/[.!?…]$/.test(line) ? '' : '.') }
// The crew names a line `base file:3`; a reader knows the old code and the new code.
const sides = (text: string) => text.replace(/\b(base|head) (\S+:\d+)/g, (_, side, place) => `${place} in the ${side === 'base' ? 'old' : 'new'} code`)
const during: Record<string, string> = { clerk: 'reading the pull request', claim: 'summarising the claim', pinner: 'writing tests', tests: 'checking the test files', base: 'running the tests on the old code',
  'base-faults': 'planting faults in the old code', head: 'running the tests on the new code', 'head-faults': 'planting faults in the new code', verdict: 'recording the verdict', publish: 'pushing the tests',
  gate: "reading SonarQube's gate", 'sonar-repair': 'repairing the tests for SonarQube', 'merge-check': 'testing the merged result', merge: 'merging', comment: 'commenting', label: 'labelling', outcome: 'recording the outcome',
  waiting: 'choosing the next pull request', starting: 'starting', startup: 'starting' }
const doing = (step: string) => during[step] ?? step

// Text with `code` in it, as the agents write it.
const prose = (text: string): Rich => text.split(/(`[^`]+`)/).filter(Boolean).map(part => /^`[^`]+`$/.test(part) ? { code: part.slice(1, -1) } : part)
const link = (text: string, href: string | undefined): Inline => href && /^https?:\/\//i.test(href) ? { text, href } : text

// ---- reading ----
async function load(options: ReportOptions): Promise<Night & { list?: Set<string> }> {
  const { run } = options
  if (!/^[\w.-]+$/.test(run) || ['.', '..'].includes(run)) throw new Error('invalid run name')
  const root = path.resolve(options.root), state = path.resolve(root, options.state ?? '.countersign'), folder = path.join(root, 'runs', run)
  if (!await stat(folder).then(s => s.isDirectory(), () => false)) throw new Error(`there is no folder runs/${run}`)
  const missing: string[] = []
  const clean = (text: string) => relativeText(text, { root, state, artifacts: folder })
  const read = async (file: string) => { try { return clean(await readFile(file, 'utf8')) } catch (error) { if (['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException).code!)) return undefined; throw error } }
  const json = async <T>(file: string): Promise<T | undefined> => {
    const text = await read(file)
    if (text === undefined) return undefined
    try { return JSON.parse(text) } catch { missing.push(`${clean(file).replace(/^\.\//, '')} can't be read.`); return undefined }
  }
  const names = (dir: string) => readdir(dir).catch(() => [] as string[])

  const events: Event[] = [], log = await read(path.join(folder, 'events.jsonl')), lines = log?.split('\n') ?? []
  let broken = 0
  for (const [i, line] of lines.entries()) {
    if (!line) continue
    try { const e = JSON.parse(line); events.push({ ...e, at: Date.parse(e.time), data: e.data ?? {} }) } catch { if (i < lines.length - 1) broken++ } // the last line may still be being written
  }
  if (log === undefined) missing.push("events.jsonl is missing, so times, stops, waits and repairs aren't known.")
  if (broken) missing.push(`${count(broken, 'line')} of events.jsonl can't be read.`)
  // `reproduce` writes into the same log, possibly days later. That is not part of the night.
  const night = events.filter(e => Number.isFinite(e.at) && (e.step !== 'reproduce' || e.event === 'crash' && e.role === 'crew'))

  // The queue is saved under a name made from the shift file and the run.
  const shifts = options.shift ? [path.resolve(root, options.shift.endsWith('.json') ? options.shift : `shifts/${options.shift}.json`)]
    : (await names(path.join(root, 'shifts'))).filter(n => n.endsWith('.json')).map(n => path.join(root, 'shifts', n))
  let queue: Queue | undefined
  for (const file of shifts) queue ??= await json<Queue>(path.join(state, 'shifts', digest(`${file}:${run}`).slice(0, 24) + '.json'))
  if (!queue) missing.push('The saved queue of this run is missing, so pull requests that were never started may be missing here.')

  const found = new Map<string, QueueEntry | undefined>()
  for (const q of queue?.queue ?? []) { const repository = queue!.targets[q.target]?.pullRequests?.repository; if (repository) found.set(`${repository}#${q.number}`, q) }
  for (const e of night) if (/^[\w.-]+\/[\w.-]+#\d+$/.test(e.pr ?? '') && !found.has(e.pr) && !e.message.startsWith(answeredEarlier)) found.set(e.pr, undefined)
  const folderOf = (key: string) => key.replaceAll('/', '-').replace('#', '-')
  for (const name of await names(folder)) {
    if ([...found.keys()].some(key => folderOf(key) === name)) continue
    const verdict = await json<PublicVerdict>(path.join(folder, name, 'verdict.json'))
    if (verdict?.pr) found.set(verdict.pr, undefined)
  }

  // Which intake file belongs to a repository: the queue knows, else the target files do.
  const target = new Map<string, string>(), standIns = new Set<string>()
  const noteStandIn = (t: Queue['targets'][0] | undefined) => { if (t?.standIn && t.pullRequests) standIns.add(t.pullRequests.repository) }
  for (const [i, t] of (queue?.targets ?? []).entries()) if (t.pullRequests) target.set(t.pullRequests.repository, path.basename(queue!.config.targets[i]!.target, '.json'))
  queue?.targets.forEach(noteStandIn)
  for (const name of await names(path.join(root, 'targets'))) if (name.endsWith('.json')) {
    const described = await json<Queue['targets'][0]>(path.join(root, 'targets', name)), repository = described?.pullRequests?.repository
    noteStandIn(described)
    if (repository && !target.has(repository)) target.set(repository, name.slice(0, -5))
  }
  const intake = new Map<string, Record<string, Origin> | undefined>()
  for (const name of new Set(target.values())) intake.set(name, await json(path.join(root, 'intake', `${name}.json`)))

  // How many of the new lines are the change's and how many our tests'. Not known when a record is cut.
  const addedLines = async (dir: string): Promise<Pull['added']> => {
    const patch = await read(path.join(dir, 'diff.patch')), replay = await json<{ tests?: Record<string, string> }>(path.join(dir, 'replay.json')), files = Object.keys(replay?.tests ?? {})
    if (patch === undefined || patch.includes('\n[full diff: ') || !files.length || files.some(file => path.isAbsolute(file) || file.split('/').includes('..'))) return undefined
    let change = 0, tests = 0, inHunk = false
    for (const line of patch.split('\n')) {
      if (line.startsWith('diff --git')) inHunk = false
      else if (line.startsWith('@@ ')) inHunk = true
      else if (inHunk && line.startsWith('+')) change++
    }
    for (const file of files) {
      const text = await read(path.join(dir, file))
      if (text === undefined) return undefined
      tests += text.split('\n').length - (text.endsWith('\n') ? 1 : 0)
    }
    return { change, tests }
  }

  const lastEnd = night.findLastIndex(e => e.role === 'crew' && e.message.startsWith('end of the shift'))
  const ended = lastEnd >= 0 && !night.slice(lastEnd + 1).some(e => ['start', 'resume', 'crash', 'retry'].includes(e.event))
  const pulls: Pull[] = []
  for (const [key, queued] of found) {
    const name = folderOf(key), dir = path.join(folder, name), [repository, digits] = key.split('#') as [string, string]
    const own = night.filter(e => e.pr === key), last = own.findLast(e => e.role !== 'command')
    const [verdict, outcome, clerk, mergeCheck] = [await json<PublicVerdict>(path.join(dir, 'verdict.json')), await json<Outcome>(path.join(dir, 'outcome.json')), await json<Pull['clerk']>(path.join(dir, 'clerk.json')), await json<Pull['mergeCheck']>(path.join(dir, 'merge-check.json'))]
    const calls: Call[] = []
    for (const file of (await names(path.join(dir, 'calls'))).filter(n => n.endsWith('.json')).sort()) { const call = await json<Call>(path.join(dir, 'calls', file)); if (call) calls.push(call) }
    const targetName = target.get(repository), origins = targetName ? intake.get(targetName) : undefined
    const p: Pull = { key, repository, number: Number(digits), folder: name, kind: 'not reached', verdict, outcome, clerk, mergeCheck, calls, queued, last, waiting: false, standIn: standIns.has(repository),
      origin: verdict?.origin ?? outcome?.original ?? origins?.[digits] }
    p.waiting = outcome ? outcome.action.startsWith('kept, waiting') : !!queued?.parked
    const said = verdict?.verdict ?? outcome?.verdict ?? queued?.verdict, inHand = !ended && !queued?.verdict && !outcome && !!last && last.event !== 'verdict'
    if (outcome?.reason?.includes(copiedLines)) p.added = await addedLines(dir)
    if (said === 'changed') p.kind = !verdict || verdict.failures.some(f => f.level === 'public') || verdict.grouped?.groups.some(g => g.public) ? 'public' : 'direct'
    else if (said === 'cannot tell' || said === 'out of scope') p.kind = said
    else if (said === 'kept' && outcome?.action === 'not finished') p.kind = 'working'
    else if (said === 'kept') p.kind = outcome?.action === 'merged' || !outcome && queued?.action === 'merged' ? 'merged' : inHand && !p.waiting ? 'working' : 'kept'
    else if (own.length) p.kind = 'working'
    pulls.push(p)
    if (said && !verdict) missing.push(`${name}/verdict.json is missing.`)
    if (said && !outcome && !inHand) missing.push(`${name}/outcome.json is missing.`)
    if (!p.origin && !p.standIn) missing.push(targetName && !origins ? `${key}: intake/${targetName}.json is missing, so the original and its author aren't named.` : `${key}: ${targetName ? `intake/${targetName}.json` : 'no intake file'} names ${targetName ? 'no' : 'an'} original for it.`)
  }
  const result: Night & { list?: Set<string> } = { run, pulls, events: night, hasLog: log !== undefined, ended, missing, several: new Set(pulls.map(p => p.repository)).size > 1 }
  if (options.publishedList) result.list = publishedList(clean(await readFile(path.resolve(root, options.publishedList), 'utf8')))
  return result
}

// Authors publish their lists in their own way: any text or JSON that has links to pull
// requests, OWNER/REPO#NUMBER, or objects with `repository` and `number`.
export function publishedList(text: string): Set<string> {
  const found = new Set<string>(), add = (repository: string, n: string | number) => found.add(`${repository}#${n}`.toLowerCase())
  for (const m of text.matchAll(/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/(\d+)/gi)) add(m[1]!, m[2]!)
  for (const m of text.matchAll(/(?<![\w./-])([\w.-]+\/[\w.-]+)#(\d+)/g)) add(m[1]!, m[2]!)
  const walk = (value: any) => {
    if (!value || typeof value !== 'object') return
    if (typeof value.repository === 'string' && /^\d+$/.test(String(value.number))) add(value.repository, value.number)
    Object.values(value).forEach(walk)
  }
  try { walk(JSON.parse(text)) } catch {}
  if (!found.size && !['', '[]', '{}'].includes(text.replaceAll(/\s+/g, ''))) throw new Error('the published list names no pull request: it needs links to pull requests, OWNER/REPO#NUMBER, or objects with repository and number')
  return found
}

// ---- what to show of a difference ----
const firstLine = (text: string) => text.split(/\r?\n/)[0]!
export function change(x: Pick<Example, 'input' | 'before' | 'after'>): Change {
  const input = x.input.length > 200 ? x.input.slice(0, 199) + '…' : x.input
  const value = (text: string) => text.startsWith('throws ') ? firstLine(text) : text
  let before = value(x.before), after = value(x.after)
  const same = before === after, max = 160
  if (!same && Math.max(before.length, after.length) > max) {
    let i = 0; while (before[i] === after[i]) i++ // the difference must stay visible
    if (i > 100) { before = '…' + before.slice(i - 30); after = '…' + after.slice(i - 30) }
  }
  const cut = (text: string) => text.length > max ? text.slice(0, max - 1) + '…' : text
  return { input, before: cut(before), after: cut(after), ...(same ? { note: before.endsWith('…') ? 'the record is cut before the difference' : "prints the same, but isn't equal" } : {}) }
}
const total = (v: PublicVerdict) => v.failures.length + (v.failuresNotListed ?? 0)
// Older records have no groups; theirs count only the results the record lists.
const grouped = (v: PublicVerdict): GroupedFailures => v.grouped ?? groupFailures(v.failures)
// The plainest input of the largest group; of the largest one users can see, if there is one.
function finding(p: Pull): { example: Example; results: number } | undefined {
  if (!p.verdict) return undefined
  const { groups } = grouped(p.verdict), direct = groups[0]
  if (p.kind === 'direct') return direct && { example: direct.examples[0]!, results: direct.results }
  for (const g of [...groups].sort((a, b) => b.public - a.public)) {
    const example = g.examples.find(x => x.level === 'public')
    if (example) return { example, results: g.results }
  }
  const seen = groupFailures(p.verdict.failures.filter(f => f.level === 'public')).groups[0]
  return seen && { example: seen.examples[0]!, results: seen.results }
}
const ordinary = (p: Pull) => !!p.verdict && grouped(p.verdict).groups.some(g => g.examples.some(x => x.level === 'public' && !oddness(x.input)))
// Ordinary inputs first, then the ones with more results.
function clearFirst(pulls: Pull[]): Pull[] {
  const rank = (p: Pull) => { const found = finding(p); return [found ? 0 : 1, Number(!ordinary(p)), found ? oddness(found.example.input) : 0, -(found?.results ?? 0)] }
  return pulls.map(p => ({ p, r: rank(p) })).sort((a, b) => a.r.map((n, i) => n - b.r[i]!).find(Boolean) ?? 0).map(x => x.p)
}
function changeRows(v: PublicVerdict, max: number, share: boolean): ChangeRow[] {
  return grouped(v).groups.slice(0, max).map(g => {
    const examples = g.examples.map(change), once = (texts: string[]): Rich[] => [...new Set(texts)].map(code => [{ code }])
    const after = once(examples.map(x => x.after)), note = examples.find(x => x.note)?.note
    return { input: once(examples.map(x => x.input)), before: once(examples.map(x => x.before)), after: note ? [...after, [`(${note})`]] : after,
      numbers: [['Results', String(g.results)], ...(share ? [['Through the public entry', String(g.public)] as [string, string]] : [])] }
  })
}
function told(x: Example): Rich {
  const c = change(x)
  if (x.before === 'the test file runs') return ['the test file ', { code: c.input }, ' ran before; with the change: ', { code: c.after }]
  const say = (value: string, gives: string, throws: string): Rich => value.startsWith('throws ') ? [` ${throws} `, { code: value.slice(7) }] : [` ${gives} `, { code: value }]
  return [{ code: c.input }, ...say(c.before, 'gave', 'threw'), ' before and', ...say(c.after, 'gives', 'throws'), ' with the change', ...(c.note ? [` (${c.note})`] : [])]
}

// ---- what SonarQube counted, in words ----
const grade = (value: string) => 'ABCDE'[Number(value) - 1] ?? value
const conditionWords: Record<string, (is: string, limit: string) => string> = {
  [copiedLines]: (is, limit) => `SonarQube counted ${is} % of the new lines as duplicated; the limit is ${limit} %`,
  new_coverage: (is, limit) => `SonarQube counted ${is} % of the new lines as covered by tests; the minimum is ${limit} %`,
  new_violations: (is, limit) => `SonarQube counted ${count(Number(is), 'new issue')}; the limit is ${limit}`,
  new_security_hotspots_reviewed: (is, limit) => `${is} % of the new security hotspots are reviewed; the minimum is ${limit} %`,
  new_reliability_rating: (is, limit) => `SonarQube rated the reliability of the new code ${grade(is)}; it has to be ${grade(limit)}`,
  new_security_rating: (is, limit) => `SonarQube rated the security of the new code ${grade(is)}; it has to be ${grade(limit)}`,
  new_maintainability_rating: (is, limit) => `SonarQube rated the maintainability of the new code ${grade(is)}; it has to be ${grade(limit)}`
}
const conditions = (reason: string) => [...reason.matchAll(/\b(\w+) is ([\w.]+), limit ([\w.]+)/g)].map(m => ({ name: m[1]!, is: m[2]!, limit: m[3]!.replace(/\.$/, '') }))
const conditionText = (reason: string): Rich => conditions(reason).flatMap(({ name, is, limit }, i) => [`${i ? ' ' : ''}${conditionWords[name]?.(is, limit) ?? `SonarQube measured ${is}; the limit is ${limit}`} (condition `, { code: name }, ').'])
// Only for the first records, which blame the change without naming a line; later ones say whose lines they are.
// The gate counts new lines. When far more of them are duplicated than the change adds, they are our tests'.
function ourCopies(reason: string, p: Pull): string | undefined {
  if (!/ for the change itself: (?!.*\S:[\d?]+ )/s.test(reason)) return undefined
  const share = Number(conditions(reason).find(c => c.name === copiedLines)?.is), { change, tests } = p.added ?? { change: 0, tests: 0 }
  const lines = Math.round(share * (change + tests) / 100)
  if (!(lines > change)) return undefined
  return `The commit has ${count(change, 'new line')} from the change and ${number(tests)} from the crew's own tests, so the duplicated lines are in the tests: of about ${number(lines)}, at most ${change} can be the change's.`
}
const objects = 'SonarQube objects to the tests that Countersign added'
const ownTests = (reason: string, p: Pull) => reason.includes(objects) || ourCopies(reason, p) !== undefined
// Why SonarQube's gate kept a pull request from being merged: the number first, then whose lines.
function gateReason(reason: string, p: Pull): Rich {
  const words = conditionText(reason)
  if (!words.length || reason.includes(objects)) return [sentence(reason, 700)]
  const whose = reason.includes('for the change itself (') ? `This is about the change itself: ${reason.slice(reason.indexOf('): ') + 3)}` : reason.includes('). ') ? reason.slice(reason.indexOf('). ') + 3) : ''
  const text = ourCopies(reason, p) ?? (whose && sentence(whose))
  return [...words, ...(text ? [` ${text}`] : [])]
}

// ---- times: with the day when the shift crossed midnight ----
interface Times { when: (at: number) => string; span: (from: number, to?: number) => string }
function times(first: number, last: number): Times {
  const crossed = day(first) !== day(last), when = (at: number) => clock(at, true) + (crossed ? ` on ${date(at)}` : '')
  return { when, span: (from, to) => to === undefined || to - from < 1000 ? when(from) : `${day(from) === day(to) ? clock(from, true) : when(from)} to ${when(to)}, ${duration(to - from)}` }
}

// ---- what went wrong ----
// own: what the crew's own tests got wrong
export interface Incident { at: number; end?: number; cost: number; title: Rich; text: Rich[]; stop?: { wentOn: boolean }; own?: boolean }
function incidents(night: Night, name: (key: string) => Rich, { when }: Times): Incident[] {
  const { events, pulls } = night, found: Incident[] = []
  const about = (e: Event, text: string): Rich => /#\d+$/.test(e.pr) ? [...name(e.pr), `: ${text}`] : [text.charAt(0).toUpperCase() + text.slice(1)]
  const signal = (e: Event) => /^(SIG\w+); ending children/.exec(e.message)?.[1]
  const vanished = (e: Event) => e.event === 'crash' && e.role === 'crew'
  const back = (e: Event) => e.role !== 'command' && ['resume', 'start', 'skipped', 'retry'].includes(e.event)

  // Stops. A crash is logged by the next crew, so the last record before it is the last sign of life.
  for (const [i, e] of events.entries()) {
    const by = signal(e), previous = events.slice(0, i).findLast(x => signal(x) || back(x) || vanished(x))
    if (!by && !vanished(e)) continue
    if (vanished(e) && previous && signal(previous)) continue // told as that stop
    const from = by ? e : events[i - 1] ?? e, crashed = /disappeared during ([\w-]+)/.exec(e.message)?.[1]
    const start = events.slice(i + 1).findIndex(x => back(x) || by && vanished(x)), returned = by ? events[i + 1 + start] : e
    const rest = events.slice(i + 1), next = rest.find(x => x.event === 'start' && x.role !== 'command'), another = rest.findIndex(x => vanished(x) || signal(x))
    const wentOn = !!next && (another < 0 || rest.indexOf(next) < another), end = by ? start < 0 ? undefined : returned!.at : wentOn ? e.at : undefined
    const cutOff = events.slice(i, i + 40).some(x => x.role === 'Tirion' && x.event === 'crash' && x.at - e.at < 5000 || x.data.interrupted)
    const text: Rich[] = [[by ? `It was told to stop (${by}) at ${when(e.at)}.` : `The last record before it is from ${when(from.at)}; the next crew started at ${when(e.at)}.`,
      ...(wentOn ? [' It went on with ', ...name(next!.pr), `: ${doing(next!.step)}${next!.attempt && next!.step === 'pinner' ? `, attempt ${next!.attempt}` : ''}.`] : [end ? ' It came back, and stopped again before the next step.' : " It hasn't gone on since."]),
      ...(cutOff ? [" A Tirion call was cut off, and its tokens aren't in the records."] : [])]]
    found.push({ at: from.at, end, cost: (end ?? from.at) - from.at, title: about(e, `the crew was stopped${by ? '' : ' without warning'} while ${doing(crashed ?? e.step)}`), text, stop: { wentOn } })
  }

  // Waits for a service: one entry for each unbroken row of them.
  let row: { incident: Incident; pr: string; reason: string; times: number; next: number } | undefined
  for (const [i, e] of events.entries()) {
    const wait = e.role === 'crew' && e.event === 'retry' && /^waiting ([\d.]+ \w+)(?: to read the list of pull requests)?: (.*)$/s.exec(e.message)
    if (!wait) { if (row && e.role === 'crew' && e.event !== 'skipped') row = undefined; continue }
    const next = events[i + 1], broken = !next || vanished(next) || signal(next), ms = broken ? 0 : next.at - e.at
    if (row && row.pr === e.pr && row.reason === wait[2]) { row.times++; row.incident.cost += ms; row.incident.end = e.at + ms }
    else {
      row = { incident: { at: e.at, end: e.at + ms, cost: ms, title: [], text: [] }, pr: e.pr, reason: wait[2]!, times: 1, next: i }
      found.push(row.incident)
    }
    row.incident.title = about(e, `waited ${row.incident.cost ? duration(row.incident.cost) : wait[1]} for a service that didn't answer`)
    row.incident.text = [[sentence(row.reason), ` The crew tried again ${row.times === 1 ? 'once' : `${row.times} times`}.${broken ? " The last wait was cut short by a stop and isn't in the total." : ''}`]]
  }

  // What our own tests got wrong: sent back by the Referee, refused by SonarQube.
  const within = (from: number, to: number) => found.filter(x => x.at >= from && x.at <= to).reduce((sum, x) => sum + x.cost, 0)
  for (const p of pulls) {
    const own = events.filter(e => e.pr === p.key), repairs = own.filter(e => e.role === 'Referee' && e.event === 'retry')
    if (repairs.length) {
      const from = repairs[0]!.at, end = own.find(e => e.at >= repairs.at(-1)!.at && e.event === 'verdict')
      found.push({ own: true, at: from, end: end?.at, cost: end ? Math.max(0, end.at - from - within(from, end.at)) : 0, title: about(repairs[0]!, `the crew's tests were sent back ${repairs.length === 1 ? 'once' : repairs.length === 2 ? 'twice' : `${repairs.length} times`}`),
        text: [...repairs.map(e => [`${repairs.length === 1 ? 'After' : `At ${when(e.at)}, after`} ${doing(e.step)}: ${sentence(sides(e.message.replace(/^[\w-]+ done: /, '')), 240)}`]),
          [!end ? 'No verdict is recorded after that yet.' : end.data.verdict === 'cannot tell' ? "They still weren't good enough after the last attempt, so the crew couldn't tell." : `The next tests were good enough for a verdict${end.data.verdict ? `: ${end.data.verdict}` : ''}.`]] })
    }
    const finish = p.kind === 'merged' ? ' The pull request was merged.' : p.kind === 'kept' && !p.waiting ? " The pull request wasn't merged." : ''
    let told = 0 // a crew that was stopped says the start of a repair again
    for (const e of own.filter(e => e.step === 'sonar-repair' && e.event === 'start' && Array.isArray(e.data.findings))) {
      if (e.at < told) continue
      const end = own.find(x => x.at >= e.at && x.event === 'done' && (x.message === 'repaired tests accepted' || x.message.includes('The repair of these tests failed: ')))
      told = end?.at ?? Infinity
      found.push({ own: true, at: e.at, end: end?.at, cost: end ? Math.max(0, end.at - e.at - within(e.at, end.at)) : 0, title: about(e, "SonarQube refused the crew's own tests"),
        text: [[sentence(e.data.findings.join('; '), 300)], [!end ? "The repair isn't finished in the records." : (end.message === 'repaired tests accepted' ? 'The tests were repaired and gave the same results on the old and the new code.' : `The repair failed: ${sentence(end.message.slice(end.message.indexOf('failed: ') + 8))}`) + finish]] })
    }
    const refused = own.find(e => e.message.startsWith('not merging: ') && ownTests(e.message, p))
    if (refused) {
      const from = own.findLast(e => e.at <= refused.at && e.step === 'gate' && e.event === 'start') ?? refused
      found.push({ own: true, at: from.at, end: refused.at, cost: Math.max(0, refused.at - from.at - within(from.at, refused.at)), title: about(refused, "SonarQube refused the crew's own tests"),
        text: [gateReason(refused.message.slice('not merging: '.length), p), [`Nothing was repaired after that.${finish}`]] })
    }
    const parked = own.find(e => e.role === 'crew' && e.message.includes('; it stays waiting'))
    if (parked) {
      const began = own.find(e => e.step === 'gate' && e.event === 'start') ?? parked, result = own.find(e => e.at > parked.at && /^gate \w+ on /.test(e.message))
      found.push({ at: began.at, end: result?.at, cost: 0, title: about(parked, result ? `SonarQube's result came after ${duration(result.at - began.at)}` : "SonarQube's result hasn't come"), text: [[sentence(parked.message.split('; it stays waiting')[0]!), ' The crew went on with other pull requests in the meantime.']] })
    }
  }

  // Everything else that went wrong, in the crew's own words.
  let disk: Incident | undefined, project: Incident | undefined, publishing: Incident | undefined
  for (const [i, e] of events.entries()) {
    const m = e.message
    if ((e.role === 'claim' || e.role === 'pinner') && e.data.status && e.data.status !== 'succeeded') {
      const after = events.slice(i + 1).find(x => x.role === 'crew')
      if (after?.pr === e.pr && /^(?:waiting|put at the end|set aside|an error)/.test(after.message)) continue // told there
      const call = pulls.find(p => p.key === e.pr)?.calls.find(c => c.role === e.role && c.attempt === e.attempt && c.retry === e.data.retry)
      const why = call?.error?.message ?? call?.error ?? events.slice(i + 1, i + 6).find(x => x.pr === e.pr && /failed: /.test(x.message))?.message
      found.push({ at: e.at - (e.data.wallMs ?? 0), end: e.at, cost: e.data.wallMs ?? 0, title: about(e, `a Tirion call for ${doing(e.role)} failed after ${duration(e.data.wallMs ?? 0)}`), text: [[why ? sentence(String(why)) : "The records don't say why."]] })
    } else if (e.role === 'crew' && m.startsWith('only ') && m.includes('disk free')) found.push(disk = { at: e.at, cost: 0, title: ['No new pull request for lack of disk space'], text: [[sentence(m)]] })
    else if (disk && e.role === 'crew' && /MB of disk free again/.test(m)) { disk.end = e.at; disk.cost = e.at - disk.at; disk.text.push([sentence(m)]); disk = undefined }
    else if (e.role === 'crew' && /^SonarQube has (?:no|not opened) project/.test(m)) {
      if (!project) found.push(project = { at: e.at, cost: 0, title: ['SonarQube had no readable project'], text: [] })
      project.text = [[sentence(m)]]
    } else if (project && e.role === 'crew' && /^SonarQube has project/.test(m)) { project.end = e.at; project.text.push([sentence(m)]); project = undefined }
    else if (e.role === 'crew' && /^can(?:'t|not) publish the log/.test(m)) found.push(publishing = { at: e.at, cost: 0, title: ["The log couldn't be published"], text: [[sentence(m)]] })
    else if (publishing && m.startsWith('published ')) { publishing.end = e.at; publishing.text.push(['Publishing worked again later.']); publishing = undefined }
    else if (m.startsWith('publishing stopped')) found.push({ at: e.at, cost: 0, title: ['Publishing the log was stopped for the rest of the shift'], text: [[sentence(m)]] })
    else if (/^(?:an error in the crew|could(?:n't| not) finish|put at the end of the queue|set aside(?: without a verdict)?, to be tried again later|can(?:'t|not) read intake|can't write the morning report|no \w+ on GitHub)/.test(m)) {
      const [what, ...why] = m.split(': ')
      found.push({ at: e.at, cost: 0, title: about(e, what!), text: why.length ? [[sentence(why.join(': '))]] : [] })
    } else if (e.role === 'crew' && e.event === 'retry' && !/^waiting [\d.]+ \w+/.test(m)) found.push({ at: e.at, cost: 0, title: about(e, 'something went wrong'), text: [[sentence(m)]] })
  }
  return found.sort((a, b) => a.at - b.at)
}

// ---- the report ----
export function compose(night: Night & { list?: Set<string> }): Page {
  const { pulls, events } = night, of = (kind: Kind) => pulls.filter(p => p.kind === kind), blocks: Block[] = []
  const heading = (text: string) => blocks.push({ kind: 'heading', text }), say = (...text: Rich) => blocks.push({ kind: 'paragraph', text })
  const page = (p: Pull) => `https://github.com/${p.repository}/pull/${p.number}`
  // A page of the repository or of its SonarQube; a stand-in has none, so only the words stay.
  const online = (p: Pull, text: string, href: string | undefined): Inline => p.standIn ? { text } : link(text, href)
  const ours = (p: Pull): Inline => online(p, `${night.several ? p.repository.split('/')[1] : ''}#${p.number}`, page(p))
  const name = (key: string): Rich => { const p = pulls.find(p => p.key === key); return [p ? ours(p) : key] }
  const title = (p: Pull) => oneLine(p.origin?.title ?? p.clerk?.message?.split('\n')[0] ?? '', 140)
  const heads = (p: Pull, what: string): Rich => [ours(p), `${title(p) ? ` ${title(p)}` : ''}: ${what}`]
  const account = (o: Origin): Inline => { try { return link(o.account, `${new URL(o.url).origin}/${encodeURIComponent(o.account)}`) } catch { return o.account } }
  const original = (p: Pull): Rich => {
    if (p.origin) return [link(`${p.origin.repository}#${p.origin.number}`, p.origin.url), ' by ', account(p.origin)]
    return [p.standIn ? 'none' : 'original not recorded']
  }
  // Nobody misses the originals of a stand-in: no line, no brackets, and no column of nothing else.
  const noOriginal = (p: Pull) => p.standIn && !p.origin, originals = !pulls.every(noOriginal)
  const uncovered = (p: Pull): Block[] => {
    const open = unchecked(p.verdict?.files), also = uncheckedText(open)
    return open.length && p.verdict!.reason !== also ? [{ kind: 'paragraph', text: [sentence(`besides, ${also}`)] }] : []
  }
  const credit = (p: Pull): Block[] => [...(noOriginal(p) ? [] : [{ kind: 'paragraph' as const, quiet: true, text: p.origin ? ['Original: ', ...original(p)] : ["The original and its author aren't recorded."] }]), ...uncovered(p)]
  const inBrackets = (p: Pull): Rich => noOriginal(p) ? [] : [' (', ...original(p), ')']
  const originalCell = (p: Pull): Rich[] => originals ? [original(p)] : [], originalHead = originals ? ['Original'] : []
  const record = (p: Pull, file: string): Inline => ({ text: file, href: `${p.folder}/${file}` })
  const tests = (p: Pull) => p.verdict?.evidence?.base?.tests ?? p.verdict?.evidence?.head?.tests
  const differ = (p: Pull) => {
    const v = p.verdict
    if (!v) return 'results differ'
    if (v.failures.some(f => f.kind === 'load')) return 'the tests no longer load'
    const n = total(v), all = v.evidence?.head?.tests ?? 0
    return `${all >= n ? `${n} of ${count(all, 'result')}` : count(n, 'result')} ${n === 1 ? 'differs' : 'differ'}`
  }
  const same = (p: Pull) => {
    const e = p.verdict?.evidence, lines = e?.coverage ?? [], faults = e?.faults ?? [], n = tests(p), left = faults.filter(f => f.result.startsWith('left out')).length
    if (!e || n === undefined) return "The measurements aren't recorded."
    return `${count(n, 'test')} gave the same results before and after. ${lines.filter(l => l.executed).length} of ${count(lines.length, 'changed line')} ran, and ${faults.filter(f => f.result === 'noticed').length} of ${count(faults.length, 'planted fault')} ${faults.length === 1 ? 'was' : 'were'} noticed${left ? `; ${left} left out, because the code then only throws or hangs` : ''}.${e.omitted?.length ? ` There was no test ${e.omitted.map(l => l === 'public' ? 'through the public entry' : 'that calls the changed code directly').join(' and none ')}.` : ''}`
  }
  const first = events[0], last = events.at(-1), { when, span } = times(first?.at ?? 0, last?.at ?? 0)
  const wrong = incidents(night, name, { when, span }), stops = wrong.filter(x => x.stop)
  const seen = clearFirst(of('public')), direct = of('direct'), unclear = of('cannot tell'), merged = of('merged'), kept = of('kept'), scope = of('out of scope'), working = of('working'), unreached = of('not reached')

  // 1. The night in a paragraph
  heading('The night in a paragraph')
  const standIns = [...new Set(pulls.filter(noOriginal).map(p => p.repository))].join(' and ')
  if (standIns) say(`This was a practice run. The repository ${standIns}, its GitHub, its SonarQube and Tirion are stand-ins on your own machine: there are no pages to link to, and Tirion's tests were prepared beforehand. The practice repository has no originals by other authors.`)
  const parts = ([[scope.length, 'is out of scope', 'are out of scope'], [working.length, "isn't finished", "aren't finished"], [unreached.length, "wasn't reached", "weren't reached"]] as const).filter(([n]) => n).map(([n, one, more]) => `${n} ${n === 1 ? one : more}`)
  const text: Rich = [pulls.length ? `The queue had ${count(pulls.length, 'pull request')}. ` : 'The queue was empty. ']
  if (pulls.length) {
    const changed = seen.length + direct.length
    text.push(...(merged.length ? [`${merged.length} ${merged.length > 1 ? 'were' : 'was'} merged. `] : []), ...(changed ? [`${changed} changed behaviour${!seen.length ? '. '
      : `, and ${seen.length === changed ? changed === 1 ? 'it needs' : 'all of them need' : `${seen.length} of them ${seen.length === 1 ? 'needs' : 'need'}`} a person, because the change shows through the public entry. `}`] : []),
      ...(unclear.length ? [`For ${unclear.length} the crew couldn't tell. `] : []), ...(kept.length ? [`${kept.length} kept behaviour but ${kept.length === 1 ? "wasn't" : "weren't"} merged. `] : []), ...(parts.length ? [`Of the others, ${parts.join(', ')}. `] : []))
  }
  const continued = stops.filter(x => x.stop!.wentOn).length
  if (night.hasLog) text.push(!stops.length ? "The crew wasn't stopped." : `The crew was stopped ${stops.length === 1 ? 'once' : stops.length === 2 ? 'twice' : `${stops.length} times`} and ${continued === stops.length ? `went on ${stops.length === 1 ? 'from there' : stops.length === 2 ? 'both times' : 'every time'}` : continued ? `went on ${continued === 1 ? 'once' : `${continued} times`}` : "hasn't gone on since"}.`)
  say(...text)
  // Sections with nothing in them are left out; one sentence says so.
  if (pulls.length) {
    const undecided = working.some(p => p.verdict?.verdict === 'kept') // it may still be merged
    const none = [...(!seen.length && !direct.length ? ['no change was found to alter a result'] : !seen.length ? ['no change showed through the public entry'] : !direct.length ? ['no change showed on direct calls only'] : []),
      ...(!unclear.length ? ["there was nothing the crew couldn't tell"] : []),
      ...(undecided ? [] : !merged.length ? [kept.length ? 'nothing was merged' : 'no change was found to keep its behaviour'] : !kept.length ? [`${merged.length === 1 ? 'the one change' : 'every change'} that kept its behaviour was merged`] : [])]
    const line = none.length > 2 ? `${none.slice(0, -1).join(', ')}, and ${none.at(-1)}` : none.join(', and ')
    if (line) say(night.ended ? `${line.charAt(0).toUpperCase()}${line.slice(1)}.` : `So far ${line}.`)
  }
  // The two findings most worth reading; the second one shows another effect if there is one.
  const found = [...seen, ...direct].flatMap(p => { const f = finding(p); return f ? [{ p, ...f }] : [] }), effect = (x: Example) => `${firstLine(x.before)} ${firstLine(x.after)}`
  const second = found.slice(1).find(x => x.p.kind === found[0]!.p.kind && effect(x.example) !== effect(found[0]!.example)) ?? found[1]
  for (const { p, example, results } of [...found.slice(0, 1), ...(second ? [second] : [])]) {
    const n = total(p.verdict!), least = p.verdict!.failuresNotListed && !p.verdict!.grouped ? 'At least ' : ''
    say('In ', ours(p), ...inBrackets(p), ', ', ...told(example), example.level === 'direct' ? ', on a direct call.' : '.', ...(n > 1 ? [` ${least}${results} of its ${n} differing results ${results === 1 ? 'is' : 'are'} of this kind.`] : []))
  }
  if (!night.ended && last) say(`The end of the shift isn't in the log. Everything here counts up to ${clock(last.at, true)} UTC on ${day(last.at)}, the last record.`)
  if (night.missing.length) say('Missing records: ', night.missing.join(' '))

  // 2. and 3. Changed
  // On a night with many of them, the ones without an ordinary input get one compact entry each.
  const many = seen.length + direct.length > 10, full = seen.filter(p => !many || !p.verdict || ordinary(p)), rest = seen.filter(p => !full.includes(p))
  const kinds = (p: Pull, max: number, share: boolean): Block[] => {
    const v = p.verdict!, { groups, otherGroups, otherResults } = grouped(v), hidden = groups.slice(max), n = total(v)
    const more = hidden.length + otherGroups, results = otherResults + hidden.reduce((sum, g) => sum + g.results, 0), open = !v.grouped && !!v.failuresNotListed
    const seen = Math.max(groups.reduce((sum, g) => sum + g.public, 0), v.failures.filter(f => f.level === 'public').length), least = open || otherGroups > 0 && groups.at(-1)!.public > 0
    const text = [...(more ? [`${count(more, 'smaller kind')} ${more === 1 ? 'holds' : 'hold'} ${results === 1 ? 'one more result' : `the other ${results} results`}. `] : []),
      ...(share ? [seen === n ? `${n === 1 ? 'It shows' : `All ${n} show`} through the public entry. ` : `${least ? 'At least ' : ''}${seen} of the ${n} differences ${seen === 1 ? 'shows' : 'show'} through the public entry. `] : [])]
    return [{ kind: 'changes', rows: changeRows(v, max, share) }, { kind: 'paragraph', text: [...text, record(p, 'verdict.json'), v.failuresNotListed ? ` lists the first ${v.failures.length} of the ${n}${open ? ', and only these are counted by kind' : ''}.` : n === 1 ? ' has the record.' : ' lists every one.'] }]
  }
  const noPublicTest = (p: Pull) => p.verdict?.evidence?.omitted?.includes('public') ? [' No test went through the public entry here, so nothing is known about its users.'] : []
  const compact = (p: Pull): Block => {
    const f = finding(p), more = p.verdict ? grouped(p.verdict).groups.length + grouped(p.verdict).otherGroups - 1 : 0
    return { kind: 'entry', title: heads(p, differ(p)), blocks: [...credit(p), { kind: 'paragraph', text: [...(f ? [...told(f.example), '. '] : []), ...(more > 0 ? [`${count(more, 'other kind')} of difference ${more === 1 ? 'is' : 'are'} in `, record(p, 'verdict.json'), '. '] : []), ...(p.verdict?.reproduce ? ['Reproduce: ', { code: p.verdict.reproduce }] : []), ...(p.kind === 'direct' ? noPublicTest(p) : [])] }] }
  }
  if (seen.length) heading('Needs a person: behaviour changed where users can see it')
  if (many && seen.length) {
    say(`One line for each of the ${seen.length}, the ones that show with ordinary inputs first. ${rest.length ? full.length ? `Below, the first ${full.length} have a full entry and the other ${rest.length} a short one.` : 'Below, each has a short entry.' : 'Below, each has a full entry.'}`)
    blocks.push({ kind: 'table', inputs: true, head: ['Pull request', 'Input', 'Before', 'After'], rows: seen.map(p => {
      const f = finding(p), c = f && change(f.example)
      return [[ours(p), ` ${title(p)}`], ...(c ? [c.input, c.before, c.after].map((code): Rich => [{ code }]) : [['not recorded'], ['not recorded'], ['not recorded']])]
    }) })
  }
  for (const p of full) {
    const v = p.verdict, inner: Block[] = credit(p)
    if (v) {
      const claim = claimSentence(v.claim)
      inner.push({ kind: 'paragraph', text: claim ? prose(claim) : ["The claim wasn't recorded."] }, ...kinds(p, many ? 3 : 6, true))
      if (v.reproduce) inner.push({ kind: 'command', text: v.reproduce })
    } else inner.push({ kind: 'paragraph', text: [`${sentence(p.outcome?.reason ?? 'results differ')} The inputs, and whether they go through the public entry, aren't known: verdict.json is missing.`] })
    blocks.push({ kind: 'entry', title: heads(p, differ(p)), blocks: inner })
  }
  blocks.push(...rest.map(compact))
  if (direct.length) {
    heading('Changed on direct calls only')
    say("Users of the public entry didn't see a difference with the inputs that were tested. Code that calls the changed module directly does.")
  }
  for (const p of direct) {
    if (many) { blocks.push(compact(p)); continue }
    const inner = [...credit(p), ...kinds(p, 3, false)], none = noPublicTest(p)
    if (none.length) inner.push({ kind: 'paragraph', text: [none[0]!.trim()] })
    if (p.verdict?.reproduce) inner.push({ kind: 'command', text: p.verdict.reproduce })
    blocks.push({ kind: 'entry', title: heads(p, differ(p)), blocks: inner })
  }

  // 4. Couldn't tell
  if (unclear.length) heading("Couldn't tell")
  const groups = new Map<string, Pull[]>()
  const reasonOf = (p: Pull) => p.verdict?.reason ?? p.outcome?.reason ?? 'no reason is recorded'
  for (const p of unclear) { const group = unclearGroup(reasonOf(p)); groups.set(group, [...groups.get(group) ?? [], p]) }
  for (const [group, list] of groups) {
    say(`${group}: ${count(list.length, 'pull request')}.`)
    for (const p of list) blocks.push({ kind: 'entry', title: heads(p, 'no verdict'), blocks: [...credit(p), { kind: 'paragraph', text: [sentence(sides(reasonOf(p)), 300)] }] })
  }

  // 5. Merged
  if (merged.length) {
    heading('Merged')
    const odd = merged.filter(p => p.outcome && (p.outcome.gate?.status !== 'OK' || p.outcome.gate.commit !== p.outcome.commits?.at(-1)))
    say(`Before a merge the same tests gave the same results on the old and the new code, every changed line ran, the tests noticed a planted fault on each of them, and SonarQube's gate was OK for exactly the commit that was merged. This covers the tested inputs, not every input.`)
    if (odd.length) say("The records don't show an OK gate on the last commit for ", ...odd.flatMap((p, i) => [...(i ? [', '] : []), ours(p)]), '.')
    const commit = (p: Pull, sha: string): Inline => online(p, short(sha), `https://github.com/${p.repository}/commit/${sha}`)
    blocks.push({ kind: 'table', head: ['Pull request', ...originalHead, 'Tests added', 'Gate', 'Merge commit'], rows: merged.map(p => {
      const g = p.outcome?.gate, omitted = p.verdict?.evidence?.omitted ?? []
      return [[ours(p), ` ${title(p)}`], ...originalCell(p), [tests(p) === undefined ? 'not recorded' : `${tests(p)}${omitted.length ? `, none ${omitted.includes('public') ? 'through the public entry' : 'on direct calls'}` : ''}`],
        g ? [online(p, g.status, g.url), ' on ', commit(p, g.commit)] : ['not recorded'], p.outcome?.mergeCommit ? [commit(p, p.outcome.mergeCommit)] : ['not recorded']]
    }) })
    for (const p of merged) if (p.outcome?.missing) say(ours(p), ` is merged; ${p.outcome.missing}.${p.queued && !p.queued.verdict ? ' A later start of the shift tries again.' : ''}`)
    const combined = merged.filter(p => p.mergeCheck?.ok)
    if (combined.length) say(`For ${combined.length} of them the target branch had moved. There the merged result was tested too, with the tests of the pull requests merged before.`)
  }

  // 6. Kept but not merged
  if (kept.length) heading('Kept but not merged')
  for (const p of kept) {
    const reason = p.outcome?.reason ?? p.queued?.parked?.reason, g = p.outcome?.gate
    blocks.push({ kind: 'entry', title: heads(p, p.waiting ? 'waiting for SonarQube' : reason ? ownTests(reason, p) ? "SonarQube refused the crew's own tests" : keptGroup(reason) : "the reason isn't recorded"), blocks: [...credit(p),
      { kind: 'paragraph', text: !reason ? ["outcome.json is missing, so the reason isn't known."] : reason.startsWith('merge conflict with ') ? [`Git can't combine this change with ${reason.slice('merge conflict with '.length)} by itself (merge conflict).`] : gateReason(reason, p) },
      { kind: 'paragraph', text: [...(g ? ['The gate was ', online(p, g.status, g.url), ` on ${short(g.commit)}, which holds the change and the tests the crew added. `] : []), same(p)] }] })
  }

  // 7. What went wrong
  heading('What went wrong tonight')
  const most = wrong.reduce<Incident | undefined>((a, b) => b.cost > (a?.cost ?? 0) ? b : a, undefined)
  if (!night.hasLog) say('Not known: events.jsonl is missing.')
  else if (!wrong.length) say('Nothing.')
  if (stops.length && pulls.some(p => p.standIn)) say('The plug test stops the crew on purpose, and so does whoever runs the practice shift, so the stops below are part of the test.')
  // Many corrections of our own tests read better as one table, after the rest.
  const own = wrong.filter(x => x.own && x !== most), listed = own.length > 6 ? own : []
  for (const x of [...(most ? [most] : []), ...wrong.filter(x => x !== most && !listed.includes(x))]) blocks.push({ kind: 'entry', title: x.title, blocks: [
    { kind: 'paragraph', quiet: true, text: [`${span(x.at, x.end)}${x === most && wrong.length > 1 ? '. This cost the most time.' : ''}`] },
    ...x.text.map((text): Block => ({ kind: 'paragraph', text }))] })
  if (listed.length) {
    say(`The crew's own tests had to be corrected or were refused ${listed.length}${most?.own ? ' more' : ''} times. This took ${duration(listed.reduce((sum, x) => sum + x.cost, 0))} in all.`)
    blocks.push({ kind: 'table', head: ['What happened', 'When', 'Why, and what came of it'], rows: listed.map(x => [x.title, [span(x.at, x.end)], x.text.flatMap((text, i): Rich => [...(i ? [' '] : []), ...text])]) })
  }

  // 8. The whole queue
  if (pulls.length) heading('Every pull request in the queue')
  const seenLast = (p: Pull) => p.last ? `: last seen ${doing(p.last.step)}, ${when(p.last.at)}` : ''
  const result = (p: Pull): string => ({ public: 'changed, seen through the public entry', direct: 'changed, on direct calls only', 'cannot tell': "couldn't tell", merged: 'kept, merged', kept: p.waiting ? 'kept, waiting for SonarQube' : 'kept, not merged',
    'out of scope': `out of scope: ${oneLine(p.verdict?.reason ?? p.outcome?.reason ?? 'no reason is recorded', 160)}`, working: `${p.verdict ? `${p.verdict.verdict}, ` : ''}not finished${p.outcome?.missing ? '' : seenLast(p)}`, 'not reached': p.queued?.deferred ? "not finished: a service didn't answer" : 'not reached' })[p.kind] + (p.outcome?.missing ? `; ${oneLine(p.outcome.missing, 300)}` : '')
  if (pulls.length) blocks.push({ kind: 'fold', summary: `${pulls.length === 1 ? 'The one pull request' : pulls.length === 2 ? 'Both pull requests' : `All ${pulls.length} pull requests`}, in the order of the queue`, blocks: [{ kind: 'table', head: ['Pull request', ...originalHead, 'Result'], rows: pulls.map(p => [[ours(p), ` ${title(p)}`], ...originalCell(p), [result(p)]]) }] })

  // 9. What it cost
  heading('What it cost')
  const made: Call[] = night.hasLog ? events.filter(e => ['claim', 'pinner'].includes(e.role) && e.data.status).map(e => e.data as Call) : pulls.flatMap(p => p.calls)
  const cut = events.filter(e => e.role === 'Tirion' && e.event === 'crash' || e.data.interrupted).length, silent = made.filter(c => typeof c.inputTokens !== 'number').length
  const sum = (key: 'inputTokens' | 'cachedTokens' | 'outputTokens') => made.some(c => typeof c[key] === 'number') ? number(made.reduce((n, c) => n + (c[key] ?? 0), 0)) : 'not recorded'
  const spent = pulls.flatMap(p => p.outcome?.finishedAt && p.outcome.durationMs !== undefined ? [{ p, ms: p.outcome.durationMs }] : []).sort((a, b) => a.ms - b.ms), middle = spent.length / 2
  const median = spent.length ? (spent[Math.ceil(middle) - 1]!.ms + spent[Math.floor(middle)]!.ms) / 2 : undefined
  const models = new Map<string, number>(); for (const c of made) if (c.model) models.set(c.model, (models.get(c.model) ?? 0) + 1)
  const memory = Math.max(0, ...events.map(e => e.data.peakRssKb ?? 0), ...pulls.flatMap(p => p.calls.map(c => c.peakRssKb ?? 0)))
  const down = stops.reduce((n, x) => n + x.cost, 0), idle = events.reduce((n, e, i) => n + (e.message.startsWith('the queue is empty') && events[i + 1] ? events[i + 1]!.at - e.at : 0), 0)
  const extra = [...(down ? [`the crew was down for ${duration(down)} of it`] : []), ...(idle ? [`the queue was empty for ${duration(idle)}`] : [])]
  const cost: Rich[][] = [
    [['Time'], [first && last ? `${duration(last.at - first.at)}${extra.length ? `; ${extra.join(', ')}` : ''}` : 'not recorded']],
    [['Time per finished pull request'], spent.length ? [`median ${duration(median!)}, longest ${duration(spent.at(-1)!.ms)} (`, ours(spent.at(-1)!.p), `)${stops.length ? ". Time before a stop isn't in these numbers" : ''}`] : ['none is finished']],
    [['Tirion calls'], [`${made.length + cut}${cut ? `, ${cut} of them cut off by a stop without a record of tokens` : ''}${silent ? `; ${silent} didn't report tokens` : ''}`]],
    [['Tokens in'], [sum('inputTokens')]], [['Tokens cached'], [sum('cachedTokens')]], [['Tokens out'], [sum('outputTokens')]],
    [['Model'], models.size ? [...models].flatMap(([model, n], i): Rich => [...(i ? [', '] : []), { code: model }, ...(models.size > 1 ? [` (${count(n, 'call')})`] : [])]) : ['not recorded']],
    [['Peak memory'], [memory ? `${number(Math.round(memory / 1024))} MB, the largest command with its children` : 'not recorded']]]
  blocks.push({ kind: 'fold', summary: `Time, ${count(made.length + cut, 'Tirion call')}, tokens and memory`, blocks: [{ kind: 'table', head: ['What', 'How much'], rows: cost }] })

  // 10. The authors' own lists
  if (night.list) {
    const list = night.list, id = (p: Pull) => `${p.origin!.repository}#${p.origin!.number}`.toLowerCase(), owners = new Set([...list].map(x => x.split('/')[0]!))
    const compared = pulls.filter(p => p.origin && (list.has(id(p)) || owners.has(p.origin.account.toLowerCase()) || owners.has(id(p).split('/')[0]!)))
    const changed = (p: Pull) => p.kind === 'public' || p.kind === 'direct'
    const both = compared.filter(p => list.has(id(p)) && changed(p)), they = compared.filter(p => list.has(id(p)) && !changed(p)), we = compared.filter(p => !list.has(id(p)) && changed(p))
    const known = new Set(pulls.filter(p => p.origin).map(id)), outside = [...list].filter(x => !known.has(x)).length
    heading("Beside the authors' own lists")
    say(`Some authors published which of their own pull requests they later named as changing results. Their list has ${count(list.size, 'pull request')}, ${outside} of them not in this queue. ${count(compared.length, 'pull request')} in this queue ${compared.length === 1 ? 'is' : 'are'} by these authors. "Differs" means that a result isn't the same as before, which can be intended.`)
    const measured = (p: Pull): Rich => {
      if (changed(p)) { const f = finding(p)?.example; return [sentence(differ(p)), ...(f ? [' For example, ', ...told(f), f.level === 'direct' ? ', on a direct call.' : '.'] : [])] }
      if (p.kind === 'merged' || p.kind === 'kept' || p.verdict?.verdict === 'kept') return [same(p)]
      return [p.kind === 'cannot tell' ? `No verdict: ${sentence(sides(reasonOf(p)), 300)}` : sentence(result(p))]
    }
    const side = (what: string, list: Pull[], detail: boolean) => {
      say(`${what}: ${list.length || 'none'}.`)
      if (!detail && list.length) say(...list.flatMap((p, i): Rich => [...(i ? ['; '] : []), ours(p), ...inBrackets(p)]), '.')
      if (detail) for (const p of list) blocks.push({ kind: 'entry', title: heads(p, changed(p) ? 'differs in our tests, not in their list' : 'in their list, no difference in our tests'), blocks: [...credit(p), { kind: 'paragraph', text: measured(p) }, ...(p.verdict?.reproduce && p.verdict.evidence?.present?.length ? [{ kind: 'command', text: p.verdict.reproduce } as Block] : [])] })
    }
    side('Both say it differs', both, false); side('Only they say it differs', they, true); side('Only we say it differs', we, true)
  }
  if (!first || !last) return { title: 'Night shift, date not recorded', note: `Run ${night.run}`, blocks }
  const a = new Date(first.at), b = new Date(last.at), sameYear = a.getUTCFullYear() === b.getUTCFullYear(), crossed = day(first.at) !== day(last.at)
  const from = !sameYear ? day(first.at) : a.getUTCMonth() === b.getUTCMonth() ? String(a.getUTCDate()) : date(first.at)
  return { title: `Night shift of ${crossed ? `${from} to ` : ''}${day(last.at)}`, blocks,
    note: `Run ${night.run}, ${clock(first.at)}${crossed ? ` on ${date(first.at)}` : ''} to ${clock(last.at)}${crossed ? ` on ${date(last.at)}` : ''} UTC, ${duration(last.at - first.at)}` }
}

export function claimSentence(claim: string | undefined): string | undefined {
  if (!claim || claim.startsWith('Claim missing')) return undefined
  const text = claim.replace(/\s+/g, ' ').trim()
  for (let i = 0, code = false; i < text.length; i++) {
    if (text[i] === '`') code = !code
    else if (!code && /[.!?]/.test(text[i]!) && /^(?: ["'`(]?[A-Z`]|$)/.test(text.slice(i + 1))) return oneLine(text.slice(0, i + 1), 400)
  }
  return oneLine(text, 400)
}
const unclearGroup = (reason: string) => reason.startsWith('the crew failed') ? 'The crew itself failed, which says nothing about the change'
  : /^waited twice/.test(reason) ? "A service didn't answer"
  : /^tests did(?:n't| not) execute/.test(reason) ? "The tests didn't reach every changed line"
  : /^no check covers /.test(reason) ? "The pull request also changes a file that the tests can't check"
  : /a line of only commas or semicolons/.test(reason) ? 'A changed line holds only commas or semicolons, which no test can check by themselves'
  : /^fault not noticed/.test(reason) ? "The tests didn't notice a planted fault"
  : /no value-changing fault possible|only throws|only hangs/.test(reason) ? 'On a changed line every possible fault throws, so nothing shows that the tests check its value'
  : /^base (?:run|test)/.test(reason) ? "The tests didn't give steady results on the old code"
  : /^head /.test(reason) ? "The run on the new code couldn't be compared"
  : /Tirion/.test(reason) ? 'A Tirion call failed' : 'Another reason'
const keptGroup = (reason: string) => reason.startsWith('the crew failed') ? 'the crew itself failed' : /merge conflict/.test(reason) ? 'merge conflict' : /^the merge with/.test(reason) ? 'the merged result fails a test' : /SonarQube/.test(reason) ? "SonarQube's gate isn't OK"
  : /moved the branch|keeps moving/.test(reason) ? 'a branch moved' : /closed|someone else merged/.test(reason) ? 'no longer open' : /GitHub refused/.test(reason) ? 'GitHub refused it' : 'not merged'

// ---- report.md ----
// Control characters and direction marks are shown, not obeyed.
export const visible = (text: string) => text.replaceAll('\n', '\\n').replaceAll('\r', '\\r').replaceAll('\t', '\\t').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)
function md(rich: Rich, table = false): string {
  const plain = (text: string) => visible(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replace(/[\\`*_[\]~|$]/g, '\\$&').replace(/^(\s*)([#+-]|\d+[.)](?=\s))/, (_, space, mark) => `${space}${mark.length > 1 ? mark.slice(0, -1) + '\\' + mark.at(-1) : '\\' + mark}`)
  return rich.map(item => {
    if (typeof item === 'string') return plain(item)
    if ('text' in item) {
      const words = plain(item.text).replace(/^\\#/, '#')
      return item.href === undefined ? words : `[${words}](${encodeURI(item.href).replaceAll('%25', '%').replace(/[()|]/g, c => '%' + c.charCodeAt(0).toString(16))})`
    }
    const text = visible(item.code)
    if (!text) return '(empty)'
    const fence = '`'.repeat(1 + Math.max(0, ...(text.match(/`+/g) ?? []).map(run => run.length))), pad = /^[ `]|[ `]$/.test(text) ? ' ' : ''
    return fence + pad + (table ? text.replaceAll('|', '\\|') : text) + pad + fence
  }).join('')
}
export function markdown(page: Page): string {
  const row = (cells: string[]) => `| ${cells.join(' | ')} |`, table = (head: string[], rows: string[][]) => [row(head), row(head.map(() => '---')), ...rows.map(row)].join('\n')
  const block = (b: Block): string => {
    if (b.kind === 'heading') return `## ${b.text}`
    if (b.kind === 'paragraph') return md(b.text)
    if (b.kind === 'entry') return [`### ${md(b.title)}`, ...b.blocks.map(block)].join('\n\n')
    if (b.kind === 'changes') return table(['Input', 'Before', 'After', ...b.rows[0]?.numbers.map(([name]) => name) ?? []], b.rows.map(r => [...[r.input, r.before, r.after].map(lines => lines.map(x => md(x, true)).join(', ')), ...r.numbers.map(([, value]) => value)]))
    if (b.kind === 'table') return table(b.head, b.rows.map(r => r.map(cell => md(cell, true))))
    if (b.kind === 'command') return '```sh\n' + visible(b.text) + '\n```'
    return b.blocks.map(block).join('\n\n')
  }
  return [`# ${md([page.title])}`, md([page.note]), ...page.blocks.map(block)].join('\n\n') + '\n'
}

export async function writeReport(options: ReportOptions): Promise<string[]> {
  const document = compose(await load(options)), folder = path.join(path.resolve(options.root), 'runs', options.run)
  atomic(path.join(folder, 'report.md'), markdown(document), true)
  atomic(path.join(folder, 'report.html'), page(document), true)
  return ['report.md', 'report.html'].map(file => `runs/${options.run}/${file}`)
}
