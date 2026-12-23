import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { logger, oneLine } from '../src/log.ts'
import { parseProcess } from '../src/processes.ts'
import { rejectedModule, temporaryFolder } from '../src/runner.ts'
import { Recovery } from '../src/recovery.ts'
import type { Command } from '../src/contracts.ts'
import { saveArtifact, loadArtifact } from '../src/artifacts.ts'
import { forgePrefix, githubText, tirionUnavailable } from '../src/outside.ts'
import { scan } from '../src/journal.ts'
import { retryDelay } from '../src/shift.ts'
import { failureOutput } from '../src/publication.ts'

test('texts for GitHub notify nobody, mark no other pull request and name no local path', () => {
  for (const [text, expected] of [
    ['thanks @someone, see owner/repo#12 and #13', 'thanks someone, see [number removed] and [number removed]'],
    ['#@12 and o/r@#7 and GH-8', '[number removed] and [number removed] and [number removed]'],
    ['https://github.com/o/r/pull/4#issuecomment-1, github.com/o/r/issues/5', '[link removed], [link removed]'],
    ['[x](https://github.com/o/r/pull/4)', '[x]([link removed])'],
    ['throws at /home/me/crew/x.js:3 and /srv/crew/state/y', 'throws at [local path] and [local path]/state/y'],
    ['file:///tmp/a.js', '[local path]'],
    ["a('#ff') / b, 10 # 2, src/usr/x.js, runs/night/o-r-1", "a('#ff') / b, 10 # 2, src/usr/x.js, runs/night/o-r-1"]
  ]) assert.equal(githubText(text!, ['/srv/crew']), expected)
})

test('only a failed call that could not run is a wait, not an attempt', () => {
  const failed = (error: string, code = 1, timedOut = false) => tirionUnavailable({ code, timedOut, error })
  for (const error of ['You have hit your usage limit', 'Please sign in again', 'not logged in', 'connect ECONNREFUSED', '429 Too Many Requests', 'network is unreachable']) assert.ok(failed(error), error)
  assert.ok(failed('', 75))
  assert.ok(!failed('the step limit was reached')); assert.ok(!failed('usage limit', 143)); assert.ok(!failed('network', 1, true))
  assert.ok(!tirionUnavailable({ code: 0, success: true, error: 'the network login' }))
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(n => retryDelay(n) / 60000), [1, 2, 5, 10, 20, 20])
})

test('the credential prefix is words, with the repository of the call', () => {
  assert.deepEqual(forgePrefix('o/r', `with-token --repo {repository} 'a b' c\\ d`), ['with-token', '--repo', 'o/r', 'a b', 'c d'])
  assert.deepEqual(forgePrefix('o/r', ''), []); assert.throws(() => forgePrefix('o/r', "'open"), /unfinished/)
})

test('the scan names the file and the kind of thing', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'countersign-scan-')), machine = { home: '/home/worker', user: 'worker', host: 'box-7' }
  t.after(() => rm(root, { recursive: true, force: true }))
  const check = async (text: string) => { await writeFile(path.join(root, 'log.txt'), text); return (await scan(root, machine))?.kind }
  assert.equal(await check('homeworkers in a sandbox-77 used sk-short and https://example.com/a:b'), undefined)
  for (const [text, kind] of [['ghs_' + 'x1'.repeat(18), 'a GitHub token'], ['-----BEGIN OPENSSH PRIVATE ' + 'KEY-----', 'a private key'], ['Authorization: Bearer abcdefghijklmnop', 'an authorization header'], ['https://me:secret@host/x', 'a password in a URL'],
    ['in /home/worker/x', "this machine's home folder"], ['user worker ran', "this machine's user name"], ['on BOX-7.', "this machine's host name"]]) assert.equal(await check(text!), kind)
})

test('a failed run is published as readable text without Node frames, and cut', () => {
  const event = (type: string, data: object) => JSON.stringify({ type, data }) + '\n'
  const text = failureOutput(event('test:pass', { name: 'fine' }) + event('test:fail', { name: 'f(1)', details: { error: { message: 'x', stack: 'Error: 2 !== 3\n    at file:///repo/f.js:1:2\n    at node:internal/test:3' } } }) + 'plain\n')
  assert.equal(text, '✖ f(1)\n  Error: 2 !== 3\n      at file:///repo/f.js:1:2\nplain\n')
  assert.ok(failureOutput(event('test:stderr', { message: 'y'.repeat(99999) })).length < 13000)
})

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

const hostile = 200_000
function quickly<T>(work: () => T): T {
  const start = performance.now()
  const result = work()
  const elapsed = performance.now() - start
  assert.ok(elapsed < 500, `took ${elapsed.toFixed(0)} ms`)
  return result
}

test('log text folds whitespace around line breaks and keeps all other whitespace', async t => {
  for (const [text, expected] of [
    ['', ''], ['plain text', 'plain text'], ['two  spaces\tand a tab ', 'two  spaces\tand a tab '],
    ['a\nb', 'a b'], ['a \t\n\n  b', 'a b'], ['a\r\nb\rc', 'a b\rc'], ['\n a \n', ' a '], [' \n ', ' '],
    ['a\u00a0\n\u2028b\u2028c', 'a b\u2028c'], ['a  b \n c  d', 'a  b c  d'],
  ] as const) assert.equal(oneLine(text), expected, JSON.stringify(text))

  const root = await mkdtemp(path.join(tmpdir(), 'countersign-log-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const log = logger({ root, state: path.join(root, 'state'), artifacts: path.join(root, 'runs/run/pr'), pr: 'owner/mathjs#4', run: 'run' })
  const spaces = ' '.repeat(hostile)
  quickly(() => log.event('crew', 'done', undefined, { human: `a${spaces}b${spaces}\n${spaces}c` }))
  assert.ok((await readFile(path.join(root, 'runs/run/crew.log'), 'utf8')).endsWith(`a${spaces}b c\n`))
})

test('ps lines keep the exact command and reject anything that is not a complete line', () => {
  const columns = '  12   1  12 Fri Jun  5 10:00:00 2026  340 '
  const parsed = { pid: 12, parent: 1, group: 12, start: 'Fri Jun 5 10:00:00 2026', rss: 340 }
  for (const command of ['node a.js', 'sh -c  two  spaces ', '7 8 9', '[kworker/0:1]', 'x\ty', ''])
    assert.deepEqual(parseProcess(columns + command), { ...parsed, command }, JSON.stringify(command))
  assert.deepEqual(parseProcess(columns + ' \t node'), { ...parsed, command: 'node' })
  assert.deepEqual(parseProcess(columns + '\r'), { ...parsed, command: '' })
  for (const line of ['', 'PID PPID', columns.trimEnd(), columns.replace('340', '-'), columns.replace('10:00:00', '10:00') + 'node', columns + 'a\rb', columns + 'a\u2028b', columns + 'node\r'])
    assert.equal(parseProcess(line), undefined, JSON.stringify(line))

  const spaces = ' '.repeat(hostile)
  assert.equal(quickly(() => parseProcess(`${columns}${spaces}x\ry`)), undefined)
  assert.equal(quickly(() => parseProcess(`${columns}${spaces}x${spaces}`))?.command, 'x' + spaces)
})

test('a rejected module is named only when its own line says so', () => {
  for (const [text, expected] of [
    ['', undefined], ["module './a.js'", undefined],
    ["SyntaxError: The requested module './a.js' does not provide an export named 'f'", './a.js'],
    ['module "b" was not found', 'b'], ["module 'a' ok\nmodule 'b' not found", 'b'],
    ["module 'a' and module 'b' not found", 'a'], ["not found: module 'a'", undefined],
    ["module 'a'\nnot found", undefined], ["module 'a'\rnot found", undefined], ["module '' not found", undefined],
    ["module 'a module '\n b' not found", '\n b'],
  ] as const) assert.equal(rejectedModule(text), expected, JSON.stringify(text))

  const modules = "module 'x' ".repeat(Math.ceil(hostile / 11))
  assert.equal(quickly(() => rejectedModule(modules)), undefined)
  assert.equal(quickly(() => rejectedModule(`${modules}\nmodule 'y' not found`)), 'y')
})

test('a target command gets its own temporary folder and can ask for a longer limit', async t => {
  const state = await mkdtemp(path.join(tmpdir(), 'countersign-recovery-'))
  t.after(() => rm(state, { recursive: true, force: true }))
  await mkdir(path.join(state, 'processes'))
  const recovery = new Recovery(state, { node: process.execPath, npm: process.execPath, git: '/usr/bin/git', ps: '/usr/bin/ps', tirion: process.execPath }, 'test/repo#1', 'run')
  try {
    const argv: Command = [process.execPath, '-e', 'setTimeout(() => console.log(process.argv[1] === process.env.TMPDIR), 3000)', temporaryFolder]
    assert.equal((await recovery.exec(argv, state, 'target', undefined, 2000)).timedOut, true)
    argv.timeoutFactor = 10
    const longer = await recovery.exec(argv, state, 'target', undefined, 2000)
    assert.equal(longer.timedOut, false); assert.equal(longer.stdout.trim(), 'true')
  } finally { await recovery.close() }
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
