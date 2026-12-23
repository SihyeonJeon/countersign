import { execFileSync } from 'node:child_process'
export interface ProcessIdentity { pid: number; parent: number; group: number; start: string; command: string; rss: number }
export function processes(ps: string): ProcessIdentity[] {
  const text = execFileSync(ps, ['-axo', 'pid=,ppid=,pgid=,lstart=,rss=,command='], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, env: { LC_ALL: 'C', TZ: 'UTC' } })
  return text.split('\n').flatMap(line => {
    const m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\w+\s+\w+\s+\d+\s+\d+:\d+:\d+\s+\d+)\s+(\d+)\s+(.*)$/.exec(line)
    return m ? [{ pid: +m[1]!, parent: +m[2]!, group: +m[3]!, start: m[4]!.replace(/\s+/g, ' '), rss: +m[5]!, command: m[6]! }] : []
  })
}
export const sameProcess = (a: ProcessIdentity, b: ProcessIdentity) => a.pid === b.pid && a.start === b.start && a.command === b.command
export function family(all: ProcessIdentity[], roots: ProcessIdentity[]): ProcessIdentity[] {
  const ids = new Set(roots.map(p => p.pid))
  let size = -1
  while (size !== ids.size) { size = ids.size; for (const p of all) if (ids.has(p.parent)) ids.add(p.pid) }
  return all.filter(p => ids.has(p.pid))
}
export const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
export function signal(pid: number, name: NodeJS.Signals) {
  try { process.kill(pid, name) } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ESRCH') throw error }
}
