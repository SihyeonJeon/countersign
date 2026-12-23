import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { change, claimSentence, clearest, duration, publishedList, writeReport } from '../src/report.ts'
import type { CaseFailure } from '../src/contracts.ts'
import { buildPractice } from '../plug-test/practice.ts'
import { until, cli } from './workflow-fixture.ts'

type Json = Record<string, any>
const section = (text: string, name: string) => { const from = text.indexOf(`## ${name}`); assert.ok(from >= 0, `no section ${name}`); const to = text.indexOf('\n## ', from + 1); return text.slice(from, to < 0 ? undefined : to) }
const sha = (c: string) => c.repeat(40)
const failure = (input: string, before: string, after: string, level = 'public'): Json => ({ input, level, kind: 'assertion', before, after, error: 'Expected values to be strictly equal:' })
const evidence = (more: Json = {}) => ({ ok: true, present: ['public', 'direct'], omitted: [], base: { tests: 12 }, head: { tests: 12 }, coverage: [{ executed: true }, { executed: true }], faults: [{ result: 'noticed' }], ...more })
const original = (n: number, more: Json = {}): Json => ({ repository: `author${n}/lib`, number: 100 + n, account: `author${n}`, url: `https://github.com/author${n}/lib/pull/${100 + n}`, commit: sha('c'), title: `Change ${n}`, ...more })
const verdict = (n: number, word: string, more: Json = {}): Json => ({ verdict: word, pr: `me/lib#${n}`, base: sha('a'), head: sha('b'), failures: [], evidence: evidence(), origin: original(n), claim: `The change rewrites part ${n}. It says more.`, reproduce: `node src/cli.ts reproduce 'runs/night/me-lib-${n}'`, ...more })
const outcome = (action: string, word: string, more: Json = {}): Json => ({ action, verdict: word, commits: [], gate: null, mergeCommit: null, durationMs: 60000, tokens: { input: 1, cached: 0, output: 1 }, finishedAt: '2026-12-23T00:00:00.000Z', ...more })
const merged = (more: Json = {}) => outcome('merged', 'kept', { commits: [sha('d')], gate: { status: 'OK', commit: sha('d'), url: 'https://sonarcloud.io/dashboard?id=lib&pullRequest=1', issues: 0 }, mergeCommit: sha('e'), ...more })
// "HH:MM:SS", pull request number or 'shift', role, step, word, message, data
type Line = [string, number | 'shift', string, string, string, string, Json?]
const line = ([time, pr, role, step, event, message, data = {}]: Line) => JSON.stringify({ time: `2026-12-${time < '12' ? 23 : 22}T${time}.000Z`, run: 'night', pr: pr === 'shift' ? pr : `me/lib#${pr}`, role, step, attempt: step === 'pinner' ? 1 : 0, event, message, data })
const end: Line = ['05:00:00', 'shift', 'crew', 'crew', 'done', 'end of the shift: all reviewed']

interface Records { events?: Line[] | null; pulls?: Record<number, { verdict?: Json; outcome?: Json; files?: Record<string, Json> }>; queue?: Json[] | null; active?: number; intake?: Json | null; list?: string }
async function report(t: { after: (fn: () => Promise<void>) => void }, records: Records) {
  const root = await mkdtemp(path.join(tmpdir(), 'countersign-report-')), run = path.join(root, 'runs/night')
  t.after(() => rm(root, { recursive: true, force: true }))
  const put = async (name: string, value: unknown) => { const file = path.join(root, name); await mkdir(path.dirname(file), { recursive: true }); await writeFile(file, typeof value === 'string' ? value : JSON.stringify(value)) }
  await mkdir(run, { recursive: true })
  if (records.events !== null) await put('runs/night/events.jsonl', (records.events ?? [end]).map(line).join('\n') + '\n')
  for (const [n, p] of Object.entries(records.pulls ?? {})) {
    if (p.verdict) await put(`runs/night/me-lib-${n}/verdict.json`, p.verdict)
    if (p.outcome) await put(`runs/night/me-lib-${n}/outcome.json`, p.outcome)
    for (const [name, value] of Object.entries(p.files ?? {})) await put(`runs/night/me-lib-${n}/${name}`, value)
  }
  await put('shifts/night.json', {})
  if (records.queue !== null) await put(`.countersign/shifts/${createHash('sha256').update(`${path.join(root, 'shifts/night.json')}:night`).digest('hex').slice(0, 24)}.json`,
    { config: { targets: [{ target: 'lib' }] }, targets: [{ pullRequests: { repository: 'me/lib' } }], queue: records.queue ?? Object.keys(records.pulls ?? {}).map(n => ({ target: 0, number: Number(n) })), ...(records.active ? { active: { target: 0, number: records.active } } : {}) })
  if (records.intake !== null) await put('intake/lib.json', records.intake ?? {})
  if (records.list) await put('list.txt', records.list)
  await writeReport({ root, run: 'night', ...(records.list ? { publishedList: 'list.txt' } : {}) })
  const md = await readFile(path.join(run, 'report.md'), 'utf8'), html = await readFile(path.join(run, 'report.html'), 'utf8')
  // True of every report: no raw HTML in one, nothing fetched and no script in the other.
  assert.doesNotMatch(md.replace(/(`+)[^\n]*?\1/g, ''), /<[a-z!/]/i)
  assert.doesNotMatch(html, /<script|<img|<link|@import|url\(|<iframe/i); assert.match(html, /default-src 'none'/)
  assert.doesNotMatch(md + html, /undefined|\[object Object\]|NaN (?:s|min)/)
  return { md, html, root }
}

test('an empty night has every section and nothing went wrong', async t => {
  const { md, html } = await report(t, {})
  assert.match(md, /The queue was empty; the log runs from 05:00 to 05:00 UTC on 23 December 2026/); assert.match(md, /The crew was not stopped/)
  assert.deepEqual([...md.matchAll(/^## (.*)$/gm)].map(m => m[1]), ['The night in a paragraph', 'Needs a person: behaviour changed where users can see it', 'Changed on direct calls only', "Couldn't tell", 'Merged', 'Kept but not merged', 'What went wrong tonight', 'Every pull request in the queue', 'What it cost'])
  assert.match(section(md, 'What went wrong'), /\nNothing\.\n/); assert.doesNotMatch(md, /Missing records/); assert.doesNotMatch(md, /counts up to/)
  assert.match(html, /<details>\n<summary>/)
})

test('each verdict lands in its section, with credit, inputs, command, gate and reason', async t => {
  const { md, html } = await report(t, {
    pulls: {
      1: { verdict: verdict(1, 'changed', { failures: [failure("f(Symbol('x'))", '1', '2'), failure("f({ valueOf() { throw 1 } })", '1', '2'), failure('f(3)', '4', '5'), failure("f('a|b')", "'a'", "'b'"), failure('f(9)', '10', '11'), failure('g(3)', '4', '5', 'direct')] }), outcome: outcome('commented', 'changed') },
      2: { verdict: verdict(2, 'changed', { failures: [failure('g(3)', '4', 'throws TypeError: no\n    at x', 'direct')], evidence: evidence({ omitted: ['public'], present: ['direct'] }) }), outcome: outcome('commented', 'changed') },
      3: { verdict: verdict(3, 'cannot tell', { reason: 'tests did not execute: base a.js:3' }), outcome: outcome('commented', 'cannot tell') },
      4: { verdict: verdict(4, 'cannot tell', { reason: 'the crew failed on this one', evidence: null }), outcome: outcome('commented', 'cannot tell') },
      5: { verdict: verdict(5, 'kept'), outcome: merged(), files: { 'merge-check.json': { ok: true, tests: 20 } } },
      6: { verdict: verdict(6, 'kept'), outcome: outcome('not merged', 'kept', { reason: 'merge conflict with main at abcdef1 in a.js' }) },
      7: { verdict: verdict(7, 'kept'), outcome: outcome('kept, waiting for SonarQube', 'kept', { reason: 'no SonarQube result for ddddddd after 4 minutes', finishedAt: null }) },
      8: { verdict: verdict(8, 'out of scope', { reason: 'no included source changes', evidence: null }), outcome: outcome('labelled only', 'out of scope') },
      9: {}
    }
  })
  assert.match(md, /The queue had 9 pull requests.* 1 was merged\. 2 changed behaviour, and 1 of them needs a person, .* For 2 the crew could not tell\. 2 kept behaviour but were not merged\. Of the others, 1 is out of scope, 1 is not reached\./)
  assert.match(md, /In \[#1\].* by \[author1\]\(https:\/\/github\.com\/author1\)\), `f\(3\)` gave `4` before and gives `5` with the change\./)
  const seen = section(md, 'Needs a person')
  assert.match(seen, /### \[#1\]\(https:\/\/github\.com\/me\/lib\/pull\/1\) Change 1: 6 of 12 results differ\n\nOriginal: \[author1\/lib#101\]\(https:\/\/github\.com\/author1\/lib\/pull\/101\) by \[author1\]/)
  assert.match(seen, /The change rewrites part 1\.\n/); assert.match(seen, /\| `f\('a\\\|b'\)` \| `'a'` \| `'b'` \|/)
  assert.doesNotMatch(seen, /Symbol|valueOf/); assert.equal(seen.match(/^\| `/gm)!.length, 3)
  assert.match(seen, /5 of the 6 differences show through the public entry/); assert.match(seen, /```sh\nnode src\/cli\.ts reproduce 'runs\/night\/me-lib-1'\n```/)
  const direct = section(md, 'Changed on direct'); assert.match(direct, /`g\(3\)` gave `4` before and throws `TypeError: no` with the change\. No test went through the public entry here/)
  const unclear = section(md, "Couldn't tell"); assert.match(unclear, /The tests did not reach every changed line: 1 pull request\./); assert.match(unclear, /a\\?\.js:3 in the old code/); assert.match(unclear, /The crew itself failed, .*: 1 pull request\./)
  assert.match(section(md, 'Merged'), /\| \[#5\]\(.*\) Change 5 \| \[author5\/lib#105\].* \| 12 \| \[OK\]\(https:\/\/sonarcloud\.io\/.*\) on \[ddddddd\]\(https:\/\/github\.com\/me\/lib\/commit\/d{40}\) \| \[eeeeeee\]/)
  const kept = section(md, 'Kept but not merged'); assert.match(kept, /Change 6: merge conflict\n/); assert.match(kept, /Change 7: waiting for SonarQube\n/)
  const queue = section(md, 'Every pull request'); assert.equal(queue.match(/^\| \[#/gm)!.length, 9); assert.match(queue, /out of scope: no included source changes/); assert.match(queue, /\| not reached \|/)
  assert.match(md, /Missing records: me\/lib#9: intake\/lib\.json names no original for it\./)
  assert.match(html, /<h3><a href="https:\/\/github\.com\/me\/lib\/pull\/1">#1<\/a> Change 1: 6 of 12 results differ<\/h3>/)
})

test('a night with stops, waits, repairs, a failed call and crew errors: by time, the longest first, each told once', async t => {
  const { md } = await report(t, {
    pulls: { 1: { verdict: verdict(1, 'cannot tell', { reason: 'fault not noticed: base a.js:1' }), outcome: outcome('commented', 'cannot tell', { durationMs: 600000 }) }, 2: { verdict: verdict(2, 'kept'), outcome: merged({ durationMs: 120000 }) } },
    events: [
      ['22:00:00', 1, 'Clerk', 'clerk', 'start', 'clerk started'],
      ['22:01:00', 1, 'Pinner', 'pinner', 'start', 'pinner started'],
      ['22:03:00', 1, 'pinner', 'pinner', 'done', 'Tirion call succeeded, 120000ms', { role: 'pinner', status: 'succeeded', wallMs: 120000, peakRssKb: 900000, inputTokens: 1000, cachedTokens: 400, outputTokens: 50, model: 'model-a' }],
      ['22:04:00', 1, 'Referee', 'base', 'retry', 'base done: tests did not execute: base a.js:3', { next: 'pinner' }],
      ['22:05:00', 1, 'Pinner', 'pinner', 'start', 'pinner started'],
      ['22:06:00', 1, 'command', 'pinner', 'start', 'start tirion'],
      ['22:20:00', 1, 'crew', 'crew', 'crash', 'prior crew disappeared during pinner, attempt 1', { pid: 5 }],
      ['22:20:01', 1, 'Tirion', 'crew', 'crash', 'interrupted Tirion call; usage not reported', { wallMs: 900000 }],
      ['22:20:02', 1, 'crew', 'crew', 'resume', 'continuing checkpoint x', { next: 'pinner' }],
      ['22:20:03', 1, 'Pinner', 'pinner', 'start', 'pinner started'],
      ['22:21:00', 1, 'pinner', 'pinner', 'done', 'Tirion call failed, 57000ms', { role: 'pinner', retry: 0, status: 'failed', wallMs: 57000, inputTokens: null }],
      ['22:22:00', 1, 'Referee', 'verdict', 'verdict', 'cannot tell', { verdict: 'cannot tell' }],
      ['22:30:00', 2, 'crew', 'crew', 'retry', 'waiting 60 minutes: Tirion cannot run: usage limit'],
      ['23:30:00', 2, 'crew', 'crew', 'retry', 'waiting 60 minutes: Tirion cannot run: usage limit'],
      ['00:30:00', 2, 'Clerk', 'clerk', 'start', 'clerk started'],
      ['00:31:00', 2, 'crew', 'clerk', 'retry', 'an error in the crew, trying once more: something broke'],
      ['00:32:00', 2, 'crew', 'clerk', 'done', 'SIGTERM; ending children, review remains resumable'],
      ['00:32:01', 2, 'command', 'clerk', 'done', 'done tirion', { interrupted: true }],
      ['00:40:00', 'shift', 'crew', 'crew', 'skipped', 'already finished: lib#1'],
      ['00:40:01', 2, 'Clerk', 'claim', 'start', 'claim started'],
      ['05:00:00', 'shift', 'crew', 'crew', 'done', 'end of the shift: 2 of 2 reviewed'],
      // Somebody reproduces a result the next day: not part of the night.
      ['11:00:00', 2, 'crew', 'reproduce', 'done', 'looking']
    ]
  })
  assert.match(md, /the log runs from 22:00 on 22 December 2026 to 05:00 UTC on 23 December 2026, 7 h\. /); assert.match(md, /The crew was stopped twice and went on both times\./)
  const wrong = section(md, 'What went wrong'), titles = [...wrong.matchAll(/^### (?:\[#(\d)\]\([^)]*\): )?(.*)$/gm)].map(m => `${m[1] ?? ''} ${m[2]}`)
  assert.deepEqual(titles, ['2 waited 2 h for a service that did not answer', '1 the tests were sent back once', '1 the crew was stopped without warning while writing tests', '1 a Tirion call for writing tests failed after 57 s', '2 an error in the crew, trying once more', '2 the crew was stopped while reading the pull request'])
  assert.match(wrong, /22:30:00 to 00:30:00, 2 h\. This cost the most time\./); assert.match(wrong, /The crew tried again 2 times/)
  assert.match(wrong, /22:06:00 to 22:20:00, 14 min\n\nThe last record before it is from 22:06:00; the next crew started at 22:20:00\. It went on with \[#1\]\(.*\): writing tests, attempt 1\. A Tirion call was cut off/)
  assert.match(wrong, /told to stop \(SIGTERM\) at 00:32:00\. It went on with \[#2\]\(.*\): summarising the claim\./); assert.match(wrong, /Something broke\./); assert.match(wrong, /still not good enough after the last attempt/)
  const cost = section(md, 'What it cost')
  assert.match(cost, /\| Time \| 7 h; the crew was down for 22 min of it \|/); assert.match(cost, /median 6 min, longest 10 min \(\[#1\]/)
  assert.match(cost, /\| Tirion calls \| 4, 2 of them cut off .*; 1 did not report tokens \|/); assert.match(cost, /\| Tokens in \| 1,000 \|/); assert.match(cost, /\| Tokens cached \| 400 \|/); assert.match(cost, /`model-a`/); assert.match(cost, /879 MB/)
})

test('during the shift it says up to when it counts, and a stop nobody continued is told as one', async t => {
  const { md } = await report(t, { pulls: { 1: { verdict: verdict(1, 'kept') }, 2: {} }, active: 1, events: [['01:00:00', 1, 'Clerk', 'clerk', 'start', 'clerk started'], ['01:09:00', 1, 'Gatekeeper', 'publish', 'start', 'publish started'], ['01:10:00', 1, 'crew', 'publish', 'done', 'SIGINT; ending children, review remains resumable']] })
  assert.match(md, /Everything here counts up to 01:10:00 UTC on 23 December 2026/); assert.match(md, /The crew was stopped once and has not gone on since\./)
  assert.match(section(md, 'What went wrong'), /while pushing the tests\n[\s\S]*It has not gone on since\./)
  assert.match(section(md, 'Every pull request'), /kept, not finished: last seen pushing the tests, 01:10 \|/); assert.doesNotMatch(md, /outcome\.json is missing/)
})

test('HTML and Markdown in titles, inputs and values are shown, not obeyed', async t => {
  const title = '<img src=x onerror=alert(1)> **bold** [x](https://evil.invalid) `code` | #7 & more'
  const { md, html } = await report(t, { pulls: { 1: { verdict: verdict(1, 'changed', { origin: original(1, { title, url: 'javascript:alert(1)' }), claim: 'Uses `a < b` <script>alert(1)</script> now. More.', failures: [failure('f("</code><b>`x`")', "'a\n\u202eb'", '')] }), outcome: outcome('commented', 'changed') } } })
  assert.ok(md.includes('&lt;img src=x onerror=alert(1)&gt; \\*\\*bold\\*\\* \\[x\\](https://evil.invalid) \\`code\\` \\| #7 &amp; more'), md)
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt; **bold**')); assert.doesNotMatch(html, /<b>|href="javascript/); assert.doesNotMatch(md, /\]\(javascript/)
  assert.match(md, /``f\("<\/code><b>`x`"\)``/); assert.ok(md.includes("`'a\\n\\u202eb'`")); assert.match(md, /\| \(empty\) \|/)
  assert.match(html, /<code>a &lt; b<\/code> &lt;script&gt;/)
})

test('missing records are named and never guessed', async t => {
  const { md } = await report(t, { events: null, queue: null, intake: null, pulls: { 1: { verdict: verdict(1, 'kept', { origin: undefined }) }, 2: { verdict: verdict(2, 'changed', { failures: [failure('f(1)', '1', '2')], failuresNotListed: 5 }), outcome: outcome('commented', 'changed') } } })
  assert.match(md, /events\.jsonl is missing/); assert.match(md, /The saved queue of this run was not found/); assert.match(md, /me-lib-1\/outcome\.json is missing/); assert.match(md, /me\/lib#1: no intake file names an original for it/)
  assert.match(section(md, 'What went wrong'), /Not known: events\.jsonl is missing/); assert.match(section(md, 'Kept but not merged'), /outcome\.json is missing, so the reason is not known/)
  assert.match(section(md, 'Needs a person'), /6 of 12 results differ[\s\S]*At least 1 of the 6 differences shows? through the public entry\. .* lists the first 1\./)
  const other = await report(t, { intake: null, pulls: { 1: { outcome: outcome('commented', 'changed', { reason: '3 results differ on head' }) } } })
  assert.match(other.md, /me-lib-1\/verdict\.json is missing/); assert.match(other.md, /intake\/lib\.json is missing/); assert.match(section(other.md, 'Needs a person'), /3 results differ on head\. The inputs, .* are not known/)
})

test("the authors' own lists: both, only they, only we, with what was measured", async t => {
  const changed = (n: number) => ({ verdict: verdict(n, 'changed', { failures: [failure(`f(${n})`, '1', '2')], origin: original(n, { repository: 'ann/lib', account: 'ann' }) }), outcome: outcome('commented', 'changed') })
  const { md } = await report(t, { pulls: { 1: changed(1), 2: changed(2), 3: { verdict: verdict(3, 'kept', { origin: original(3, { repository: 'ann/lib', account: 'ann' }) }), outcome: merged() }, 4: { verdict: verdict(4, 'changed', { failures: [failure('f(4)', '1', '2')] }), outcome: outcome('commented', 'changed') } },
    list: 'I later found these wrong:\n- https://github.com/ann/lib/pull/101\n- ann/lib#103\n- ann/lib#999\n' })
  const lists = section(md, "Beside the authors' own lists")
  assert.match(lists, /Their list has 3 pull requests, 1 of them not in this queue\. 3 pull requests in this queue are by these authors/)
  assert.match(lists, /Both say it differs: 1\.\n\n\[#1\]/); assert.match(lists, /Only they say it differs: 1\.\n\n### \[#3\][\s\S]*12 tests gave the same results before and after/)
  assert.match(lists, /Only we say it differs: 1\.\n\n### \[#2\][\s\S]*`f\(2\)` gave `1` before and gives `2`/); assert.doesNotMatch(lists, /#4\]/); assert.doesNotMatch(md, /wrong(?! tonight)/)
})

test('small parts: clear inputs, visible differences, one sentence, list formats, durations', () => {
  const f = (input: string, before: string, after: string) => failure(input, before, after) as CaseFailure
  assert.deepEqual(clearest([f("f('abc')", '1', 'throws Error: "abc"'), f("f('abd')", '1', 'throws Error: "abd"'), f('f(1234567890)', '1', '2')], 2).map(x => x.input), ["f('abc')", 'f(1234567890)'].sort((a, b) => a === 'f(1234567890)' ? -1 : 1))
  const long = change(f('f(1)', 'x'.repeat(300) + 'before', 'x'.repeat(300) + 'after')); assert.match(long.before, /before$/); assert.match(long.after, /after$/)
  assert.equal(change(f('f(-0)', '0', '0')).note, 'prints the same, but is not equal')
  assert.equal(claimSentence('Replaces `a.B` in `x.js` e.g. here. Then more.'), 'Replaces `a.B` in `x.js` e.g. here.'); assert.equal(claimSentence('Claim missing: Clerk failed after one retry.'), undefined)
  assert.deepEqual([...publishedList('[{"repository":"A/b","number":3,"url":"https://github.com/A/b/pull/3"},"c/d#4"]')], ['a/b#3', 'c/d#4']); assert.equal(publishedList('[]').size, 0); assert.throws(() => publishedList('nothing here'), /names no pull request/)
  assert.deepEqual([400, 42000, 60000, 326000, 3600000, 5400000].map(duration), ['0.4 s', '42 s', '1 min', '5 min 26 s', '1 h', '1 h 30 min'])
})

describe('the real crew over the practice repository', () => {
  test('killed once: the shift writes the report at its end, and the command writes it again', async t => {
    const dir = await mkdtemp(path.join(tmpdir(), 'countersign-report-'))
    const { startSonarqube } = await import(new URL('../plug-test/sonarqube.mjs', import.meta.url).href)
    const server = startSonarqube(dir, 0); await new Promise<void>((resolve, reject) => { server.once('listening', resolve); server.once('error', reject) })
    t.after(async () => { server.closeAllConnections(); server.close(); await rm(dir, { recursive: true, force: true, maxRetries: 5 }) })
    const desk = await buildPractice(dir, (server.address() as AddressInfo).port)
    await writeFile(path.join(dir, 'settings.json'), JSON.stringify({ tirionSeconds: 0.3, gateSeconds: 0, answerSeconds: 0 }))
    await writeFile(desk.shiftFile, JSON.stringify({ targets: [{ target: desk.targetFile, pulls: [2, 3, 6, 4] }], hours: 0, idlePollSeconds: 0.1, minFreeMb: 1 }))
    await mkdir(path.join(dir, 'intake')); await writeFile(path.join(dir, 'intake/parcel.json'), JSON.stringify(Object.fromEntries([2, 3, 4, 6].map(n => [n, original(n)]))))
    const run = (...args: string[]) => {
      const child = spawn(process.execPath, [cli, ...args], { cwd: dir, env: { ...process.env, TIRION_HOME: dir, COUNTERSIGN_PRACTICE: dir, NODE_TEST_CONTEXT: undefined }, stdio: ['ignore', 'pipe', 'pipe'] })
      let output = '', stdout = ''; child.stdout.on('data', d => { output += d; stdout += d }); child.stderr.on('data', d => { output += d })
      return { child, finished: new Promise<{ code: number | null; output: string; stdout: string }>(resolve => child.once('close', code => resolve({ code, output, stdout }))) }
    }
    const shift = ['shift', '--shift', desk.shiftFile, '--run', 'practice'], text = (name: string) => readFile(path.join(dir, 'runs/practice', name), 'utf8').catch(() => '')
    const crew = run(...shift); await until(() => text('events.jsonl'), log => log.includes('parcel#2","role":"Pinner"')); crew.child.kill('SIGKILL'); await crew.finished
    const again = await run(...shift).finished; assert.equal(again.code, 0, again.output)
    const md = await text('report.md')
    assert.match(md, /The queue had 4 pull requests/); assert.match(md, /1 was merged\. 1 changed behaviour, and it needs a person/); assert.match(md, /The crew was stopped once and went on from there/); assert.doesNotMatch(md, /Missing records|counts up to/)
    assert.match(section(md, 'Needs a person'), /`invalidWeight\('heavy'\)` \| `true` \| `false`/); assert.match(section(md, 'Merged'), /\[#3\]/)
    assert.match(section(md, 'What went wrong'), /\[#2\]\(.*\): the crew was stopped without warning while writing tests/); assert.match(section(md, 'What went wrong'), /\[#6\]\(.*\): the tests were sent back twice/)
    assert.match(section(md, 'Every pull request'), /\[#4\].*out of scope/)
    const written = await run('report', '--run', 'practice').finished; assert.equal(written.stdout, 'runs/practice/report.md\nruns/practice/report.html\n'); assert.equal(await text('report.md'), md)
    assert.notEqual((await run('report').finished).code, 0); assert.match((await run('report', '--run', 'none').finished).output, /there is no folder runs\/none/)
  })
})
