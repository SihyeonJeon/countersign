// `reproduce` with a published run folder alone, as in a fresh clone: no state folder, no
// Tirion, no gh. The records are made by hand, in the form of the first real shifts.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { program } from '../plug-test/programs.mjs'
import { makeContext } from '../src/state.ts'
import { ownCommit } from '../src/own-commit.ts'
import { report } from '../src/verdict.ts'

const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url)), long = 'x'.repeat(100)
const tests = (rows: [string, string][]) => `import { test } from 'node:test'\nimport assert from 'node:assert/strict'\nimport { f } from '../index.js'\n${rows.map(([call, value]) => `test(${JSON.stringify(call)}, () => assert.equal(String(${call}), ${JSON.stringify(value)}))\n`).join('')}`
const rows: [string, string][] = [['f(1)', '1'], ['f(2)', '2'], [`f('${long}')`, long], [`f('${long}y')`, `${long}y`]]
const cut = (text: string) => text.length <= 80 ? text : text.slice(0, 79) + '…'
type Json = Record<string, any>

async function clone(t: { after: (fn: () => Promise<void>) => void }) {
  const root = await mkdtemp(path.join(tmpdir(), 'countersign-reproduce-')), origin = path.join(root, 'origin'), crew = path.join(root, 'clone')
  t.after(() => rm(root, { recursive: true, force: true, maxRetries: 5 }))
  const git = (...args: string[]) => execFileSync(program('git'), args, { cwd: origin, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@example.invalid' } }).trim()
  const commit = async (body: string, message: string) => {
    await writeFile(path.join(origin, 'index.js'), `export const f = x => ${body}\n`)
    git('add', '.'); git('commit', '-qm', message); return git('rev-parse', 'HEAD')
  }
  await mkdir(origin, { recursive: true }); git('init', '-q', '-b', 'main')
  await writeFile(path.join(origin, 'package.json'), '{"type":"module"}\n')
  const base = await commit('x', 'base')
  git('checkout', '-qb', 'changed'); const changed = await commit("x === 1 ? 1 : x + '!'", 'changes')
  await commit('x', 'pushed on top later'); git('update-ref', 'refs/pull/1/head', 'HEAD')
  // The branch of 2 was replaced: its ref no longer leads to the commit that was reviewed.
  git('checkout', '-qb', 'same', base); const same = await commit('(x)', 'keeps')
  git('update-ref', 'refs/reviewed/2', same); git('update-ref', 'refs/pull/2/head', base)
  await mkdir(path.join(crew, 'targets'), { recursive: true })
  await writeFile(path.join(crew, 'targets', 'other.json'), JSON.stringify({ pullRequests: { repository: 'me/other' } }))
  await writeFile(path.join(crew, 'targets', 'lib.json'), JSON.stringify({ repository: origin, branch: 'main', install: [], publicEntry: 'index.js', publicTest: 'test/pr-{number}-public.test.mjs', directTest: 'test/pr-{number}-direct.test.mjs', excluded: [], maxLines: 9, maxFiles: 9, timeoutMs: 60000,
    pullRequests: { repository: 'Me/Lib', command: ['no-such-program'], git: ['no-such-program'] } }))
  const record = async (number: number, head: string, verdict: Json, replay: Json = {}) => {
    const folder = path.join(crew, 'runs', 'first', `me-lib-${number}`), file = `test/pr-${number}-public.test.mjs`, text = tests(rows)
    await mkdir(path.join(folder, 'test'), { recursive: true }); await writeFile(path.join(folder, file), text)
    const saved = { id: 'c4391a712350f4e07e9e7b15', version: 'countersign-shift-v2', state: '../../../.countersign', root: '../../..', tests: { [file]: createHash('sha256').update(text).digest('hex') }, base, head, ...replay }
    await writeFile(path.join(folder, 'replay.json'), JSON.stringify(saved))
    await writeFile(path.join(folder, 'verdict.json'), JSON.stringify({ pr: `me/lib#${number}`, base, head, failures: [], ...verdict, evidence: verdict.evidence ?? { ok: true, base: { ok: true, tests: 4 }, head: { ok: !verdict.failures, tests: 4 } } }))
    return folder
  }
  const runs = async () => Object.fromEntries(await Promise.all((await readdir(path.join(crew, 'runs'), { recursive: true, withFileTypes: true })).filter(e => e.isFile()).map(async e => { const file = path.join(e.parentPath, e.name); return [file, await readFile(file, 'utf8')] })))
  const reproduce = (folder: string) => {
    const { COUNTERSIGN_TIRION: _, ...env } = process.env
    return spawnSync(process.execPath, [cli, 'reproduce', path.relative(crew, folder)], { cwd: crew, encoding: 'utf8', env })
  }
  return { crew, base, changed, same, record, runs, reproduce }
}
const difference = (input: string, before: string, after: string): Json => ({ input: cut(input), level: 'public', kind: 'assertion', before: cut(before), after: cut(after), error: 'Expected values to be strictly equal:' })
const differing = [difference('f(2)', '2', '2!'), difference(rows[2]![0], long, `${long}!`), difference(rows[3]![0], `${long}y`, `${long}y!`)]

test('a published run is run again without its state folder, and leaves the records and the crew alone', async t => {
  const f = await clone(t), one = await f.record(1, f.changed, { verdict: 'changed', failures: differing }), two = await f.record(2, f.same, { verdict: 'kept' }), before = await f.runs()
  const changed = f.reproduce(one)
  assert.equal(changed.status, 0, changed.stderr)
  assert.match(changed.stdout, /^Fetching me\/lib#1 .*4 recorded tests.*about half a minute.*\n\nlevel \| input \| base \| head\n/)
  assert.match(changed.stdout, /\npublic \| f\(2\) \| 2 \| 2!\n/); assert.doesNotMatch(changed.stdout, /not observed/)
  assert.match(changed.stdout, /\nThe same results as recorded with the verdict "changed": 3 of 4 tests differ, 3 of them through the public entry\.\n\nPlanted faults aren't tried again here, .* only its format, countersign-shift-v2\.\n$/)
  const kept = f.reproduce(two)
  assert.equal(kept.status, 0, kept.stderr)
  assert.match(kept.stdout, /\n4 tests: the same results on base and head\.\n\nThe same results as recorded with the verdict "kept": all 4 tests pass/)
  assert.deepEqual(await f.runs(), before)
  assert.deepEqual(await readdir(path.join(f.crew, '.countersign')), ['reproduce'])
})

test('what differs from the saved verdict is said, and the command ends with 1', async t => {
  const f = await clone(t)
  const other = f.reproduce(await f.record(1, f.changed, { verdict: 'changed', failures: [difference('f(1)', '1', '9'), difference('f(2)', '2', '3'), ...differing.slice(1)] }))
  assert.equal(other.status, 1, other.stderr)
  assert.match(other.stdout, /\nNot the same as the saved verdict, changed:\n- f\(2\): recorded 2 → 3, now 2 → 2!\n- f\(1\): recorded as different on head \(9\), now it isn't\n\nPlanted faults aren't tried again here[^\n]*\n$/)
  const kept = f.reproduce(await f.record(1, f.changed, { verdict: 'kept' }))
  assert.equal(kept.status, 1); assert.match(kept.stdout, /Not the same as the saved verdict, kept:\n- f\(2\): not recorded as different, now 2 → 2!\n/)
  // A shortened list: the number of the others is all there is to compare.
  const shortened = async (failuresNotListed: number, first = differing[0]!) => f.reproduce(await f.record(1, f.changed, { verdict: 'changed', failures: [first], failuresNotListed }))
  const all = await shortened(2)
  assert.equal(all.status, 0); assert.match(all.stdout, /3 of 4 tests differ.*The record lists 1 of them/); assert.doesNotMatch(all.stdout, /Not the same|not recorded/)
  const fewer = await shortened(5)
  assert.equal(fewer.status, 1); assert.match(fewer.stdout, /:\n- 6 results were recorded as different, now 3 are\n\nPlanted[^\n]*\n$/)
  // A listed one is gone: that is said, and not that 3 became 3.
  const gone = await shortened(2, difference('f(1)', '1', '9'))
  assert.equal(gone.status, 1); assert.match(gone.stdout, /:\n- f\(1\): recorded as different on head \(9\), now it isn't\n\nPlanted[^\n]*\n$/)
})

test('the last sentence names the Countersign that made the record, as far as the record does', async t => {
  const f = await clone(t), sha = 'a'.repeat(40), log = 'b'.repeat(40), good = { verdict: 'kept' }
  const last = async (replay: Json) => { const r = f.reproduce(await f.record(2, f.same, good, replay)); assert.equal(r.status, 0, r.stderr); return r.stdout.trimEnd().split('\n').at(-1)! }
  assert.match(await last({ countersign: { commit: sha } }), /might decide otherwise; this record was made by Countersign at commit a{40}\.$/)
  assert.match(await last({ countersign: { commit: sha, changes: 'uncommitted' } }), /commit a{40}, with uncommitted changes\.$/)
  assert.match(await last({}), /only its format, countersign-shift-v2\.$/)
  // The Gatekeeper's "publish" steps are something else, and a stop may have cut a line.
  await writeFile(path.join(f.crew, 'runs/first/events.jsonl'), [JSON.stringify({ role: 'Gatekeeper', message: 'publish done', data: { commit: sha } }), '{"role":"crew","message":"published ', JSON.stringify({ role: 'crew', message: `published ${log}`, data: { commit: log } })].join('\n'))
  assert.match(await last({}), /doesn't name the commit of Countersign that made it; the branch with its shift's log began with commit b{40}\.$/)
})

test('the commit of Countersign is that of its own folder, with a word for changes, and none without Git', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'countersign-own-')), git = program('git')
  t.after(() => rm(root, { recursive: true, force: true }))
  const run = (...args: string[]) => execFileSync(git, ['-c', 'user.name=T', '-c', 'user.email=t@example.invalid', ...args], { cwd: root, encoding: 'utf8' }).trim()
  assert.equal(await ownCommit(git, root), undefined)
  run('init', '-q'); await writeFile(path.join(root, 'a.ts'), '1'); run('add', '.'); run('commit', '-qm', 'a')
  const commit = run('rev-parse', 'HEAD')
  await mkdir(path.join(root, 'runs')); await writeFile(path.join(root, 'runs/crew.log'), 'x') // the crew's own writing
  assert.deepEqual(await ownCommit(git, root), { commit })
  await writeFile(path.join(root, 'a.ts'), '2')
  assert.deepEqual(await ownCommit(git, root), { commit, changes: 'uncommitted' })
  assert.equal(await ownCommit(path.join(root, 'no-git'), root), undefined)
  // An unpacked archive inside another repository: that one's commit isn't ours.
  await mkdir(path.join(root, 'archive')); assert.equal(await ownCommit(git, path.join(root, 'archive')), undefined)
})

test('records that lack something are refused in a sentence, before anything is fetched', async t => {
  const f = await clone(t), good = { verdict: 'kept' }
  for (const [verdict, replay, message] of [
    [good, { base: undefined }, /replay\.json of this run doesn't say which commit was the base/], [good, { head: 'main' }, /doesn't say which commit was the head/], [good, { tests: undefined }, /doesn't say which tests were accepted/],
    [{ ...good, pr: undefined }, {}, /verdict\.json of this run doesn't say which pull request/], [{}, {}, /doesn't say what the verdict was/], [{ ...good, evidence: {} }, {}, /doesn't say how many tests ran/],
    [{ ...good, head: f.base }, {}, /name different commits as head/], [{ ...good, pr: 'you/else#1' }, {}, /No file in targets\/ describes you\/else/], [good, { tests: { 'test/pr-1-public.test.mjs': 'x' } }, /frozen test changed/]
  ] as [Json, Json, RegExp][]) {
    const r = f.reproduce(await f.record(1, f.changed, verdict, replay))
    assert.equal(r.status, 1); assert.match(r.stderr, message); assert.equal(r.stderr.trim().split('\n').filter(line => !/Warning|--trace-warnings/.test(line)).length, 1, r.stderr); assert.equal(r.stdout, '')
  }
  assert.ok(!existsSync(path.join(f.crew, '.countersign')))
  const gone = f.reproduce(await f.record(1, 'd'.repeat(40), good))
  assert.equal(gone.status, 1); assert.match(gone.stderr, /Couldn't fetch commit d{40} of me\/lib#1/)
})

test('a run on the practice repository names its folder from the top of the clone', () => {
  const top = fileURLToPath(new URL('..', import.meta.url)), printed = (root: string, target: Json) => makeContext(root, 'state', { id: 'x', artifacts: 'runs/r/p-1', target } as never, {} as never).reproduce
  assert.equal(printed(path.join(top, 'plug-test/run'), { standIn: true }), "node src/cli.ts reproduce 'plug-test/run/runs/r/p-1'")
  // A real run, and a practice run somewhere else: from the folder the crew works in.
  for (const [root, target] of [[path.join(top, 'plug-test/run'), {}], [tmpdir(), { standIn: true }]] as const) assert.equal(printed(root, target), "node src/cli.ts reproduce 'runs/r/p-1'")
})

test('a line without a planted fault says so in words', () => {
  const text = report({} as never, { verdict: 'cannot tell', pr: 'me/lib#1', base: '', head: '', failures: [], evidence: null, reproduce: 'x', noFault: [{ file: 'a.js', line: 3, side: 'base', noFault: 'only throws' }] })
  assert.match(text, /\| base a\.js:3 \| no fault planted \| only throws \|/); assert.doesNotMatch(text, /—/)
})

test('a report without differing results says so in a sentence', () => {
  const e = { ok: true, feedback: '', fingerprint: 'x', present: [], omitted: [], missing: [], survivors: [] }, v = { verdict: 'kept' as const, pr: 'me/lib#1', base: '', head: '', failures: [], noFault: [], reproduce: 'x' }
  const run = { ok: true, assertions: 1, tests: 1, names: [], failures: [], covered: {}, output: '', durationMs: 1 }
  const kept = report({} as never, { ...v, evidence: { ...e, head: run } }), none = report({} as never, { ...v, verdict: 'out of scope', evidence: null })
  assert.match(kept, /\n\nNo recorded result differs between the old and the new code\.\n\n## Reproduce/); assert.match(kept, /## Planted faults/)
  assert.match(report({} as never, { ...v, verdict: 'cannot tell', evidence: e }), /\n\nThe tests didn't run on the new code[^\n]*\n\n## Reproduce/)
  // Nothing accepted: neither a command that has nothing to run nor an empty table.
  assert.equal(none.match(/No tests ran/g)?.length, 1); assert.doesNotMatch(none, /Reproduce|```|Planted faults/)
  for (const text of [kept, none]) assert.doesNotMatch(text, /\| — \||Every differing/)
})
