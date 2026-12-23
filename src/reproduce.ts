import path from 'node:path'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { checkout } from './clerk.ts'
import { runTests } from './runner.ts'
import { makeContext, readJSON } from './state.ts'
import type { Request } from './state.ts'
import { Recovery } from './recovery.ts'
import { count, logger, relativeText } from './log.ts'
import { workflowVersion } from './workflow.ts'
import type { Verdict, TestRun } from './contracts.ts'

export async function reproduce(folder: string) {
  const artifacts = path.resolve(folder)
  const saved = await readJSON<{ id: string; version: string; state: string; root: string; tests: Record<string, string>; base: string; head: string }>(path.join(artifacts, 'replay.json'))
  if (!saved || saved.version !== workflowVersion) throw new Error('missing or incompatible replay.json; the review must finish first')
  const state = path.resolve(artifacts, saved.state), root = path.resolve(artifacts, saved.root)
  const request = await readJSON<Request>(path.join(state, 'reviews', saved.id, 'request.json'))
  const previous = await readJSON<Verdict>(path.join(artifacts, 'verdict.json'))
  if (!request || !previous) throw new Error('missing pinned review inputs')
  const files: Record<string, string> = {}
  for (const [file, hash] of Object.entries(saved.tests)) {
    if (path.isAbsolute(file) || file.split('/').includes('..')) throw new Error('unsafe replay test path')
    const text = await readFile(path.join(artifacts, file), 'utf8')
    if (createHash('sha256').update(text).digest('hex') !== hash) throw new Error(`frozen test changed: ${file}`)
    files[file] = text
  }
  const recovery = new Recovery(state, request.bins, request.pr, request.run)
  const ctx = makeContext(root, state, request, recovery); ctx.artifacts = artifacts
  const log = logger(ctx); log.state.step = 'reproduce'; ctx.event = log.event; recovery.event = log.event
  const stop = () => recovery.abort('reproduce interrupted')
  process.on('SIGINT', stop); process.on('SIGTERM', stop)
  try {
    await recovery.recover([ctx.pinner, ctx.referee, ctx.mirror])
    if (!Object.keys(files).length) return 'This review accepted no tests, so there is nothing to run again.'
    const runs: TestRun[] = []
    for (const side of ['base', 'head'] as const) {
      const cwd = path.join(state, 'reproductions', saved.id, side)
      await checkout(ctx, saved[side], cwd)
      for (const [file, text] of Object.entries(files)) {
        await mkdir(path.dirname(path.join(cwd, file)), { recursive: true }); await writeFile(path.join(cwd, file), text)
      }
      runs.push(await runTests(ctx, cwd, Object.keys(files), { coverage: false }))
    }
    if (!runs[0]!.ok) throw new Error(`frozen tests no longer pass on base: ${runs[0]!.failures.map(f => f.error).join('; ')}`)
    if (!previous.failures.length) return relativeText(runs[1]!.ok ? `${count(runs[0]!.tests, 'test')}: the same results on base and head.` : `Differs from the saved verdict, head now fails: ${runs[1]!.failures.map(f => `${f.input}: ${f.error.split('\n')[0]}`).join('; ')}`, ctx)
    const rows = previous.failures.map(before => {
      const after = runs[1]!.failures.find(f => f.input === before.input && f.level === before.level)
      const passed = runs[1]!.names.includes(`${before.level}:${before.input}`)
      const observed = after?.after ?? after?.error ?? (passed ? before.before : runs[1]!.ok && before.kind === 'load' ? 'file loads' : undefined)
      return { level: before.level, input: before.input, before: before.before ?? 'file loaded on base', after: observed ?? 'not observed: case missing or head runner failed' }
    })
    return relativeText(['level | input | base | head', ...rows.map(r => `${r.level} | ${r.input} | ${r.before} | ${r.after}`)].join('\n'), ctx)
  } finally { process.off('SIGINT', stop); process.off('SIGTERM', stop); await recovery.close() }
}
