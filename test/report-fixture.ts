// Records of a shift made by hand, and a whole night of them.
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

export type Json = Record<string, any>
export const sha = (c: string) => c.repeat(40)
export const failure = (input: string, before: string, after: string, level = 'public'): Json => ({ input, level, kind: 'assertion', before, after, error: 'Expected values to be strictly equal:' })
export const evidence = (more: Json = {}) => ({ ok: true, present: ['public', 'direct'], omitted: [], base: { tests: 12 }, head: { tests: 12 }, coverage: [{ executed: true }, { executed: true }], faults: [{ result: 'noticed' }], ...more })
export const original = (n: number, more: Json = {}): Json => ({ repository: `author${n}/lib`, number: 100 + n, account: `author${n}`, url: `https://github.com/author${n}/lib/pull/${100 + n}`, commit: sha('c'), title: `Change ${n}`, ...more })
export const verdict = (n: number, word: string, more: Json = {}): Json => ({ verdict: word, pr: `me/lib#${n}`, base: sha('a'), head: sha('b'), failures: [], evidence: evidence(), origin: original(n), claim: `The change rewrites part ${n}. It says more.`, reproduce: `node src/cli.ts reproduce 'runs/night/me-lib-${n}'`, ...more })
export const outcome = (action: string, word: string, more: Json = {}): Json => ({ action, verdict: word, commits: [], gate: null, mergeCommit: null, durationMs: 60000, tokens: { input: 1, cached: 0, output: 1 }, finishedAt: '2026-12-23T00:00:00.000Z', ...more })
export const merged = (more: Json = {}) => outcome('merged', 'kept', { commits: [sha('d')], gate: { status: 'OK', commit: sha('d'), url: 'https://sonarcloud.io/dashboard?id=lib&pullRequest=1', issues: 0 }, mergeCommit: sha('e'), ...more })
export const refusedGate = { status: 'ERROR', commit: sha('d'), url: 'https://sonarcloud.io/dashboard?id=lib&pullRequest=1', issues: 0 }
// "HH:MM:SS", pull request number or 'shift', role, step, word, message, data
export type Line = [string, number | 'shift', string, string, string, string, Json?]
const line = ([time, pr, role, step, event, message, data = {}]: Line) => JSON.stringify({ time: `2026-12-${time < '12' ? 23 : 22}T${time}.000Z`, run: 'night', pr: pr === 'shift' ? pr : `me/lib#${pr}`, role, step, attempt: step === 'pinner' ? 1 : 0, event, message, data })
export const end: Line = ['05:00:00', 'shift', 'crew', 'crew', 'done', 'end of the shift: all reviewed']

export interface Records { events?: Line[] | null; pulls?: Record<number, { verdict?: Json; outcome?: Json; files?: Record<string, Json | string> }>; queue?: Json[] | null; active?: number; intake?: Json | null; list?: string; standIn?: boolean }
export async function writeRecords(root: string, records: Records) {
  const put = async (name: string, value: unknown) => { const file = path.join(root, name); await mkdir(path.dirname(file), { recursive: true }); await writeFile(file, typeof value === 'string' ? value : JSON.stringify(value)) }
  await mkdir(path.join(root, 'runs/night'), { recursive: true })
  if (records.events !== null) await put('runs/night/events.jsonl', (records.events ?? [end]).map(line).join('\n') + '\n')
  for (const [n, p] of Object.entries(records.pulls ?? {})) {
    if (p.verdict) await put(`runs/night/me-lib-${n}/verdict.json`, p.verdict)
    if (p.outcome) await put(`runs/night/me-lib-${n}/outcome.json`, p.outcome)
    for (const [name, value] of Object.entries(p.files ?? {})) await put(`runs/night/me-lib-${n}/${name}`, value)
  }
  await put('shifts/night.json', {})
  if (records.queue !== null) await put(`.countersign/shifts/${createHash('sha256').update(`${path.join(root, 'shifts/night.json')}:night`).digest('hex').slice(0, 24)}.json`,
    { config: { targets: [{ target: 'lib' }] }, targets: [{ ...(records.standIn ? { standIn: true } : {}), pullRequests: { repository: 'me/lib' } }], queue: records.queue ?? Object.keys(records.pulls ?? {}).map(n => ({ target: 0, number: Number(n) })), ...(records.active ? { active: { target: 0, number: records.active } } : {}) })
  if (records.intake !== null) await put('intake/lib.json', records.intake ?? {})
  if (records.list) await put('list.txt', records.list)
}

// Eighty pull requests as a shift from ten in the evening to half past four leaves them:
// 26 changed for users, 5 on direct calls, 30 merged, 5 kept, 6 unclear, 5 out of scope, 3 not reached.
export const nightCounts = { public: 26, ordinary: 16, direct: 5, merged: 30, kept: 5, unclear: 6, scope: 5, unreached: 3 }
export function wholeNight(): Records {
  const files = ['src/function/arithmetic/round.js', 'src/utils/number.js', 'src/expression/parse.js', 'src/type/unit/Unit.js', 'src/function/matrix/subset.js', 'src/utils/string.js']
  const rules = ['S7773', 'S6582', 'S6653', 'S7755', 'S6606', 'S3358']
  const ordinaryKinds: ((k: number) => Json[])[] = [
    k => [2, 3, 5, 7, 11].slice(0, 2 + k % 4).map(x => failure(`math.round(${x}.5, ${k})`, String(x + 1), String(x))).concat(failure(`math.evaluate('round("${k} cm")')`, 'NaN', `throws TypeError: Unexpected type of argument in function round (expected: number, actual: string, index: 0)`)),
    k => ['abc', 'x1', `${k} apples`].map(x => failure(`math.number('${x}')`, 'NaN', `throws SyntaxError: String "${x}" is not a valid number`)).concat(failure(`math.number('')`, '0', 'NaN'), failure(`format(${k})`, `'${k}'`, `'${k}.0'`, 'direct')),
    k => [failure(`math.evaluate('[1, 2, ${k}][3]')`, String(k), 'undefined'), failure(`math.evaluate('"a|b"[${k}]')`, "'|'", 'undefined'), failure(`math.subset([1, 2, 3], math.index(${k}))`, 'throws IndexError: Index out of range', 'undefined')],
    k => [failure(`math.unit('${k} inch').toNumber('cm')`, String(k * 2.54), String(Math.round(k * 2.54))), failure(`math.unit(${k}, 'km').toString()`, `'${k} km'`, `'${k * 1000} m'`)]
  ]
  const oddKinds: ((k: number) => Json[])[] = [
    k => [failure('math.isInteger(undefined)', 'false', "throws TypeError: Cannot read properties of undefined (reading 'constructor')"), failure(`math.sum(null, ${k})`, String(k), 'throws TypeError: Cannot convert null to a number')],
    k => [failure(`math.format({ valueOf() { return ${k} } })`, `'${k}'`, "'[object Object]'"), failure("math.format(Symbol('x'))", "'Symbol(x)'", 'throws TypeError: Cannot convert a Symbol value to a string')],
    k => [failure(`math.map([1, 2, ${k}], x => x === 2 ? undefined : x)`, `[ 1, undefined, ${k} ]`, `[ 1, null, ${k} ]`), failure('math.add(NaN, 1)', 'NaN', '1')]
  ]
  const pulls: NonNullable<Records['pulls']> = {}, events: Line[] = [], kinds: string[] = []
  const left: Record<string, number> = { ordinary: nightCounts.ordinary, odd: nightCounts.public - nightCounts.ordinary, direct: nightCounts.direct, merged: nightCounts.merged, kept: nightCounts.kept, unclear: nightCounts.unclear, scope: nightCounts.scope }
  while (Object.values(left).some(n => n > 0)) for (const kind of ['merged', 'odd', 'ordinary', 'merged', 'scope', 'ordinary', 'direct', 'unclear', 'merged', 'kept']) if (left[kind]! > 0) { left[kind]!--; kinds.push(kind) }
  let at = 0, unclear = 0, kept = 0
  const say = (seconds: number, ...rest: Line extends [string, ...infer R] ? R : never) => {
    at += seconds
    const t = 22 * 3600 + at, two = (n: number) => String(n).padStart(2, '0')
    events.push([`${two(Math.floor(t / 3600) % 24)}:${two(Math.floor(t / 60) % 60)}:${two(t % 60)}`, ...rest])
  }
  for (const [i, kind] of kinds.entries()) {
    const n = i + 1, k = 1 + i % 9, file = files[i % files.length]!, rule = rules[i % rules.length]!, title = `fix(sonar): resolve javascript:${rule} in ${file}`
    const base = { origin: original(n, { title, account: ['maya-dev', 'Atharva2026', 'jlindq', 'river-code'][i % 4]!, repository: `${['maya-dev', 'Atharva2026', 'jlindq', 'river-code'][i % 4]}/lib`, url: `https://github.com/${['maya-dev', 'Atharva2026', 'jlindq', 'river-code'][i % 4]}/lib/pull/${100 + n}` }), claim: `The change resolves \`javascript:${rule}\` in \`${file}\` by using the newer built-in. It touches one function.` }
    const changed = (failures: Json[]) => ({ verdict: verdict(n, 'changed', { ...base, failures, evidence: evidence({ base: { tests: 40 + k }, head: { tests: 40 + k } }) }), outcome: outcome('commented', 'changed', { durationMs: 150000 + k * 9000 }) })
    say(2, n, 'Clerk', 'clerk', 'start', 'clerk started')
    if (kind === 'scope') { pulls[n] = { verdict: verdict(n, 'out of scope', { ...base, reason: 'no included source changes (non-source or excluded files only)', evidence: null }), outcome: outcome('labelled only', 'out of scope', { durationMs: 9000 }) }; say(7, n, 'Referee', 'verdict', 'verdict', 'out of scope', { verdict: 'out of scope' }); continue }
    say(6, n, 'Pinner', 'pinner', 'start', 'pinner started')
    if (i === 33) for (const wait of [60, 120, 300, 600, 1200]) say(wait === 60 ? 5 : wait / 2, n, 'crew', 'crew', 'retry', `waiting ${wait / 60} minutes: Tirion can't work: You have reached your usage limit`)
    say(120 + k * 9, n, 'pinner', 'pinner', 'done', 'Tirion call succeeded', { role: 'pinner', status: 'succeeded', wallMs: 120000 + k * 9000, peakRssKb: 890000, inputTokens: 180000 + n * 100, cachedTokens: 140000, outputTokens: 9000 + n, model: 'claude-opus-5-6' })
    if (i % 6 === 1 || kind === 'unclear') { say(8, n, 'Referee', 'base', 'retry', `base done: tests didn't execute: base ${file}:${20 + k}`, { next: 'pinner' }); say(70, n, 'Referee', 'tests', 'start', 'tests started') }
    if (i === 50) { say(700, n, 'crew', 'crew', 'crash', 'prior crew disappeared during base, attempt 1', { pid: 7 }); say(2, n, 'Referee', 'base', 'start', 'base started') }
    say(24, n, 'Referee', 'verdict', 'verdict', kind, { verdict: kind === 'ordinary' || kind === 'odd' || kind === 'direct' ? 'changed' : kind === 'unclear' ? 'cannot tell' : 'kept' })
    if (kind === 'ordinary') pulls[n] = changed(ordinaryKinds[i % ordinaryKinds.length]!(k))
    if (kind === 'odd') pulls[n] = changed(oddKinds[i % oddKinds.length]!(k))
    if (kind === 'direct') pulls[n] = changed([failure(`trimZeros('${k}.500')`, `'${k}.5'`, `'${k}.500'`, 'direct')])
    if (kind === 'unclear') pulls[n] = { verdict: verdict(n, 'cannot tell', { ...base, reason: [`tests didn't execute: base ${file}:${20 + k}`, `fault not noticed: head ${file}:${30 + k}: "a < b" -> "a <= b"`][unclear++ % 2] }), outcome: outcome('commented', 'cannot tell', { durationMs: 400000 }) }
    if (kind === 'merged' || kind === 'kept') {
      say(5, n, 'Gatekeeper', 'gate', 'start', 'gate started')
      if (i % 5 === 3) {
        say(60, n, 'Pinner', 'sonar-repair', 'start', 'repairing the tests for SonarQube', { findings: [`test/countersign/pr-${n}-public.test.mjs:5 javascript:S1481: Remove the declaration of the unused 'recorded' variable.`] })
        say(95, n, 'Referee', 'sonar-repair', 'done', 'repaired tests accepted')
      }
    }
    if (kind === 'merged') pulls[n] = { verdict: verdict(n, 'kept', { ...base, evidence: evidence({ base: { tests: 30 + k } }) }), outcome: merged({ durationMs: 200000 + k * 5000 }), files: n > 1 ? { 'merge-check.json': { ok: true, tests: 200 } } : {} }
    if (kind === 'kept') {
      const reason = ['merge conflict with develop at 43a06c6 in ' + file, "SonarQube's gate is ERROR for the change itself (new_violations is 2, limit 0): " + `${file}:12 javascript:S3358: Extract this nested ternary operation`, 'no SonarQube result for ddddddd after 4 minutes',
        "SonarQube's gate is ERROR for the change itself: new_duplicated_lines_density is 31.1, limit 3", `the merge with develop at 43a06c6 fails 1 of 210 tests: math.round(2.5) (test/countersign/pr-3-public.test.mjs): Expected values to be strictly equal: 3 !== 2`][kept++]!
      const waits = reason.startsWith('no SonarQube')
      say(40, n, 'Gatekeeper', 'gate', 'done', `not merging: ${reason}`)
      pulls[n] = { verdict: verdict(n, 'kept', base), outcome: outcome(waits ? 'kept, waiting for SonarQube' : 'not merged', 'kept', { reason, durationMs: 250000, ...(waits ? { finishedAt: null } : { gate: reason.startsWith('SonarQube') ? refusedGate : { ...refusedGate, status: 'OK' } }) }),
        files: { 'diff.patch': 'diff --git a/a.js b/a.js\n--- a/a.js\n+++ b/a.js\n@@ -1 +1 @@\n-a\n+b\n', 'replay.json': { tests: { 'test/a.test.mjs': 'x' } }, 'test/a.test.mjs': 'x\n'.repeat(400) } }
    }
  }
  say(20, 'shift', 'crew', 'crew', 'done', 'end of the shift: 77 of 80 reviewed')
  const all = [...kinds.keys()].map(i => i + 1).concat([...Array(nightCounts.unreached).keys()].map(i => kinds.length + 1 + i))
  return { pulls, events, queue: all.map(number => ({ target: 0, number })), intake: Object.fromEntries(all.map(n => [n, original(n)])) }
}
