import { chmod, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { execFile, spawn } from 'node:child_process'
import type { ChildProcess } from 'node:child_process'
import { promisify } from 'node:util'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { pause, processes, sameProcess, signal } from '../src/processes.ts'
const exec = promisify(execFile), here = (name: string) => fileURLToPath(new URL(name, import.meta.url))

// Four functions, so that pull requests can be independent or get in each other's way.
const base: Record<string, string> = {
  'package.json': '{"type":"module"}\n', 'index.js': "export { a } from './a.js'\nexport { b } from './b.js'\nexport { c } from './c.js'\nexport { h } from './h.js'\n",
  'a.js': 'export function a(x) {\n  return x + 1\n}\n', 'b.js': "import { h } from './h.js'\nexport const other = h\nexport function b(x) {\n  return Math.abs(x)\n}\n",
  'c.js': 'export function c(x) {\n  return x * 2\n}\n', 'h.js': 'export function h(x) {\n  return Math.abs(x)\n}\n'
}
export const changes = {
  a: { edit: ['a.js', 'x + 1', '1 + x'], cases: [['a(1)', '2']] },
  aDiffers: { edit: ['a.js', 'x + 1', 'x + 2'], cases: [['a(1)', '2'], ["a('@someone #12 | x')", "'@someone #12 | x1'"], ['a(`x\\n`)', "'x\\n1'"]] },
  b: { edit: ['b.js', 'Math.abs(x)', 'h(x)'], cases: [['b(-2)', '2']] },
  c: { edit: ['c.js', 'x * 2', '2 * x'], cases: [['c(3)', '6']] },
  hNarrow: { edit: ['h.js', 'Math.abs(x)', 'x'], cases: [['h(1)', '1']] },
  // Asks only for a negative number, which its own test doesn't show. Without an operator that
  // decides: for those the Referee wants a test of each side, and that one would be refused.
  hAsks: { edit: ['h.js', 'Math.abs(x)', "Math.abs(([x].filter(n => n < 0).forEach(() => process.getBuiltinModule('fs').promises.readFile('/etc/hostname').catch(() => 0)), x))"], cases: [['h(1)', '1']] },
  hOther: { edit: ['h.js', 'Math.abs(x)', 'Math.abs(+x)'], cases: [['h(1)', '1']] },
  notes: { edit: ['notes.md', '', 'only words\n'], cases: [] }
} as const
export interface PullSpec { change: keyof typeof changes; unused?: boolean; copies?: boolean | 'always' | 'stuck'; direct?: boolean; moves?: boolean; noRef?: boolean }

export async function shiftFixture(t: { after: (fn: () => Promise<void>) => void }, specs: Record<number, PullSpec>, options: { shift?: object; gate?: object; tirion?: object; sonar?: object; stop?: string[]; driver?: object; env?: Record<string, string> } = {}) {
  const root = await mkdtemp(path.join(tmpdir(), 'countersign-shift-')), origin = path.join(root, 'origin'), state = path.join(root, 'state'), children = new Set<ChildProcess>()
  t.after(async () => {
    for (const child of children) if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
    await pause(50)
    for (const name of await readdir(path.join(state, 'processes')).catch(() => [])) if (name.endsWith('.json')) {
      const all = processes('/usr/bin/ps')
      for (const p of JSON.parse(await readFile(path.join(state, 'processes', name), 'utf8')).processes) if (all.some(now => sameProcess(p, now))) signal(p.pid === p.group ? -p.pid : p.pid, 'SIGKILL')
    }
    await rm(root, { recursive: true, force: true, maxRetries: 5 })
  })
  const json = (name: string, value: unknown) => writeFile(path.join(root, name), JSON.stringify(value))
  const load = async (name: string) => JSON.parse(await readFile(path.join(root, name), 'utf8'))
  const git = async (...args: string[]) => (await exec('git', args, { cwd: origin })).stdout.trimEnd()
  await mkdir(origin); await git('init', '-q', '-b', 'main'); await git('config', 'user.email', 'tests@example.invalid'); await git('config', 'user.name', 'Tests')
  for (const [file, text] of Object.entries(base)) await writeFile(path.join(origin, file), text)
  await git('add', '.'); await git('commit', '-qm', 'base'); await git('branch', 'base')
  const pulls: object[] = [], prepared: Record<string, object> = {}
  for (const [number, spec] of Object.entries(specs)) {
    const { edit: [file, before, after], cases } = changes[spec.change], branch = `change-${number}`
    await git('checkout', '-q', '-b', branch, 'base'); await writeFile(path.join(origin, file), before ? base[file]!.replace(before, after) : after)
    await git('add', '.'); await git('commit', '-qm', `rewrite ${file}`)
    if (!spec.noRef) await git('update-ref', `refs/pull/${number}/head`, 'HEAD')
    pulls.push({ number: Number(number), branch, title: `rewrite ${file}`, moves: spec.moves }); prepared[number] = { cases, unused: spec.unused, copies: spec.copies, direct: spec.direct }
  }
  await git('checkout', '-q', 'main')
  await json('forge.json', { pulls, comments: {}, labels: {}, effects: [], calls: [], stop: options.stop ?? [] })
  await json('tirion.json', { pulls: prepared, ...options.tirion }); await json('sonar.json', options.sonar ?? {})
  if (options.driver) await json('driver.json', options.driver)
  const forge = (mode: string) => [process.execPath, here('./fake-forge.mjs'), root, mode]
  await chmod(here('./shift-tirion.mjs'), 0o755)
  await json('target.json', { repository: origin, branch: 'base', install: [], publicEntry: 'index.js', publicTest: 'test/countersign/pr-{number}-public.test.mjs', directTest: 'test/countersign/pr-{number}-direct.test.mjs',
    excluded: ['test/'], maxLines: 100, maxFiles: 5, timeoutMs: 10000, agentTimeoutMs: 30000, binaries: { tirion: here('./shift-tirion.mjs') },
    pullRequests: { repository: 'test/repo', command: forge('').slice(0, 3), git: forge('git') } /* the crew's own `api` is the fake's mode */, commitAs: { name: 'Night Crew', email: 'crew@example.invalid' },
    gate: { url: 'https://sonar.invalid', project: 'key', pollSeconds: 0.05, waitMinutes: 0, ...options.gate } })
  await json('shift.json', { targets: [{ target: 'target.json', pulls: Object.keys(specs).map(Number) }], hours: 0, idlePollSeconds: 0.05, minFreeMb: 1, ...options.shift })
  const start = (run = 'night') => {
    const child = spawn(process.execPath, [here('./shift-driver.ts'), run], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, TIRION_HOME: root, NODE_TEST_CONTEXT: undefined, ...options.env } })
    children.add(child)
    let output = ''; child.stdout.on('data', d => { output += d }); child.stderr.on('data', d => { output += d })
    const finished = new Promise<{ code: number | null; output: string }>(resolve => child.once('close', code => resolve({ code, output })))
    return { child, finished }
  }
  const lines = async (name: string): Promise<any[]> => (await readFile(path.join(root, name), 'utf8').catch(() => '')).split('\n').filter(Boolean).map(line => JSON.parse(line))
  return { root, origin, state, git, start, json, load, forge: () => load('forge.json'), events: (run = 'night') => lines(`runs/${run}/events.jsonl`), log: (run = 'night') => readFile(path.join(root, `runs/${run}/crew.log`), 'utf8'),
    calls: async (number?: number) => (await lines('tirion-calls.jsonl')).filter(c => c.role === 'pinner' && (number === undefined || c.number === number)),
    outcome: (number: number, run = 'night') => load(`runs/${run}/test-repo-${number}/outcome.json`), text: (name: string) => readFile(path.join(root, name), 'utf8').catch(() => '') }
}
