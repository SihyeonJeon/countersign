import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { readdir } from 'node:fs/promises'
import { promisify } from 'node:util'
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

// Kept apart from shift.test.ts so that the two files run side by side.
describe('restarts and failing tools', { concurrency: 3 }, () => {
test('killed at the done line of every step: no finished step starts or ends again, and one verdict each', async t => {
  const f = await shiftFixture(t, { 1: { change: 'a', unused: true }, 2: { change: 'aDiffers' } })
  await f.json('kill-at-done.json', [])
  let kills = 0
  for (;; kills++) { const crew = await f.start().finished; if (crew.code === 0) break; assert.ok(crew.code === null && kills < 60, crew.output) }
  const events = await f.events(), log = await f.log(), forge = await f.forge()
  assert.ok(kills >= 25, `${kills} kills`)
  for (const pr of ['test/repo#1', 'test/repo#2']) {
    const of = (word: string) => events.filter(e => e.pr === pr && e.event === word && e.step !== 'crew' && e.role !== 'command' && !(e.role === 'Referee' && e.data.fault))
    once(of('start').map(e => `${e.step} ${e.attempt} ${e.message}`).filter(text => !/^(publish|gate|sonar-repair|merge-check|merge) /.test(text)))
    once(of('done').filter(e => !/^(publish|gate|sonar-repair|merge-check|merge) done/.test(e.message)).map(e => `${e.step} ${e.attempt} ${e.message}`))
    assert.equal(of('verdict').length, 1)
    // Each round of the push, the gate and the repair is a step of its own.
    const rounds = pr.endsWith('1') ? { publish: 2, gate: 2, 'sonar-repair': 1, 'merge-check': 1, merge: 1 } : { publish: 1 }
    for (const [step, n] of Object.entries(rounds)) for (const word of ['started', 'done']) assert.ok(events.filter(e => e.pr === pr && e.message === `${step} ${word}`).length <= n, `${step} ${word}`)
  }
  assert.equal(count(log, /Referee +verdict/), 2)
  const lines = log.split('\n').map(line => /^\S+Z +(\S+ +(?:Clerk|Pinner|Referee|Gatekeeper) +(?:start|done|verdict) .*)$/.exec(line)?.[1]).filter(line => line !== undefined)
  once(lines.filter(line => !line.includes('Tirion answered'))) // the repair is a second answer
  assert.match(log, /Referee\s+skipped\s+already done: the verdict, kept/); assert.match(log, /Clerk\s+skipped\s+already done: 1 file/)
  assert.deepEqual(forge.effects, ['push 1', 'push 1', 'merge 1', 'comment 2'])
  assert.equal((await f.calls()).length, 3); assert.equal((await f.outcome(1)).action, 'merged')
  // Without the time before the kills it would be shorter than the last start alone.
  const own = events.filter(e => e.pr === 'test/repo#1'), end = own.findIndex(e => e.message.startsWith('merged:') && e.data.effect)
  assert.ok(end > 0)
  const { durationMs } = await f.outcome(1), last = Date.parse(own[end].time) - Date.parse(own.slice(0, end).findLast(e => e.event === 'crash').time)
  assert.ok(durationMs > last, `${durationMs} ms in all, ${last} ms since the last crash`); t.diagnostic(`${durationMs} ms in all, ${last} ms since the last crash`)
})

test('a review on its own says why Tirion cannot work, stops with 75 and no verdict, and continues', async t => {
  const f = await shiftFixture(t, { 1: { change: 'a' } }, { tirion: { down: "Claude Code isn't signed in" } })
  const target = await f.load('target.json')
  await f.json('target.json', target)
  const stopped = await f.start('alone').finished
  assert.notEqual(stopped.code, 0); assert.match(stopped.output, /Claude Code isn't signed in/)
  assert.equal(await f.text('runs/alone/test-repo-1/verdict.json'), ''); assert.ok(!(await f.log('alone')).includes('cannot tell'))
  assert.match(await f.log('alone'), /stopped without a verdict: Tirion cannot work: Claude Code isn't signed in; the same command continues later/)
  await f.json('tirion.json', { ...await f.load('tirion.json'), down: undefined })
  await f.json('kill-at-done.json', [])
  let kills = 0, crew = await f.start('alone').finished
  for (; crew.code !== 0; kills++) { assert.ok(crew.code === null && kills < 20, crew.output); crew = await f.start('alone').finished }
  assert.ok(kills >= 8, `${kills} kills`); assert.match(crew.output, /kept/)
  const log = await f.log('alone')
  assert.equal(count(log, /Referee +verdict/), 1); assert.equal(count(log, 'running tests on head'), 1); assert.equal(count(log, 'attempt 1 of 3'), 1)
  // The command line, on the finished review and with another --run.
  const cliRun = (...args: string[]) => exec(process.execPath, [cli, 'review', '--target', 'target.json', '--state', 'state', ...args, 'test/repo#1'], { cwd: f.root })
  assert.match((await cliRun('--run', 'trial')).stdout, /already finished; its files are in runs\/alone\/test-repo-1\/\. --run trial was not used/)
})

test('a tool that stays away gives no verdict: end of the queue, set aside, and tried by a later start', async t => {
  const f = await shiftFixture(t, { 1: { change: 'a' }, 2: { change: 'b', noRef: true }, 3: { change: 'notes' } }, { tirion: { crash: [1] }, driver: { free: [0, 0, 500], diskPollMs: 20 } })
  await finish(f)
  const log = await f.log(), forge = await f.forge()
  assert.equal(count(log, /waiting 0\.0 s: Tirion crashed after .* with exit code 9 and no message/), 4)
  assert.equal(count(log, 'put at the end of the queue: Tirion crashed'), 1); assert.equal(count(log, 'set aside without a verdict, to be tried again later: Tirion crashed'), 1)
  assert.match(log, /repo#1\s+crew\s+done\s+no verdict yet, a later start tries again: Tirion crashed/)
  assert.equal((await f.outcome(1)).action, 'not finished'); assert.equal((await f.outcome(1)).verdict, null)
  assert.equal((await f.outcome(2)).verdict, 'cannot tell'); assert.match((await f.outcome(2)).reason, /^the crew failed on this one/)
  assert.match(log, /an error in the crew, trying once more: cannot fetch the pull request/)
  assert.deepEqual(forge.labels, { 2: ['countersign: cannot tell'], 3: ['countersign: out of scope'] })
  assert.deepEqual(Object.keys(forge.comments).filter(n => forge.comments[n].length), ['2']); assert.equal((await f.outcome(3)).action, 'labelled only')
  assert.equal(count(log, 'only 0 MB of disk free'), 1); assert.match(log, /500 MB of disk free again/)
  assert.ok(log.indexOf('repo#3') < log.lastIndexOf('Tirion crashed'))
  await f.json('tirion.json', { ...await f.load('tirion.json'), crash: [] })
  await finish(f)
  assert.equal((await f.outcome(1)).action, 'merged'); assert.equal(count(await f.log(), 'attempt 2 of 3'), 0)
})

test('after a crash the hours still count from the first start, and a waiting pull request is still merged', async t => {
  const f = await shiftFixture(t, { 1: { change: 'a' }, 2: { change: 'b' }, 3: { change: 'c' } }, { sonar: { held: [1] }, tirion: { hang: 2 }, shift: { hours: 6 } })
  await killAt(f, 'hanging')
  const [name] = await readdir(path.join(f.state, 'shifts')), saved = await f.load(`state/shifts/${name}`)
  assert.ok(saved.queue[0].parked && Date.now() - saved.startedAt < 120000)
  await f.json(`state/shifts/${name}`, { ...saved, startedAt: saved.startedAt - 7 * 3600000 }) // seven hours pass
  await f.json('sonar.json', {})
  await finish(f)
  const log = await f.log()
  assert.deepEqual((await f.forge()).effects, ['push 1', 'push 2', 'merge 2', 'merge 1'])
  assert.match(log, /repo#3\s+crew\s+done\s+not reached/); assert.equal((await f.calls(3)).length, 0)
})
})
