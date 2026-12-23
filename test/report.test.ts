import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { change, claimSentence, duration, publishedList, writeReport } from '../src/report.ts'
import { end, evidence, failure, merged, nightCounts, original, outcome, refusedGate, verdict, wholeNight, writeRecords } from './report-fixture.ts'
import type { Line, Records } from './report-fixture.ts'
import { buildPractice } from '../plug-test/practice.ts'
import { until, cli } from './workflow-fixture.ts'

// Negatives written out; `cannot tell` is the name of a verdict, and code is quoted.
const writtenOut = (text: string) => text.replace(/(`+)[^\n]*?\1/g, '').match(/\b(?:is|are|was|were|does|do|did|has|have|had|can|could|will|would|should) not\b|\bcannot\b(?! tell)/gi) ?? []
const section = (text: string, name: string) => { const from = text.indexOf(`## ${name}`); assert.ok(from >= 0, `no section ${name}`); const to = text.indexOf('\n## ', from + 1); return text.slice(from, to < 0 ? undefined : to) }
async function report(t: { after: (fn: () => Promise<void>) => void }, records: Records) {
  const root = await mkdtemp(path.join(tmpdir(), 'countersign-report-')), run = path.join(root, 'runs/night')
  t.after(() => rm(root, { recursive: true, force: true }))
  await writeRecords(root, records)
  await writeReport({ root, run: 'night', ...(records.list ? { publishedList: 'list.txt' } : {}) })
  const md = await readFile(path.join(run, 'report.md'), 'utf8'), html = await readFile(path.join(run, 'report.html'), 'utf8')
  // True of every report: no raw HTML in one, nothing fetched and no script in the other.
  assert.doesNotMatch(md.replace(/(`+)[^\n]*?\1/g, ''), /<[a-z!/]/i)
  assert.doesNotMatch(html, /<script|<img|<link|@import|url\(|<iframe/i); assert.match(html, /default-src 'none'/)
  assert.doesNotMatch(md.replace(/(`+)[^\n]*?\1/g, '') + html.replace(/<code>[^<]*<\/code>/g, ''), /undefined|\[object Object\]|NaN/)
  return { md, html, root }
}

test('an empty night leaves the empty sections out and nothing went wrong', async t => {
  const { md, html } = await report(t, {})
  assert.match(md, /^# Night shift of 23 December 2026\n\nRun night, 05:00 to 05:00 UTC, 0 s\n/); assert.match(html, /<h1>Night shift of 23 December 2026<\/h1>\n<p class="quiet">Run night, /); assert.match(md, /The queue was empty\./); assert.match(md, /The crew wasn't stopped/)
  assert.deepEqual([...md.matchAll(/^## (.*)$/gm)].map(m => m[1]), ['The night in a paragraph', 'What went wrong tonight', 'What it cost'])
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
  assert.match(md, /The queue had 9 pull requests.* 1 was merged\. 2 changed behaviour, and 1 of them needs a person, .* For 2 the crew couldn't tell\. 2 kept behaviour but weren't merged\. Of the others, 1 is out of scope, 1 wasn't reached\./)
  assert.match(md, /In \[#1\].* by \[author1\]\(https:\/\/github\.com\/author1\)\), `f\(3\)` gave `4` before and gives `5` with the change\./)
  const seen = section(md, 'Needs a person')
  assert.match(seen, /### \[#1\]\(https:\/\/github\.com\/me\/lib\/pull\/1\) Change 1: 6 of 12 results differ\n\nOriginal: \[author1\/lib#101\]\(https:\/\/github\.com\/author1\/lib\/pull\/101\) by \[author1\]/)
  assert.match(seen, /The change rewrites part 1\.\n/); assert.match(seen, /\| Input \| Before \| After \| Results \| Through the public entry \|\n.*\n\| `f\(3\)`, `f\(9\)` \| `4`, `10` \| `5`, `11` \| 5 \| 4 \|/); assert.match(seen, /\| `f\('a\\\|b'\)` \| `'a'` \| `'b'` \| 1 \| 1 \|/)
  assert.doesNotMatch(seen, /Symbol|valueOf/); assert.equal(seen.match(/^\| `/gm)!.length, 2)
  assert.match(seen, /5 of the 6 differences show through the public entry/); assert.match(seen, /```sh\nnode src\/cli\.ts reproduce 'runs\/night\/me-lib-1'\n```/)
  const direct = section(md, 'Changed on direct'); assert.match(direct, /\| Input \| Before \| After \| Results \|\n.*\n\| `g\(3\)` \| `4` \| `throws TypeError: no` \| 1 \|[\s\S]*No test went through the public entry here/)
  const unclear = section(md, "Couldn't tell"); assert.match(unclear, /The tests didn't reach every changed line: 1 pull request\./); assert.match(unclear, /a\\?\.js:3 in the old code/); assert.match(unclear, /The crew itself failed, .*: 1 pull request\./)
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
  assert.match(md, /^# Night shift of 22 to 23 December 2026\n\nRun night, 22:00 on 22 December to 05:00 on 23 December UTC, 7 h\n/); assert.match(md, /The crew was stopped twice and went on both times\./)
  const wrong = section(md, 'What went wrong'), titles = [...wrong.matchAll(/^### (?:\[#(\d)\]\([^)]*\): )?(.*)$/gm)].map(m => `${m[1] ?? ''} ${m[2]}`)
  assert.deepEqual(titles, ["2 waited 2 h for a service that didn't answer", "1 the crew's tests were sent back once", '1 the crew was stopped without warning while writing tests', '1 a Tirion call for writing tests failed after 57 s', '2 an error in the crew, trying once more', '2 the crew was stopped while reading the pull request'])
  assert.match(wrong, /22:30:00 on 22 December to 00:30:00 on 23 December, 2 h\. This cost the most time\./); assert.match(wrong, /The crew tried again 2 times/)
  assert.match(wrong, /22:06:00 to 22:20:00 on 22 December, 14 min\n\nThe last record before it is from 22:06:00 on 22 December; the next crew started at 22:20:00 on 22 December\. It went on with \[#1\]\(.*\): writing tests, attempt 1\. A Tirion call was cut off/)
  assert.match(wrong, /told to stop \(SIGTERM\) at 00:32:00 on 23 December\. It went on with \[#2\]\(.*\): summarising the claim\./); assert.match(wrong, /Something broke\./); assert.match(wrong, /still weren't good enough after the last attempt/)
  const cost = section(md, 'What it cost')
  assert.match(cost, /\| Time \| 7 h; the crew was down for 22 min of it \|/); assert.match(cost, /median 6 min, longest 10 min \(\[#1\]/)
  assert.match(cost, /\| Tirion calls \| 4, 2 of them cut off .*; 1 didn't report tokens \|/); assert.match(cost, /\| Tokens in \| 1,000 \|/); assert.match(cost, /\| Tokens cached \| 400 \|/); assert.match(cost, /`model-a`/); assert.match(cost, /879 MB/)
})

test('during the shift it says up to when it counts, and a stop nobody continued is told as one', async t => {
  const { md } = await report(t, { pulls: { 1: { verdict: verdict(1, 'kept') }, 2: {} }, active: 1, events: [['01:00:00', 1, 'Clerk', 'clerk', 'start', 'clerk started'], ['01:09:00', 1, 'Gatekeeper', 'publish', 'start', 'publish started'], ['01:10:00', 1, 'crew', 'publish', 'done', 'SIGINT; ending children, review remains resumable']] })
  assert.match(md, /Everything here counts up to 01:10:00 UTC on 23 December 2026/); assert.match(md, /The crew was stopped once and hasn't gone on since\./)
  assert.match(section(md, 'What went wrong'), /while pushing the tests\n[\s\S]*It hasn't gone on since\./)
  assert.match(section(md, 'Every pull request'), /kept, not finished: last seen pushing the tests, 01:10:00 \|/); assert.match(md, /\n\nSo far no change was found to alter a result, /); assert.doesNotMatch(md, /outcome\.json is missing/)
})

test('HTML and Markdown in titles, inputs and values are shown, not obeyed', async t => {
  const title = '<img src=x onerror=alert(1)> **bold** [x](https://evil.invalid) `code` | #7 & more'
  const { md, html } = await report(t, { pulls: { 1: { verdict: verdict(1, 'changed', { origin: original(1, { title, url: 'javascript:alert(1)' }), claim: 'Uses `a < b` <script>alert(1)</script> now. More.', failures: [failure('f("</code><b>`x`")', "'a\n\u202eb'", '')] }), outcome: outcome('commented', 'changed') } } })
  assert.ok(md.includes('&lt;img src=x onerror=alert(1)&gt; \\*\\*bold\\*\\* \\[x\\](https://evil.invalid) \\`code\\` \\| #7 &amp; more'), md)
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt; **bold**')); assert.doesNotMatch(html, /<b>|href="javascript/); assert.doesNotMatch(md, /\]\(javascript/)
  assert.match(md, /``f\("<\/code><b>`x`"\)``/); assert.ok(md.includes("`'a\\n\\u202eb'`")); assert.match(md, /\| \(empty\) \| 1 \|/)
  assert.match(html, /<code>a &lt; b<\/code> &lt;script&gt;/)
})

test('missing records are named and never guessed', async t => {
  const { md } = await report(t, { events: null, queue: null, intake: null, pulls: { 1: { verdict: verdict(1, 'kept', { origin: undefined }) }, 2: { verdict: verdict(2, 'changed', { failures: [failure('f(1)', '1', '2')], failuresNotListed: 5 }), outcome: outcome('commented', 'changed') } } })
  assert.match(md, /events\.jsonl is missing/); assert.match(md, /The saved queue of this run is missing/); assert.match(md, /me-lib-1\/outcome\.json is missing/); assert.match(md, /me\/lib#1: no intake file names an original for it/)
  assert.match(section(md, 'What went wrong'), /Not known: events\.jsonl is missing/); assert.match(section(md, 'Kept but not merged'), /outcome\.json is missing, so the reason isn't known/)
  assert.match(section(md, 'Needs a person'), /6 of 12 results differ[\s\S]*At least 1 of the 6 differences shows? through the public entry\. .* lists the first 1 of the 6, and only these are counted by kind\./)
  const other = await report(t, { intake: null, pulls: { 1: { outcome: outcome('commented', 'changed', { reason: '3 results differ on head' }) } } })
  assert.match(other.md, /me-lib-1\/verdict\.json is missing/); assert.match(other.md, /intake\/lib\.json is missing/); assert.match(section(other.md, 'Needs a person'), /3 results differ on head\. The inputs, .* aren't known/)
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

test("what the crew's own tests got wrong: refused by SonarQube with or without a repair, in words, with what came of it", async t => {
  const about = 'SonarQube objects to the tests that Countersign added, not to the change itself, which has no findings', copies = "SonarQube's gate is ERROR for the change itself: new_duplicated_lines_density is 31.1, limit 3"
  const patch = 'diff --git a/a.js b/a.js\n--- a/a.js\n+++ b/a.js\n@@ -1 +1 @@\n-a\n+b\n', kept = (n: number, reason: string, tests: number) => ({ verdict: verdict(n, 'kept'), outcome: outcome('not merged', 'kept', { reason, gate: refusedGate }), files: { 'diff.patch': patch, 'replay.json': { tests: { 'test/a.mjs': 'x' } }, 'test/a.mjs': 'x\n'.repeat(tests) } })
  const repair = (n: number, from: string, to: string): Line[] => [[from, n, 'Pinner', 'sonar-repair', 'start', 'repairing the tests for SonarQube', { findings: ['test/a.mjs:5 javascript:S1481: Remove it.'] }], [to, n, 'Referee', 'sonar-repair', 'done', 'repaired tests accepted']]
  const { md } = await report(t, { pulls: { 1: kept(1, copies, 1000), 2: { verdict: verdict(2, 'kept'), outcome: merged() }, 3: kept(3, `${about}. Left in the tests after two repairs: test/a.mjs:9 javascript:S1481: Remove it`, 5),
    4: kept(4, "SonarQube's gate is ERROR for the change itself (new_violations is 1, limit 0; new_reliability_rating is 3, limit 1): a.js:1 javascript:S1: No", 5) },
    events: [['01:00:00', 1, 'Gatekeeper', 'gate', 'start', 'gate started'], ['01:01:00', 1, 'Gatekeeper', 'gate', 'done', `not merging: ${copies}`], ...repair(2, '01:02:00', '01:05:00'), ...repair(3, '01:06:00', '01:07:00'), ...repair(3, '01:08:00', '01:09:00'),
      ['01:10:00', 3, 'Gatekeeper', 'gate', 'done', `not merging: ${about}. Left in the tests after two repairs: test/a.mjs:9 javascript:S1481: Remove it`], ['01:11:00', 4, 'Gatekeeper', 'gate', 'done', "not merging: SonarQube's gate is ERROR for the change itself (new_violations is 1, limit 0): a.js:1 javascript:S1: No"], end] })
  const section6 = section(md, 'Kept but not merged'), wrong = section(md, 'What went wrong')
  assert.match(section6, /Change 1: SonarQube refused the crew's own tests\n[\s\S]*\n\nSonarQube counted 31\.1 % of the new lines as duplicated; the limit is 3 % \(condition `new_duplicated_lines_density`\)\. The commit has 1 new line from the change and 1,000 from the crew's own tests, .* of about 311, at most 1 can be the change's\./)
  assert.match(section6, /Change 4: SonarQube's gate isn't OK\n[\s\S]*SonarQube counted 1 new issue; the limit is 0 \(condition `new_violations`\)\. SonarQube rated the reliability of the new code C; it has to be A \(condition `new_reliability_rating`\)\. This is about the change itself: a\.js:1/)
  assert.equal(wrong.match(/^### .*SonarQube refused the crew's own tests$/gm)!.length, 5); assert.doesNotMatch(wrong, /\[#4\]/)
  assert.match(wrong, /01:00:00 to 01:01:00, 1 min\n\nSonarQube counted 31\.1 %[\s\S]*?The pull request wasn't merged\./); assert.match(wrong, /01:02:00 to 01:05:00, 3 min[\s\S]*?gave the same results on the old and the new code\. The pull request was merged\./)
  assert.match(md, /No change was found to alter a result, and there was nothing the crew couldn't tell\./)
})

test('duplicated lines: when the crew saved whose they are, the report says that and does not count', async t => {
  const gate = "SonarQube's gate is ERROR", failed = '(new_duplicated_lines_density is 31.1, limit 3)', copies = 'new_duplicated_lines_density: 26 duplicated lines: 6-11, 30-49', about = 'SonarQube objects to the tests that Countersign added, not to the change itself, which has no findings'
  const reasons: Record<number, string> = { 2: `${about}. Left in the tests after two repairs: test/a.mjs:6 ${copies}`, 3: `${gate} for the change itself ${failed}: b.js:4 new_duplicated_lines_density: 1 duplicated line: 4`,
    5: `${gate} ${failed}. new_duplicated_lines_density: whose lines these are isn't known`, 6: `${gate} ${failed}. new_duplicated_lines_density: SonarQube doesn't show the duplicated lines of test/a.mjs`, 7: `${about}. The repair of these tests failed: the test files didn't change.` }
  // One new line from the change and 13 from the tests: counting would blame the tests every time.
  const files = { 'diff.patch': 'diff --git a/b.js b/b.js\n@@ -4 +4 @@\n-a\n+b\n', 'replay.json': { tests: { 'test/a.mjs': 'x' } }, 'test/a.mjs': 'x\n'.repeat(13) }
  const start = (at: string, n: number): Line => [at, n, 'Pinner', 'sonar-repair', 'start', 'repairing the tests for SonarQube', { findings: [`test/a.mjs:6 ${copies}`] }], done = (at: string, n: number, message = 'repaired tests accepted'): Line => [at, n, 'Referee', 'sonar-repair', 'done', message]
  const stop = (at: string, n: number): Line => [at, n, 'Gatekeeper', 'gate', 'done', `not merging: ${reasons[n]}`]
  const { md } = await report(t, { pulls: { 1: { verdict: verdict(1, 'kept'), outcome: merged() }, ...Object.fromEntries(Object.entries(reasons).map(([n, reason]) => [n, { verdict: verdict(Number(n), 'kept'), outcome: outcome('not merged', 'kept', { reason, gate: refusedGate }), files }])) },
    events: [start('01:00:00', 1), done('01:01:00', 1), start('01:02:00', 2), done('01:03:00', 2), start('01:04:00', 2), done('01:05:00', 2), stop('01:06:00', 2), stop('01:07:00', 3), stop('01:08:00', 5), stop('01:09:00', 6), start('01:10:00', 7), done('01:11:00', 7, reasons[7]), end] })
  const wrong = section(md, 'What went wrong'), entry = (n: number) => section(md, 'Kept but not merged').split('\n### ').find(x => x.startsWith(`[#${n}]`))!.replaceAll('\\', '')
  assert.deepEqual([...wrong.matchAll(/#(\d+)\]\(\S+\): SonarQube refused the crew's own tests/g)].map(m => m[1]).sort(), ['1', '2', '2', '2', '7']); assert.doesNotMatch(wrong, /#[356]\]/)
  assert.match(wrong, /The repair failed: The test files didn't change\./)
  assert.match(entry(3), /This is about the change itself: b\.js:4 .*1 duplicated line: 4\./); assert.match(entry(5), /whose lines these are isn't known\./); assert.match(entry(6), /SonarQube doesn't show the duplicated lines of test\/a\.mjs\./)
  for (const n of [3, 5, 6]) assert.doesNotMatch(entry(n), /crew's own tests|can be the change's/)
  for (const n of [2, 7]) assert.match(entry(n), /SonarQube refused the crew's own tests\n/)
})

test('a night of eighty: the ones that need a person are on top, the plainest first, and none is left out', async t => {
  const { md, html } = await report(t, wholeNight()), seen = section(md, 'Needs a person'), n = nightCounts
  assert.deepEqual(writtenOut(md), [])
  assert.match(md, new RegExp(`The queue had 80 pull requests\\. ${n.merged} were merged\\. ${n.public + n.direct} changed behaviour, and ${n.public} of them need a person`))
  const [list, ...entries] = seen.split('\n### '), rows = list!.match(/^\| \[#\d+\].*$/gm)!, number = (text: string) => /\[#(\d+)\]/.exec(text)![1]
  assert.equal(rows.length, n.public); assert.deepEqual(entries.map(number), rows.map(number)); assert.ok(entries.every(e => e.includes('Original: [')))
  const odd = (text: string) => /valueOf|Symbol|=>|undefined\)/.test(text)
  assert.ok(rows.slice(0, n.ordinary).every(r => !odd(r))); assert.ok(rows.slice(n.ordinary).every(odd))
  assert.equal(entries.filter(e => e.includes('```sh')).length, n.ordinary); assert.equal(entries.filter(e => e.includes('Reproduce: `')).length, n.public - n.ordinary)
  assert.equal(section(md, 'Changed on direct').match(/^### /gm)!.length, n.direct); assert.equal(section(md, 'Merged').match(/^\| \[#/gm)!.length, n.merged)
  assert.equal(section(md, "Couldn't tell").match(/^### /gm)!.length, n.unclear); assert.equal(section(md, 'Kept but').match(/^### /gm)!.length, n.kept); assert.equal(section(md, 'Every pull request').match(/^\| \[#/gm)!.length, 80)
  assert.match(section(md, 'What went wrong'), /The crew's own tests had to be corrected or were refused \d+ times\. This took .* in all\.\n\n\| What happened \| When \|/)
  assert.ok(html.includes('class="stack inputs"'))
})

test('small parts: visible differences, one sentence, list formats, durations', () => {
  const f = (input: string, before: string, after: string) => ({ input, before, after })
  const long = change(f('f(1)', 'x'.repeat(300) + 'before', 'x'.repeat(300) + 'after')); assert.match(long.before, /before$/); assert.match(long.after, /after$/)
  assert.equal(change(f('f(-0)', '0', '0')).note, "prints the same, but isn't equal")
  assert.equal(claimSentence('Replaces `a.B` in `x.js` e.g. here. Then more.'), 'Replaces `a.B` in `x.js` e.g. here.'); assert.equal(claimSentence('Claim missing: Clerk failed after one retry.'), undefined)
  assert.deepEqual([...publishedList('[{"repository":"A/b","number":3,"url":"https://github.com/A/b/pull/3"},"c/d#4"]')], ['a/b#3', 'c/d#4']); assert.equal(publishedList('[]').size, 0); assert.throws(() => publishedList('nothing here'), /names no pull request/)
  assert.deepEqual([400, 42000, 60000, 326000, 3600000, 5400000].map(duration), ['0.4 s', '42 s', '1 min', '5 min 26 s', '1 h', '1 h 30 min'])
})

test('a stand-in has no pages and no originals: the words stay, and it is said once; a real repository keeps its links and gaps', async t => {
  const pulls = {
    1: { verdict: verdict(1, 'changed', { origin: undefined, failures: [failure('f(1)', '1', '2')] }), outcome: outcome('commented', 'changed') },
    2: { verdict: verdict(2, 'kept', { origin: undefined }), outcome: merged() }, 3: { verdict: verdict(3, 'kept', { origin: undefined }), outcome: outcome('not merged', 'kept', { gate: refusedGate, reason: 'merge conflict with main at abc in x.js' }) },
    4: { verdict: verdict(4, 'cannot tell', { origin: undefined, reason: 'head failed' }), outcome: outcome('commented', 'cannot tell') } }
  const { md, html } = await report(t, { pulls, intake: null, standIn: true })
  for (const text of [md, html]) {
    assert.doesNotMatch(text, /https?:|[Oo]riginal not|Original\b|intake|Missing records/); assert.equal(text.match(/stand-ins on your own machine/g)?.length, 1); assert.equal(text.match(/originals/g)?.length, 1)
  }
  assert.match(md, /\n### #1: 1 of 12 results differs\n/); assert.match(md, /\nIn #1, `f\(1\)` gave/); assert.match(md, /\| Pull request \| Tests added \|.*\n.*\n\| #2  \| 12 \| OK on ddddddd \| eeeeeee \|/)
  assert.match(md, /The gate was ERROR on ddddddd/); assert.match(md, /\| Pull request \| Result \|/); assert.match(md, /\[verdict\.json\]\(me-lib-1\/verdict\.json\)/); assert.match(html, /<h3>#1: /)
  assert.match(md, /SonarQube and Tirion are stand-ins .*Tirion's tests were prepared/); assert.doesNotMatch(md, /on purpose/) // nobody stopped this one
  const real = (await report(t, { pulls, intake: null })).md
  assert.match(real, /\[#1\]\(https:\/\/github\.com\/me\/lib\/pull\/1\) \(original not recorded\), `f/); assert.match(real, /\| Pull request \| Original \| Result \|/); assert.doesNotMatch(real, /stand-in/)
  assert.equal(real.match(/intake\/lib\.json is missing/g)?.length, 4); assert.equal(real.match(/The original and its author aren't recorded\./g)?.length, 3)
})

test('stops of a practice run are said to be on purpose, those of a real run are not', async t => {
  const events: Line[] = [['01:00:00', 1, 'Clerk', 'clerk', 'start', 'clerk started'], ['01:01:00', 1, 'crew', 'clerk', 'crash', 'prior crew disappeared during clerk, attempt 0'], ['01:01:01', 1, 'Clerk', 'clerk', 'start', 'clerk continued'], end]
  assert.match((await report(t, { events, pulls: { 1: {} }, standIn: true })).md, /## What went wrong tonight\n\nThe plug test stops the crew on purpose, and so does whoever runs the practice shift, so the stops below are part of the test\.\n\n### #1: the crew was stopped/)
  assert.doesNotMatch((await report(t, { events, pulls: { 1: {} } })).md, /on purpose/)
})

test('a changed file that no check covers is named, and a record without the list reads as before', async t => {
  const files = [{ file: 'a.js', status: 'checked' }, { file: 'data.json', status: 'not checkable' }], reason = 'no check covers data.json, which this pull request also changes'
  const changed = { failures: [failure('f(1)', '2', '3')] }
  const pulls = (more: object) => ({ 1: { verdict: verdict(1, 'cannot tell', { reason, ...more }), outcome: outcome('commented', 'cannot tell', { reason }) }, 2: { verdict: verdict(2, 'changed', { ...changed, ...more }), outcome: outcome('commented', 'changed') } })
  const { md } = await report(t, { pulls: pulls({ files }) }), old = (await report(t, { pulls: pulls({}) })).md
  assert.match(section(md, "Couldn't tell"), /The pull request also changes a file that the tests can't check: 1 pull request\.[^]*No check covers data\.json, which this pull request also changes\./)
  assert.match(section(md, 'Needs a person'), /Besides, no check covers data\.json, which this pull request also changes\./)
  assert.doesNotMatch(old, /Besides/); assert.equal(md.replace('Besides, no check covers data.json, which this pull request also changes.\n\n', ''), old)
})

test('a line of only commas or semicolons has a group of its own', async t => {
  const reason = "head a.js:3: a line of only commas or semicolons can change a result, but it can't run by itself and no fault can be planted on it"
  const { md } = await report(t, { pulls: { 1: { verdict: verdict(1, 'cannot tell', { reason }), outcome: outcome('commented', 'cannot tell', { reason }) } } })
  assert.match(section(md, "Couldn't tell"), /A changed line holds only commas or semicolons, which no test can check by themselves: 1 pull request\.[^]*a\.js:3 in the new code: a line of only commas/i)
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
    assert.match(section(md, 'Needs a person'), /`invalidWeight\('heavy'\)`, `invalidWeight\(undefined\)` \| `true` \| `false` \| 3 \| 2 \|/); assert.match(section(md, 'Merged'), /\| #3 Simplify/)
    assert.match(section(md, 'What went wrong'), /### #2: the crew was stopped without warning while writing tests/); assert.match(section(md, 'What went wrong'), /### #6: the crew's tests were sent back twice/)
    assert.match(section(md, 'Every pull request'), /\| #4 .*out of scope/)
    for (const name of ['report.md', 'report.html', ...[2, 3, 4, 6].map(n => `practice-parcel-${n}/report.md`)]) assert.doesNotMatch(await text(name), /https?:/, name)
    for (const name of ['report.md', 'crew.log', ...[2, 3, 4, 6].map(n => `practice-parcel-${n}/report.md`)]) { const written = await text(name); assert.ok(written, name); assert.deepEqual(writtenOut(written), [], name) }
    const written = await run('report', '--run', 'practice').finished; assert.equal(written.stdout, 'runs/practice/report.md\nruns/practice/report.html\n'); assert.equal(await text('report.md'), md)
    assert.notEqual((await run('report').finished).code, 0); assert.match((await run('report', '--run', 'none').finished).output, /there is no folder runs\/none/)
  })
})
