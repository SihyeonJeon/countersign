import { access, realpath } from 'node:fs/promises'
import { constants } from 'node:fs'
import path from 'node:path'
import { homedir } from 'node:os'
import type { Target } from './contracts.ts'

export type Binaries = Record<'git' | 'node' | 'npm' | 'ps' | 'tirion', string>
export async function binaries(target: Target, root: string, without: (keyof Binaries)[] = []): Promise<Binaries> {
  const result = {} as Binaries
  for (const name of ['git', 'node', 'npm', 'ps', 'tirion'] as const) {
    if (without.includes(name)) { result[name] = ''; continue }
    const setting = target.binaries?.[name] ?? (name === 'tirion' ? process.env.COUNTERSIGN_TIRION : undefined)
    const candidates = setting ? [setting.includes('/') ? path.resolve(root, setting) : setting] : [
      ...(name === 'node' ? [process.execPath] : []),
      ...((process.env.PATH ?? '').split(path.delimiter).filter(Boolean).map(dir => path.join(dir, name))),
      path.join(homedir(), '.local/bin', name), `/usr/local/bin/${name}`, `/usr/bin/${name}`, `/bin/${name}`]
    let found: string | undefined
    for (const candidate of candidates.flatMap(p => p.includes('/') ? [p] : (process.env.PATH ?? '').split(path.delimiter).map(dir => path.join(dir, p)))) {
      try { await access(candidate, constants.X_OK); found = await realpath(candidate); break } catch {}
    }
    if (!found) throw new Error(`cannot resolve ${name}${setting ? ` from ${setting}` : ''}; configure target.binaries.${name}${name === 'tirion' ? ' or COUNTERSIGN_TIRION' : ''}`)
    result[name] = found
  }
  return result
}
