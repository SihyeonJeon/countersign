import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
export interface ProcessIdentity { pid: number; parent: number; group: number; start: string; command: string; rss: number }
// pid, parent, group, start (weekday month day time year), rss; the command is the rest of the line.
const columns = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\w+\s+\w+\s+\d+\s+\d+:\d+:\d+\s+\d+)\s+(\d+)\s/
export function parseProcess(line: string): ProcessIdentity | undefined {
  const m = columns.exec(line)
  if (!m) return undefined
  const command = line.slice(m[0].length).trimStart()
  // A command that itself contains a line break is not a complete ps line.
  if (/[\n\r\u2028\u2029]/.test(command)) return undefined
  return { pid: +m[1]!, parent: +m[2]!, group: +m[3]!, start: m[4]!.replace(/\s+/g, ' '), rss: +m[5]!, command }
}
export function processes(ps: string): ProcessIdentity[] {
  // -ww: whole command lines on every system, however wide ps believes its output is.
  const text = execFileSync(ps, ['-axww', '-o', 'pid=,ppid=,pgid=,lstart=,rss=,command='], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, env: { LC_ALL: 'C', TZ: 'UTC' } })
  return text.split('\n').flatMap(line => parseProcess(line) ?? [])
}
// A forge call's command line begins with the credential prefix, which is never
// saved: its record keeps a hash that still identifies the process.
export const seal = (p: ProcessIdentity): ProcessIdentity => p.command.startsWith('sha256:') ? p : { ...p, command: 'sha256:' + createHash('sha256').update(p.command).digest('hex') }
export const sameProcess = (a: ProcessIdentity, b: ProcessIdentity) => a.pid === b.pid && a.start === b.start && (a.command === b.command || seal(a).command === seal(b).command)
export function family(all: ProcessIdentity[], roots: ProcessIdentity[]): ProcessIdentity[] {
  const ids = new Set(roots.map(p => p.pid))
  let size = -1
  while (size !== ids.size) { size = ids.size; for (const p of all) if (ids.has(p.parent)) ids.add(p.pid) }
  return all.filter(p => ids.has(p.pid))
}
export const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
// Nobody there to signal. macOS says EPERM, not ESRCH, for a group in which only zombies are left.
export const nobody = (error: unknown) => { const { code } = error as NodeJS.ErrnoException; return code === 'ESRCH' || code === 'EPERM' && process.platform === 'darwin' }
export function signal(pid: number, name: NodeJS.Signals) {
  try { process.kill(pid, name) } catch (error) { if (!nobody(error)) throw error }
}
