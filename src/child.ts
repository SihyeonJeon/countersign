// A durable launch identity exists before this guard starts. It registers itself
// before starting the real command, closing the parent's spawn/record crash gap.
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { atomic } from './log.ts'
import { processes, seal } from './processes.ts'
import type { Launch } from './recovery.ts'
import { forgePrefix } from './outside.ts'

function refuse(reason: string): never { console.error(`guard refused to start: ${reason}`); process.exit(2) }

// The crew starts this guard inside its state folder's processes/ and names one
// record there by token. A token is never a path.
const [token = '', ...extra] = process.argv.slice(2)
if (extra.length || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(token)) refuse(`expected one launch token (a UUID), got ${JSON.stringify(process.argv.slice(2))}`)
const file = `${token}.json`
function readLaunch(): Launch {
  try { return JSON.parse(readFileSync(file, 'utf8')) }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') refuse(`no launch record for token ${token} in ${process.cwd()}`); throw error }
}
const launch = readLaunch()
launch.processes = processes(launch.ps).filter(p => p.pid === process.pid)
atomic(file, launch)
const argv = [...(launch.inheritEnv ? forgePrefix(launch.repository ?? '') : []), ...launch.argv]
const child = spawn(argv[0]!, argv.slice(1), { cwd: launch.cwd, env: launch.inheritEnv ? process.env : launch.env, stdio: ['pipe', 'inherit', 'inherit'] })
process.stdin.pipe(child.stdin)
child.stdin.on('error', error => { if ((error as NodeJS.ErrnoException).code !== 'EPIPE') throw error })
child.once('spawn', () => {
  launch.processes = processes(launch.ps).filter(p => p.pid === process.pid || p.pid === child.pid).map(p => launch.inheritEnv ? seal(p) : p)
  atomic(file, launch)
})
child.once('error', error => { console.error(error.message); process.exit(127) })
child.once('exit', (code, sig) => { process.exit(code ?? (sig ? 128 : 1)) })
