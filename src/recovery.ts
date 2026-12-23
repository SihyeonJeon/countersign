import { spawn } from 'node:child_process'
import { DatabaseSync } from 'node:sqlite'
import { readlinkSync, realpathSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises'
import path from 'node:path'
import { homedir, tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { atomic, count, stepName } from './log.ts'
import { forgePrefix } from './outside.ts'
import { family, pause, processes, sameProcess, seal, signal } from './processes.ts'
import type { ProcessIdentity } from './processes.ts'
import type { Binaries } from './binaries.ts'
import { temporaryFolder } from './runner.ts'
import type { Command, CommandKind, CommandResult, Context } from './contracts.ts'

export interface Launch { inheritEnv?: boolean; repository?: string; argv: string[]; cwd: string; env: Record<string, string>; ps: string; token: string; processes: ProcessIdentity[]; kind?: CommandKind; startedAt?: number; peakRssKb?: number; ended?: boolean }
interface Owner { token: string; process: ProcessIdentity; pr: string; run: string; step?: string; attempt?: number }
function where(owner: Owner): string {
  if (owner.step === 'pinner') return `during the Pinner's attempt ${owner.attempt}`
  if (!owner.step || owner.step === 'starting') return owner.pr === 'shift' ? 'while starting' : 'while opening this pull request'
  return owner.step === 'waiting' ? 'between pull requests' : `during ${stepName(owner.step)}`
}
const guardProgram = fileURLToPath(new URL('./child.ts', import.meta.url))
const workingDirectory = (pid: number | 'self') => { try { return readlinkSync(`/proc/${pid}/cwd`) } catch { return undefined } }
// A guard's command line carries only its token, which is unique per launch. Where
// /proc exists, its working directory must also be this record's folder, so that
// a copied state folder does not claim the original's guard.
function isGuard(p: ProcessIdentity, file: string): boolean {
  return p.command.endsWith(` ${guardProgram} ${path.basename(file, '.json')}`)
    && (!workingDirectory('self') || workingDirectory(p.pid) === realpathSync(path.dirname(file)))
}
// Folders of runs outside a crew carry their owner's pid. Those without one are of an
// earlier version; no run lasts an hour.
async function removeRunFolders(alive: number[]) {
  for (const name of await readdir(tmpdir()).catch(() => [])) {
    const found = /^countersign-run-(?:(\d+)-)?\w{6}$/.exec(name), folder = path.join(tmpdir(), name)
    if (!found) continue
    const info = await stat(folder).catch(() => undefined)
    if (!info || info.uid !== process.getuid?.() || (found[1] ? alive.includes(Number(found[1])) : Date.now() - info.mtimeMs < 3600000)) continue
    await rm(folder, { recursive: true, force: true })
  }
}
export class Recovery {
  readonly controller = new AbortController()
  readonly db: DatabaseSync
  readonly owner: Owner
  readonly previous?: Owner
  event: Context['event'] = () => {}
  private active = new Set<Promise<unknown>>()
  private stopping = false
  private recovered = false
  readonly state: string
  readonly bins: Binaries
  constructor(state: string, bins: Binaries, pr: string, run: string) {
    this.state = state; this.bins = bins
    this.db = new DatabaseSync(path.join(state, 'crew.sqlite'))
    this.db.exec('PRAGMA busy_timeout=5000; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS crew (id INTEGER PRIMARY KEY, owner TEXT NOT NULL)')
    const all = processes(bins.ps), self = all.find(p => p.pid === process.pid)
    if (!self) throw new Error('ps could not identify this crew')
    this.owner = { token: randomUUID(), process: self, pr, run }
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const row = this.db.prepare('SELECT owner FROM crew WHERE id=1').get() as { owner: string } | undefined
      const previous: Owner | undefined = row ? JSON.parse(row.owner) : undefined
      if (previous && all.some(p => sameProcess(p, previous.process))) throw new Error(`crew ${previous.process.pid} is running ${previous.pr} (run ${previous.run}, step ${previous.step ?? 'starting'})`)
      this.previous = previous
      this.db.prepare('INSERT OR REPLACE INTO crew VALUES (1, ?)').run(JSON.stringify(this.owner))
      this.db.exec('COMMIT')
    } catch (error) { this.db.exec('ROLLBACK'); this.db.close(); throw error }
  }
  select(pr: string, run: string, step = 'starting') { this.owner.pr = pr; this.owner.run = run; this.progress(step, 0) }
  progress(step: string, attempt: number) {
    this.owner.step = step; this.owner.attempt = attempt
    this.db.prepare('UPDATE crew SET owner=? WHERE id=1').run(JSON.stringify(this.owner))
  }
  abort(reason: string) {
    if (!this.controller.signal.aborted) {
      this.event('crew', `${reason}; ending children, review remains resumable`, undefined, { event: 'done' })
      this.controller.abort(new Error(reason))
    }
  }
  private async endLaunch(file: string, fallbackPid?: number, recovering = false) {
    const launch: Launch = JSON.parse(await readFile(file, 'utf8'))
    const all = processes(this.bins.ps)
    const sessionIndex = launch.argv.indexOf('--session-id'), session = sessionIndex < 0 ? undefined : launch.argv[sessionIndex + 1]
    const storageIndex = launch.argv.indexOf('--session-storage-dir'), storage = storageIndex < 0 ? undefined : launch.argv[storageIndex + 1]
    const roots = all.filter(p => p.pid !== process.pid && (launch.processes.some(saved => sameProcess(saved, p))
      || isGuard(p, file)
      || (session && storage && p.command.includes(`--session-id ${session} `) && p.command.includes(`--session-storage-dir ${storage} `))))
    const owned = family(all, roots).filter(p => p.pid !== process.pid)
    const groups = new Set(owned.filter(p => p.pid === p.group).map(p => p.group))
    if (fallbackPid) groups.add(fallbackPid) // this invocation's just-exited guard still owns its group
    for (const group of groups) signal(-group, 'SIGTERM')
    for (const p of owned) signal(p.pid, 'SIGTERM')
    if (owned.length) await pause(100)
    const remaining = processes(this.bins.ps)
    for (const group of groups) if (remaining.some(p => p.group === group)) signal(-group, 'SIGKILL')
    for (const p of owned) if (remaining.some(now => sameProcess(p, now))) signal(p.pid, 'SIGKILL')
    for (let tries = 0; tries < 100; tries++) {
      const live = processes(this.bins.ps)
      if (!owned.some(p => live.some(now => sameProcess(p, now)))) break
      if (tries === 99) throw new Error('owned child did not end; refusing to reset its checkout')
      await pause(20)
    }
    if (owned.length) this.event('recovery', `ended ${owned.length} owned processes`, undefined, { event: 'done', human: recovering && launch.kind === 'tirion' ? `ended the leftover Tirion (pid ${owned.find(p => p.command.includes('--session-id'))?.pid ?? owned[0]!.pid})` : false, processes: owned.map(p => ({ pid: p.pid, program: path.basename(p.command.split(' ')[0]!) })) })
    return owned.length
  }
  async recover(folders: string[]) {
    if (this.previous && !this.recovered) this.event('crew', `prior crew disappeared during ${this.previous.step ?? 'startup'}, attempt ${this.previous.attempt ?? 0}`, undefined, { event: 'crash', pid: this.previous.process.pid, human: `the crew stopped without warning ${where(this.previous)}` })
    for (const file of await readdir(path.join(this.state, 'processes')).catch(() => [])) {
      if (!file.endsWith('.json')) continue
      const full = path.join(this.state, 'processes', file)
      const launch: Launch = JSON.parse(await readFile(full, 'utf8'))
      if (!launch.ended && launch.kind === 'tirion') this.event('Tirion', 'interrupted Tirion call; usage not reported', undefined, {
        event: 'crash', wallMs: Date.now() - (launch.startedAt ?? Date.now()), peakRssKb: launch.peakRssKb ?? null,
        requests: null, inputTokens: null, cachedTokens: null, outputTokens: null, model: null })
      if (!launch.ended) {
        await this.endLaunch(full, undefined, true)
        launch.ended = true; atomic(full, launch)
      }
    }
    // Only our isolated repositories, never the user's working tree; include
    // nested ref locks and our bare mirror's metadata.
    let locks = 0
    const cleanLocks = async (dir: string): Promise<void> => {
      for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
        const file = path.join(dir, entry.name)
        if (entry.isDirectory()) await cleanLocks(file)
        else if (entry.name.endsWith('.lock') && entry.isFile()) { await rm(file, { force: true }); locks++ }
      }
    }
    if (!this.recovered) {
      // No child of a crew is alive now, so every disposable home is a killed run's.
      await rm(path.join(this.state, 'homes'), { recursive: true, force: true })
      await removeRunFolders(processes(this.bins.ps).map(p => p.pid))
    }
    this.recovered = true
    for (const folder of folders) await cleanLocks(await readFile(path.join(folder, 'HEAD'), 'utf8').then(() => folder, () => path.join(folder, '.git')))
    if (locks) this.event('crew', `removed ${count(locks, 'stale Git lock')}`, undefined, { event: 'done', human: `removed ${count(locks, 'stale Git lock')} a stopped Git command left behind` })
  }
  exec = (argv: string[], cwd: string, kind: CommandKind = 'target', stdin?: string, timeoutMs?: number, repository?: string): Promise<CommandResult> => {
    const work = this.execute(argv, cwd, kind, stdin, timeoutMs, repository)
    this.active.add(work); work.finally(() => this.active.delete(work)).catch(() => {})
    return work
  }
  private async execute(argv: string[], cwd: string, kind: CommandKind, stdin?: string, timeoutMs = 120000, repository?: string): Promise<CommandResult> {
    this.controller.signal.throwIfAborted()
    const program = this.bins[argv[0] as keyof Binaries] ?? argv[0]!
    if (!path.isAbsolute(program)) throw new Error(`command is not resolved: ${program}`)
    timeoutMs *= (argv as Command).timeoutFactor ?? 1
    argv = [program, ...argv.slice(1)]
    if (kind === 'git') return this.short(argv, cwd, stdin, timeoutMs)
    // Left over after a crash, a read does no harm; only writes need the guard.
    if (kind === 'look') return this.short([...forgePrefix(repository ?? ''), ...argv], cwd, stdin, timeoutMs, process.env)
    const homeRoot = path.join(this.state, 'homes'); await mkdir(homeRoot, { recursive: true })
    const home = await mkdtemp(path.join(homeRoot, 'command-'))
    if (kind === 'target') argv = argv.map(arg => arg.replaceAll(temporaryFolder, home))
    const env: Record<string, string> = kind === 'forge' ? { ...process.env } as Record<string, string> : kind === 'tirion'
      ? { HOME: process.env.HOME ?? homedir(), PATH: process.env.PATH ?? '/usr/bin:/bin', ...(process.env.TIRION_HOME ? { TIRION_HOME: process.env.TIRION_HOME } : {}) }
      : { HOME: home, TMPDIR: home, PATH: [...new Set([path.dirname(this.bins.node), path.dirname(this.bins.npm), '/usr/bin', '/bin'])].join(path.delimiter), LANG: 'C.UTF-8', TZ: 'UTC' }
    const token = randomUUID(), file = path.join(this.state, 'processes', `${token}.json`)
    const start = Date.now()
    // The guard runs in processes/, so the command's own folder must be absolute.
    atomic(file, { argv, cwd: path.resolve(cwd), env: kind === 'forge' ? {} : env, inheritEnv: kind === 'forge', repository, ps: this.bins.ps, token, processes: [], kind, startedAt: start, peakRssKb: 0 } satisfies Launch)
    this.event('command', `start ${path.basename(program)}`, undefined, { event: 'start', kind })
    try {
      return await new Promise<CommandResult>((resolve, reject) => {
        const child = spawn(this.bins.node, [guardProgram, token], { cwd: path.dirname(file), detached: true, stdio: ['pipe', 'pipe', 'pipe'], env })
        let stdout = '', stderr = '', timedOut = false, peakRssKb = 0, cleanup: Promise<unknown> | undefined
        const end = () => cleanup ??= this.endLaunch(file, child.pid)
        const sample = async () => {
          try {
            const launch: Launch = JSON.parse(await readFile(file, 'utf8'))
            const all = processes(this.bins.ps), roots = all.filter(p => p.pid === child.pid || launch.processes.some(saved => sameProcess(p, saved)))
            const tree = family(all, roots)
            peakRssKb = Math.max(peakRssKb, tree.reduce((sum, p) => sum + p.rss, 0))
            launch.peakRssKb = peakRssKb
            launch.processes = [...new Map([...launch.processes, ...tree].map(p => [`${p.pid}:${p.start}`, kind === 'forge' ? seal(p) : p])).values()]
            atomic(file, launch)
          } catch (error) { reject(error); void end() }
        }
        const sampler = setInterval(() => { void sample() }, 500)
        child.once('spawn', () => { void sample() })
        const timer = setTimeout(() => { timedOut = true; void end() }, timeoutMs)
        const abort = () => { void end() }
        this.controller.signal.addEventListener('abort', abort, { once: true })
        child.stdout.on('data', data => { stdout += data })
        child.stderr.on('data', data => { stderr += data })
        child.stdin.on('error', error => { if ((error as NodeJS.ErrnoException).code !== 'EPIPE') reject(error) })
        child.stdin.end(stdin ?? '')
        child.once('exit', () => { void end() })
        child.once('error', error => { clearTimeout(timer); clearInterval(sampler); reject(error) })
        child.once('close', async code => {
          clearTimeout(timer); clearInterval(sampler); this.controller.signal.removeEventListener('abort', abort)
          try {
            await end()
            const launch: Launch = JSON.parse(await readFile(file, 'utf8')); launch.ended = true; atomic(file, launch)
            const result = { exitCode: code ?? -1, stdout, stderr, timedOut, durationMs: Date.now() - start, peakRssKb }
            this.event('command', `done ${path.basename(program)} exit=${result.exitCode} wall=${result.durationMs}ms peak=${peakRssKb}KiB`, undefined, { event: 'done', kind, exitCode: result.exitCode, durationMs: result.durationMs, peakRssKb, timedOut,
              ...(kind === 'tirion' && this.controller.signal.aborted ? { interrupted: true, requests: null, inputTokens: null, cachedTokens: null, outputTokens: null, model: null } : {}) })
            this.controller.signal.throwIfAborted(); resolve(result)
          } catch (error) { reject(error) }
        })
      })
    } finally { await rm(home, { recursive: true, force: true }) }
  }
  private async short(argv: string[], cwd: string, stdin: string | undefined, timeoutMs: number, env?: NodeJS.ProcessEnv): Promise<CommandResult> {
    const home = path.join(this.state, 'homes', 'git')
    await mkdir(home, { recursive: true })
    const start = Date.now()
    return new Promise((resolve, reject) => {
      const child = spawn(argv[0]!, argv.slice(1), { cwd, detached: true, stdio: ['pipe', 'pipe', 'pipe'], env: env ?? {
        HOME: home, TMPDIR: home, PATH: '/usr/bin:/bin', LANG: 'C.UTF-8', TZ: 'UTC', GIT_TERMINAL_PROMPT: '0'
      } })
      let stdout = '', stderr = '', timedOut = false
      const end = () => { if (child.pid) signal(-child.pid, 'SIGKILL') }
      const timer = setTimeout(() => { timedOut = true; end() }, timeoutMs)
      this.controller.signal.addEventListener('abort', end, { once: true })
      child.stdout.on('data', data => { stdout += data }); child.stderr.on('data', data => { stderr += data })
      child.stdin.on('error', error => { if ((error as NodeJS.ErrnoException).code !== 'EPIPE') reject(error) })
      child.stdin.end(stdin ?? '')
      const clean = () => { clearTimeout(timer); this.controller.signal.removeEventListener('abort', end) }
      child.once('error', error => { clean(); reject(error) })
      child.once('close', code => {
        clean(); end()
        if (this.controller.signal.aborted) reject(this.controller.signal.reason)
        else resolve({ exitCode: code ?? -1, stdout, stderr, timedOut, durationMs: Date.now() - start })
      })
      if (this.controller.signal.aborted) end()
    })
  }
  async close() {
    if (this.stopping) return
    this.stopping = true
    await Promise.allSettled([...this.active])
    this.db.prepare('DELETE FROM crew WHERE id=1 AND owner=?').run(JSON.stringify(this.owner))
    this.db.close()
  }
}
