import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, writeFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fixture, until, cli } from './workflow-fixture.ts'
import { processes, sameProcess } from '../src/processes.ts'
import { homedir, userInfo } from 'node:os'
const exec = promisify(execFile)
const starts = (events: any[], step: string) => events.filter(e => e.event === 'start' && e.step === step && e.message === `${step} started`).length

test('real provider and Omega workflow reach changed, publish portable evidence, and reproduce', async t => {
  const f = await fixture(t, 'changed', { direct: true })
  const result = await f.start().finished
  assert.equal(result.code, 0, result.stderr)
  assert.match(result.stdout, /^changed\nCLAIM_ONLY_MARKER/, await readFile(path.join(f.artifacts, 'report.md'), 'utf8').catch(() => 'missing report') + '\n' + JSON.stringify(await f.events()))
  const verdict = JSON.parse(await readFile(path.join(f.artifacts, 'verdict.json'), 'utf8'))
  assert.equal(verdict.verdict, 'changed'); assert.equal(verdict.failures[0].before, '2'); assert.equal(verdict.failures[0].after, '3')
  const events = await f.events()
  for (const step of ['clerk', 'claim', 'pinner', 'tests', 'base', 'base-faults', 'head', 'verdict']) assert.equal(starts(events, step), 1, step)
  assert.equal(starts(events, 'head-faults'), 0)
  const calls = await f.calls()
  assert.deepEqual(calls.map(c => c.role), ['claim', 'pinner'])
  assert.ok(!calls[1].prompt.includes('CLAIM_ONLY_MARKER'))
  assert.ok(calls.every(c => !c.env.includes('COUNTERSIGN_TEST_SECRET')))
  const metric = JSON.parse(await readFile(path.join(f.artifacts, 'calls/pinner-1-0.json'), 'utf8'))
  assert.equal(metric.requests, 2); assert.equal(metric.inputTokens, 123); assert.equal(metric.cachedTokens, 23); assert.equal(metric.outputTokens, 31); assert.equal(metric.model, 'fixture-model')
  assert.ok(metric.wallMs > 0); assert.ok(metric.peakRssKb > 0)
  const report = await readFile(path.join(f.artifacts, 'report.md'), 'utf8')
  assert.match(report, /node src\/cli.ts reproduce/)
  assert.ok(!report.includes(homedir())); assert.ok(!report.includes(userInfo().username))
  const reproduced = await exec(process.execPath, [cli, 'reproduce', f.artifacts], { cwd: f.root })
  assert.match(reproduced.stdout, /f\(1\) \| 2 \| 3/)
  const again = await f.start().finished
  assert.equal(again.code, 0, again.stderr)
  assert.equal((await f.calls()).length, 2)
  assert.equal(starts(await f.events(), 'clerk'), 1)
})

test('kept runs the two-sided obligations and stops without repairs', async t => {
  const f = await fixture(t, 'kept')
  const result = await f.start().finished
  assert.equal(result.code, 0, result.stderr); assert.match(result.stdout, /^kept/)
  const events = await f.events()
  for (const step of ['clerk', 'claim', 'pinner', 'tests', 'base', 'base-faults', 'head', 'head-faults', 'verdict']) assert.equal(starts(events, step), 1, step)
})

test('two failed repairs settle cannot tell; one successful repair continues the same session', async t => {
  for (const succeeds of [false, true]) {
    const f = await fixture(t, 'kept', succeeds ? { repair: true } : { never: true })
    const result = await f.start().finished
    assert.equal(result.code, 0, result.stderr); assert.match(result.stdout, succeeds ? /^kept/ : /^cannot tell/)
    const calls = (await f.calls()).filter(c => c.role === 'pinner')
    assert.equal(calls.length, succeeds ? 2 : 3)
    assert.equal(new Set(calls.map(c => c.session)).size, 1)
    assert.match(calls[1].prompt, /Repair 1 of 2/); assert.match(calls[1].prompt, /base run 1 failed/)
    const events = await f.events()
    assert.equal(starts(events, 'clerk'), 1); assert.equal(starts(events, 'claim'), 1)
    assert.equal(starts(events, 'pinner'), succeeds ? 2 : 3)
  }
})

test('out of scope does not call either agent', async t => {
  const f = await fixture(t, 'out of scope')
  const result = await f.start().finished
  assert.equal(result.code, 0, result.stderr); assert.match(result.stdout, /^out of scope/)
  assert.equal((await f.calls()).length, 0)
  assert.equal(starts(await f.events(), 'verdict'), 1)
})

test('a missing claim after one retry is reported but cannot decide the verdict', async t => {
  const f = await fixture(t, 'changed', { claimFailures: 2 })
  const result = await f.start().finished
  assert.equal(result.code, 0, result.stderr); assert.match(result.stdout, /^changed\nClaim missing/)
  assert.deepEqual((await f.calls()).map(c => c.role), ['claim', 'claim', 'pinner'])
})

test('kill -9 during Tirion recovers its session even without registered child identities', async t => {
  const f = await fixture(t, 'kept', { hangFirst: true })
  const first = f.start()
  const calls = await until(f.calls, calls => calls.some(c => c.role === 'pinner'))
  const pinner = calls.find(c => c.role === 'pinner')!
  const identity = processes('/usr/bin/ps').find(p => p.pid === pinner.pid)!
  assert.ok(identity)
  first.child.kill('SIGKILL'); await first.finished
  assert.ok(processes('/usr/bin/ps').some(p => sameProcess(p, identity)), 'Tirion must survive the crew crash')
  const records = await readdir(path.join(f.state, 'processes'))
  for (const file of records.filter(f => f.endsWith('.json'))) {
    const full = path.join(f.state, 'processes', file), record = JSON.parse(await readFile(full, 'utf8'))
    if (!record.argv.includes('--session-id') || !record.argv.includes(pinner.session)) continue
    // Also simulate a guard that died before it could save the real child's id.
    const guard = record.processes.find((p: any) => p.pid === p.group)
    if (guard) { try { process.kill(guard.pid, 'SIGKILL') } catch {} }
    record.processes = []; await writeFile(full, JSON.stringify(record))
  }
  const [reviewId] = await readdir(path.join(f.state, 'reviews'))
  await writeFile(path.join(f.state, 'reviews', reviewId!, 'pinner/.git/index.lock'), '')
  const resumed = await f.start().finished
  assert.equal(resumed.code, 0, resumed.stderr); assert.match(resumed.stdout, /^kept/)
  assert.ok(!processes('/usr/bin/ps').some(p => sameProcess(p, identity)))
  const after = await f.calls()
  assert.deepEqual(after.map(c => c.role), ['claim', 'pinner', 'pinner'])
  assert.equal(after[1].session, after[2].session)
  assert.ok(!after[2].prompt.includes('Repair 1 of 2'), 'a crash must not consume a repair')
  const events = await f.events()
  assert.equal(starts(events, 'clerk'), 1); assert.equal(starts(events, 'claim'), 1); assert.equal(starts(events, 'pinner'), 2)
  assert.equal(starts(events, 'base'), 1)
  assert.ok(events.some(e => e.event === 'crash'))
  assert.ok(events.some(e => e.event === 'skipped' && e.step === 'clerk'))
})

test('kill -9 between faults resumes at the next fault, not the earlier steps', async t => {
  const f = await fixture(t, 'kept')
  const first = f.start(true)
  await until(() => readFile(path.join(f.root, 'fault-barrier'), 'utf8').catch(() => ''), Boolean)
  first.child.kill('SIGKILL'); await first.finished
  assert.equal((await f.events()).filter(e => e.data.fault).length, 1)
  const resumed = await f.start().finished
  assert.equal(resumed.code, 0, resumed.stderr); assert.match(resumed.stdout, /^kept/)
  const events = await f.events()
  for (const step of ['clerk', 'claim', 'pinner', 'tests', 'base', 'head', 'head-faults', 'verdict']) assert.equal(starts(events, step), 1, step)
  assert.equal(starts(events, 'base-faults'), 2)
  assert.equal(events.filter(e => e.data.fault).length, 2, 'one base and one head fault really ran')
  assert.equal(events.filter(e => e.event === 'skipped' && e.data.key?.includes(':fault:')).length, 1)
  assert.equal((await f.calls()).length, 2)
})

test('a second crew names the owner; SIGTERM ends children and leaves a resumable review', async t => {
  const f = await fixture(t, 'kept', { hangFirst: true })
  const first = f.start()
  const calls = await until(f.calls, calls => calls.some(c => c.role === 'pinner'))
  const pid = calls.find(c => c.role === 'pinner')!.pid
  const identity = processes('/usr/bin/ps').find(p => p.pid === pid)!
  const second = await f.start().finished
  assert.equal(second.code, 1); assert.match(second.stderr, new RegExp(`crew ${first.child.pid} is running test/repo#1`))
  assert.ok(processes('/usr/bin/ps').some(p => sameProcess(p, identity)))
  first.child.kill('SIGTERM')
  const stopped = await first.finished
  assert.equal(stopped.code, 143, stopped.stderr)
  assert.ok(!processes('/usr/bin/ps').some(p => sameProcess(p, identity)), 'SIGTERM left a child running')
  const resumed = await f.start().finished
  assert.equal(resumed.code, 0, resumed.stderr); assert.match(resumed.stdout, /^kept/)
  const events = await f.events()
  assert.ok(events.some(e => e.message.includes('SIGTERM')))
  assert.equal(starts(events, 'clerk'), 1); assert.equal(starts(events, 'claim'), 1); assert.equal(starts(events, 'pinner'), 2)
})
