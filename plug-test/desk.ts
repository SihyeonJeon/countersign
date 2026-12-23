// What both commands share: the practice repository in a folder of its own, the
// SonarQube stand-in, and the crew, started the way the night starts it.
import { spawn, spawnSync } from 'node:child_process'
import type { ChildProcess } from 'node:child_process'
import { closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, readlinkSync, readSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildPractice } from './practice.ts'
import { program } from './programs.mjs'
import { pause, processes, sameProcess, signal } from '../src/processes.ts'
import type { ProcessIdentity } from '../src/processes.ts'

const here = realpathSync(path.dirname(fileURLToPath(import.meta.url)))
export const root = path.dirname(here)
export const shown = (file: string) => path.relative(process.cwd(), file) || '.'
export const readJSON = (file: string) => JSON.parse(readFileSync(file, 'utf8'))
export const allProcesses = () => processes(program('ps'))
// Without the user's own Git settings: a hooks folder of theirs would switch off the
// hook that tells GitHub's stand-in about a push.
export const plainGit = { GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' }

// Prints what is added to a file, whole lines only, in the order it is written, and says
// whether there was anything.
export class Tail {
  private readonly file: string
  private at: number
  private rest = ''
  constructor(file: string, fromEnd = false) { this.file = file; this.at = fromEnd && existsSync(file) ? statSync(file).size : 0 }
  print(): boolean {
    if (!existsSync(this.file)) return false
    const fd = openSync(this.file, 'r')
    try {
      const bytes = Buffer.alloc(statSync(this.file).size - this.at)
      this.at += readSync(fd, bytes, 0, bytes.length, this.at)
      const text = this.rest + bytes.toString('utf8'), end = text.lastIndexOf('\n') + 1
      this.rest = text.slice(end)
      process.stdout.write(text.slice(0, end))
      return end > 0
    } finally { closeSync(fd) }
  }
}

export class Desk {
  readonly dir: string
  readonly run: string
  constructor(folder: 'run' | 'practice-run') { this.dir = path.join(here, folder); this.run = folder === 'run' ? 'plug-test' : 'practice' }
  file(...parts: string[]) { return path.join(this.dir, ...parts) }
  get shiftFile() { return this.file('shifts', 'parcel.json') }
  get log() { return this.file('runs', this.run, 'crew.log') }
  get events() { return this.file('runs', this.run, 'events.jsonl') }
  get errors() { return this.file('crew-errors.log') }
  get record() { return this.file('github-record.log') }
  // Written last, so a build that was killed half way is made again.
  get ready() { return existsSync(this.file('ready.json')) }
  get url(): string { return readJSON(this.file('targets', 'parcel.json')).gate.url }

  // Empties the folder, builds the practice repository in it and starts SonarQube's
  // stand-in on a free port. Returns the stand-in.
  async build(shift: object, settings: object): Promise<ChildProcess> {
    rmSync(this.dir, { recursive: true, force: true, maxRetries: 5 })
    await buildPractice(this.dir, 0)
    this.settings(settings)
    const gate = await this.startSonarqube(0), target = readJSON(this.file('targets', 'parcel.json'))
    const port = /127\.0\.0\.1:(\d+)/.exec(readFileSync(this.file('sonarqube.log'), 'utf8'))![1]
    target.gate = { ...target.gate, url: `http://127.0.0.1:${port}`, pollSeconds: 0.5 }
    this.write('targets/parcel.json', target)
    this.write('shifts/parcel.json', { ...readJSON(this.shiftFile), hours: 0, ...shift })
    this.write('ready.json', { port })
    return gate
  }
  write(name: string, value: unknown) { writeFileSync(this.file(name), JSON.stringify(value, null, 2) + '\n') }
  settings(settings: object) { this.write('settings.json', settings) }

  async startSonarqube(port = Number(new URL(this.url).port)): Promise<ChildProcess> {
    const output = this.file('sonarqube.log')
    rmSync(output, { force: true })
    const gate = this.spawn([this.file('sonarqube.mjs'), '--port', String(port)], output)
    for (let tries = 0; tries < 600; tries++) {
      const said = readFileSync(output, 'utf8')
      if (said.includes('listening on')) return gate
      if (gate.exitCode !== null) throw new Error(said.includes('EADDRINUSE') ? `port ${port}, where this shift's SonarQube stand-in was, is used by another program now` : `the SonarQube stand-in didn't start:\n${said}`)
      await pause(50)
    }
    gate.kill('SIGKILL')
    throw new Error("the SonarQube stand-in didn't start within 30 seconds")
  }
  get command() { return [path.join(root, 'src', 'cli.ts'), 'shift', '--shift', this.shiftFile, '--run', this.run, '--state', 'state'] }
  startCrew(output = this.errors) { return this.spawn(this.command, output) }
  // Output goes to files, not to us: whoever outlives this script can go on writing.
  private spawn(args: string[], output: string) {
    mkdirSync(path.dirname(output), { recursive: true })
    const fd = openSync(output, 'a', 0o600)
    const env: NodeJS.ProcessEnv = { ...process.env, ...plainGit, TIRION_HOME: this.dir, COUNTERSIGN_PRACTICE: this.dir }
    delete env.COUNTERSIGN_FORGE_PREFIX // for real GitHub credentials; there are none here
    try { return spawn(process.execPath, args, { cwd: this.dir, stdio: ['ignore', fd, fd], env }) }
    finally { closeSync(fd) }
  }
  // Every process that belongs to this folder: the crew, the stand-ins, guards, tests,
  // Git. An editor or a shell that has the folder open isn't one.
  processes(all = allProcesses()): ProcessIdentity[] {
    const possible = all.filter(p => p.pid !== process.pid && (nodeOrGit(p.command) || p.command.includes(this.file('github.git', 'hooks'))))
    const named = (p: ProcessIdentity) => p.command.includes(this.dir + path.sep)
    // Guards, GitHub's stand-in and some Git commands work in the folder without naming it.
    const folders = workingDirectories(possible.filter(p => !named(p)).map(p => p.pid))
    return possible.filter(p => named(p) || inside(folders.get(p.pid), this.dir))
  }
  // These two name the folder, so they are found without asking for working directories.
  private started(words: string, all: ProcessIdentity[]) { return all.find(p => p.pid !== process.pid && nodeOrGit(p.command) && p.command.includes(words)) }
  crew(all = allProcesses()) { return this.started(this.command.join(' '), all) }
  sonarqube(all = allProcesses()) { return this.started(this.file('sonarqube.mjs'), all) }
  async endAll() {
    for (let tries = 0; ; tries++) {
      const left = this.processes()
      if (!left.length) return
      if (tries === 50) throw new Error(`can't end ${left.map(p => p.pid).join(', ')}`)
      for (const p of left) signal(p.pid, 'SIGKILL')
      await pause(100)
    }
  }
  // Which script looks after this folder; the file outlives it.
  earlierScript(all = allProcesses()): ProcessIdentity | undefined {
    const file = this.file('script.json')
    if (!existsSync(file)) return undefined
    const saved: ProcessIdentity = readJSON(file)
    return saved.pid === process.pid ? undefined : all.find(p => sameProcess(p, saved))
  }
  claim() { this.write('script.json', allProcesses().find(p => p.pid === process.pid)) }
  // The crew's own record that this shift is over.
  get finished() {
    const folder = this.file('state', 'shifts')
    return existsSync(folder) && readdirSync(folder).filter(name => name.endsWith('.json')).some(name => readJSON(path.join(folder, name)).closed === true)
  }
}
const inside = (folder: string | undefined, dir: string) => folder === dir || !!folder?.startsWith(dir + path.sep)
// Node's own path may hold a space, as in ~/Library/Application Support on a Mac.
export function nodeOrGit(command: string, node = process.execPath) {
  const name = path.basename(command.split(' ')[0]!)
  return command.startsWith(`${node} `) || ['node', 'git', path.basename(node)].includes(name) || name.startsWith('git-')
}
// Where processes work: from /proc, or from lsof where there is none, as on a Mac.
// Without either this throws, because "nothing is left running" would then be a guess.
export function workingDirectories(pids: number[], proc = existsSync('/proc/self/cwd')): Map<number, string> {
  if (proc) return new Map(pids.flatMap(pid => { try { return [[pid, readlinkSync(`/proc/${pid}/cwd`)] as const] } catch { return [] } }))
  if (!pids.length) return new Map()
  // It ends with 1 when one of the processes is gone, and still lists the others.
  const { error, stdout } = spawnSync(program('lsof'), ['-w', '-a', '-d', 'cwd', '-Fn', '-p', pids.join(',')], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
  if (error) throw error
  return lsofFolders(stdout)
}
// A line "p4711" for each process, then "n/its/folder".
export function lsofFolders(text: string): Map<number, string> {
  const folders = new Map<number, string>()
  let pid = 0
  for (const line of text.split('\n')) {
    if (line.startsWith('p')) pid = Number(line.slice(1))
    else if (line.startsWith('n')) folders.set(pid, line.slice(1))
  }
  return folders
}
