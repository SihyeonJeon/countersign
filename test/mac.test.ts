// What is different on a Mac, as far as it can be tested anywhere.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, realpath, rm, symlink } from 'node:fs/promises'
import { tmpdir, userInfo } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { lsofFolders, nodeOrGit, workingDirectories } from '../plug-test/desk.ts'
import { program } from '../plug-test/programs.mjs'
import { relativeText } from '../src/log.ts'
import { githubText } from '../src/outside.ts'
import { parseProcess, processes, signal } from '../src/processes.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
async function temporary(t: { after: (fn: () => Promise<void>) => void }) {
  const dir = await mkdtemp(path.join(tmpdir(), 'countersign-mac-'))
  t.after(() => rm(dir, { recursive: true, force: true })); return dir
}

test('a line of /bin/ps on a Mac is read, with a day of one digit and Git from Xcode', () => {
  assert.deepEqual(parseProcess('  812   790   790 Thu Dec  3 09:05:07 2026       2464 /Applications/Xcode.app/Contents/Developer/usr/bin/git push /Users/ada/a b'),
    { pid: 812, parent: 790, group: 790, start: 'Thu Dec 3 09:05:07 2026', rss: 2464, command: '/Applications/Xcode.app/Contents/Developer/usr/bin/git push /Users/ada/a b' })
})

test('ps gives whole command lines', async t => {
  const long = 'x'.repeat(5000), child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', long], { stdio: 'ignore' })
  t.after(() => { child.kill('SIGKILL') })
  await once(child, 'spawn')
  assert.ok(processes(program('ps')).find(p => p.pid === child.pid)?.command.endsWith(long))
})

test('Node is recognised below a folder with a space in its name', () => {
  const node = '/Users/ada/Library/Application Support/fnm/node-versions/v24/installation/bin/node'
  assert.ok(nodeOrGit(`${node} cli.ts shift`, node)); assert.ok(nodeOrGit('node gh.mjs', node))
  assert.ok(nodeOrGit('/Library/Developer/CommandLineTools/usr/libexec/git-core/git-receive-pack x', node))
  assert.ok(!nodeOrGit('/Applications/Visual Studio Code.app/Contents/MacOS/Electron .', node))
})

test('working directories are found without /proc', async t => {
  assert.deepEqual([...lsofFolders('p12\nfcwd\nn/private/tmp/a b\np13\nfcwd\nn/\n')], [[12, '/private/tmp/a b'], [13, '/']])
  try { program('lsof') } catch { return t.skip('no lsof here') }
  const dir = await temporary(t), child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { cwd: dir, stdio: 'ignore' })
  t.after(() => { child.kill('SIGKILL') })
  await once(child, 'spawn')
  // A process that is gone doesn't hide the others.
  const gone = spawnSync(process.execPath, ['-e', '']).pid
  assert.deepEqual([...workingDirectories([child.pid!, gone], false)], [[child.pid, await realpath(dir)]])
})

test('a group with nothing but zombies is no error on a Mac, and a refused signal is one elsewhere', t => {
  t.mock.method(process, 'kill', () => { throw Object.assign(new Error('kill EPERM'), { code: 'EPERM' }) })
  const platform = Object.getOwnPropertyDescriptor(process, 'platform')!
  t.after(() => { Object.defineProperty(process, 'platform', platform) })
  Object.defineProperty(process, 'platform', { ...platform, value: 'darwin' })
  signal(-4711, 'SIGTERM')
  Object.defineProperty(process, 'platform', { ...platform, value: 'linux' })
  assert.throws(() => signal(-4711, 'SIGTERM'), /EPERM/)
})

test('both forms of a path through /private are taken out of texts', () => {
  const ctx = { root: '/var/desk', state: '/var/desk/state', artifacts: '/var/desk/runs/a' }
  assert.equal(relativeText(`/private/var/desk/state/x /var/desk/state/x /private${tmpdir()}/y`, ctx), 'state/x state/x <tmp>/y')
  assert.equal(githubText('see /private/var/desk/state/x now', [ctx.root, ctx.state]), 'see [local path]/x now')
})

test('the user name is replaced as a word, not inside others', () => {
  const ctx = { root: '/r', state: '/r/s', artifacts: '/r/a' }, { username } = userInfo()
  assert.equal(relativeText(`by ${username}, re${username}s ${JSON.stringify(`\n${username}`)}`, ctx), String.raw`by <user>, re${username}s "\n<user>"`)
})

test('the command works when it is reached through a link, as everything under /tmp on a Mac', async t => {
  const link = path.join(await temporary(t), 'link')
  await symlink(root, link)
  const r = spawnSync(process.execPath, [path.join(link, 'src/cli.ts'), 'nothing'], { encoding: 'utf8' })
  assert.equal(r.status, 1); assert.match(r.stderr, /usage: node src\/cli\.ts/)
})
