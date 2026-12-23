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
async function killAt(f: Fixture, file: string) {
  const crew = f.start()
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
  assert.equal(count(log, /retry\s+waiting 0 s: Tirion cannot run: You have reached your usage limit/), 2)
  assert.equal(count(log, 'attempt 1 of 3'), 1); assert.equal(count(log, 'attempt 2 of 3'), 0); assert.equal(count(log, /resume/), 1)
  const { body } = forge.comments['1'][0]
  assert.doesNotMatch(body, /@|#\d|\/pull\/|\/home\/|github\.com/)
  assert.match(body, /\| `a\(1\)` \| `2` \| `3` \| the public entry \|/); assert.match(body, /node src\/cli\.ts reproduce 'runs\/night\/test-repo-1'/)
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

test('a service that stays away and an error in the crew end as cannot tell, and the shift goes on', async t => {
  const f = await shiftFixture(t, { 1: { change: 'a' }, 2: { change: 'b', noRef: true }, 3: { change: 'notes' } }, { tirion: { limits: 99 }, driver: { giveUpMs: 10, free: [0, 0, 500], diskPollMs: 20 } })
  await finish(f)
  const log = await f.log(), forge = await f.forge()
  assert.match(log, /put at the end of the queue: Tirion cannot run/)
  assert.equal((await f.outcome(1)).verdict, 'cannot tell'); assert.match((await f.outcome(1)).reason, /waited twice .* usage limit/)
  assert.equal((await f.outcome(2)).verdict, 'cannot tell'); assert.match((await f.outcome(2)).reason, /^the crew failed on this one/)
  assert.match(log, /an error in the crew, trying once more: cannot fetch the pull request/)
  assert.deepEqual(forge.labels, { 1: ['countersign: cannot tell'], 2: ['countersign: cannot tell'], 3: ['countersign: out of scope'] })
  assert.deepEqual(Object.keys(forge.comments), ['1', '2'].filter(n => forge.comments[n]?.length)); assert.equal((await f.outcome(3)).action, 'labelled only')
  assert.equal(count(log, 'only 0 MB of disk free'), 1); assert.match(log, /500 MB of disk free again/)
  assert.ok(log.indexOf('repo#3') < log.lastIndexOf('usage limit'))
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
  for (const name of ['crew.log', 'events.jsonl', 'test-repo-1/outcome.json', 'test-repo-1/verdict.json']) assert.ok(files.includes(`runs/night/${name}`), files)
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
