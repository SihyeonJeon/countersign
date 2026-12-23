import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, writeFile, readdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fixture, until, cli } from './workflow-fixture.ts'
import { processes, sameProcess } from '../src/processes.ts'
import { homedir, userInfo } from 'node:os'
import { SqliteWorkflowRunStore } from '../src/omega.ts'
import { ownCommit } from '../src/own-commit.ts'
const exec = promisify(execFile)
const starts = (events: any[], step: string) => events.filter(e => e.event === 'start' && e.step === step && e.message === `${step} started`).length
// One new start and one continued one, told apart by the event alone, and the line people read.
async function goesOn(f: Awaited<ReturnType<typeof fixture>>, line: string, left: object) {
  const begun = (await f.events()).filter(e => e.event === 'start' && e.step === 'pinner' && e.role === 'Pinner')
  assert.deepEqual(begun.map(e => [e.message, e.attempt, e.data]), [['pinner started', 1, {}], ['pinner continued', 1, { continued: true, left }]])
  const log = await readFile(path.join(f.root, 'runs/test-run/crew.log'), 'utf8')
  assert.equal(log.match(/Pinner +start .*writing tests/g)?.length, 1)
  assert.ok(log.includes(`attempt 1 of 3 ${line}\n`), log)
}

// Each case owns its repositories, SQLite files, sessions and process registry.
// Overlap independent crews instead of serializing every CLI/Node startup.
describe('workflow', { concurrency: 2 }, () => {
test('real provider and Omega workflow reach changed, publish portable evidence, and reproduce', async t => {
  const f = await fixture(t, 'changed', { direct: true, cases: Array.from({ length: 78 }, (_, i) => [`f(${i})`, String(i + 1)]) })
  const running = f.start()
  const result = await running.finished
  // Guard against Omega's root import (~400 MiB extra), allowing GC/platform variation.
  assert.ok(running.peakRssKb < 450 * 1024, `crew peak RSS ${running.peakRssKb} KiB`)
  const [reviewId] = await readdir(path.join(f.state, 'reviews'))
  const store = await SqliteWorkflowRunStore.open(path.join(f.state, 'workflows.sqlite'))
  try {
    const records = await store.listByThread(reviewId!)
    assert.ok(records.length)
    const bytes = records.flatMap(record => record.run.checkpoints.map(checkpoint => Buffer.byteLength(JSON.stringify(checkpoint))))
    assert.ok(bytes.every(size => size < 100000), 'checkpoint exceeded 100 KB')
    t.diagnostic(`largest checkpoint ${Math.max(...bytes)} bytes; crew peak RSS ${running.peakRssKb} KiB`)
  } finally { store.close() }
  assert.equal(result.code, 0, result.stderr)
  assert.match(result.stdout, /^changed\nCLAIM_ONLY_MARKER/, await readFile(path.join(f.artifacts, 'report.md'), 'utf8').catch(() => 'missing report') + '\n' + JSON.stringify(await f.events()))
  const verdict = JSON.parse(await readFile(path.join(f.artifacts, 'verdict.json'), 'utf8'))
  assert.equal(verdict.verdict, 'changed'); assert.equal(verdict.failures[0].before, '1', JSON.stringify(verdict.failures[0])); assert.equal(verdict.failures[0].after, '2')
  assert.deepEqual(verdict.evidence.coverage, [{ side: 'base', file: 'module.js', line: 2, executed: true }, { side: 'head', file: 'module.js', line: 2, executed: true }])
  assert.equal(verdict.evidence.testNames.length, 156)
  for (const fault of verdict.evidence.faults) { assert.equal(fault.result, 'noticed'); assert.ok(fault.noticedBy.length > 0 && fault.noticedBy.length <= 3); assert.ok(fault.noticedBy[0].input && fault.noticedBy[0].before !== fault.noticedBy[0].after) }
  assert.ok(!JSON.stringify(verdict).includes('"output"'))
  // 156 failing tests are far more than a usual review has.
  const published = (await readdir(f.artifacts, { recursive: true, withFileTypes: true })).filter(e => e.isFile())
  const sizes = await Promise.all(published.map(async e => ({ name: e.name, bytes: (await readFile(path.join(e.parentPath, e.name))).length })))
  assert.ok(sizes.reduce((sum, s) => sum + s.bytes, 0) < 100000, JSON.stringify(sizes))
  assert.deepEqual(sizes.filter(s => s.name.endsWith('.log')).map(s => s.name.split('-')[0]), ['head'])
  t.diagnostic(`published ${sizes.reduce((sum, s) => sum + s.bytes, 0)} bytes`)
  const events = await f.events()
  assert.ok(!events.some(e => e.role === 'command' && e.data.kind === 'git'))
  assert.ok(events.some(e => e.step === 'claim' && e.event === 'done' && e.data.next === 'pinner'))
  for (let i = 1; i < events.length; i++) if (events[i].event === 'start' && events[i].message.endsWith(' started')) {
    const previous = events.slice(0, i).findLast(e => e.message.includes(' done'))
    if (previous) assert.ok(Date.parse(events[i].time) - Date.parse(previous.time) < 1000, 'checkpoint pause exceeded one second')
  }
  for (const step of ['clerk', 'claim', 'pinner', 'tests', 'base', 'base-faults', 'head', 'verdict']) assert.equal(starts(events, step), 1, step)
  assert.equal(starts(events, 'head-faults'), 0)
  const calls = await f.calls()
  assert.deepEqual(calls.map(c => c.role), ['claim', 'pinner'])
  assert.equal(calls[0].cwd, calls[1].cwd); assert.ok(calls[0].cwd.endsWith('/pinner'))
  assert.ok(!calls[1].prompt.includes('CLAIM_ONLY_MARKER'))
  assert.ok(calls.every(c => !c.env.includes('COUNTERSIGN_TEST_SECRET')))
  const metric = JSON.parse(await readFile(path.join(f.artifacts, 'calls/pinner-1-0.json'), 'utf8'))
  assert.equal(metric.requests, 2); assert.equal(metric.inputTokens, 123); assert.equal(metric.cachedTokens, 23); assert.equal(metric.outputTokens, 31); assert.equal(metric.model, 'fixture-model')
  assert.ok(metric.wallMs > 0); assert.ok(metric.peakRssKb > 0)
  const report = await readFile(path.join(f.artifacts, 'report.md'), 'utf8')
  assert.match(report, /node src\/cli.ts reproduce/)
  assert.equal(report.match(/node src\/cli.ts reproduce/g)?.length, 1)
  assert.ok(Buffer.byteLength(report) < 20000, 'reading report is too large')
  assert.ok(!report.includes('Commands executed')); assert.ok(!report.includes('coverage module.js'))
  assert.equal(report.match(/\| public \| f\(1\) \|/g)?.length, 1)
  assert.ok(!report.includes('| direct | f(1) |'))
  const human = await readFile(path.join(f.root, 'runs/test-run/crew.log'), 'utf8')
  assert.match(human, /^\d{4}-\d{2}-\d{2}\n/)
  assert.ok(!human.includes('{')); assert.ok(!human.includes('[clerk attempt=')); assert.ok(!human.includes('command'))
  assert.match(human, /Clerk\s+done\s+claims:.*tokens in/)
  assert.match(human, /Referee\s+verdict\s+changed:/)
  assert.ok(!report.includes(homedir())); assert.ok(!report.includes(userInfo().username))
  const reproduced = await exec(process.execPath, [cli, 'reproduce', f.artifacts], { cwd: f.root })
  assert.match(reproduced.stdout, /f\(1\) \| 2 \| 3/)
  const { countersign } = JSON.parse(await readFile(path.join(f.artifacts, 'replay.json'), 'utf8')), own = await ownCommit('/usr/bin/git', path.dirname(path.dirname(cli)))
  assert.equal(countersign?.commit, own?.commit); assert.notEqual(countersign?.commit, await f.git('rev-parse', 'HEAD'))
  assert.match(reproduced.stdout, /\n\nPlanted faults aren't tried again here, [^\n]*\n$/)
  if (own) assert.ok(reproduced.stdout.includes(`made by Countersign at commit ${own.commit}`))
  // Another saved result: the same table, the difference beside it, and exit code 1.
  const file = path.join(f.artifacts, 'verdict.json'), saved = await readFile(file, 'utf8'), other = JSON.parse(saved)
  other.failures.find((x: { input: string }) => x.input === 'f(1)').after = '4'
  await writeFile(file, JSON.stringify(other))
  await assert.rejects(exec(process.execPath, [cli, 'reproduce', f.artifacts], { cwd: f.root }), (error: any) => error.code === 1 && error.stdout === reproduced.stdout && /Not the same as the saved verdict, changed:\n- f\(1\): recorded 2 → 4, now 2 → 3\n/.test(error.stderr))
  await writeFile(file, saved)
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

test('a changed file that no check covers ends after one Pinner call, without planted faults', async t => {
  const f = await fixture(t, 'data file')
  const result = await f.start().finished
  assert.equal(result.code, 0, result.stderr); assert.match(result.stdout, /^cannot tell/)
  assert.deepEqual((await f.calls()).map(c => c.role), ['claim', 'pinner'])
  const v = JSON.parse(await readFile(path.join(f.artifacts, 'verdict.json'), 'utf8'))
  assert.equal(v.reason, 'no check covers data.json, which this pull request also changes'); assert.deepEqual(v.evidence.faults, [])
  assert.deepEqual(v.files, [{ file: 'data.json', status: 'not checkable' }, { file: 'module.js', status: 'checked' }])
  assert.match(await readFile(path.join(f.root, 'runs/test-run/crew.log'), 'utf8'), /base: no faults planted, since a changed file/)
})

test('a missing claim after one retry is reported but cannot decide the verdict', async t => {
  const f = await fixture(t, 'changed', { claimFailures: 2 })
  const result = await f.start().finished
  assert.equal(result.code, 0, result.stderr); assert.match(result.stdout, /^changed\nClaim missing/)
  assert.deepEqual((await f.calls()).map(c => c.role), ['claim', 'claim', 'pinner'])
})

test('kill -9 during Tirion recovers its session even without registered child identities', async t => {
  const f = await fixture(t, 'kept', { hangFirst: true, rememberWork: true, direct: true })
  const first = f.start()
  const calls = await until(f.calls, calls => calls.some(c => c.role === 'pinner'))
  const pinner = calls.find(c => c.role === 'pinner')!
  const identity = processes('/usr/bin/ps').find(p => p.pid === pinner.pid)!
  assert.ok(identity)
  const [reviewId] = await readdir(path.join(f.state, 'reviews'))
  await until(() => readFile(path.join(f.state, 'sessions', reviewId!, 'work-written'), 'utf8').catch(() => ''), Boolean)
  const checkout = path.join(f.state, 'reviews', reviewId!, 'pinner')
  const originalTests = await Promise.all(['public.test.mjs', 'direct.test.mjs'].map(file => readFile(path.join(checkout, file), 'utf8')))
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
  await writeFile(path.join(checkout, '.git/index.lock'), '')
  await writeFile(path.join(checkout, 'module.js'), 'throw new Error("discard interrupted source edit")')
  await writeFile(path.join(checkout, 'extra.txt'), 'discard this too')
  const resumed = await f.start().finished
  assert.equal(resumed.code, 0, resumed.stderr); assert.match(resumed.stdout, /^kept/)
  assert.ok(!processes('/usr/bin/ps').some(p => sameProcess(p, identity)))
  const after = await f.calls()
  assert.deepEqual(after.map(c => c.role), ['claim', 'pinner', 'pinner'])
  assert.equal(after[1].session, after[2].session)
  assert.match(after[2].prompt, /previous call was interrupted/)
  for (const [i, file] of ['public.test.mjs', 'direct.test.mjs'].entries()) {
    assert.ok(after[2].prompt.includes(`${file}: present`))
    assert.equal(await readFile(path.join(checkout, file), 'utf8'), originalTests[i])
  }
  await assert.rejects(readFile(path.join(checkout, 'extra.txt')), { code: 'ENOENT' })
  assert.ok(!after[2].prompt.includes('Repair 1 of 2'), 'a crash must not consume a repair')
  const events = await f.events()
  assert.equal(starts(events, 'clerk'), 1); assert.equal(starts(events, 'claim'), 1); assert.equal(starts(events, 'pinner'), 1)
  await goesOn(f, 'goes on in the same Tirion session: public.test.mjs and direct.test.mjs were there', { session: true, present: ['public.test.mjs', 'direct.test.mjs'], absent: [] })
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
  // One of its two faults was complete in the journal, so the step goes on with the other.
  assert.deepEqual(events.filter(e => e.event === 'start' && e.step === 'base-faults' && e.role !== 'command').map(e => !!e.data.continued), [false, true])
  assert.equal(events.filter(e => e.data.fault).length, 4, 'two base and two head faults really ran, each once')
  assert.equal(events.filter(e => e.event === 'skipped' && e.data.key?.includes(':fault:')).length, 1)
  assert.equal((await f.calls()).length, 2)
})

test('a second crew names the owner; SIGTERM ends children and leaves a resumable review', async t => {
  const f = await fixture(t, 'kept', { hangFirst: true, rememberWork: true })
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
  const resumedCall = (await f.calls()).at(-1)!
  assert.match(resumedCall.prompt, /public.test.mjs: present/)
  assert.match(resumedCall.prompt, /direct.test.mjs: absent/)
  const events = await f.events()
  assert.ok(events.some(e => e.message.includes('SIGTERM')))
  assert.equal(starts(events, 'clerk'), 1); assert.equal(starts(events, 'claim'), 1); assert.equal(starts(events, 'pinner'), 1)
  await goesOn(f, "goes on in the same Tirion session: public.test.mjs was there, direct.test.mjs wasn't", { session: true, present: ['public.test.mjs'], absent: ['direct.test.mjs'] })
})

test("the Pinner's line after a kill says what was left to go on with", async t => {
  const nothing = { session: false, present: [], absent: ['public.test.mjs', 'direct.test.mjs'] }
  for (const [session, file, line, left] of [
    [true, false, 'goes on in the same Tirion session: no test file was there yet', { ...nothing, session: true }],
    [false, true, "goes on in a new Tirion session, since no saved one was found: public.test.mjs was there, direct.test.mjs wasn't", { session: false, present: ['public.test.mjs'], absent: ['direct.test.mjs'] }],
    [false, false, 'begins again: no Tirion session and no test file was there to go on with', nothing]] as const) {
    const f = await fixture(t, 'kept', { hangFirst: true }), first = f.start(), folder = (id: string) => path.join(f.state, 'sessions', id)
    const [id] = await until(() => readdir(path.join(f.state, 'reviews')).catch(() => []), ids => ids.length > 0)
    await until(() => readFile(path.join(folder(id!), 'work-written'), 'utf8').catch(() => ''), Boolean)
    first.child.kill('SIGKILL'); await first.finished
    if (!session) await rm(path.join(folder(id!), `.countersign-${id}-pinner.session-alias.json`))
    if (!file) await rm(path.join(f.state, 'reviews', id!, 'pinner', 'public.test.mjs'))
    const resumed = await f.start().finished
    assert.equal(resumed.code, 0, resumed.stderr); assert.match(resumed.stdout, /^kept/)
    await goesOn(f, line, left)
  }
})
})
