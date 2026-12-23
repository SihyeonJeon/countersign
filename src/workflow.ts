import { createOmega, createWorkflowCheckpointer, defineWorkflow, tool, toolStep, workflowEdge, workflowLoopEdge, SqliteWorkflowRunStore, WORKFLOW_CHECKPOINT_RUNNING_METADATA_KEY } from './omega.ts'
import type { JsonValue, JsonObject } from '@future-agi/omega-core'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { clerk, checkout } from './clerk.ts'
import { checkTests, emptyEvidence, runBase, runFaults, runHead } from './referee.ts'
import { claimPrompt, pinnerPrompt } from './prompts.ts'
import { Tirion } from './tirion.ts'
import { report, verdict } from './verdict.ts'
import { atomic, relativeText } from './log.ts'
import type { Recovery } from './recovery.ts'
import { saveArtifact, loadArtifact } from './artifacts.ts'
import type { ClerkResult, Context, Evidence, Verdict } from './contracts.ts'

interface Review { attempt: number; clerk: ClerkResult | null; claim: string | null; evidence: Evidence | null; tests: Record<string, string>; pinnerError?: string; pinnerNote?: string }
const json = (value: unknown): JsonValue => JSON.parse(JSON.stringify(value))
const checks = ['tests', 'base', 'base-faults', 'head', 'head-faults']
const role = (step: string) => step === 'claim' ? 'Clerk' : step === 'pinner' ? 'Pinner' : checks.includes(step) ? 'Referee' : step === 'verdict' ? 'Referee' : 'Clerk'
export const workflowVersion = 'countersign-stage-1-v1'
const phase = (name: string) => ({ clerk: 'Clerk', claim: 'Clerk (claim)', pinner: 'Pinner', tests: 'Referee', base: 'base runs', 'base-faults': 'faults on base', head: 'tests on head', 'head-faults': 'faults on head', verdict: 'verdict' }[name] ?? name)
function startText(name: string, s: Review, attempt: number): string | false {
  if (name === 'verdict') return false
  if (name === 'clerk') return 'reading the pull request'
  if (name === 'claim') return 'reading the change’s claim'
  if (name === 'pinner') return `attempt ${attempt} of 3: writing tests on base ${s.clerk!.base.slice(0, 7)}`
  return { tests: 'checking the test files', base: 'running tests twice on base', 'base-faults': 'planting faults on base', head: 'running tests on head', 'head-faults': 'planting faults on head' }[name] ?? name
}
function doneText(name: string, s: Review): string | false {
  if (name === 'claim' || name === 'verdict') return false
  if (name === 'clerk') return s.clerk!.status !== 'ready' ? s.clerk!.reason ?? s.clerk!.status : `${s.clerk!.files.length} file${s.clerk!.files.length === 1 ? '' : 's'}, ${s.clerk!.lines.filter(l => l.side === 'base').length} changed lines on base and ${s.clerk!.lines.filter(l => l.side === 'head').length} on head, ${s.clerk!.faults.length} faults to plant`
  if (s.evidence?.reason && checks.includes(name)) return s.evidence.feedback.split('\n')[0]!.slice(0, 300)
  if (name === 'pinner') return s.pinnerError?.slice(0, 300) ?? `${Object.keys(s.tests).length} test files written`
  if (name === 'base') return `base: ${s.evidence!.base!.tests} tests passed twice, every changed line executed`
  if (name === 'head') return `head: ${s.evidence!.head!.tests} tests, ${s.evidence!.head!.failures.length} differences`
  if (name.endsWith('faults')) return `${name.startsWith('base') ? 'base' : 'head'}: every planted fault noticed`
  return 'test files accepted'
}

export async function workflow(ctx: Context, recovery: Recovery, id: string, progress: (step: string, attempt: number) => void): Promise<Verdict> {
  const provider = new Tirion(ctx, recovery, id)
  const app = createOmega({ providers: [provider], journal: false, maxTurns: 1, agents: [
    { id: 'claim', name: 'Clerk', instructions: 'State the claim in the supplied message and diff, without judging it.', model: provider.id, tools: [] },
    { id: 'pinner', name: 'Pinner', instructions: 'Write characterization tests against base. Never decide the verdict. No user is attached; make reasonable choices and complete the task.', model: provider.id, tools: [] }
  ] })
  const agent = async (name: string, prompt: string, attempt: number, callTry = 0) => {
    const result = await app.run(name, prompt, { signal: recovery.controller.signal, metadata: { attempt, callTry } })
    if (result.stopReason) throw new Error(`Tirion ${name} stopped: ${result.stopReason}`)
    return String(result.content ?? '')
  }
  const bodies: Record<string, (s: Review) => Promise<Review>> = {
    clerk: async s => {
      s.clerk = await ctx.activity('clerk', () => clerk(ctx))
      if (s.clerk.status === 'ready') await checkout(ctx, s.clerk.base, ctx.pinner)
      return s
    },
    claim: async s => {
      for (let retry = 0; retry < 2; retry++) {
        try { s.claim = await agent('claim', claimPrompt(s.clerk!), 0, retry); return s }
        catch (error) {
          recovery.controller.signal.throwIfAborted()
          ctx.event('Clerk', `claim failed: ${String(error)}`, retry === 0 ? 'claim' : 'pinner', { event: retry === 0 ? 'retry' : 'done', retry })
        }
      }
      s.claim = 'Claim missing: Clerk failed after one retry.'; return s
    },
    pinner: async s => {
      s.attempt++; delete s.pinnerError
      try {
        const answer = await ctx.activity(`pinner:${s.attempt}`, async () => {
          const completed = await provider.completed('pinner', s.attempt)
          if (completed) { ctx.event('Pinner', 'adopting completed Tirion call', 'tests', { event: 'skipped' }); return completed }
          const interrupted = await provider.interrupted('pinner', s.attempt)
          const retained: Record<string, string> = {}
          if (interrupted) for (const file of [ctx.target.publicTest, ctx.target.directTest]) {
            try { retained[file] = await readFile(path.join(ctx.pinner, file), 'utf8') }
            catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error }
          }
          await checkout(ctx, s.clerk!.base, ctx.pinner)
          s.tests = interrupted ? retained : s.tests
          for (const [file, text] of Object.entries(s.tests)) {
            await mkdir(path.dirname(path.join(ctx.pinner, file)), { recursive: true }); await writeFile(path.join(ctx.pinner, file), text)
          }
          const resume = interrupted ? `\nYour previous call was interrupted. The checkout has been reset to base except for your test files.\n${[ctx.target.publicTest, ctx.target.directTest].map(file => `${file}: ${file in retained ? 'present (your work was preserved)' : 'absent'}`).join('\n')}\nInspect these files and finish them; do not assume remembered files still exist. This is the same attempt, not a repair.\n` : ''
          const text = await agent('pinner', pinnerPrompt(ctx, s.clerk!, s.evidence ?? undefined, s.attempt) + resume, s.attempt)
          const saved = await provider.completed('pinner', s.attempt)
          if (!saved) throw new Error('Pinner returned no frozen result')
          return { ...saved, text }
        })
        s.tests = answer.files; s.pinnerNote = answer.text
        for (const [file, text] of Object.entries(s.tests)) {
          await mkdir(path.dirname(path.join(ctx.pinner, file)), { recursive: true }); await writeFile(path.join(ctx.pinner, file), text)
        }
      } catch (error) { recovery.controller.signal.throwIfAborted(); s.pinnerError = String(error) }
      return s
    },
    tests: async s => {
      s.evidence = s.pinnerError ? { ...emptyEvidence(), reason: s.pinnerError, feedback: s.pinnerError } : await checkTests(ctx, s.clerk!)
      return s
    },
    base: async s => ({ ...s, evidence: await runBase(ctx, s.clerk!, s.evidence!) }),
    'base-faults': async s => ({ ...s, evidence: await runFaults(ctx, s.clerk!, s.evidence!, 'base') }),
    head: async s => ({ ...s, evidence: await runHead(ctx, s.clerk!, s.evidence!) }),
    'head-faults': async s => ({ ...s, evidence: await runFaults(ctx, s.clerk!, s.evidence!, 'head') }),
    verdict: async s => {
      const result = verdict(ctx, s.clerk!, s.evidence, s.claim ?? undefined)
      atomic(path.join(ctx.artifacts, 'verdict.json'), JSON.parse(relativeText(JSON.stringify(result), ctx)))
      atomic(path.join(ctx.artifacts, 'report.md'), relativeText(report(ctx, result), ctx), true)
      ctx.event('Referee', `${result.verdict}${result.reason ? ': ' + result.reason : ''}`, undefined, { event: 'verdict', verdict: result.verdict, claim: s.claim,
        human: result.verdict === 'changed' ? `changed: ${result.failures.length} of ${s.evidence?.head?.tests ?? 0} tests differ on head, ${result.failures.filter(f => f.level === 'public').length} through the public entry` : `${result.verdict}${result.reason ? ': ' + result.reason.split('\n')[0]!.slice(0, 300) : ''}` })
      return s
    }
  }
  const names = ['clerk', 'claim', 'pinner', ...checks, 'verdict']
  const steps = names.map(name => toolStep(name, tool({ name, description: `Countersign ${name}`, inputSchema: { review: { type: 'object', additionalProperties: true } }, returnsCommand: true,
    annotations: { idempotent: true }, execute: async args => {
      recovery.controller.signal.throwIfAborted()
      const s = loadArtifact<Review>(ctx, args.review)
      const attempt = name === 'pinner' ? s.attempt + 1 : s.attempt
      progress(name, attempt)
      ctx.event(role(name), `${name} started`, undefined, { event: 'start', step: name, attempt, human: startText(name, s, attempt) })
      const next = await bodies[name]!(s)
      let route = names[names.indexOf(name) + 1] ?? 'done'
      if (name === 'clerk' && next.clerk!.status !== 'ready') route = 'verdict'
      if (checks.includes(name)) {
        if (next.evidence?.ok) route = 'verdict'
        else if (next.evidence?.reason) route = next.attempt < 3 ? 'pinner' : 'verdict'
      }
      ctx.event(role(name), `${name} done${next.evidence?.reason ? ': ' + next.evidence.feedback : ''}`, route, { event: checks.includes(name) && route === 'pinner' ? 'retry' : 'done', step: name, attempt: next.attempt,
        human: doneText(name, next), humanNext: route === 'pinner' && checks.includes(name) ? `Pinner, attempt ${next.attempt + 1} of 3` : route === 'done' ? undefined : phase(route) })
      const compact = { attempt: next.attempt, claim: next.claim?.slice(0, 2000) ?? null,
        clerk: next.clerk ? saveArtifact(ctx, next.clerk) : null,
        evidence: next.evidence ? saveArtifact(ctx, next.evidence) : null,
        tests: saveArtifact(ctx, next.tests), pinnerError: next.pinnerError?.slice(0, 2000),
        status: next.clerk?.status, reason: next.evidence?.reason?.slice(0, 2000), fingerprint: next.evidence?.fingerprint,
        counts: { tests: next.evidence?.base?.tests ?? 0, faults: next.evidence?.faults?.length ?? 0 } }
      return json({ omegaCommand: { update: { review: compact, route } } })
    } }), { arguments: { review: '{{state.review}}' } }))
  const edges = names.slice(0, -1).map((name, i) => workflowEdge(name, names[i + 1]!, { condition: { path: 'output.route', equals: names[i + 1]! } }))
  edges.push(workflowEdge('clerk', 'verdict', { condition: { path: 'output.route', equals: 'verdict' } }))
  for (const name of checks) {
    if (name !== 'head-faults') edges.push(workflowEdge(name, 'verdict', { condition: { path: 'output.route', equals: 'verdict' } }))
    edges.push(workflowLoopEdge(name, 'pinner', { maxPasses: 3, until: { path: 'output.route', equals: 'pinner', not: true } }))
  }
  const graph = defineWorkflow({ id: `review-${id}`, name: 'Countersign review', version: workflowVersion, steps, edges,
    entryNodeIds: ['clerk'], outputNodeId: 'verdict', state: { channels: { route: { reducer: 'last', default: 'clerk' }, review: { reducer: 'last', default: json({ attempt: 0, clerk: null, claim: null, evidence: null, tests: {} }) } } } })
  const store = await SqliteWorkflowRunStore.open(path.join(ctx.state, 'workflows.sqlite'))
  const checkpointer = createWorkflowCheckpointer({ store, durability: 'sync', maxCheckpoints: Infinity })
  try {
    const saved = await app.getWorkflowState(id, { checkpointer })
    if (saved) {
      const pending = saved.nextNodeIds[0] ?? 'verdict'
      const savedAttempt = Number((saved.values?.review as JsonObject)?.attempt ?? 0) + (pending === 'pinner' ? 1 : 0)
      ctx.event('crew', `continuing checkpoint ${saved.checkpointId}`, saved.nextNodeIds.join(', '), { event: 'resume', human: `from the checkpoint before ${phase(pending)}${savedAttempt ? `, attempt ${savedAttempt}` : ''}` })
      const nodes = (saved.state.nodes ?? {}) as JsonObject
      const skipped = names.filter(name => nodes[name] !== undefined && !saved.nextNodeIds.includes(name))
      for (const step of skipped) ctx.event(role(step), `${step} already checkpointed`, undefined, { event: 'skipped', step,
        human: step === 'clerk' ? `already done: reading the pull request${skipped.includes('claim') ? ', claim' : ''}` : step === 'claim' ? false : `already done: ${phase(step)}` })
    }
    if (saved?.status === 'succeeded') {
      const final = loadArtifact<Review>(ctx, saved.values?.review)
      if (!final?.clerk) throw new Error('finished checkpoint is missing its review evidence')
      return verdict(ctx, final.clerk, final.evidence, final.claim ?? undefined)
    }
    // Expected review failures are data, not failed Omega runs. A failed run here
    // is an interrupted/infrastructure attempt, which remains resumable. Omega
    // otherwise treats a terminal failure as permission to start a new graph.
    const head = (await store.listByThread(id, { limit: 1 }))[0]
    if (head?.status === 'failed' && !head.metadata?.[WORKFLOW_CHECKPOINT_RUNNING_METADATA_KEY]) {
      await store.save({ ...head, metadata: { ...head.metadata, [WORKFLOW_CHECKPOINT_RUNNING_METADATA_KEY]: recovery.owner.token } })
    }
    const result = await app.runWorkflow(graph, {}, { threadId: id, checkpointer, signal: recovery.controller.signal })
    if (result.status !== 'succeeded') throw new Error(`workflow ${result.status}: ${result.steps.at(-1)?.error ?? result.stopReason ?? 'no terminal result'}`)
    if (result.steps.at(-1)?.nodeId !== 'verdict') throw new Error('workflow stopped before its verdict step')
    const final = loadArtifact<Review>(ctx, result.state?.review)
    return verdict(ctx, final.clerk!, final.evidence, final.claim ?? undefined)
  } finally { store.close() }
}
