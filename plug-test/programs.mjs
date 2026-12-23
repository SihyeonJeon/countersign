// Finds the real Git, ps and, on a Mac, lsof for the stand-ins; it replaces nothing.
import { accessSync, constants, statSync } from 'node:fs'
import path from 'node:path'
const found = new Map()
// The absolute path of a program, looked up once per process.
export function program(name) {
  if (found.has(name)) return found.get(name)
  const folders = [...(process.env.PATH ?? '').split(path.delimiter).filter(folder => path.isAbsolute(folder)), '/usr/local/bin', '/usr/bin', '/bin', '/usr/sbin']
  for (const folder of folders) {
    const file = path.join(folder, name)
    try { accessSync(file, constants.X_OK); if (!statSync(file).isFile()) continue } catch { continue }
    found.set(name, file)
    return file
  }
  throw new Error(`cannot resolve ${name}`)
}
