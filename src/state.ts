import { createHash } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SqliteOmegaDurableTaskJournalStore } from './omega.ts'
import { binaries } from './binaries.ts'
import type { Binaries } from './binaries.ts'
import { atomic, logger, relativeText } from './log.ts'
import { Recovery } from './recovery.ts'
import { crewCommit } from './own-commit.ts'
import { workflow, workflowVersion } from './workflow.ts'
import { cleanup, cutText, failureOutput, writeReplay } from './publication.ts'
import type { Origin } from './publication.ts'
import { saveArtifact, loadArtifact } from './artifacts.ts'
import { duration, plainReason, unavailable } from './outside.ts'
import { interruptibleSleep } from './gatekeeper.ts'
import type { Context, Target, Verdict } from './contracts.ts'

export interface ReviewOptions { root: string; state: string; target: string; pr: string; run: string }
export interface ReviewHooks { afterActivity?: (key: string) => Promise<void>; recovery?: Recovery; target?: Target; namespace?: string; shared?: boolean; gatekeeper?: boolean; failureReason?: string; runtime?: import('./gatekeeper.ts').GateRuntime; quiet?: boolean; answered?: () => void; progress?: () => void; waits?: number[]; found?: (review: { run: string; folder: string; finished: boolean }) => void }
export interface Request { id: string; version: string; pr: string; run: string; artifacts: string; target: Target; bins: Binaries; workspace?: string; testPatterns?: string[] }
const digest = (text: string) => createHash('sha256').update(text).digest('hex')
export async function readJSON<T>(file: string): Promise<T | undefined> {
  try { return JSON.parse(await readFile(file, 'utf8')) }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined; throw error }
}
// The run folder as `reproduce` is given it: from the crew's own folder, but for a run on the
// practice repository from the top folder of the clone, when the run lies in there.
function runFolder(root: string, request: Request): string {
  if (!request.target.standIn) return request.artifacts
  const fromTop = path.relative(fileURLToPath(new URL('..', import.meta.url)), path.resolve(root, request.artifacts))
  return fromTop.startsWith('..') ? request.artifacts : fromTop
}
export function makeContext(root: string, state: string, request: Request, recovery: Recovery): Context {
  const dir = request.workspace ? path.join(state, request.workspace) : path.join(state, 'reviews', request.id)
  return { root, state, artifacts: path.resolve(root, request.artifacts), pinner: path.join(dir, 'pinner'), referee: path.join(dir, 'referee'), mirror: path.join(dir, 'repository.git'),
    pr: request.pr, run: request.run, target: request.target, managedTests: true, reviewId: request.id, testPatterns: request.testPatterns,
    reproduce: `node src/cli.ts reproduce '${runFolder(root, request).replaceAll("'", "'\\''")}'`,
    exec: (argv, cwd, kind, stdin) => recovery.exec(argv, cwd, kind, stdin, kind === 'target' ? request.target.timeoutMs : 120000),
    event: () => {}, activity: async (_key, fn) => fn() }
}
export async function review(options: ReviewOptions, hooks: ReviewHooks = {}): Promise<Verdict> {
  if (!/^[\w.-]+\/[\w.-]+#[1-9]\d*$/.test(options.pr)) throw new Error('pull request must be owner/repository#number')
  if (!/^[\w.-]+$/.test(options.run) || ['.', '..'].includes(options.run)) throw new Error('invalid run name')
  const root = path.resolve(options.root), state = path.resolve(root, options.state)
  await mkdir(state, { recursive: true })
  const config = path.resolve(root, options.target.endsWith('.json') ? options.target : `targets/${options.target}.json`)
  const id = digest(`${config}:${options.pr}${hooks.namespace ? ':' + hooks.namespace : ''}`).slice(0, 24), dir = path.join(state, 'reviews', id)
  let request = await readJSON<Request>(path.join(dir, 'request.json'))
  if (request && request.version !== workflowVersion) throw new Error('saved review uses a different workflow version; use a separate state folder')
  const target: Target = request?.target ?? structuredClone(hooks.target ?? JSON.parse(await readFile(config, 'utf8')))
  const testPatterns = request?.testPatterns ?? [target.publicTest, target.directTest]
  const number = options.pr.split('#')[1]!
  target.publicTest = target.publicTest.replaceAll('{number}', number); target.directTest = target.directTest.replaceAll('{number}', number)
  if (!request && !/^[\w+.-]+:/.test(target.repository) && !target.repository.includes('@')) target.repository = path.resolve(root, target.repository)
  const bins = request?.bins ?? await binaries(target, root)
  target.binaries = bins
  const recovery = hooks.recovery ?? new Recovery(state, bins, options.pr, request?.run ?? options.run)
  if (hooks.recovery) recovery.select(options.pr, request?.run ?? options.run)
  let journal: SqliteOmegaDurableTaskJournalStore | undefined
  const onInt = () => recovery.abort('SIGINT'), onTerm = () => recovery.abort('SIGTERM')
  process.on('SIGINT', onInt); process.on('SIGTERM', onTerm)
  try {
    if (request) hooks.found?.({ run: request.run, folder: request.artifacts, finished: !!await readJSON(path.join(dir, 'complete.json')) })
    if (!request) {
      request = { id, version: workflowVersion, pr: options.pr, run: options.run, artifacts: `runs/${options.run}/${options.pr.replaceAll('/', '-').replace('#', '-')}`, target, bins, testPatterns, ...(hooks.shared ? { workspace: `targets/${digest(config).slice(0, 24)}` } : {}) }
      atomic(path.join(dir, 'request.json'), request)
    }
    const ctx = makeContext(root, state, request, recovery)
    ctx.forcedReason = hooks.failureReason
    const countersign = await crewCommit(bins.git)
    ctx.freeze = result => writeReplay(ctx, result, workflowVersion, countersign)
    const log = logger(ctx); ctx.event = log.event; recovery.event = log.event
    const intake = `intake/${path.basename(config, '.json')}.json`
    try { ctx.origin = (await readJSON<Record<string, Origin>>(path.join(root, intake)))?.[number] }
    catch (error) { ctx.event('crew', `can't read ${intake}, so the report doesn't name the original: ${String(error)}`, undefined, { event: 'done' }) }
    await mkdir(ctx.artifacts, { recursive: true })
    await recovery.recover([ctx.pinner, ctx.referee, ctx.mirror])
    const completed = await readJSON<{ verdict: string }>(path.join(dir, 'complete.json'))
    if (completed) {
      ctx.event('crew', 'completed review; no steps repeated', undefined, { event: 'skipped', human: 'this review is already finished' })
      const result = await readJSON<Verdict>(path.join(ctx.artifacts, 'verdict.json'))
      if (!result) throw new Error('completed review is missing verdict.json')
      if (hooks.gatekeeper) await cleanup(ctx, true) // a crash may have come before it
      return result
    }
    journal = await SqliteOmegaDurableTaskJournalStore.open(path.join(state, 'activities.sqlite'))
    ctx.known = async key => (await journal!.get(`${id}:${key}`))?.status as 'started' | 'succeeded' | undefined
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
        atomic(path.join(ctx.artifacts, 'diff.patch'), cutText(relativeText(clerk.diff, ctx), 20000, 'full diff'), true)
        atomic(path.join(ctx.artifacts, 'clerk.json'), JSON.parse(relativeText(JSON.stringify({ status: clerk.status, reason: clerk.reason, base: clerk.base, head: clerk.head, message: clerk.message, files: clerk.files, lines: clerk.lines.length, faults: clerk.faults.length }), ctx)))
      }
      const run = result as any, ran = /^referee:(\w+):(head|base-[12])$/.exec(key)
      if (ran && run.ok === false) atomic(path.join(ctx.artifacts, 'failures', `${ran[2]}-${ran[1]!.slice(0, 8)}.log`), failureOutput(run.output, text => relativeText(text, ctx)), true)
      await journal!.save({ ...identity, status: 'succeeded', result: saveArtifact(ctx, result) as unknown as import('@future-agi/omega-core').JsonValue })
      if (key.includes(':fault:')) {
        const fault = (result as any).fault
        ctx.event('Referee', `${fault.side} fault ${fault.file}:${fault.line}: ${(result as any).status}`, undefined, { event: 'done', key, fault: fault.id, human: false })
      }
      await hooks.afterActivity?.(key)
      return result
    }
    const visit = (quiet?: boolean) => workflow(ctx, recovery, hooks.failureReason ? `${id}-failure` : id, (step, attempt, repair) => { Object.assign(log.state, { step, attempt, repair }); recovery.progress(step, attempt); hooks.progress?.() },
      { gate: hooks.gatekeeper ? hooks.runtime ?? {} : undefined, quiet, answered: hooks.answered })
    // A shift waits itself. A review on its own waits a little, then leaves it to a later start.
    const waits = hooks.recovery ? [] : [...hooks.waits ?? [10000, 30000]]
    let result: Verdict | undefined
    for (let quiet = hooks.quiet; !result; quiet = true) {
      try { result = await visit(quiet) } catch (error) {
        recovery.controller.signal.throwIfAborted()
        if (hooks.recovery || !unavailable(error)) throw error
        const wait = waits.shift(), reason = plainReason(error)
        if (wait === undefined) { ctx.event('crew', `stopped without a verdict: ${reason}`, undefined, { event: 'done', human: `stopped without a verdict: ${reason}; the same command continues later` }); throw error }
        ctx.event('crew', `waiting: ${reason}`, undefined, { event: 'retry', human: `waiting ${duration(wait)}: ${reason}` })
        await interruptibleSleep(recovery.controller.signal)(wait)
      }
    }
    atomic(path.join(dir, 'complete.json'), { verdict: result.verdict })
    await cleanup(ctx, !!hooks.gatekeeper)
    return result
  } finally {
    process.off('SIGINT', onInt); process.off('SIGTERM', onTerm)
    journal?.close(); if (!hooks.recovery) await recovery.close()
  }
}
