import { test } from 'node:test'
import assert from 'node:assert/strict'
import { access, chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { execFileSync, spawn } from 'node:child_process'
import os from 'node:os'
import path from 'node:path'
import { intake, pullNumbers } from '../src/intake.ts'
import { harmless } from '../src/outside.ts'
import type { IntakeOptions, Row } from '../src/intake.ts'

// Its own entry, so that this file does not depend on the rest of the crew loading.
const command = ['--input-type=module', '-e', `import { intakeCommand } from ${JSON.stringify(new URL('../src/intake.ts', import.meta.url).href)}; await intakeCommand(process.argv.slice(1))`, '--']
const date = '1700000000 +0530'
const clean = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' }
delete (clean as NodeJS.ProcessEnv).COUNTERSIGN_FORGE_PREFIX; delete process.env.COUNTERSIGN_FORGE_PREFIX
const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: {
  ...clean, GIT_AUTHOR_NAME: 'Ada Author', GIT_AUTHOR_EMAIL: 'ada@example.invalid', GIT_AUTHOR_DATE: date, GIT_COMMITTER_NAME: 'Ada Author', GIT_COMMITTER_EMAIL: 'ada@example.invalid', GIT_COMMITTER_DATE: date } }).trim()

// Only the calls intake may make: list our pull requests and create one.
const fakeGitHub = `import { readFileSync, writeFileSync, existsSync } from 'node:fs'
const [file, ...args] = process.argv.slice(2), db = JSON.parse(readFileSync(file, 'utf8'))
db.calls.push(args.join(' '))
const save = () => writeFileSync(file, JSON.stringify(db))
const list = /^api repos\\/us\\/project\\/pulls\\?state=all&sort=created&direction=asc&per_page=100&page=(\\d+)$/.exec(args.join(' '))
if (list) { save(); console.log(JSON.stringify(db.pulls.slice((list[1] - 1) * 100, list[1] * 100))) }
else if (args.join(' ') === 'api -X POST repos/us/project/pulls --input -') {
  let text = ''; for await (const chunk of process.stdin) text += chunk
  if (existsSync(file + '.stop')) {
    writeFileSync(file + '.stopped', ''); const parent = process.ppid
    setInterval(() => { if (process.ppid !== parent) process.exit(1) }, 10); await new Promise(() => {})
  }
  if (db.refuse) { save(); console.log(JSON.stringify({ message: 'Validation Failed', status: '422' })); process.exit(1) }
  const { title, head, base, body } = JSON.parse(text), number = 101 + db.pulls.length
  db.pulls.push({ number, title, body, state: 'open', head: { ref: head, repo: { full_name: 'us/project' } }, base: { ref: base } })
  save(); console.log(JSON.stringify({ number }))
} else throw new Error('unexpected GitHub call: ' + args.join(' '))
`

// A project with a source fork and our fork, both starting at the same commit.
async function world(t: { after: (fn: () => Promise<void>) => void }) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'countersign-intake-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const work = path.join(dir, 'work'), source = path.join(dir, 'source.git'), our = path.join(dir, 'our.git'), file = path.join(dir, 'github.json')
  await mkdir(work); git(work, 'init', '-q', '-b', 'develop')
  const write = (name: string, text: string) => writeFile(path.join(work, name), text)
  await write('a.txt', 'one\ntwo\nthree\nfour\nfive\nsix\nseven\n'); git(work, 'add', '.'); git(work, 'commit', '-qm', 'Start')
  for (const bare of [source, our]) git(dir, 'clone', '-q', '--bare', work, bare)
  await writeFile(path.join(dir, 'github.mjs'), fakeGitHub); await writeFile(file, JSON.stringify({ calls: [], pulls: [] }))
  await mkdir(path.join(dir, 'targets'))
  await writeFile(path.join(dir, 'targets/demo.json'), JSON.stringify({ repository: our, branch: 'develop', pullRequests: { repository: 'us/project', command: [process.execPath, path.join(dir, 'github.mjs'), file], git: ['git'] }, commitAs: { name: 'Carrier', email: 'carrier@example.invalid' } }))
  const commit = async (name: string, text: string, message: string) => { await write(name, text); git(work, 'add', '.'); git(work, 'commit', '-q', '--cleanup=verbatim', '-m', message); return git(work, 'rev-parse', 'HEAD') }
  const pull = async (n: number, base: string, edits: [string, string, string][]) => {
    git(work, 'checkout', '-q', '--detach', base); let sha = ''
    for (const edit of edits) sha = await commit(...edit)
    git(work, 'push', '-qf', source, `${sha}:refs/pull/${n}/head`); return sha
  }
  const waits: number[] = []
  return { dir, work, source, our, file, commit, pull, waits,
    start: git(work, 'rev-parse', 'HEAD'),
    db: async () => JSON.parse(await readFile(file, 'utf8')),
    set: async (change: object) => writeFile(file, JSON.stringify({ ...JSON.parse(await readFile(file, 'utf8')), ...change })),
    record: async () => JSON.parse(await readFile(path.join(dir, 'intake/demo.json'), 'utf8')),
    tip: (n: number) => git(our, 'rev-parse', `refs/heads/intake/Them/${n}`),
    run: (more: Partial<IntakeOptions> = {}, print: (text: string) => void = () => {}): Promise<Row[]> => intake({ root: dir, state: 'state', target: 'demo', from: 'Them/project', ...more }, { source, print, sleep: async ms => { waits.push(ms) } }) }
}
const brief = (rows: Row[]) => rows.map(r => [r.number, r.ours ?? r.note, r.how])

test('every kind of reference becomes plain words, and stays harmless', () => {
  const sha = 'a'.repeat(40)
  for (const [text, expected] of [
    ['Fix #12', 'Fix number 12'], ['Fix (#12), #13.', 'Fix (number 12), number 13.'], ['##12', '#number 12'],
    ['see josdejong/mathjs#3420', 'see josdejong/mathjs number 3420'], ['Them#4', 'Them number 4'],
    ['Closes GH-7 and gh-8', 'Closes GH 7 and gh 8'], ['_GH-9_', '_GH 9_'],
    ['thanks @octocat!', 'thanks octocat!'], ['@org/team', 'org/team'], ['bump @babel/core', 'bump babel/core'], ['a @ b', 'a  b'],
    ['Co-authored-by: Bot <bot@example.com>', 'Co-authored-by: Bot <bot at example.com>'], [`o/r@${sha}`, `o/r at ${sha}`],
    ['https://github.com/o/r/pull/4', 'pull request 4 of o/r'], ['http://www.GitHub.com/o/r/pull/4/files#diff-1.', 'pull request 4 of o/r.'],
    ['[x](https://github.com/o/r/issues/5#issuecomment-6)', '[x](issue 5 of o/r)'], ['<https://github.com/o/r/discussions/5>', '<discussion 5 of o/r>'],
    [`https://github.com/o/r/commit/${sha}`, `commit ${sha} of o/r`], [`https://github.com/o/r/pull/4/commits/${sha}`, 'pull request 4 of o/r'],
    ['https://api.github.com/repos/o/r/pulls/4', 'pull request 4 of o/r'], ['github.com/o/r/pull/4', 'pull request 4 of o/r'], ['www.github.com/o/r/issues/4', 'issue 4 of o/r'],
    ['https://redirect.github.com/o/r/pull/4', 'pull request 4 of o/r'], ['https://github.com:443/o/r/pull/4', 'pull request 4 of o/r'],
    ['https://github.com/o/r/%70ull/%34', 'pull request 4 of o/r'], ['https://github.com/o/r//pull//4', 'pull request 4 of o/r'], ['https://x.example/?to=https://github.com/o/r/pull/4', 'pull request 4 of o/r'],
    ['https://gitlab.com/o/r/-/merge_requests/4', 'pull request 4 of o/r'],
    ['&#64;octocat &commat;x &#x40;y', 'octocat x y'], ['&#35;12 &num;13', 'number 12 number 13'],
    ['[one](/o/r/pull/4)', '[one](pull request 4 of o/r)'], ['[two](../../o/r/issues/9 "title")', '[two](issue 9 of o/r "title")'], ['<a href="/o/r/pull/5">three</a>', '<a href="pull request 5 of o/r">three</a>'],
    ["<a class=x HREF = '/o/r/pull/5/files'>x</a>", "<a class=x HREF = 'pull request 5 of o/r'>x</a>"], ['<a href=/o/r/pull/5>x</a>', '<a href=pull request 5 of o/r>x</a>'],
    ['[x](../pull/4)', '[x](pull request 4)'], ['[x](pull/4#issuecomment-1)', '[x](pull request 4)'], ['[x](</o/r/%70ull/4>)', '[x](<pull request 4 of o/r>)'], ['[x][1]\n\n[1]: /o/r/discussions/4', '[x][1]\n\n[1]: discussion 4 of o/r'],
    [`[x](/o/r/commit/${sha})`, `[x](commit ${sha} of o/r)`], ['[![x](a.png)](/o/r/pull/4_)', '[![x](a.png)](pull request 4 of o/r_)'], ['[x](//github.com/o/r/pull/4)', '[x](//pull request 4 of o/r)'],
    ['https://github.com/o/r/pull/4_', 'pull request 4 of o/r_'], ['_https://github.com/o/r/issues/4_.', '_issue 4 of o/r_.'], ['https://github.com/o/r/pull/4_/files', 'pull request 4 of o/r'], [`https://github.com/o/r/commit/${sha}_`, `commit ${sha} of o/r_`],
    ['#@12', 'number 12'], ['GH@-12', 'GH-12'.replace('-', ' ')], ['@@a', 'a']
  ]) {
    const result = harmless(text!)
    assert.equal(result, expected, text); assert.equal(harmless(result), result)
    assert.doesNotMatch(result, /@|#\d|\bGH-\d|\/(?:pull|issues|commit)\//i)
  }
})

test('links to files and other pages stay as they are', () => {
  for (const text of ['[docs](docs/how-it-works.md)', '[x](/o/r/blob/main/src/pull/index.js)', '[x](docs/issues/12.md)', '[x](../pulls)', '<a href="#usage">x</a>', '[x](https://github.com/o/r)', '[1]: ./notes/commit.md', 'the file src/pull/4 in prose', 'https://github.com/o/r/pull/4a'])
    assert.equal(harmless(text), text)
})

test('long hostile links are read in one pass', () => {
  const n = 100000
  for (const text of [`](${' '.repeat(n)}`, `]:${' '.repeat(n)}<`, `href${' '.repeat(n)}`, `href=${' '.repeat(n)}x`, ']('.repeat(n), `](${'/pull'.repeat(n)}`, `](/pull/${'4'.repeat(n)}a`, `https://x/pull/4${'_'.repeat(n)}a`]) {
    const start = performance.now(); harmless(text)
    assert.ok(performance.now() - start < 2000, text.slice(0, 20))
  }
})

test('text without a reference is left alone', () => {
  for (const text of ['', 'fix(sonar): resolve javascript:S7773 in src/type/unit/Unit.js', '# Heading\n\n- C# and F#', 'high-12 GH-x', 'pull request 4 of o/r', `commit ${'b'.repeat(40)}`,
    'https://github.com/o/r', 'https://github.com/o/r/blob/develop/README.md', 'https://sonarcloud.io/project/issues?id=x&open=y', 'https://example.com/a%zz', 'src/pull/4', '100% & more'])
    assert.equal(harmless(text), text)
})

test('pull request numbers', () => {
  assert.deepEqual(pullNumbers('4,7-9, 8,1'), [1, 4, 7, 8, 9])
  for (const text of ['', 'x', '0', '4-', '9-7', '4,,5', '1-999999']) assert.throws(() => pullNumbers(text), /--pulls/)
})

test('takes in what is on our branch, carries over the rest, leaves out conflicts, and a second run changes nothing', async t => {
  const w = await world(t), before = 'one\ntwo\nthree\nfour\nfive\nsix\nseven\n'
  const one = await w.pull(1, w.start, [['b.txt', 'b\n', 'Add b'], ['b.txt', 'b\nb\n', 'Fix lint']])
  const merged = await w.pull(2, w.start, [['a.txt', before.replace('one', 'ONE'), 'Merged there already']])
  git(w.work, 'checkout', '-q', 'develop'); git(w.work, 'merge', '-q', '--no-ff', '-m', 'Merge pull request #2 from Them/x', merged)
  const ahead = git(w.work, 'rev-parse', 'HEAD'); git(w.work, 'push', '-q', w.source, 'develop')
  const three = await w.pull(3, ahead, [['a.txt', before.replace('one', 'ONE').replace('seven', 'SEVEN'), 'Change seven\n\nWhy: shouting']])
  await w.pull(4, ahead, [['a.txt', before.replace('one', 'uno'), 'Conflicts with ours']])
  const ten = await w.pull(10, w.start, [['c.txt', 'c\n', 'Add c (#12)\n\nCloses josdejong/mathjs#3, GH-4, https://github.com/o/r/issues/5\n\nCo-authored-by: Bot <bot@example.com>']])
  // Refused by the boundary only because of a later commit's message.
  const eleven = await w.pull(11, w.start, [['d.txt', 'd\n', 'Add d'], ['d.txt', 'dd\n', 'Thanks @someone']])
  const sourceBefore = git(w.source, 'show-ref'), printed: string[] = []

  const dry = await w.run({ dryRun: true }, text => printed.push(text))
  assert.deepEqual((await w.db()).calls.filter((c: string) => c.includes('POST')), []); assert.equal(git(w.our, 'for-each-ref', 'refs/heads/intake'), '')
  await assert.rejects(access(path.join(w.dir, 'intake'))); assert.deepEqual(w.waits, [])
  assert.deepEqual(brief(dry), [[1, 'to be created', 'as it was'], [2, "nothing left to bring in: the source's develop already contains it", undefined], [3, 'to be created', 'carried over'],
    [4, "doesn't apply cleanly to our develop: a.txt", undefined], [10, 'to be created', 'carried over'], [11, 'to be created', 'carried over']])

  const rows = await w.run({}, text => printed.push(text))
  assert.deepEqual(brief(rows).map(r => r[1]), [101, dry[1]!.note, 102, dry[3]!.note, 103, 104]); assert.deepEqual(rows.map(r => r.how), dry.map(r => r.how)); assert.deepEqual(rows.map(r => r.title), dry.map(r => r.title))
  assert.match(printed[1]!, /^source +ours +how +title\n1 +101 +as it was +Add b\n/); assert.deepEqual(w.waits, [2000, 2000, 2000])
  assert.equal(w.tip(1), one)

  const three_ = w.tip(3)
  assert.equal(git(w.our, 'show', '-s', '--format=%P|%an|%ae|%ad|%cn|%ce', '--date=raw', three_), `${w.start}|Ada Author|ada@example.invalid|${date}|Carrier|carrier@example.invalid`)
  assert.equal(git(w.our, 'show', `${three_}:a.txt`), before.replace('seven', 'SEVEN').trim())
  assert.equal(git(w.our, 'show', '-s', '--format=%B', three_), `Change seven\n\nWhy: shouting\n\nCarried over from commit ${three}, pull request 3 of Them/project.`)
  assert.equal(git(w.our, 'show', '-s', '--format=%B', w.tip(10)), `Add c (number 12)\n\nCloses josdejong/mathjs number 3, GH 4, issue 5 of o/r\n\nCo-authored-by: Bot <bot at example.com>\n\nCarried over from commit ${ten}, pull request 10 of Them/project.`)
  assert.equal(git(w.our, 'show', `${w.tip(11)}:d.txt`), 'dd'); assert.equal(git(w.our, 'rev-list', '--count', `develop..${w.tip(11)}`), '1')

  const db = await w.db()
  assert.deepEqual(db.pulls.map((p: any) => [p.head.ref, p.base.ref, p.title]), [['intake/Them/1', 'develop', 'Add b'], ['intake/Them/3', 'develop', 'Change seven'], ['intake/Them/10', 'develop', 'Add c (number 12)'], ['intake/Them/11', 'develop', 'Add d']])
  for (const p of db.pulls) { assert.equal(harmless(p.title), p.title); assert.equal(harmless(p.body), p.body) }
  for (const text of ['the work of the account `Them`', 'brought into this fork to be reviewed here', '`Them/project`', '`pull request 1`', '`Ada Author`', `\`${one}\``]) assert.ok(db.pulls[0].body.includes(text), text)
  // Nothing on any of our branches carries a reference, and the source is untouched.
  for (const sha of git(w.our, 'rev-list', '--glob=refs/heads/intake').split('\n')) { const message = git(w.our, 'show', '-s', '--format=%B', sha); assert.equal(harmless(message), message) }
  assert.equal(git(w.source, 'show-ref'), sourceBefore)
  const record = await w.record()
  assert.deepEqual(Object.keys(record), ['101', '102', '103', '104'])
  assert.deepEqual(record[102], { repository: 'Them/project', number: 3, account: 'Them', url: 'https://github.com/Them/project/pull/3', commit: three, title: 'Change seven', how: 'carried over' })
  assert.equal(record[104].commit, eleven)

  // The crew pushed to one, another was closed and its branch removed, the source moved on, and the record was lost.
  git(w.work, 'checkout', '-q', '--detach', one); const pushed = await w.commit('t.txt', 't\n', 'Tests'); git(w.work, 'push', '-q', w.our, `${pushed}:refs/heads/intake/Them/1`)
  db.pulls[1].state = 'closed'; await w.set({ pulls: db.pulls }); git(w.our, 'update-ref', '-d', 'refs/heads/intake/Them/3')
  await w.pull(3, ahead, [['a.txt', 'rewritten\n', 'Something else']])
  await rm(path.join(w.dir, 'intake/demo.json'))
  const refs = git(w.our, 'show-ref')
  const again = await w.run()
  assert.deepEqual(brief(again), brief(rows)); assert.equal(git(w.our, 'show-ref'), refs); assert.equal((await w.db()).pulls.length, 4)
  assert.deepEqual(await w.record(), record); assert.equal(w.waits.length, 3)
})

test('SIGKILL between push and creation: the next run creates the one pull request for the branch that is there', async t => {
  const w = await world(t)
  const one = await w.pull(1, w.start, [['b.txt', 'b\n', 'Add b']]), two = await w.pull(2, w.start, [['c.txt', 'c\n', 'Add c for @x']])
  const env = { ...clean, GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: `url.${w.source}.insteadOf`, GIT_CONFIG_VALUE_0: 'https://github.com/Them/project.git' }
  // For the first, only what such a stop leaves: the branch. The second is really killed.
  git(w.work, 'push', '-q', w.our, `${one}:refs/heads/intake/Them/1`)
  {
    await writeFile(w.file + '.stop', '')
    const child = spawn(process.execPath, [...command, '--target', 'demo', '--from', 'Them/project', '--pulls', '2'], { cwd: w.dir, env, stdio: ['ignore', 'pipe', 'pipe'] })
    let output = ''; child.stdout.on('data', chunk => { output += chunk }); child.stderr.on('data', chunk => { output += chunk })
    const ended = new Promise(resolve => child.once('close', resolve))
    for (const deadline = Date.now() + 12000; !await access(w.file + '.stopped').then(() => true, () => false);) { assert.ok(Date.now() < deadline && child.exitCode === null, `never reached the creation: ${output}`); await new Promise(resolve => setTimeout(resolve, 10)) }
    child.kill('SIGKILL'); await ended; await rm(w.file + '.stop'); await rm(w.file + '.stopped')
  }
  assert.equal(w.tip(1), one); const carried = w.tip(2); assert.deepEqual((await w.db()).pulls, [])
  // Even when the source has moved meanwhile, the text describes what was pushed.
  await w.pull(1, w.start, [['b.txt', 'other\n', 'Another b']])
  const output = execFileSync(process.execPath, [...command, '--target', 'demo', '--from', 'Them/project', '--dry-run'], { cwd: w.dir, env, encoding: 'utf8' })
  assert.match(output, /1 +to be created; branch already there +as it was +Add b\n2 +to be created; branch already there +carried over +Add c for x\n/)
  assert.deepEqual(brief(await w.run()), [[1, 101, 'as it was'], [2, 102, 'carried over']])
  assert.equal(w.tip(1), one); assert.equal(w.tip(2), carried)
  const record = await w.record(); assert.equal(record[101].commit, one); assert.equal(record[102].commit, two)
  await w.run(); assert.equal((await w.db()).pulls.length, 2)
})

test('the prefix goes before our calls only, and a refused creation is reported and can be repeated', async t => {
  const w = await world(t); await w.pull(1, w.start, [['b.txt', 'b\n', 'Add b']])
  const log = path.join(w.dir, 'prefix.log'), prefix = path.join(w.dir, 'with prefix')
  await writeFile(prefix, `#!/bin/sh\necho "$*" >> '${log}'\nshift\nexec "$@"\n`); await chmod(prefix, 0o755)
  process.env.COUNTERSIGN_FORGE_PREFIX = `'${prefix}' word`
  try {
    await w.set({ refuse: true })
    const refused = await w.run({ pulls: '1,5' })
    assert.match(refused[0]!.note, /failed: GitHub: .*Validation Failed/); assert.equal(refused[0]!.failed, true); assert.equal(refused[1]!.note, 'the source has no such pull request')
    await w.set({ refuse: false }); assert.equal((await w.run())[0]!.ours, 101)
  } finally { delete process.env.COUNTERSIGN_FORGE_PREFIX }
  const calls = (await readFile(log, 'utf8')).trim().split('\n')
  assert.ok(calls.every(c => c.startsWith('word ') && !c.includes(w.source)))
  assert.equal(calls.filter(c => c.startsWith('word git push ')).length, 1)
  assert.deepEqual(calls.filter(c => c.includes('github.mjs')).length, (await w.db()).calls.length)
})

test('refuses our own repository as the source', async t => {
  const w = await world(t)
  await assert.rejects(w.run({ from: 'US/Project' }), /our own repository/)
  await assert.rejects(w.run({ from: 'them/project/x' }), /OWNER\/REPO/)
})
