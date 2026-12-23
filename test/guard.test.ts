import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtemp, mkdir, readFile, readdir, realpath, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { processes, sameProcess, signal } from '../src/processes.ts'
import { Recovery } from '../src/recovery.ts'
import type { Launch } from '../src/recovery.ts'
import { until } from './workflow-fixture.ts'

const guard = fileURLToPath(new URL('../src/child.ts', import.meta.url)), ps = '/usr/bin/ps'
const bins = { git: '/usr/bin/git', node: process.execPath, npm: '/usr/bin/npm', ps, tirion: '/usr/bin/false' }
async function temporary(t: { after: (fn: () => Promise<void>) => void }) {
  const root = await realpath(await mkdtemp(path.join(tmpdir(), 'countersign-guard-')))
  t.after(() => rm(root, { recursive: true, force: true }))
  return root
}
async function record(file: string, token: string, argv: string[], cwd: string, psFile = ps) {
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, JSON.stringify({ argv, cwd, env: {}, ps: psFile, token, processes: [], kind: 'target' } satisfies Launch))
}
const read = async (file: string): Promise<Launch> => JSON.parse(await readFile(file, 'utf8'))

test('a guard accepts only the token of an existing record and otherwise touches nothing', async t => {
  const root = await temporary(t), folder = path.join(root, 'state/processes'), token = randomUUID(), outside = randomUUID()
  const argv = [process.execPath, '-e', "require('node:fs').writeFileSync('ran', process.cwd())"]
  await record(path.join(folder, `${token}.json`), token, argv, root)
  // Usable records just outside the folder: following any of these paths would run them.
  for (const name of ['outside', outside]) await record(path.join(root, 'state', `${name}.json`), outside, argv, root)
  const snapshot = async () => Promise.all((await readdir(root, { recursive: true })).sort((a, b) => Number(a > b) - Number(a < b)).map(async name => {
    const file = path.join(root, name), info = await stat(file)
    return [name, info.ino, info.mtimeMs, info.isFile() ? await readFile(file, 'utf8') : '']
  }))
  const start = (...args: string[]) => spawnSync(process.execPath, [guard, ...args], { cwd: folder, encoding: 'utf8', timeout: 20000 })
  const before = await snapshot()
  const unknown = randomUUID()
  for (const [args, message] of [
    [['../outside'], /expected one launch token \(a UUID\), got \["\.\.\/outside"\]/],
    [[`../${outside}`], /expected one launch token/], [[`${token}/../../${outside}`], /expected one launch token/],
    [[path.join(root, 'state', outside)], /expected one launch token/], [[path.join(folder, `${token}.json`)], /expected one launch token/],
    [[''], /expected one launch token \(a UUID\), got \[""\]/], [[], /expected one launch token/],
    [[`${token}.json`], /expected one launch token/], [[`${token}\n`], /expected one launch token/], [[token, token], /expected one launch token/],
    [[unknown], new RegExp(`no launch record for token ${unknown} in `)],
  ] as [string[], RegExp][]) {
    const result = start(...args)
    assert.equal(result.status, 2, `${JSON.stringify(args)}: ${result.stderr}`)
    assert.match(result.stderr, message); assert.equal(result.stderr.trimEnd().split('\n').length, 1, result.stderr)
    assert.deepEqual(await snapshot(), before, JSON.stringify(args))
  }
  const accepted = start(token)
  assert.equal(accepted.status, 0, accepted.stderr)
  assert.equal(await readFile(path.join(root, 'ran'), 'utf8'), root, 'the command runs in the folder its record names')
})

test('the crew starts its guard in processes/ with only the token, and the command in its own folder', async t => {
  const root = await temporary(t), state = path.join(root, 'state')
  await mkdir(state)
  const recovery = new Recovery(state, bins, 'test/repo#1', 'test-run')
  try {
    const script = `console.log(process.cwd()); console.log(require('node:fs').readlinkSync('/proc/' + process.ppid + '/cwd')); console.log(require('node:child_process').execFileSync('${ps}', ['-ww', '-o', 'command=', '-p', String(process.ppid)], { encoding: 'utf8' }).trim())`
    const result = await recovery.exec(['node', '-e', script], root)
    assert.equal(result.exitCode, 0, result.stderr)
    const [file] = await readdir(path.join(state, 'processes'))
    assert.deepEqual(result.stdout.trim().split('\n'), [root, path.join(state, 'processes'), `${process.execPath} --disable-sigusr1 ${guard} ${path.basename(file!, '.json')}`])
  } finally { await recovery.close() }
})

test('recovery ends its own unregistered guards and leaves those of another state folder alone', async t => {
  const root = await temporary(t), mine = path.join(root, 'mine'), other = path.join(root, 'other')
  const groups: number[] = []
  t.after(async () => { for (const pid of groups) signal(-pid, 'SIGKILL') })
  // A guard registers itself with what ps reports; this one never answers.
  const silent = path.join(root, 'silent-ps')
  await writeFile(silent, '#!/bin/sh\nexec /bin/sleep 60\n', { mode: 0o755 })
  const command = [process.execPath, '-e', 'setInterval(() => {}, 1000)']
  const start = async (state: string, token: string, psFile: string) => {
    const file = path.join(state, 'processes', `${token}.json`)
    await record(file, token, command, root, psFile)
    const child = spawn(process.execPath, [guard, token], { cwd: path.dirname(file), detached: true, stdio: 'ignore' })
    groups.push(child.pid!)
    const all = await until(async () => processes(ps), all => all.some(p => p.parent === child.pid && p.command.includes('sleep 60') === (psFile === silent) && (psFile === silent || p.command.includes('setInterval'))))
    return { file, guard: all.find(p => p.pid === child.pid)!, child: all.find(p => p.parent === child.pid)! }
  }
  const shared = randomUUID()
  const unregistered = await start(mine, shared, silent)
  const working = await start(mine, randomUUID(), ps)
  await until(() => read(working.file), launch => launch.processes.length === 2)
  await record(working.file, path.basename(working.file, '.json'), command, root)
  const dead = await start(mine, randomUUID(), silent)
  signal(-dead.guard.pid, 'SIGKILL')
  const foreign = [await start(other, randomUUID(), silent), await start(other, shared, silent)] // the second as in a copied folder
  for (const { file } of [unregistered, working, dead, ...foreign]) assert.deepEqual((await read(file)).processes, [])
  // Same folder, another token: its record is closed, so no open record may claim it.
  const closed = await start(mine, randomUUID(), silent)
  await writeFile(closed.file, JSON.stringify({ ...await read(closed.file), ended: true }))
  const alive = (p: typeof unregistered.guard) => processes(ps).some(now => sameProcess(p, now))
  await until(async () => alive(dead.guard), living => !living)

  const recover = async (state: string) => {
    const recovery = new Recovery(state, bins, 'test/repo#1', 'test-run')
    try { await recovery.recover([]) } finally { await recovery.close() }
  }
  await recover(mine)
  for (const p of [unregistered.guard, working.guard, working.child]) assert.ok(!alive(p), `still running: ${p.command}`)
  for (const { file } of [unregistered, working, dead]) assert.equal((await read(file)).ended, true)
  assert.ok(alive(closed.guard), 'ended a guard with another token')
  for (const f of foreign) { assert.ok(alive(f.guard), 'ended a guard of another state folder'); assert.ok(!(await read(f.file)).ended) }
  await recover(other)
  for (const f of foreign) assert.ok(!alive(f.guard), 'its own state folder must end it')
})
