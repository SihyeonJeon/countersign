// Explicit online smoke check; deliberately not part of the offline test suite.
import { readFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import { binaries } from '../src/binaries.ts'
import { clerk, inventory } from '../src/clerk.ts'
import { Recovery } from '../src/recovery.ts'
import { atomic } from '../src/log.ts'
import type { Context, Target } from '../src/contracts.ts'
const root = process.cwd(), state = path.join(root, '.countersign', 'clerk-smoke')
await mkdir(state, { recursive: true })
const target: Target = JSON.parse(await readFile(new URL('../targets/mathjs.json', import.meta.url), 'utf8'))
if (process.argv[2]) {
  assert.equal(process.argv[2], target.repository, 'the smoke-check URL must match the configured repository')
  target.repository = process.argv[2]
}
const bins = await binaries(target, root, ['tirion']) // no agent runs here
const recovery = new Recovery(state, bins, 'SihyeonJeon/mathjs#1', 'clerk-smoke')
try {
  const ctx: Context = { root, state, artifacts: path.join(state, 'artifacts'), mirror: path.join(state, 'repository.git'), pinner: path.join(state, 'pinner'), referee: path.join(state, 'referee'),
    pr: 'SihyeonJeon/mathjs#1', run: 'clerk-smoke', target, exec: recovery.exec, event: () => {}, activity: async (_key, fn) => fn() }
  await recovery.recover([ctx.mirror, ctx.pinner, ctx.referee])
  const result = process.argv.includes('--fetched') ? await inventory(ctx) : await clerk(ctx)
  assert.equal(result.status, 'ready', result.reason)
  assert.ok(result.diff.length && result.lines.length && result.faults.length)
  assert.match(result.base, /^[a-f0-9]{40}$/); assert.match(result.head, /^[a-f0-9]{40}$/)
  const summary = { pr: ctx.pr, status: result.status, base: result.base, head: result.head, files: result.files,
    baseLines: result.lines.filter(l => l.side === 'base').length, headLines: result.lines.filter(l => l.side === 'head').length, faults: result.faults.length }
  atomic(path.join(state, 'summary.json'), summary)
  console.log(JSON.stringify(summary, null, 2))
} finally { await recovery.close() }
