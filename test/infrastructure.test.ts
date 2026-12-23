import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { logger } from '../src/log.ts'
import { saveArtifact, loadArtifact } from '../src/artifacts.ts'

test('crew.log is aligned prose with UTC day headers, while events retain their fields', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'countersign-log-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const ctx = { root, state: path.join(root, 'state'), artifacts: path.join(root, 'runs/run/pr'), pr: 'owner/mathjs#4', run: 'run' }
  let time = new Date('2026-06-12T23:59:59Z')
  let log = logger(ctx, () => time)
  log.event('command', 'start git', undefined, { event: 'start', kind: 'git' })
  log.event('Clerk', 'clerk started', undefined, { event: 'start', human: 'reading the pull request' })
  log.event('Clerk', 'clerk done', 'claim', { event: 'done', human: '1 file, 6 faults to plant', humanNext: 'Clerk (claim)' })
  time = new Date('2026-06-13T00:00:01Z')
  log.event('Referee', 'fault completed', undefined, { event: 'done', human: false, fault: 'base:x:1' })
  log.event('Referee', 'base done', 'base-faults', { event: 'done', human: 'base: 41 tests passed twice', humanNext: 'faults on base' })
  // A new process/logger on the same day must not repeat the header.
  log = logger(ctx, () => time)
  log.event('crew', 'continuing checkpoint abc', 'pinner', { event: 'resume', human: 'from the checkpoint before the Pinner, attempt 1' })
  const human = await readFile(path.join(root, 'runs/run/crew.log'), 'utf8')
  assert.deepEqual(human.match(/^\d{4}-\d{2}-\d{2}$/gm), ['2026-06-12', '2026-06-13'])
  assert.match(human, /23:59:59Z  mathjs#4\s+Clerk\s+start\s+reading the pull request/)
  assert.match(human, /00:00:01Z  mathjs#4\s+Referee\s+done\s+base: 41 tests passed twice → faults on base/)
  assert.ok(!human.includes('git')); assert.ok(!human.includes('fault completed')); assert.ok(!human.includes('{'))
  const events = (await readFile(path.join(root, 'runs/run/events.jsonl'), 'utf8')).trim().split('\n').map(line => JSON.parse(line))
  assert.equal(events.length, 6)
  assert.equal(events[2].message, 'clerk done'); assert.equal(events[2].data.next, 'claim')
  assert.equal(events[2].pr, 'owner/mathjs#4'); assert.ok(!('human' in events[2].data))
})

test('large run details are stored once, round trip, and never enter checkpoint values', async t => {
  const state = await mkdtemp(path.join(tmpdir(), 'countersign-objects-'))
  t.after(() => rm(state, { recursive: true, force: true }))
  const ctx = { state }
  const run = { names: ['public:f(1)'], covered: { 'changed.js': [2] }, output: 'large output\n'.repeat(200000), ok: true }
  const evidence = { base: run, baseRuns: [run], faults: [{ attempts: [{ run }] }] }
  const saved = saveArtifact(ctx, evidence)
  assert.ok(Buffer.byteLength(JSON.stringify(saved)) < 100)
  const objects = await readdir(path.join(state, 'objects'))
  assert.equal(objects.length, 2, 'one run file and one compact evidence file')
  assert.deepEqual(loadArtifact(ctx, saved), evidence)
  assert.deepEqual(saveArtifact(ctx, evidence), saved)
  assert.equal((await readdir(path.join(state, 'objects'))).length, 2)
  await writeFile(path.join(state, 'objects', saved.$artifact), '{}')
  assert.throws(() => loadArtifact(ctx, saved), /fingerprint mismatch/)
  assert.throws(() => loadArtifact(ctx, { $artifact: '../escape.json' }), /invalid artifact reference/)
})
