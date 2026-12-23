import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import { atomic } from './log.ts'
import type { Context } from './contracts.ts'

// Checkpoints and the activity journal contain references, never test output or
// coverage. Content addressing shares a run between base/baseRuns and steps.
interface Reference { $artifact: string }
const reference = (value: any): value is Reference => !!value && typeof value === 'object' && typeof value.$artifact === 'string'
export function saveArtifact(ctx: Pick<Context, 'state'> & { reviewId?: string }, value: unknown): Reference {
  const encode = (item: any): any => {
    if (!item || typeof item !== 'object') return item
    if (Array.isArray(item)) return item.map(encode)
    if ('covered' in item && 'output' in item && 'names' in item) return write(item)
    return Object.fromEntries(Object.entries(item).map(([key, child]) => [key, encode(child)]))
  }
  const write = (item: unknown): Reference => {
    const text = JSON.stringify(item)
    const compressed = !!item && typeof item === 'object' && 'output' in item
    const name = (ctx.reviewId ? ctx.reviewId + '/' : '') + createHash('sha256').update(text).digest('hex') + (compressed ? '.json.gz' : '.json')
    const file = path.join(ctx.state, 'objects', name)
    if (!existsSync(file)) // atomic, so an existing file is a complete one
      atomic(file, compressed ? gzipSync(text) : text, true)
    return { $artifact: name }
  }
  return write(encode(value))
}
export function loadArtifact<T>(ctx: Pick<Context, 'state'> & { reviewId?: string }, value: unknown): T {
  const decode = (item: any): any => {
    if (reference(item)) {
      if (!/^(?:[a-f0-9]{24}\/)?[a-f0-9]{64}\.json(?:\.gz)?$/.test(item.$artifact)) throw new Error('invalid artifact reference')
      const bytes = readFileSync(path.join(ctx.state, 'objects', item.$artifact))
      const text = item.$artifact.endsWith('.gz') ? gunzipSync(bytes).toString() : bytes.toString()
      if (!path.basename(item.$artifact).startsWith(createHash('sha256').update(text).digest('hex') + '.json')) throw new Error('artifact fingerprint mismatch')
      return decode(JSON.parse(text))
    }
    if (!item || typeof item !== 'object') return item
    if (Array.isArray(item)) return item.map(decode)
    return Object.fromEntries(Object.entries(item).map(([key, child]) => [key, decode(child)]))
  }
  return decode(value)
}
