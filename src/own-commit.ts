import { execFile } from 'node:child_process'
import { realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'

// The commit of Countersign itself, for the records: its rules get stricter over time.
export interface OwnCommit { commit: string; changes?: 'uncommitted' }
export async function ownCommit(git: string, folder: string): Promise<OwnCommit | undefined> {
  // Without the caller's GIT_DIR and the like, which would lead to another repository.
  const env = { PATH: '/usr/bin:/bin', HOME: homedir(), LANG: 'C.UTF-8', GIT_OPTIONAL_LOCKS: '0' }
  const run = (...args: string[]) => new Promise<string>((resolve, reject) => {
    execFile(git, args, { cwd: folder, env, timeout: 30000, maxBuffer: 16 * 1024 * 1024 }, (error, stdout) => { if (error) reject(error); else resolve(stdout.trim()) })
  })
  try {
    // A downloaded archive may lie inside somebody else's repository.
    if (await realpath(await run('rev-parse', '--show-toplevel')) !== await realpath(folder)) return undefined
    const commit = await run('rev-parse', 'HEAD')
    // The crew itself writes into runs/, so that is no change of Countersign.
    const changed = await run('status', '--porcelain', '--', '.', ':(exclude)runs')
    return { commit, ...(changed ? { changes: 'uncommitted' } : {}) }
  } catch { return undefined } // no Git, or no repository: the record goes without
}
// Asked once per crew, when it starts: the code it runs is the code of that moment.
let asked: Promise<OwnCommit | undefined> | undefined
export const crewCommit = (git: string) => asked ??= ownCommit(git, fileURLToPath(new URL('..', import.meta.url)))
