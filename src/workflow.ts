import { createOmega, createWorkflowCheckpointer, defineWorkflow, tool, toolStep, workflowEdge, workflowLoopEdge, SqliteWorkflowRunStore, WORKFLOW_CHECKPOINT_RUNNING_METADATA_KEY } from '@future-agi/omega-core'
import type { JsonValue, JsonObject } from '@future-agi/omega-core'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { clerk, checkout } from './clerk.ts'
import { checkTests, emptyEvidence, runBase, runFaults, runHead } from './referee.ts'
import { claimPrompt, pinnerPrompt } from './prompts.ts'
import { Tirion } from './tirion.ts'
import { report, verdict } from './verdict.ts'
import { atomic, relativeText } from './log.ts'
import type { Recovery } from './recovery.ts'
import type { ClerkResult, Context, Evidence, Verdict } from './contracts.ts'

interface Review { attempt: number; clerk: ClerkResult | null; claim: string | null; evidence: Evidence | null; tests: Record<string, string>; pinnerError?: string; pinnerNote?: string }
const json = (value: unknown): JsonValue => JSON.parse(JSON.stringify(value))
const checks = ['tests', 'base', 'base-faults', 'head', 'head-faults']
const role = (step: string) => step === 'claim' ? 'Clerk' : step === 'pinner' ? 'Pinner' : checks.includes(step) ? 'Referee' : step === 'verdict' ? 'Referee' : 'Clerk'
export const workflowVersion = 'countersign-stage-1-v1'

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
    clerk: async s => ({ ...s, clerk: await ctx.activity('clerk', () => clerk(ctx)) }),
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
          await checkout(ctx, s.clerk!.base, ctx.pinner)
          for (const [file, text] of Object.entries(s.tests)) {
            await mkdir(path.dirname(path.join(ctx.pinner, file)), { recursive: true }); await writeFile(path.join(ctx.pinner, file), text)
          }
          const text = await agent('pinner', pinnerPrompt(ctx, s.clerk!, s.evidence ?? undefined, s.attempt), s.attempt)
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
      atomic(path.join(ctx.artifacts, 'report.md'), relativeText(report(ctx, result) + (s.pinnerNote ? `\n## Test author's note\n\n${s.pinnerNote}\n` : ''), ctx), true)
      ctx.event('Referee', `${result.verdict}${result.reason ? ': ' + result.reason : ''}`, undefined, { event: 'verdict', verdict: result.verdict, claim: s.claim })
      return s
    }
  }
  const names = ['clerk', 'claim', 'pinner', ...checks, 'verdict']
  const steps = names.map(name => toolStep(name, tool({ name, description: `Countersign ${name}`, inputSchema: { review: { type: 'object', additionalProperties: true } }, returnsCommand: true,
    annotations: { idempotent: true }, execute: async args => {
      recovery.controller.signal.throwIfAborted()
      const s = structuredClone(args.review) as unknown as Review
      const attempt = name === 'pinner' ? s.attempt + 1 : s.attempt
      progress(name, attempt)
      ctx.event(role(name), `${name} started`, undefined, { event: 'start', step: name, attempt })
      const next = await bodies[name]!(s)
      let route = names[names.indexOf(name) + 1] ?? 'done'
      if (name === 'clerk' && next.clerk!.status !== 'ready') route = 'verdict'
      if (checks.includes(name)) {
        if (next.evidence?.ok) route = 'verdict'
        else if (next.evidence?.reason) route = next.attempt < 3 ? 'pinner' : 'verdict'
      }
      ctx.event(role(name), `${name} done${next.evidence?.reason ? ': ' + next.evidence.feedback : ''}`, route, { event: route === 'pinner' ? 'retry' : 'done', step: name, attempt: next.attempt })
      return json({ omegaCommand: { update: { review: next, route } } })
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
      ctx.event('crew', `continuing checkpoint ${saved.checkpointId}`, saved.nextNodeIds.join(', '), { event: 'resume' })
      const nodes = (saved.state.nodes ?? {}) as JsonObject
      for (const step of names.filter(name => nodes[name] !== undefined && !saved.nextNodeIds.includes(name))) ctx.event(role(step), `${step} already checkpointed`, undefined, { event: 'skipped', step })
    }
    if (saved?.status === 'succeeded') {
      const final = saved.values?.review as unknown as Review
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
    const final = result.state?.review as unknown as Review
    return verdict(ctx, final.clerk!, final.evidence, final.claim ?? undefined)
  } finally { store.close() }
}
