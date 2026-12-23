// A durable launch identity exists before this guard starts. It registers itself
// before starting the real command, closing the parent's spawn/record crash gap.
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { atomic } from './log.ts'
import { processes } from './processes.ts'
import type { Launch } from './recovery.ts'

const file = process.argv[2]!
const launch: Launch = JSON.parse(readFileSync(file, 'utf8'))
launch.processes = processes(launch.ps).filter(p => p.pid === process.pid)
atomic(file, launch)
const child = spawn(launch.argv[0]!, launch.argv.slice(1), { cwd: launch.cwd, env: launch.env, stdio: ['pipe', 'inherit', 'inherit'] })
process.stdin.pipe(child.stdin)
child.stdin.on('error', error => { if ((error as NodeJS.ErrnoException).code !== 'EPIPE') throw error })
child.once('spawn', () => {
  launch.processes = processes(launch.ps).filter(p => p.pid === process.pid || p.pid === child.pid)
  atomic(file, launch)
})
child.once('error', error => { console.error(error.message); process.exit(127) })
child.once('exit', (code, sig) => { process.exit(code ?? (sig ? 128 : 1)) })
