import { mkdtemp, mkdir, readFile, writeFile, rm, readdir } from 'node:fs/promises'
import { spawn, execFile } from 'node:child_process'
import type { ChildProcess } from 'node:child_process'
import { promisify } from 'node:util'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import type { Target } from '../src/contracts.ts'
import { pause, processes, sameProcess, signal } from '../src/processes.ts'
import type { Launch } from '../src/recovery.ts'
const exec = promisify(execFile)
export const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url))
export async function fixture(t: { after: (fn: () => Promise<void>) => void }, scenario: string, config: Record<string, unknown> = {}) {
  const root = await mkdtemp(path.join(tmpdir(), 'countersign-workflow-')), origin = path.join(root, 'origin'), state = path.join(root, 'private-state')
  await mkdir(origin)
  const children = new Set<ChildProcess>()
  t.after(async () => {
    for (const child of children) if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
    await pause(100)
    for (const name of await readdir(path.join(state, 'processes')).catch(() => [])) if (name.endsWith('.json')) {
      const record: Launch = JSON.parse(await readFile(path.join(state, 'processes', name), 'utf8'))
      const all = processes('/usr/bin/ps')
      for (const p of record.processes) if (all.some(now => sameProcess(p, now))) signal(p.pid === p.group ? -p.pid : p.pid, 'SIGKILL')
    }
    await rm(root, { recursive: true, force: true })
  })
  const git = async (...args: string[]) => (await exec('/usr/bin/git', args, { cwd: origin })).stdout.trimEnd()
  await git('init', '-b', 'main'); await git('config', 'user.email', 'tests@example.invalid'); await git('config', 'user.name', 'Tests')
  await writeFile(path.join(origin, 'package.json'), '{"type":"module"}\n')
  await writeFile(path.join(origin, 'fixture.json'), JSON.stringify(config)); await writeFile(path.join(root, 'fixture.json'), JSON.stringify(config))
  const base = 'export function f(x) {\n return x + 1\n}\n'
  await writeFile(path.join(origin, 'index.js'), "export { f } from './module.js'\n")
  await writeFile(path.join(origin, 'module.js'), base)
  await git('add', '.'); await git('commit', '-m', 'base'); await git('branch', 'base')
  if (scenario === 'out of scope') await writeFile(path.join(origin, 'note.md'), 'documentation only\n')
  else await writeFile(path.join(origin, 'module.js'), base.replace('x + 1', scenario === 'changed' ? 'x + 2' : '1 + x'))
  if (scenario === 'data file') await writeFile(path.join(origin, 'data.json'), '{}\n')
  await git('add', '.'); await git('commit', '-m', 'change f'); await git('update-ref', 'refs/pull/1/head', 'HEAD')
  const target: Target = { repository: origin, branch: 'base', install: [], publicEntry: 'index.js', publicTest: 'public.test.mjs', directTest: 'direct.test.mjs', excluded: [], maxLines: 100, maxFiles: 5, timeoutMs: 30000, agentTimeoutMs: 30000,
    binaries: { tirion: fileURLToPath(new URL('./scripted-tirion.mjs', import.meta.url)) } }
  const targetFile = path.join(root, 'target.json'); await writeFile(targetFile, JSON.stringify(target))
  const args = ['review', '--target', targetFile, '--state', state, '--run', 'test-run', 'test/repo#1']
  const start = (driver = false) => {
    const child = spawn(process.execPath, driver ? [fileURLToPath(new URL('./crew-driver.ts', import.meta.url)), root, state, targetFile] : [cli, ...args], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, COUNTERSIGN_TEST_SECRET: 'not-forwarded', NODE_TEST_CONTEXT: undefined } })
    children.add(child)
    let stdout = '', stderr = '', peakRssKb = 0
    const sample = setInterval(() => {
      void readFile(`/proc/${child.pid}/status`, 'utf8').then(text => {
        peakRssKb = Math.max(peakRssKb, Number(/^VmRSS:\s+(\d+)/m.exec(text)?.[1] ?? 0))
      }, () => {})
    }, 50)
    child.once('close', () => clearInterval(sample))
    child.stdout!.on('data', data => { stdout += data }); child.stderr!.on('data', data => { stderr += data })
    const finished = new Promise<{ code: number | null; signal: string | null; stdout: string; stderr: string }>((resolve, reject) => {
      child.once('error', reject); child.once('close', (code, sig) => resolve({ code, signal: sig, stdout, stderr }))
    })
    return { child, finished, get peakRssKb() { return peakRssKb } }
  }
  const artifacts = path.join(root, 'runs/test-run/test-repo-1')
  const events = async () => (await readFile(path.join(root, 'runs/test-run/events.jsonl'), 'utf8').catch(() => '')).split('\n').filter(Boolean).map(s => JSON.parse(s))
  const calls = async () => {
    const ids = await readdir(path.join(state, 'sessions')).catch(() => [])
    return ids.length ? (await readFile(path.join(state, 'sessions', ids[0]!, 'scripted-calls.jsonl'), 'utf8').catch(() => '')).split('\n').filter(Boolean).map(s => JSON.parse(s)) : []
  }
  return { root, origin, state, targetFile, target, start, artifacts, events, calls, git }
}
export async function until<T>(get: () => Promise<T>, predicate: (value: T) => boolean, timeout = 120000): Promise<T> {
  const start = Date.now()
  while (true) { const value = await get(); if (predicate(value)) return value; if (Date.now() - start > timeout) throw new Error('timed out waiting for deterministic test barrier'); await pause(25) }
}
