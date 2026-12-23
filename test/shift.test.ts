import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import { hostname, userInfo } from 'node:os'
import path from 'node:path'
import { shiftFixture } from './shift-fixture.ts'
import { until, cli } from './workflow-fixture.ts'
const exec = promisify(execFile)
type Fixture = Awaited<ReturnType<typeof shiftFixture>>
const once = (list: string[]) => assert.equal(new Set(list).size, list.length, list.join(', '))
async function finish(f: Fixture, run?: string) {
  const result = await f.start(run).finished
  assert.equal(result.code, 0, `${result.output}\n${await f.log(run).catch(() => '')}`)
}
async function killAt(f: Fixture, file: string, run?: string) {
  const crew = f.start(run)
  await until(() => f.text(file), Boolean)
  crew.child.kill('SIGKILL'); await crew.finished
}
const count = (text: string, part: string | RegExp) => text.split(part).length - 1

// Every case has its own repository, state folder and crew.
describe('shift', { concurrency: 3 }, () => {
test('killed after the push and again after the merge landed: each happened once', async t => {
  const f = await shiftFixture(t, { 1: { change: 'a' } }, { stop: ['push', 'merge'], env: { COUNTERSIGN_FORGE_PREFIX: 'env TEST_PREFIX_SEEN={repository}' } })
  await killAt(f, 'stopped-push')
  await killAt(f, 'stopped-merge')
  await finish(f)
  const forge = await f.forge(), outcome = await f.outcome(1), log = await f.log()
  assert.deepEqual(forge.effects, ['push 1', 'merge 1'])
  assert.deepEqual(forge.labels['1'], ['countersign: kept']); assert.deepEqual(forge.comments, {})
  assert.equal((await f.calls()).length, 1)
  assert.match(log, /Gatekeeper\s+skipped\s+already there: the tests/); assert.match(log, /Gatekeeper\s+skipped\s+already there: merged/)
  assert.match(log, /crash\s+the crew stopped without warning during the merge/)
  // The commit: on the reviewed head, only the test file, the configured author, the head's date.
  const [commit] = outcome.commits, parents = (await f.git('log', '-1', '--format=%P', 'base')).split(' ')
  assert.equal(parents[1], commit); assert.equal(outcome.mergeCommit, await f.git('rev-parse', 'base'))
  assert.equal(await f.git('show', '--format=%an <%ae>', '--name-only', commit), 'Night Crew <crew@example.invalid>\n\ntest/countersign/pr-1-public.test.mjs')
  assert.equal(await f.git('show', '-s', '--format=%cI', commit), await f.git('show', '-s', '--format=%cI', `${commit}^`))
  assert.equal(outcome.action, 'merged'); assert.equal(outcome.gate.commit, commit); assert.equal(outcome.gate.status, 'OK')
  assert.match(log, new RegExp(`gate OK on ${commit.slice(0, 7)}, 0 new issues`))
  assert.deepEqual(outcome.tokens, { input: 200, cached: 0, output: 20 }); assert.ok(outcome.durationMs > 0); assert.ok(outcome.stateBytes > 0)
  // Credentials: every outside call has the prefix with its repository; Tirion, tests and saved files do not.
  assert.ok(forge.calls.every((c: string) => c.startsWith('test/repo ')), JSON.stringify(forge.calls))
  assert.ok((await f.calls()).every(c => c.prefix === undefined))
  assert.ok(!(await f.text('runs/night/events.jsonl')).includes('TEST_PREFIX_SEEN'))
  assert.deepEqual(await readdir(path.join(f.state, 'processes')), []); assert.deepEqual(await readdir(path.join(f.state, 'sessions')), [])
  const merge = (await f.events()).find(e => e.message.startsWith('already there: merged'))
  assert.match(merge.data.effect, /^[a-f0-9]{32}$/); assert.equal(merge.data.commit, commit); assert.equal(merge.data.gate, 'OK')
})

test('a usage limit uses no attempt; killed after the comment landed, it is there once and clean', async t => {
  const f = await shiftFixture(t, { 1: { change: 'aDiffers' } }, { stop: ['comment'], tirion: { limits: 2, claim: 'Thanks @someone, fixes other/repo#12, see #13 and https://github.com/other/repo/pull/14 in /home/someone/x.js' } })
  await mkdir(path.join(f.root, 'intake'))
  await f.json('intake/target.json', { 1: { repository: 'other/repo', number: 77, account: 'other', url: 'https://github.com/other/repo/pull/77', commit: 'c'.repeat(40), title: 'Rewrite a' } })
  await killAt(f, 'stopped-comment')
  await finish(f)
  const forge = await f.forge(), log = await f.log(), outcome = await f.outcome(1), calls = await f.calls()
  assert.deepEqual(forge.effects, ['comment 1']); assert.equal(await f.git('rev-parse', 'change-1'), await f.git('rev-parse', 'refs/pull/1/head'))
  assert.equal(calls.length, 3); once([...new Set(calls.map(c => c.session))]); assert.ok(calls.every(c => !c.prompt.includes('Repair 1 of 2')))
  assert.equal(count(log, /retry\s+waiting 0\.0 s: Tirion can't work: You have reached your usage limit/), 2)
  assert.equal(count(log, 'attempt 1 of 3'), 1); assert.equal(count(log, 'attempt 2 of 3'), 0); assert.equal(count(log, /resume/), 1)
  const { body } = forge.comments['1'][0]
  assert.doesNotMatch(body, /@|#\d|\/pull\/|\/home\/|github\.com/)
  assert.match(body, /3 results differ, grouped by what changed/); assert.match(body, /\| 1 \| `a\(1\)` \| `2` \| `3` \| 1 \|/); assert.match(body, /node src\/cli\.ts reproduce 'runs\/night\/test-repo-1'/)
  // A name with template literals is code in both tables, its backticks and backslashes visible.
  assert.ok(body.includes("| 2 | `` a(`x\\n`) ``<br>`a('someone number 12 \\| x')` | `'x\\n1'`<br>"), body)
  assert.ok((await f.text('runs/night/test-repo-1/report.md')).includes("| public | `` a(`x\\n`) `` | 'x\\n1' | 'x\\n2' |"))
  assert.match(body, /<!-- countersign [a-f0-9]{32} -->/)
  assert.deepEqual(forge.labels['1'], ['countersign: changed'])
  assert.equal(outcome.action, 'commented'); assert.equal(outcome.comment, 'https://example.invalid/comment')
  assert.equal(outcome.original.account, 'other')
  assert.match(await f.text('runs/night/test-repo-1/report.md'), /\[other\/repo pull request 77\]\(https:\/\/github\.com\/other\/repo\/pull\/77\)/)
  // Everything a report needs, small enough to publish, and still reproducible.
  const files = (await readdir(path.join(f.root, 'runs/night/test-repo-1'), { recursive: true, withFileTypes: true })).filter(e => e.isFile())
  const bytes = (await Promise.all(files.map(e => readFile(path.join(e.parentPath, e.name))))).reduce((sum, b) => sum + b.length, 0)
  assert.ok(bytes < 100000, `${bytes} bytes`)
  assert.match((await exec(process.execPath, [cli, 'reproduce', 'runs/night/test-repo-1'], { cwd: f.root })).stdout, /a\(1\) \| 2 \| 3/)
})

test('one folder for two pull requests: findings on our tests are repaired and merged, findings on the change are not', async t => {
  const own = [{ rule: 'javascript:S999', component: 'key:c.js', line: 2, message: 'Do not multiply here, see #5' }]
  const f = await shiftFixture(t, { 1: { change: 'a', unused: true }, 2: { change: 'c' } }, { sonar: { findings: { 2: own } } })
  await finish(f)
  const forge = await f.forge(), first = await f.outcome(1), second = await f.outcome(2), calls = await f.calls(1)
  assert.deepEqual(forge.effects, ['push 1', 'push 1', 'merge 1', 'push 2', 'comment 2'])
  assert.equal(calls.length, 2); assert.equal(calls[0].session, calls[1].session)
  assert.match(calls[1].prompt, /pr-1-public\.test\.mjs:5 javascript:S1481: Remove the unused/)
  assert.equal(first.commits.length, 2); assert.equal(await f.git('rev-parse', `${first.commits[1]}^`), first.commits[0]); assert.equal(first.gate.commit, first.commits[1])
  assert.ok(!(await f.git('show', 'base:test/countersign/pr-1-public.test.mjs')).includes('const unused'))
  assert.equal(second.action, 'not merged'); assert.equal(second.verdict, 'kept'); assert.match(second.reason, /c\.js:2 javascript:S999: Do not multiply/)
  assert.match(forge.comments['2'][0].body, /javascript:S999/); assert.doesNotMatch(forge.comments['2'][0].body, /#5/)
  assert.deepEqual(forge.labels, { 1: ['countersign: kept'], 2: ['countersign: kept'] })
  const [folder, ...more] = await readdir(path.join(f.state, 'targets'))
  assert.equal(more.length, 0); assert.deepEqual((await readdir(path.join(f.state, 'targets', folder!))).filter(n => !n.endsWith('.owner')).sort(), ['pinner', 'referee', 'repository.git'])
  // The first review's commits outlive the second.
  assert.match((await exec(process.execPath, [cli, 'reproduce', 'runs/night/test-repo-1'], { cwd: f.root })).stdout, /1 test: the same results on base and head/)
})

test('duplicated lines: ours are repaired, or named as ours; the change is only blamed when its own new lines are among them', async t => {
  const f = await shiftFixture(t, { 1: { change: 'a', copies: true }, 2: { change: 'c', copies: 'always' }, 3: { change: 'b' }, 4: { change: 'hNarrow' }, 5: { change: 'hOther' }, 6: { change: 'c', copies: true }, 7: { change: 'c', copies: 'stuck' } },
    { sonar: { duplicated: { 3: { 'b.js': [[3, 10]] }, 5: { 'h.js': [[1, 1]] } }, uncovered: [4], closed: [6] } })
  await finish(f)
  const forge = await f.forge(), calls = await f.calls(1), body = (n: number) => forge.comments[n][0].body
  assert.equal((await f.outcome(1)).action, 'merged'); assert.equal(calls.length, 2)
  assert.match(calls[1].prompt, /pr-1-public\.test\.mjs:6 new_duplicated_lines_density: 26 duplicated lines: 6-11, 30-49\nWhat helps against duplicated lines: .*template literals/)
  assert.equal((await f.calls(2)).length, 3); assert.equal((await f.outcome(2)).commits.length, 3)
  assert.match(body(2), /Why it wasn't merged: SonarQube objects to the tests that Countersign added, not to the change itself, which has no findings\. Left in the tests after two repairs: test\/countersign\/pr-2-public\.test\.mjs:6 .*6-11, 30-49\./)
  assert.match(body(3), /ERROR for the change itself \(new_duplicated_lines_density is 31\.1, limit 3\): b\.js:4 new_duplicated_lines_density: 1 duplicated line: 4\./)
  assert.match(body(4), /\(new_coverage is 0\.0, limit 80\)\. new_coverage: SonarQube doesn't say whose files this is about/)
  assert.match(body(5), /whose lines these are isn't known/)
  assert.match(body(6), /SonarQube doesn't show the duplicated lines of test\/countersign\/pr-6-public\.test\.mjs/)
  assert.match(body(7), /not to the change itself, which has no findings\. The repair of these tests failed: the test files didn't change\./)
  for (const n of [2, 4, 5, 6, 7]) assert.doesNotMatch(body(n), /for the change itself/)
  for (const n of [3, 4, 5, 6]) assert.equal((await f.calls(n)).length, 1)
  assert.equal(count(await f.log(), 'for the change itself'), 2) // said once when it stops, once as the outcome
  const report = await f.text('runs/night/report.md'), wrong = report.slice(report.indexOf('## What went wrong tonight'), report.indexOf('## Every pull request'))
  // 2: two repairs and the last refusal. 3 is the change's own line; whose lines 5 and 6 are isn't known.
  assert.deepEqual([...wrong.matchAll(/#(\d+)\]\(\S+\): SonarQube refused the crew's own tests/g)].map(m => m[1]).sort(), ['1', '2', '2', '2', '7']); assert.doesNotMatch(wrong, /#[356]\]/)
  assert.match(wrong, /The repair failed: The test files didn't change\./); assert.ok(!wrong.includes("The repair isn't finished"))
})

test('reviewed again with our tests on the branch: they are not the change, and are replaced, kept or removed', async t => {
  const f = await shiftFixture(t, { 1: { change: 'a', copies: 'stuck' }, 2: { change: 'c' }, 3: { change: 'b', direct: true } }, { sonar: { uncovered: [2, 3] } })
  await finish(f)
  assert.deepEqual((await f.forge()).effects, ['push 1', 'comment 1', 'push 2', 'comment 2', 'push 3', 'comment 3'])
  const old = await Promise.all([1, 2, 3].map(n => f.git('rev-parse', `change-${n}`)))
  // Now the tests on the branch would be too many lines, and would count as source.
  await f.json('target.json', { ...await f.load('target.json'), maxLines: 2, maxFiles: 1, excluded: [] })
  const tirion = await f.load('tirion.json')
  delete tirion.pulls[1].copies; delete tirion.pulls[3].direct
  await f.json('tirion.json', tirion); await f.json('sonar.json', {})
  const before = (await f.text('tirion-calls.jsonl')).split('\n').length - 1
  // Someone else's comment that carries our mark is not ours to change.
  const forge = await f.forge(), first1 = forge.comments['1'][0]
  forge.comments['1'].unshift({ ...first1, id: 998, user: { login: 'someone' } }); forge.comments['1'].push({ ...first1, id: 999, user: { login: 'someone' } }); forge.stop = ['update']
  await f.json('forge.json', forge)
  await killAt(f, 'stopped-update', 'second')
  await finish(f, 'second')
  assert.deepEqual((await f.forge()).effects.slice(6), ['push 1', 'merge 1', 'update 1', 'merge 2', 'update 2', 'push 3', 'merge 3', 'update 3'])
  const { comments } = await f.forge(), others = comments['1'].filter((c: any) => c.user.login === 'someone')
  assert.deepEqual(others.map((c: any) => c.body), [first1.body, first1.body])
  comments['1'] = comments['1'].filter((c: any) => !others.includes(c)); assert.equal(comments['1'].length, 1); assert.equal(comments['2'].length, 1); assert.equal(comments['3'].length, 1)
  assert.match(comments['1'][0].body, /it was merged\.\*\*\n\n1 test recorded[^]*Merged as \w{7}\. SonarQube's gate was OK on \w{7}/)
  assert.match(comments['1'][0].body, /\nEarlier, 23 December 2026 05:57 UTC: not merged, SonarQube objects to the tests/)
  assert.match(comments['2'][0].body, /\nEarlier, 23 December 2026 05:57 UTC: not merged, SonarQube's gate was ERROR \(new_coverage is 0\.0, limit 80\)/)
  for (const n of [1, 2, 3]) { assert.doesNotMatch(comments[n][0].body, /was(?:n't| not) merged/); assert.equal(comments[n][0].body.split('<!-- countersign ').length, 2) }
  assert.equal(count(await f.log('second'), 'already there: the comment'), 1); assert.equal((await f.outcome(1, 'second')).action, 'merged')
  // For a pull request answered before comments were updated: a person does it from the saved outcome.
  const fresh = await f.forge(), right = comments['2'][0].body
  fresh.comments['2'] = forge.comments['2']; await f.json('forge.json', fresh)
  const again = () => exec(process.execPath, [cli, 'recomment', '--run', 'second', 'test/repo#2'], { cwd: f.root })
  assert.equal((await again()).stdout, 'https://example.invalid/comment\n'); await again()
  assert.equal((await f.forge()).comments['2'][0].body, right); assert.equal((await f.forge()).effects.filter((e: string) => e === 'update 2').length, 2)
  const [first, second, third] = await Promise.all([1, 2, 3].map(n => f.outcome(n, 'second')))
  const shown = (commit: string) => f.git('show', '--format=%P %s', '--name-status', commit)
  assert.equal(await shown(first.commits[0]), `${old[0]} Replace the tests that record the behaviour this change keeps\n\nM\ttest/countersign/pr-1-public.test.mjs`)
  assert.deepEqual(second.commits, [old[1]]); assert.equal(second.gate.commit, old[1]); assert.match(await f.log('second'), /nothing to push: \w{7} already has these tests/)
  assert.equal(await shown(third.commits[0]), `${old[2]} Replace the tests that record the behaviour this change keeps\n\nD\ttest/countersign/pr-3-direct.test.mjs`)
  assert.deepEqual((await f.git('ls-tree', '-r', '--name-only', 'base', 'test/')).split('\n'), [1, 2, 3].map(n => `test/countersign/pr-${n}-public.test.mjs`))
  for (const n of [1, 2, 3]) {
    const clerk = await f.load(`runs/second/test-repo-${n}/clerk.json`)
    assert.deepEqual(clerk.files, [['a.js', 'c.js', 'b.js'][n - 1]]); assert.equal(clerk.lines, 2); assert.match(clerk.message, /^rewrite /)
    assert.doesNotMatch(await f.text(`runs/second/test-repo-${n}/diff.patch`), /countersign/)
  }
  const prompts = (await f.text('tirion-calls.jsonl')).split('\n').filter(Boolean).slice(before).map(line => JSON.parse(line))
  assert.equal(prompts.length, 6); assert.ok(prompts.every(c => c.prompt.includes('diff --git') && !c.prompt.includes('+import { test }')))
})

test('a merged result that asks for what the restriction refuses, and catches it, is not merged', async t => {
  const f = await shiftFixture(t, { 1: { change: 'hAsks' }, 2: { change: 'b' } })
  await finish(f)
  assert.equal((await f.outcome(1)).action, 'merged', (await f.outcome(1)).reason)
  // Alone, neither of them asks for anything.
  for (const n of [1, 2]) { const v = await f.load(`runs/night/test-repo-${n}/verdict.json`); assert.equal(v.verdict, 'kept'); assert.equal(v.evidence.refused, undefined) }
  const refused = /the merge with base at \w{7} fails 1 of 2 tests: b\(-2\) \(test\/countersign\/pr-2-public\.test\.mjs\): the restricted run refused reading \/etc\/hostname \(h\.js:2:\d+\)/
  assert.equal((await f.outcome(2)).action, 'not merged'); assert.match((await f.outcome(2)).reason, refused); assert.match(await f.log(), refused)
  assert.deepEqual((await f.forge()).effects.filter((e: string) => e.startsWith('merge')), ['merge 1'])
  assert.match(JSON.stringify(await f.load('runs/night/test-repo-2/merge-check.json')), /"ok":false.*the restricted run refused reading/)
})

test('a merge conflict, a merged result that fails, and a moved branch are not merged', async t => {
  const f = await shiftFixture(t, { 1: { change: 'hNarrow' }, 2: { change: 'hOther' }, 3: { change: 'b' }, 4: { change: 'c', moves: true } })
  await finish(f)
  const forge = await f.forge()
  assert.deepEqual(forge.effects.filter((e: string) => !e.startsWith('comment')), ['push 1', 'merge 1', 'push 2', 'push 3'])
  assert.match((await f.outcome(2)).reason, /merge conflict with base at \w{7} in h\.js/)
  assert.match((await f.outcome(3)).reason, /the merge with base at \w{7} fails 1 of 2 tests: b\(-2\)/)
  assert.match((await f.outcome(4)).reason, /someone moved the branch/)
  for (const n of [2, 3, 4]) { assert.equal((await f.outcome(n)).action, 'not merged'); assert.equal(forge.comments[n].length, 1); assert.deepEqual(forge.labels[n], ['countersign: kept']) }
  assert.equal(await f.git('rev-list', '--count', '--merges', 'base'), '1')
})

test('a late gate: the next one is reviewed in between, then the waiting one is merged', async t => {
  const f = await shiftFixture(t, { 1: { change: 'a' }, 2: { change: 'b' } }, { sonar: { held: [1] } })
  const crew = f.start()
  await until(f.events, events => events.some(e => e.pr === 'test/repo#2' && e.step === 'pinner'))
  assert.equal((await f.outcome(1)).action, 'kept, waiting for SonarQube'); assert.deepEqual((await f.forge()).labels['1'], ['countersign: kept'])
  await f.json('sonar.json', {})
  assert.equal((await crew.finished).code, 0)
  const events = await f.events(), log = await f.log()
  assert.deepEqual((await f.forge()).effects, ['push 1', 'push 2', 'merge 2', 'merge 1'])
  assert.equal(count(log, 'no SonarQube result for'), 1)
  assert.match(log, /merged with base at \w{7}: 2 tests in 2 files passed/)
  for (const step of ['pinner', 'base', 'head', 'publish']) assert.equal(events.filter(e => e.pr === 'test/repo#1' && e.message === `${step} started`).length, 1, step)
  assert.equal((await f.calls()).length, 2)
})

test('killed while one is waiting: it is still waiting afterwards, and both are merged once', async t => {
  const f = await shiftFixture(t, { 1: { change: 'a' }, 2: { change: 'b' } }, { sonar: { held: [1] }, tirion: { hang: 2 } })
  await killAt(f, 'hanging')
  await f.json('sonar.json', {})
  await finish(f)
  assert.deepEqual((await f.forge()).effects, ['push 1', 'push 2', 'merge 2', 'merge 1'])
  assert.equal((await f.calls(1)).length, 1); assert.equal((await f.calls(2)).length, 2)
  const log = await f.log()
  assert.match(log, /repo#2\s+crew\s+crash\s+the crew stopped without warning during the Pinner's attempt 1/)
  assert.match(log, /end of the shift: 2 of 2 reviewed, 2 merged, 0 changed behaviour/)
})

test('no project yet: said when the number changes; a later start of the same shift merges them', async t => {
  const f = await shiftFixture(t, { 1: { change: 'a' }, 2: { change: 'c' } }, { sonar: { missing: true }, gate: { waitMinutes: 5 } })
  await finish(f)
  let log = await f.log()
  assert.equal(count(log, 'SonarQube has no project key yet (404); 1 kept pull request is waiting for it'), 1)
  assert.equal(count(log, 'SonarQube has no project key yet (404); 2 kept pull requests are waiting for it'), 1)
  assert.match(log, /repo#1\s+crew\s+done\s+kept, waiting for SonarQube/)
  for (const n of [1, 2]) assert.equal((await f.outcome(n)).action, 'kept, waiting for SonarQube')
  assert.deepEqual((await f.forge()).effects, ['push 1', 'push 2'])
  await f.json('sonar.json', {})
  await finish(f); log = await f.log()
  assert.deepEqual((await f.forge()).effects, ['push 1', 'push 2', 'merge 1', 'merge 2']); assert.equal((await f.calls()).length, 2)
  await finish(f)
  assert.match(await f.log(), /this shift is finished/)
})

for (const [name, given, says] of [
  ['a gate that is not computed', { 'qualitygates/project_status': { projectStatus: { status: 'NONE', conditions: [] } } }, /SonarQube has no gate result for \w{7} yet: it says NONE; it stays waiting/],
  ['an answer without its fields', { 'issues/search': {} }, /SonarQube sent an unreadable answer for 0 minutes; it stays waiting/]
] as const) test(`${name} is no result: said in words, and merged by a later start`, async t => {
  const f = await shiftFixture(t, { 1: { change: 'a' } }, { sonar: { given } })
  await finish(f)
  const log = await f.log()
  assert.match(log, says); assert.doesNotMatch(log, /TypeError|not merging|an error in the crew/)
  assert.equal((await f.outcome(1)).action, 'kept, waiting for SonarQube'); assert.deepEqual((await f.forge()).effects, ['push 1'])
  await f.json('sonar.json', {})
  await finish(f)
  assert.equal((await f.outcome(1)).action, 'merged'); assert.deepEqual((await f.forge()).effects, ['push 1', 'merge 1'])
})

test('a later shift leaves out what an earlier one answered, says so once, and takes it in again without the label', async t => {
  const f = await shiftFixture(t, { 1: { change: 'aDiffers' }, 2: { change: 'b' }, 3: { change: 'c' } }, { tirion: { hang: 2 }, shift: { targets: [{ target: 'target.json', pulls: 'open' }] } })
  await f.json('forge.json', { ...await f.forge(), labels: { 1: ['bug', 'countersign: changed'], 3: ['other'] } })
  await killAt(f, 'hanging')
  await finish(f)
  let log = await f.log()
  assert.equal(count(log, 'answered in an earlier shift'), 1)
  assert.match(log, /repo#1 +crew +skipped +answered in an earlier shift: changed\n/)
  assert.match(log, /end of the shift: 2 of 2 reviewed, 2 merged, 0 changed behaviour/)
  assert.equal((await f.calls(1)).length, 0); assert.equal((await f.forge()).comments['1'], undefined)
  const report = await f.text('runs/night/report.md')
  assert.match(report, /The queue had 2 pull requests/); assert.ok(!report.includes('pull/1)'))
  // A person removes the label: a new shift reviews it. An explicit list needs no removal.
  await f.json('forge.json', { ...await f.forge(), labels: {} })
  await finish(f, 'second'); log = await f.log('second')
  assert.equal((await f.calls(1)).length, 1); assert.match(log, /end of the shift: 1 of 1 reviewed, 0 merged, 1 changed behaviour/)
  await f.json('shift.json', { ...await f.load('shift.json'), targets: [{ target: 'target.json', pulls: [1] }] })
  await finish(f, 'third')
  assert.equal((await f.calls(1)).length, 2); assert.ok(!(await f.log('third')).includes('earlier shift'))
})

test('killed after its own label landed while it waits for SonarQube: it stays in the queue and is merged', async t => {
  const f = await shiftFixture(t, { 1: { change: 'a' } }, { sonar: { held: [1] }, stop: ['label'], shift: { targets: [{ target: 'target.json', pulls: 'open' }] } })
  await killAt(f, 'stopped-label')
  assert.deepEqual((await f.forge()).labels['1'], ['countersign: kept'])
  await finish(f)
  assert.equal((await f.outcome(1)).action, 'kept, waiting for SonarQube')
  await f.json('sonar.json', {})
  await finish(f)
  assert.deepEqual((await f.forge()).effects, ['push 1', 'merge 1']); assert.ok(!(await f.log()).includes('earlier shift'))
})

test('the log is published with the state of the shift in words; a planted token stops publishing, not the shift', async t => {
  const f = await shiftFixture(t, { 1: { change: 'notes' } }, { shift: { publish: { repository: 'me/journal', branch: 'night', everyMinutes: 30 } } })
  const remote = path.join(f.root, 'me/journal.git'), git = async (...args: string[]) => (await exec('git', args, { cwd: remote })).stdout.trim()
  await mkdir(remote, { recursive: true }); await git('init', '-q', '--bare', '-b', 'main')
  const env = { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: `url.${f.root}/.insteadOf`, GIT_CONFIG_VALUE_0: 'https://github.com/' }
  Object.assign(process.env, env); t.after(() => { for (const key of Object.keys(env)) delete process.env[key] })
  await finish(f)
  assert.deepEqual((await git('log', '--format=%s|%an', 'night')).split('\n'), ['Night shift: 1 of 1 reviewed, 0 merged, 0 changed behaviour|Night Crew', 'Night shift: 0 of 0 reviewed, 0 merged, 0 changed behaviour|Night Crew'])
  const files = await git('ls-tree', '-r', '--name-only', 'night')
  for (const name of ['crew.log', 'events.jsonl', 'test-repo-1/outcome.json', 'test-repo-1/verdict.json', 'report.md', 'report.html']) assert.ok(files.includes(`runs/night/${name}`), files)
  assert.match(await git('show', 'night:runs/night/crew.log'), /end of the shift/)
  const published = await git('grep', '-iE', `${userInfo().username}|${hostname()}`, 'night').catch(() => ''); assert.equal(published, '')

  const token = 'ghp_' + 'a1B2'.repeat(9)
  await mkdir(path.join(f.root, 'runs/second'), { recursive: true }); await writeFile(path.join(f.root, 'runs/second/note.txt'), `token ${token}\n`)
  const before = await git('rev-parse', 'night')
  await finish(f, 'second')
  const log = await f.log('second')
  assert.equal(await git('rev-parse', 'night'), before)
  assert.equal(count(log, 'publishing stopped: note.txt contains a GitHub token'), 1); assert.ok(!log.includes(token))
  assert.match(log, /end of the shift: 1 of 1 reviewed/)
})
})
