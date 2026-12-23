import { createHash } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { SqliteOmegaDurableTaskJournalStore } from './omega.ts'
import { binaries } from './binaries.ts'
import type { Binaries } from './binaries.ts'
import { atomic, logger, relativeText } from './log.ts'
import { Recovery } from './recovery.ts'
import { workflow, workflowVersion } from './workflow.ts'
import { saveArtifact, loadArtifact } from './artifacts.ts'
import type { Context, Target, Verdict } from './contracts.ts'

export interface ReviewOptions { root: string; state: string; target: string; pr: string; run: string }
export interface ReviewHooks { afterActivity?: (key: string) => Promise<void> }
export interface Request { id: string; version: string; pr: string; run: string; artifacts: string; target: Target; bins: Binaries }
const digest = (text: string) => createHash('sha256').update(text).digest('hex')
export async function readJSON<T>(file: string): Promise<T | undefined> {
  try { return JSON.parse(await readFile(file, 'utf8')) }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined; throw error }
}
export function makeContext(root: string, state: string, request: Request, recovery: Recovery): Context {
  const dir = path.join(state, 'reviews', request.id)
  return { root, state, artifacts: path.resolve(root, request.artifacts), pinner: path.join(dir, 'pinner'), referee: path.join(dir, 'referee'), mirror: path.join(dir, 'repository.git'),
    pr: request.pr, run: request.run, target: request.target, managedTests: true,
    reproduce: `node src/cli.ts reproduce '${request.artifacts.replaceAll("'", "'\\''")}'`,
    exec: (argv, cwd, kind, stdin) => recovery.exec(argv, cwd, kind, stdin, kind === 'target' ? request.target.timeoutMs : 120000),
    event: () => {}, activity: async (_key, fn) => fn() }
}
export async function review(options: ReviewOptions, hooks: ReviewHooks = {}): Promise<Verdict> {
  if (!/^[\w.-]+\/[\w.-]+#[1-9]\d*$/.test(options.pr)) throw new Error('pull request must be owner/repository#number')
  if (!/^[\w.-]+$/.test(options.run) || ['.', '..'].includes(options.run)) throw new Error('invalid run name')
  const root = path.resolve(options.root), state = path.resolve(root, options.state)
  await mkdir(state, { recursive: true })
  const config = path.resolve(root, options.target.endsWith('.json') ? options.target : `targets/${options.target}.json`)
  const id = digest(`${config}:${options.pr}`).slice(0, 24), dir = path.join(state, 'reviews', id)
  let request = await readJSON<Request>(path.join(dir, 'request.json'))
  if (request && request.version !== workflowVersion) throw new Error('saved review uses a different workflow version; use a separate state folder')
  const target: Target = request?.target ?? JSON.parse(await readFile(config, 'utf8'))
  if (!request && !/^[\w+.-]+:/.test(target.repository) && !target.repository.includes('@')) target.repository = path.resolve(root, target.repository)
  const bins = request?.bins ?? await binaries(target, root)
  target.binaries = bins
  const recovery = new Recovery(state, bins, options.pr, request?.run ?? options.run)
  let journal: SqliteOmegaDurableTaskJournalStore | undefined
  const onInt = () => recovery.abort('SIGINT'), onTerm = () => recovery.abort('SIGTERM')
  process.on('SIGINT', onInt); process.on('SIGTERM', onTerm)
  try {
    if (!request) {
      request = { id, version: workflowVersion, pr: options.pr, run: options.run, artifacts: `runs/${options.run}/${options.pr.replaceAll('/', '-').replace('#', '-')}`, target, bins }
      atomic(path.join(dir, 'request.json'), request)
    }
    const ctx = makeContext(root, state, request, recovery)
    const log = logger(ctx); ctx.event = log.event; recovery.event = log.event
    await mkdir(ctx.artifacts, { recursive: true })
    await recovery.recover([ctx.pinner, ctx.referee, ctx.mirror])
    const completed = await readJSON<{ verdict: string }>(path.join(dir, 'complete.json'))
    if (completed) {
      ctx.event('crew', 'completed review; no steps repeated', undefined, { event: 'skipped' })
      const result = await readJSON<Verdict>(path.join(ctx.artifacts, 'verdict.json'))
      if (!result) throw new Error('completed review is missing verdict.json')
      return result
    }
    journal = await SqliteOmegaDurableTaskJournalStore.open(path.join(state, 'activities.sqlite'))
    ctx.activity = async <T>(key: string, fn: () => Promise<T>): Promise<T> => {
      recovery.controller.signal.throwIfAborted()
      const identity = { taskId: id, epochId: 'evidence', stepId: key, idempotencyKey: `${id}:${key}`, stepKind: 'activity' as const }
      const saved = await journal!.get(identity.idempotencyKey)
      if (saved?.status === 'succeeded') { ctx.event('crew', `committed activity ${key}`, undefined, { event: 'skipped', key }); return loadArtifact<T>(ctx, saved.result) }
      if (!saved) await journal!.save({ ...identity, status: 'started' })
      const result = await fn()
      recovery.controller.signal.throwIfAborted()
      // Ordinary failed checks are successful activities with measured feedback.
      if (key === 'clerk') {
        const clerk = result as any
        atomic(path.join(dir, 'clerk.json'), clerk)
        atomic(path.join(ctx.artifacts, 'diff.patch'), relativeText(clerk.diff, ctx), true)
        atomic(path.join(ctx.artifacts, 'clerk.json'), JSON.parse(relativeText(JSON.stringify(clerk), ctx)))
      }
      const runs = (result as any)?.attempts?.map((a: any) => a.run) ?? [(result as any)]
      for (const [i, run] of runs.entries()) if (run?.ok === false && typeof run.output === 'string') {
        atomic(path.join(ctx.artifacts, 'failures', `${digest(key)}-${i}.log`), relativeText(run.output, ctx), true)
      }
      await journal!.save({ ...identity, status: 'succeeded', result: saveArtifact(ctx, result) as unknown as import('@future-agi/omega-core').JsonValue })
      if (key.includes(':fault:')) {
        const fault = (result as any).fault
        ctx.event('Referee', `${fault.side} fault ${fault.file}:${fault.line}: ${(result as any).status}`, undefined, { event: 'done', key, fault: fault.id, human: false })
      }
      await hooks.afterActivity?.(key)
      return result
    }
    const result = await workflow(ctx, recovery, id, (step, attempt) => { log.state.step = step; log.state.attempt = attempt; recovery.progress(step, attempt) })
    const testHashes: Record<string, string> = {}
    if (result.evidence?.fingerprint) for (const [level, name] of [['public', target.publicTest], ['direct', target.directTest]]) {
      if (result.evidence.present.includes(level!)) {
        const bytes = await readFile(path.join(ctx.artifacts, 'tests', result.evidence.fingerprint, name!), 'utf8')
        atomic(path.join(ctx.artifacts, name!), bytes, true)
        testHashes[name!] = digest(bytes)
      }
    }
    atomic(path.join(ctx.artifacts, 'replay.json'), { id, version: workflowVersion, state: path.relative(ctx.artifacts, state), root: path.relative(ctx.artifacts, root), tests: testHashes, base: result.base, head: result.head })
    atomic(path.join(dir, 'complete.json'), { verdict: result.verdict })
    return result
  } finally {
    process.off('SIGINT', onInt); process.off('SIGTERM', onTerm)
    journal?.close(); await recovery.close()
  }
}
