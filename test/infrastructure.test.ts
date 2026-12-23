import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { logger, oneLine, relativeText } from '../src/log.ts'
import { parseProcess } from '../src/processes.ts'
import { rejectedModule } from '../src/runner.ts'
import { Recovery } from '../src/recovery.ts'
import type { Command } from '../src/contracts.ts'
import { saveArtifact, loadArtifact } from '../src/artifacts.ts'
import { forgePrefix, githubText, sendable, tirionFailure } from '../src/outside.ts'
import { scan } from '../src/journal.ts'
import { retryDelay } from '../src/shift.ts'
import { failureOutput } from '../src/publication.ts'
import { groupFailures, groupTable } from '../src/verdict.ts'
import { Forge } from '../src/forge.ts'
import { clerk } from '../src/clerk.ts'
import { Sonar } from '../src/sonar.ts'
import { earlierLines } from '../src/gatekeeper.ts'
import type { Context } from '../src/contracts.ts'

test('an error of a GraphQL answer is a failure of GitHub, not an empty list of comments', async () => {
  const ask = (value: unknown, exitCode = 0) => new Forge({ root: '/', pr: 'o/r#1', target: { pullRequests: { repository: 'o/r', command: [process.execPath] } } } as unknown as Context,
    { exec: async () => ({ stdout: typeof value === 'string' ? value : JSON.stringify(value), stderr: '', exitCode, timedOut: false }) } as unknown as Recovery).ourComments()
  const none = { data: { repository: { pullRequest: null } } }
  for (const code of [0, 1]) await assert.rejects(ask({ ...none, errors: [{ type: 'RATE_LIMITED', message: 'too many' }] }, code), /INFRASTRUCTURE: GitHub: too many/)
  await assert.rejects(ask({ message: 'Bad credentials', status: '401' }, 1), /INFRASTRUCTURE: GitHub: Bad credentials/)
  for (const value of [none, '']) await assert.rejects(ask(value), /INFRASTRUCTURE: GitHub/)
  await assert.rejects(ask({ ...none, errors: [{ type: 'NOT_FOUND', message: 'no such pull request' }] }, 1), /^Error: UNCLEAR INFRASTRUCTURE: GitHub: no such pull request$/)
})

test('a fetch that GitHub refuses is waited for a little, one without a connection longer, a missing pull request not', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'countersign-fetch-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const url = "fatal: unable to access 'https://github.com/o/r/': "
  for (const [stderr, start] of [
    ['remote: Repository not found.\nfatal: repository not found', 'UNCLEAR INFRASTRUCTURE: '], ...[401, 403, 404].map(status => [`${url}The requested URL returned error: ${status}`, 'UNCLEAR INFRASTRUCTURE: ']),
    ["fatal: could not read Username for 'https://github.com': terminal prompts disabled", 'UNCLEAR INFRASTRUCTURE: '], ["fatal: Authentication failed for 'https://github.com/o/r/'", 'UNCLEAR INFRASTRUCTURE: '],
    [`${url}The requested URL returned error: 503`, 'INFRASTRUCTURE: '], [`${url}Could not resolve host: github.com`, 'INFRASTRUCTURE: '],
    ["fatal: couldn't find remote ref refs/pull/1/head", '']
  ]) {
    const ctx = { root, pr: 'o/r#1', artifacts: path.join(root, 'run'), mirror: path.join(root, 'mirror'), target: { repository: 'x', branch: 'main' },
      exec: async (argv: string[]) => ({ exitCode: argv[1] === 'fetch' ? 128 : 0, stdout: '', stderr, durationMs: 1 }) } as unknown as Context
    await assert.rejects(clerk(ctx), error => String(error).startsWith(`Error: ${start}can't fetch the pull request: `), stderr)
  }
})

test('an answer of SonarQube without its fields is unreadable, and only OK and ERROR are results of the gate', async () => {
  const complete: Record<string, unknown> = { 'project_pull_requests/list': { pullRequests: [{ key: '1', commit: { sha: 'abc' } }] }, 'qualitygates/project_status': { projectStatus: { status: 'ERROR', conditions: [{ status: 'ERROR', metricKey: 'new_duplicated_lines_density' }] } },
    'issues/search': { total: 0, issues: [] }, 'hotspots/search': { hotspots: [] }, 'duplications/show': { duplications: [], files: {} } }
  const read = (more: Record<string, unknown>) => new Sonar({ url: 'https://sonar.invalid', project: 'key', pollSeconds: 1, waitMinutes: 1 }, new AbortController().signal,
    (async (url: string) => Response.json({ ...complete, ...more }[new URL(url).pathname.replace('/api/', '')])) as typeof fetch).read(1, 'abc', ['a.js'])
  assert.equal((await read({})).reading?.status, 'ERROR')
  for (const endpoint of Object.keys(complete)) for (const answer of [{}, null, []]) await assert.rejects(read({ [endpoint]: answer }), /^Error: SonarQube sent an unreadable answer$/, `${endpoint} ${JSON.stringify(answer)}`)
  for (const more of [{ 'issues/search': { total: 1, issues: [null] } }, { 'issues/search': { issues: [] } }, { 'duplications/show': { duplications: [{}] } }, { 'qualitygates/project_status': { projectStatus: { status: 'ERROR', conditions: [{}] } } }])
    await assert.rejects(read(more), /^Error: SonarQube sent an unreadable answer$/, JSON.stringify(more))
  for (const [status, none] of [['NONE', 'NONE'], ['WARN', 'WARN'], ['', 'nothing'], [undefined, 'nothing'], [null, 'nothing']])
    assert.deepEqual(await read({ 'qualitygates/project_status': { projectStatus: { status } } }), { seen: 'abc', none })
})

test('an earlier comment is read in the wording of today and in the one before', () => {
  const said = (body: string) => earlierLines({ body, updatedAt: '2026-12-23T05:57:00Z' } as Parameters<typeof earlierLines>[0])
  const reason = "SonarQube's gate is ERROR (new_coverage is 0.0, limit 80)."
  for (const [title, why] of [['it was not merged automatically', 'Why it was not merged'], ["it wasn't merged automatically", "Why it wasn't merged"]])
    assert.deepEqual(said(`**This change keeps the behaviour that was tested, but ${title}.**\n\n${why}: ${reason}`), ["Earlier, 23 December 2026 05:57 UTC: not merged, SonarQube's gate was ERROR (new_coverage is 0.0, limit 80)."])
  for (const title of ['could not', "couldn't"]) assert.deepEqual(said(`**The tests ${title} establish whether this change keeps behaviour.**\n\nWhat is missing: no test reached line 3.`), ["Earlier, 23 December 2026 05:57 UTC: the tests couldn't tell, no test reached line 3."])
})

test('differing results are grouped by kind, with the plainest input, public groups first', () => {
  const f = (input: string, before: string, after: string, level: 'public' | 'direct' = 'public') => ({ input, before, after, level, kind: 'assertion' as const, error: 'x' })
  const wrong = (type: string) => `throws TypeError: Unexpected argument (expected: number, actual: ${type}, index: 1)`
  const { groups, otherGroups } = groupFailures([
    ...['f(1)', 'f(2)', 'f(3)'].map(input => f(input, '1', "'1'", 'direct')),
    f('f(Symbol(`s`))', 'NaN', wrong('symbol')), f('f({ valueOf() { throw 1 } })', 'NaN', wrong('Object')), f('f(unit)', 'NaN', wrong('Unit'), 'direct'), f('f(/x/)', 'NaN', 'throws TypeError: Unexpected argument (expected: num…'),
    f('f("abc")', 'NaN', 'throws Error: Cannot convert "abc" to a number'), f('f("2 cm")', 'NaN', 'throws Error: Cannot convert "2 cm" to a number'), f('g(x)', 'NaN', 'throws Error: Cannot convert "other" to a number'),
    f('f(6n)', 'throws TypeError: no BigInt', '2n')])
  assert.deepEqual(groups.map(g => [g.results, g.public, g.examples[0]!.input]), [[4, 3, 'f(/x/)'], [2, 2, 'f("abc")'], [1, 1, 'g(x)'], [1, 1, 'f(6n)'], [3, 0, 'f(1)']])
  assert.equal(otherGroups, 0)
  const kinds = ['1', '1n', 'NaN', 'undefined', 'null', 'true', "'a'", '[ 1 ]', '{ a: 1 }', 'Map(1) { 1 => 2 }', '[Function: f]', '2026-12-23T00:00:00.000Z', 'Range { start: 1 }', '[class A]', 'Symbol(s)']
  const many = groupFailures(kinds.flatMap(kind => [f('f(1)', '1', kind), f('f(2)', '2', kind)]))
  assert.equal(many.groups.length, 12); assert.equal(many.otherGroups, 3)
  assert.equal(groupTable(many).at(-1), '3 smaller groups hold the other 6 results.')
  assert.equal(groupTable(groupFailures([{ input: 'x.mjs', level: 'direct', kind: 'load', error: 'the file no longer loads\nmore' }])).at(-1), '| 1 | `x.mjs` | `the test file runs` | `the file no longer loads` | 0 |')
})

test('texts for GitHub notify nobody, mark no other pull request and name no local path', () => {
  for (const [text, expected] of [
    ['thanks @someone, see owner/repo#12 and #13', 'thanks someone, see owner/repo number 12 and number 13'],
    ['#@12 and GH-8', 'number 12 and GH 8'],
    ['https://github.com/o/r/pull/4#issuecomment-1, github.com/o/r/issues/5', 'pull request 4 of o/r, issue 5 of o/r'],
    ['[x](https://github.com/o/r/commit/0123456789abcdef)', '[x](commit 0123456789abcdef of o/r)'],
    ['throws at /home/me/crew/x.js:3 and /srv/crew/state/y', 'throws at [local path] and [local path]/state/y'],
    ['file:///tmp/a.js', '[local path]'],
    ["a('#ff') / b, 10 # 2, src/usr/x.js, runs/night/o-r-1", "a('#ff') / b, 10 # 2, src/usr/x.js, runs/night/o-r-1"]
  ]) { assert.equal(githubText(text!, ['/srv/crew']), expected); assert.equal(sendable(expected!, ['/srv/crew']), expected) }
  for (const text of ['GH-4', '@me', 'o/r#1', 'https://github.com/o/r/issues/5', 'in /home/me/x', 'in /srv/crew/x']) assert.throws(() => sendable(text, ['/srv/crew']), /refusing to send/, text)
})

test('a path becomes one mark, wherever the temporary folder is', t => {
  const before = process.env.TMPDIR
  t.after(() => { if (before === undefined) delete process.env.TMPDIR; else process.env.TMPDIR = before })
  for (const folder of [undefined, '/tmp', '/tmp/session/1', '/data/temporary']) {
    if (folder === undefined) delete process.env.TMPDIR; else process.env.TMPDIR = folder
    for (const [text, expected] of [
      ['file:///tmp/a.js', '[local path]'],
      ['at file:///tmp/session/1/a.js:3 and file:///srv/crew/b.js', 'at [local path] and [local path]'],
      ['file:/@//srv/crew/a.js', '[local path]'], // a file address only after the first pass
      ['/opt/copy/srv/crew/a.js', '[local path]'],
      [`${tmpdir()}/a.js`, tmpdir().startsWith('/tmp') ? undefined : '[local path]/a.js']
    ]) {
      const result = githubText(text!, ['/srv/crew'])
      if (expected) assert.equal(result, expected, `${text} with TMPDIR ${folder}`)
      assert.doesNotMatch(result.replaceAll('[local path]', ''), /path\]|\/tmp|\/data/, `${text} with TMPDIR ${folder}`)
      assert.equal(githubText(result, ['/srv/crew']), result); assert.equal(sendable(result, ['/srv/crew']), result)
    }
  }
})

test('what Tirion says when it fails names the reason; an unknown one is marked as such', () => {
  const failed = (error: string, more: object = {}) => tirionFailure({ code: 1, ms: 3200, classification: 'failure', error, ...more })
  // Real texts of Tirion 0.6.0: first with a Claude plan, then with a ChatGPT sign-in, then for either.
  for (const error of ["Claude Code isn't signed in", "Your Claude plan's limit is reached", "Fable's weekly limit reached", "provider stream failed: Claude's service didn't take the request · try again in a moment; gave up after 5 reconnect attempts over 21s; try again",
    'Your ChatGPT sign-in expired', 'OpenAI no longer accepts your ChatGPT sign-in', 'quota exhausted; resets in 2h 10m (18:40)', 'reached your weekly (7-day) usage limit',
    "Choose primary credentials in this Provider profile's Authentication settings", "Couldn't reach the provider after retrying", 'not signed in']) {
    assert.deepEqual(failed(error), { reason: `Tirion can't work: ${error}`, unclear: false })
  }
  assert.deepEqual(failed('', { code: 75, classification: 'connection_lost' }), { reason: 'Tirion lost the connection to its provider after 3.2 s', unclear: false })
  assert.deepEqual(failed("agent error: the run's time limit ended it while the provider was being retried (--timeout 40s): connection lost", { code: 143, classification: 'cancelled', timedOut: true, ms: 40000 }),
    { reason: 'Tirion ran out of its time after 40.0 s, without a connection to its provider', unclear: false })
  assert.deepEqual(failed('', { code: 143, timedOut: true, ms: 900000 }), { reason: 'Tirion ran out of its time after 15 minutes', unclear: true })
  assert.deepEqual(failed('', { classification: 'incomplete', outcome: 'recovery_exhausted' }), { reason: 'Tirion stopped with unfinished work after 3.2 s (recovery_exhausted)', unclear: true })
  assert.deepEqual(failed('', { code: 139, classification: undefined }), { reason: 'Tirion crashed after 3.2 s, with exit code 139 and no message', unclear: true })
  assert.equal(failed('provider stream failed: invalid_prompt: Invalid prompt: your prompt was flagged as potentially violating our usage policy').unclear, true)
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(n => retryDelay(n) / 60000), [1, 2, 5, 10, 20, 20])
})

test('a start removes the temporary folders of a killed crew and says which locks it removed', async t => {
  const state = await mkdtemp(path.join(tmpdir(), 'countersign-recovery-')), dead = path.join(tmpdir(), 'countersign-run-4194999-abcdef'), alive = path.join(tmpdir(), `countersign-run-${process.pid}-abcdef`)
  t.after(async () => { for (const folder of [state, dead, alive]) await rm(folder, { recursive: true, force: true }) })
  for (const folder of [dead, alive, path.join(state, 'homes/command-abc'), path.join(state, 'repo/.git/refs')]) await mkdir(folder, { recursive: true })
  await writeFile(path.join(state, 'repo/.git/index.lock'), ''); await writeFile(path.join(state, 'repo/.git/refs/x.lock'), '')
  const recovery = new Recovery(state, { node: process.execPath, npm: process.execPath, git: '/usr/bin/git', ps: '/usr/bin/ps', tirion: '' }, 'test/repo#1', 'run'), said: unknown[] = []
  recovery.event = (_role, _message, _next, extra) => { said.push(extra?.human) }
  try { await recovery.recover([path.join(state, 'repo')]) } finally { await recovery.close() }
  assert.deepEqual(said, ['removed 2 stale Git locks a stopped Git command left behind'])
  assert.deepEqual(await readdir(path.join(state, 'repo/.git')), ['refs'])
  await assert.rejects(readdir(dead), { code: 'ENOENT' }); await readdir(alive)
  await assert.rejects(readdir(path.join(state, 'homes')), { code: 'ENOENT' })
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

test('a failed run is cleaned of local paths before it is cut, so no half path is left', () => {
  const root = '/work/some/crew', ctx = { root, state: `${root}/state`, artifacts: `${root}/runs/run/pr` }
  // The cut falls at every place of one of the paths.
  for (let n = 0; n < 40; n++) {
    const text = failureOutput(`${'y'.repeat(n)}\n${`at ${root}/a.js:1\n`.repeat(2000)}`, text => relativeText(text, ctx))
    assert.match(text, /cut here/); assert.doesNotMatch(text, /\/w|some|crew/)
  }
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
  const start = process.cpuUsage() // not the clock: other tests run beside this one
  const result = work()
  const { user, system } = process.cpuUsage(start), elapsed = (user + system) / 1000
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

test('a target command can ask for a longer limit', async t => {
  const state = await mkdtemp(path.join(tmpdir(), 'countersign-recovery-'))
  t.after(() => rm(state, { recursive: true, force: true }))
  await mkdir(path.join(state, 'processes'))
  const recovery = new Recovery(state, { node: process.execPath, npm: process.execPath, git: '/usr/bin/git', ps: '/usr/bin/ps', tirion: process.execPath }, 'test/repo#1', 'run')
  try {
    const argv: Command = [process.execPath, '-e', 'setTimeout(() => console.log(true), 3000)']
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
