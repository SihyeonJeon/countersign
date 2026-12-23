import { createOmega, createWorkflowCheckpointer, defineWorkflow, tool, toolStep, workflowEdge, workflowLoopEdge, SqliteWorkflowRunStore, WORKFLOW_CHECKPOINT_RUNNING_METADATA_KEY } from './omega.ts'
import type { JsonValue, JsonObject } from '@future-agi/omega-core'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { clerk, checkout } from './clerk.ts'
import { checkTests, emptyEvidence, runBase, runFaults, runHead, referee } from './referee.ts'
import { claimPrompt, copiesHelp, pinnerPrompt } from './prompts.ts'
import { copiedLines } from './sonar.ts'
import { Tirion } from './tirion.ts'
import type { AgentAnswer, Left } from './tirion.ts'
import { report, verdict } from './verdict.ts'
import { atomic, clip, count, relativeText, stepName } from './log.ts'
import { unchecked } from './files.ts'
import { refusedText } from './runner.ts'
import type { Recovery } from './recovery.ts'
import { Gatekeeper } from './gatekeeper.ts'
import type { GateState, GateRuntime } from './gatekeeper.ts'
import { plainReason, unavailable, unclear } from './outside.ts'
import { publicVerdict } from './publication.ts'
import { saveArtifact, loadArtifact } from './artifacts.ts'
import type { ClerkResult, Context, Evidence, TestRun, Verdict } from './contracts.ts'

interface Review { attempt: number; clerk: ClerkResult | null; claim: string | null; evidence: Evidence | null; tests: Record<string, string>; rejected?: string[]; gate?: GateState }
const json = (value: unknown): JsonValue => JSON.parse(JSON.stringify(value))
const checks = ['tests', 'base', 'base-faults', 'head', 'head-faults']
const gateSteps = ['publish', 'gate', 'sonar-repair', 'merge-check', 'merge', 'comment', 'label', 'outcome']
const role = (step: string) => gateSteps.includes(step) ? 'Gatekeeper' : step === 'claim' ? 'Clerk' : step === 'pinner' ? 'Pinner' : checks.includes(step) ? 'Referee' : step === 'verdict' ? 'Referee' : 'Clerk'
export const workflowVersion = 'countersign-shift-v3'
const phase = (name: string) => ({ clerk: 'Clerk', claim: 'Clerk (claim)', pinner: 'Pinner', tests: 'Referee', base: 'base runs', 'base-faults': 'faults on base', head: 'tests on head', 'head-faults': 'faults on head', verdict: 'verdict' }[name] ?? name)
function leftText({ session, present, absent }: Left): string {
  if (!session && !present.length) return 'begins again: no Tirion session and no test file was there to go on with'
  const files = present.length ? `${present.join(' and ')} ${present.length > 1 ? 'were' : 'was'} there${absent.length ? `, ${absent.join(' and ')} wasn't` : ''}` : 'no test file was there yet'
  return `goes on in ${session ? 'the same Tirion session' : 'a new Tirion session, since no saved one was found'}: ${files}`
}
function startText(name: string, s: Review, attempt: number, left?: Left): string | false {
  if (name === 'verdict' || gateSteps.includes(name)) return false
  if (name === 'clerk') return 'reading the pull request'
  if (name === 'claim') return 'reading the change’s claim'
  if (name.endsWith('faults') && unchecked(s.clerk!.changed).length) return false // none are planted
  if (name === 'pinner') return left ? `attempt ${attempt} of 3 ${leftText(left)}` : `attempt ${attempt} of 3: writing tests on base ${s.clerk!.base.slice(0, 7)}`
  return { tests: 'checking the test files', base: 'running tests twice on base', 'base-faults': 'planting faults on base', head: 'running tests on head', 'head-faults': 'planting faults on head' }[name] ?? name
}
const refusedIn = (runs: TestRun[]) => {
  const asked = [...new Set(runs.flatMap(run => run.refusals ?? []).map(refusedText))]
  return asked.length ? `; the restricted run refused ${clip(asked.join(', '), 250)}` : ''
}
function faultText(e: Evidence, side: 'base' | 'head', changed = true): string {
  const planted = e.faults!.filter(f => f.fault.side === side), left = planted.filter(f => f.status.startsWith('left out')).length
  if (!planted.length) return changed ? 'no fault could be planted on the changed lines' : 'no changed line here, so no fault to plant'
  return `${left ? `${planted.length - left} of ` : ''}${count(planted.length, 'planted fault')} noticed${left ? `, ${left} left out because the code then only throws or hangs` : ''}${refusedIn(planted.flatMap(f => f.attempts.map(a => a.run)))}`
}
function verdictText(v: Verdict, tests: number): string {
  return v.verdict === 'changed' ? `changed: ${v.failures.length} of ${count(tests, 'test')} differ on head, ${v.failures.filter(f => f.level === 'public').length} through the public entry`
    : `${v.verdict}${v.reason ? ': ' + v.reason.split('\n')[0]!.slice(0, 300) : ''}`
}
function doneText(name: string, s: Review): string | false {
  if (name === 'claim' || name === 'verdict' || gateSteps.includes(name)) return false
  if (name === 'clerk') return s.clerk!.status !== 'ready' ? s.clerk!.reason ?? s.clerk!.status : `${count(s.clerk!.files.length, 'file')}, ${count(s.clerk!.lines.filter(l => l.side === 'base').length, 'changed line')} on base and ${s.clerk!.lines.filter(l => l.side === 'head').length} on head, ${count(s.clerk!.faults.length, 'fault')} to plant`
  if (s.evidence?.reason && checks.includes(name)) return s.evidence.feedback.split('\n')[0]!.slice(0, 300)
  if (name === 'pinner') return `${count(Object.keys(s.tests).length, 'test file')} written`
  const side = name.startsWith('base') ? 'base' : 'head', changed = s.clerk!.lines.some(l => l.side === side)
  if (name === 'base') return `base: ${count(s.evidence!.base!.tests, 'test')} passed twice${changed ? `, every changed line${s.clerk!.lines.some(l => l.side === side && l.unrunnable) ? ' that can run by itself' : ''} executed` : '; the change only adds lines, so none to execute here'}`
  if (name === 'head') return `head: ${count(s.evidence!.head!.tests, 'test')}, ${count(s.evidence!.head!.failures.length, 'difference')}${refusedIn([s.evidence!.head!])}`
  if (name.endsWith('faults') && unchecked(s.clerk!.changed).length) return `${side}: no faults planted, since a changed file that no check covers rules out "kept"`
  if (name.endsWith('faults')) return `${side}: ${faultText(s.evidence!, side, changed)}`
  return 'test files accepted'
}

export interface WorkflowOptions { gate?: GateRuntime; quiet?: boolean; answered?: () => void }
export async function workflow(outer: Context, recovery: Recovery, id: string, progress: (step: string, attempt: number, repair: number) => void, options: WorkflowOptions = {}): Promise<Verdict> {
  const gateRuntime = options.gate
  // A step's lines about finished work wait here until its result is saved. What the
  // log calls done is then complete in the journal, and a restart can only skip it.
  let later: (() => void)[] = [], begin = () => {}, left: Left | undefined
  const flush = () => { const lines = later; later = []; for (const write of lines) write() }
  const ctx: Context = { ...outer,
    event: (...line) => { if (line[3]?.event === 'start') { flush(); outer.event(...line) } else later.push(() => outer.event(...line)) },
    // Running a check or reading the pull request is work; finding its saved result is not.
    activity: (key, fn) => outer.activity(key, () => { if (key === 'clerk' || key.startsWith('referee:')) begin(); return fn() }) }
  const provider = new Tirion(ctx, recovery, ctx.reviewId!)
  provider.begin = () => begin(); provider.answered = () => options.answered?.()
  const keeper = gateRuntime ? new Gatekeeper(ctx, recovery, ctx.reviewId!, gateRuntime) : undefined
  const put = async (files: Record<string, string>) => {
    for (const [file, text] of Object.entries(files)) {
      await mkdir(path.dirname(path.join(ctx.pinner, file)), { recursive: true }); await writeFile(path.join(ctx.pinner, file), text)
    }
  }
  const write = async (s: Review) => {
    const result = decision(s)
    atomic(path.join(ctx.artifacts, 'verdict.json'), JSON.parse(relativeText(JSON.stringify(publicVerdict(result, s.clerk!)), ctx)))
    atomic(path.join(ctx.artifacts, 'report.md'), relativeText(report(ctx, result), ctx), true)
    await ctx.freeze?.(result)
    return result
  }
  const decision = (s: Review) => verdict(ctx, s.clerk!, s.evidence, s.claim ?? undefined)
  const app = createOmega({ providers: [provider], journal: false, maxTurns: 1, agents: [
    { id: 'claim', name: 'Clerk', instructions: 'State the claim in the supplied message and diff, without judging it.', model: provider.id, tools: [] },
    { id: 'pinner', name: 'Pinner', instructions: 'Write characterization tests against base. Never decide the verdict. No user is attached; make reasonable choices and complete the task.', model: provider.id, tools: [] }
  ] })
  const agent = async (name: string, prompt: string, attempt: number, callTry = 0) => {
    const result = await app.run(name, prompt, { signal: recovery.controller.signal, metadata: { attempt, callTry } })
    if (result.stopReason) throw new Error(`Tirion ${name} stopped: ${result.stopReason}`)
    return String(result.content ?? '')
  }
  // One Pinner call. The checkout is made from what is saved; only an interrupted
  // call's own unfinished tests are taken over from it.
  const pin = (s: Review, attempt: number, prompt: string): Promise<AgentAnswer> => ctx.activity(`pinner:${attempt}`, async () => {
    const completed = await provider.completed('pinner', attempt)
    if (completed) { ctx.event('Pinner', 'adopting completed Tirion call', 'tests', { event: 'skipped', human: false }); return completed }
    const unfinished = await provider.unfinished(attempt)
    left = await provider.left(unfinished ?? s.tests)
    await provider.release(attempt, unfinished ?? s.tests)
    await checkout(ctx, s.clerk!.base, ctx.pinner)
    await put(unfinished ?? s.tests)
    provider.own(attempt)
    const resume = unfinished ? `\nYour previous call was interrupted. The checkout has been reset to base except for your test files.\n${[ctx.target.publicTest, ctx.target.directTest].map(file => `${file}: ${file in unfinished ? 'present (your work was preserved)' : 'absent'}`).join('\n')}\nInspect these files and finish them; do not assume remembered files still exist. This is the same attempt, not a repair.\n` : ''
    try { await agent('pinner', prompt + resume, attempt) } catch (error) {
      // Another review may use this checkout before the services answer again.
      if (unavailable(error) && !recovery.controller.signal.aborted) await provider.release(attempt)
      throw error
    }
    const answer = await provider.completed('pinner', attempt)
    if (!answer) throw new Error('Pinner returned no frozen result')
    return answer
  })
  const bodies: Record<string, (s: Review) => Promise<Review>> = {
    clerk: async s => {
      // A verdict that was reached stays; only the last word about it is left to say.
      const reached = ctx.forcedReason && loadArtifact<Review | undefined>(ctx, (await app.getWorkflowState(ctx.reviewId!, { checkpointer }))?.values?.review)
      if (reached && reached.gate) {
        keeper!.reach('merge', decision(reached), reached.gate)
        await keeper!.lastWord(reached.gate, ctx.forcedReason!)
        return reached
      }
      s.clerk = ctx.forcedReason ? { status: 'cannot tell', reason: ctx.forcedReason, base: '', head: '', diff: '', files: [], lines: [], faults: [], message: '' } : await ctx.activity('clerk', () => clerk(ctx))
      return s
    },
    claim: async s => {
      await checkout(ctx, s.clerk!.base, ctx.pinner)
      for (let retry = 0; retry < 2; retry++) {
        try { s.claim = await agent('claim', claimPrompt(s.clerk!), 0, retry); return s }
        catch (error) {
          recovery.controller.signal.throwIfAborted()
          // A service that is away is waited for. Otherwise the claim, which decides
          // nothing, is tried once more and then left out.
          if (!unclear(error)) throw error
          ctx.event('Clerk', `claim failed: ${plainReason(error)}`, retry === 0 ? 'claim' : 'pinner', { event: retry === 0 ? 'retry' : 'done', retry })
        }
      }
      s.claim = 'Claim missing: Clerk failed after one retry.'; return s
    },
    pinner: async s => {
      // Whatever Tirion fails at throws: only an answer is an attempt.
      const answer = await pin(s, s.attempt + 1, pinnerPrompt(ctx, s.clerk!, s.evidence ?? undefined, s.attempt + 1))
      s.attempt++; s.tests = answer.files; s.rejected = answer.rejected ?? []
      return s
    },
    tests: async s => {
      const refused = s.rejected?.join('\n')
      if (refused) { s.evidence = { ...emptyEvidence(), reason: refused, feedback: refused }; return s }
      await checkout(ctx, s.clerk!.base, ctx.pinner); await put(s.tests)
      s.evidence = await checkTests(ctx, s.clerk!)
      return s
    },
    base: async s => ({ ...s, evidence: await runBase(ctx, s.clerk!, s.evidence!) }),
    'base-faults': async s => ({ ...s, evidence: await runFaults(ctx, s.clerk!, s.evidence!, 'base') }),
    head: async s => ({ ...s, evidence: await runHead(ctx, s.clerk!, s.evidence!) }),
    'head-faults': async s => ({ ...s, evidence: await runFaults(ctx, s.clerk!, s.evidence!, 'head') }),
    verdict: async s => {
      const result = await write(s)
      ctx.event('Referee', `${result.verdict}${result.reason ? ': ' + result.reason : ''}`, undefined, { event: 'verdict', verdict: result.verdict, claim: s.claim, human: verdictText(result, s.evidence?.head?.tests ?? 0) })
      if (keeper) s.gate = { repairs: 0, commits: [] } // from here on the verdict stands
      return s
    }
  }
  if (keeper) {
    for (const name of ['publish', 'gate', 'merge-check', 'merge', 'comment', 'label', 'outcome']) bodies[name] = async s => {
      const g = s.gate!, v = decision(s)
      if (name === 'publish') await keeper.publish(v, g)
      if (name === 'gate') await keeper.gate(v, g)
      if (name === 'merge-check') await keeper.mergeCheck(v, g)
      if (name === 'merge') await keeper.merge(v, g)
      if (name === 'comment' || name === 'label') {
        try { await (name === 'comment' ? keeper.comment(v, g) : keeper.label(v)) } catch (error) {
          recovery.controller.signal.throwIfAborted()
          // GitHub is waited for. An error in the crew must not keep the rest of the last word back.
          if (!ctx.forcedReason || unavailable(error)) throw error
          const text = `no ${name} on GitHub: ${plainReason(error)}`
          ctx.event('Gatekeeper', text, undefined, { event: 'done' })
          g.reason = [g.reason, text].filter(Boolean).join('; ')
        }
      }
      if (name === 'outcome') { await write(s); await keeper.outcome(v, g) } // a repair may have replaced the tests
      return s
    }
    bodies['sonar-repair'] = async s => {
      const g = s.gate!, round = g.repairs + 1, findings = g.findings!.map(f => `${f.component}:${f.line ?? '?'} ${f.rule ?? 'hotspot'}: ${f.message}`)
      ctx.event('Pinner', 'repairing the tests for SonarQube', undefined, { event: 'start', findings, human: `repair ${round} of 2 for SonarQube: ${findings.join('; ').slice(0, 300)}` })
      try {
        // Counted apart from the three attempts: these calls are numbered from 101.
        const answer = await pin(s, 100 + round, `${pinnerPrompt(ctx, s.clerk!)}\nThe tests you wrote are in the folder and correct. SonarQube repair ${round} of 2: it reports these findings in them. Change the test files so that the findings are gone and keep every input and every recorded result.\n${findings.join('\n')}\n${g.findings!.some(f => f.rule === copiedLines) ? copiesHelp + '\n' : ''}`)
        if (answer.rejected?.length) throw new Error(answer.rejected.join('; '))
        if (JSON.stringify(answer.files) === JSON.stringify(s.tests)) throw new Error("the test files didn't change")
        await checkout(ctx, s.clerk!.base, ctx.pinner); await put(answer.files)
        const evidence = await referee(ctx, s.clerk!)
        if (verdict(ctx, s.clerk!, evidence).verdict !== 'kept') throw new Error(evidence.reason ?? 'the repaired tests differ on head')
        s.tests = answer.files; s.evidence = evidence; g.findings = []; delete g.gate
        ctx.event('Referee', 'repaired tests accepted', 'publish', { event: 'done', human: `repaired tests: ${evidence.base!.tests} passed on base and head; base: ${faultText(evidence, 'base')}; head: ${faultText(evidence, 'head')}`, humanNext: 'the push' })
      } catch (error) {
        recovery.controller.signal.throwIfAborted(); if (unavailable(error)) throw error
        g.reason = `${g.about ?? 'SonarQube objects to the tests that Countersign added'}. The repair of these tests failed: ${plainReason(error)}`
        ctx.event('Referee', g.reason, 'comment', { event: 'done', human: g.reason })
      }
      g.repairs = round
      return s
    }
  }
  let repeated = !!options.quiet // the first step of a repeated visit was announced before
  const names = ['clerk', 'claim', 'pinner', ...checks, 'verdict', ...(keeper ? gateSteps : [])]
  const run = async (name: string, s: Review, attempt: number) => {
    if (gateSteps.includes(name)) keeper?.reach(name, decision(s), s.gate ??= { repairs: 0, commits: [] })
    const next = await bodies[name]!(s)
    let route = names[names.indexOf(name) + 1] ?? 'done'
    if (name === 'clerk' && next.clerk!.status !== 'ready') route = 'verdict'
    if (name === 'clerk' && next.gate) route = 'comment'
    if (checks.includes(name)) {
      if (next.evidence?.ok) route = 'verdict'
      else if (next.evidence?.reason) route = next.attempt < 3 ? 'pinner' : 'verdict'
    }
    if (keeper && name === 'gate') route = next.gate?.reason ? 'comment' : next.gate?.findings?.length ? 'sonar-repair' : 'merge-check'
    if (name === 'sonar-repair') route = next.gate?.reason ? 'comment' : 'publish'
    if (keeper && name === 'publish' && (decision(next).verdict !== 'kept' || next.gate?.reason)) route = 'comment'
    if (keeper && name === 'gate' && route === 'merge-check' && (!next.gate?.gate || next.gate.gate.commit !== next.gate.commit)) throw new Error('no gate result for exactly this commit')
    const review = { attempt: next.attempt, claim: next.claim?.slice(0, 2000) ?? null,
      clerk: next.clerk ? saveArtifact(ctx, next.clerk) : null,
      evidence: next.evidence ? saveArtifact(ctx, next.evidence) : null,
      tests: saveArtifact(ctx, next.tests), gate: next.gate ? saveArtifact(ctx, next.gate) : undefined, rejected: next.rejected,
      status: next.clerk?.status, reason: next.evidence?.reason?.slice(0, 2000), fingerprint: next.evidence?.fingerprint,
      counts: { tests: next.evidence?.base?.tests ?? 0, faults: next.evidence?.faults?.length ?? 0 } }
    const toPinner = route === 'pinner' && checks.includes(name)
    // As text: the journal would otherwise load the references back in full.
    return { review: JSON.stringify(review), route, attempt: next.attempt, message: `${name} done${next.evidence?.reason ? ': ' + next.evidence.feedback : ''}`, word: toPinner ? 'retry' : 'done',
      text: name === 'clerk' && next.gate ? `the verdict stays: ${decision(next).verdict}; ${ctx.forcedReason}` : doneText(name, next), to: toPinner ? `Pinner, attempt ${next.attempt + 1} of 3` : route === 'done' ? null : phase(route),
      // For a step without a line of its own, what a later "already done" says.
      was: name === 'verdict' ? `the verdict, ${verdictText(decision(next), next.evidence?.head?.tests ?? 0)}` : stepName(name) }
  }
  const steps = names.map(name => toolStep(name, tool({ name, description: `Countersign ${name}`, inputSchema: { review: { type: 'object', additionalProperties: true } }, returnsCommand: true,
    annotations: { idempotent: true }, execute: async args => {
      recovery.controller.signal.throwIfAborted()
      const s = loadArtifact<Review>(ctx, args.review), attempt = name === 'pinner' ? s.attempt + 1 : s.attempt
      progress(name, attempt, s.gate?.repairs ?? 0)
      // Omega saves its checkpoint a moment after a step; this record is made first.
      const key = `step:${id}:${name}:${attempt}:${s.gate?.repairs ?? 0}`, before = await outer.known?.(key)
      // The journal has "started" before the log does, so a second start of a step that
      // isn't marked as continued can only be one that had finished.
      // The last word after an error in the crew has a journal of its own: a step the review had
      // begun goes on there, and one it had finished isn't said to start again.
      const inReview = ctx.forcedReason ? await outer.known?.(`step:${ctx.reviewId}:${name}:${attempt}:${s.gate?.repairs ?? 0}`) : undefined
      const continued = before === 'started' || inReview === 'started'
      let begun = false, fresh = false
      left = undefined
      begin = () => {
        if (begun) return
        begun = true
        if (inReview === 'succeeded') return
        outer.event(role(name), `${name} ${continued ? 'continued' : 'started'}`, undefined, { event: 'start', step: name, attempt, human: !repeated && !ctx.forcedReason && startText(name, s, attempt, continued ? left : undefined),
          ...(continued ? { continued, ...(name === 'pinner' ? { left } : {}) } : {}) }); repeated = false
      }
      // A step begun before says so again only when work is left to do in it.
      const atOnce = !continued || !!ctx.forcedReason || !['clerk', 'claim', 'pinner', 'base', 'base-faults', 'head', 'head-faults'].includes(name)
      let done: Awaited<ReturnType<typeof run>>
      try { done = await outer.activity(key, () => { fresh = true; if (atOnce) begin(); return run(name, s, attempt) }) }
      catch (error) { flush(); throw error }
      const tail = { step: name, attempt: done.attempt, humanNext: done.to ?? undefined }
      flush()
      if (fresh && begun) outer.event(role(name), done.message, done.route, { event: done.word, human: done.text, ...tail })
      else outer.event(role(name), `${name} already done`, done.route, { event: 'skipped', human: `already done: ${done.text || done.was}`, ...tail })
      begin = () => {}
      return json({ omegaCommand: { update: { review: JSON.parse(done.review), route: done.route } } })
    } }), { arguments: { review: '{{state.review}}' } }))
  const edges = names.slice(0, -1).map((name, i) => workflowEdge(name, names[i + 1]!, { condition: { path: 'output.route', equals: names[i + 1]! } }))
  edges.push(workflowEdge('clerk', 'verdict', { condition: { path: 'output.route', equals: 'verdict' } }))
  for (const name of checks) {
    if (name !== 'head-faults') edges.push(workflowEdge(name, 'verdict', { condition: { path: 'output.route', equals: 'verdict' } }))
    edges.push(workflowLoopEdge(name, 'pinner', { maxPasses: 3, until: { path: 'output.route', equals: 'pinner', not: true } }))
  }
  if (keeper) {
    for (const [from, to] of [['gate', 'merge-check'], ['gate', 'comment'], ['publish', 'comment'], ['sonar-repair', 'comment']]) edges.push(workflowEdge(from!, to!, { condition: { path: 'output.route', equals: to! } }))
    edges.push(workflowLoopEdge('sonar-repair', 'publish', { maxPasses: 3, until: { path: 'output.route', equals: 'publish', not: true } }))
  }
  if (keeper && ctx.forcedReason) edges.push(workflowEdge('clerk', 'comment', { condition: { path: 'output.route', equals: 'comment' } }))
  const finalNode = keeper ? 'outcome' : 'verdict'
  const graph = defineWorkflow({ id: `review-${id}`, name: 'Countersign review', version: workflowVersion, steps, edges,
    entryNodeIds: ['clerk'], outputNodeId: finalNode, state: { channels: { route: { reducer: 'last', default: 'clerk' }, review: { reducer: 'last', default: json({ attempt: 0, clerk: null, claim: null, evidence: null, tests: {} }) } } } })
  const store = await SqliteWorkflowRunStore.open(path.join(ctx.state, 'workflows.sqlite'))
  const checkpointer = createWorkflowCheckpointer({ store, durability: 'sync', maxCheckpoints: Infinity })
  try {
    const saved = await app.getWorkflowState(id, { checkpointer })
    const head = (await store.listByThread(id, { limit: 1 }))[0]
    if (saved) {
      // A step that threw is not listed as next; it is the last one in the record.
      const pending = saved.nextNodeIds[0] ?? head?.run.steps.at(-1)?.nodeId ?? 'verdict'
      const savedAttempt = Number((saved.values?.review as JsonObject)?.attempt ?? 0) + (pending === 'pinner' ? 1 : 0)
      outer.event('crew', `continuing checkpoint ${saved.checkpointId}`, saved.nextNodeIds.join(', '), { event: 'resume', human: !options.quiet && `from the checkpoint before ${stepName(pending)}${savedAttempt && (pending === 'pinner' || checks.includes(pending)) ? `, attempt ${savedAttempt}` : ''}` })
      const nodes = (saved.state.nodes ?? {}) as JsonObject
      const skipped = names.filter(name => nodes[name] !== undefined && name !== pending && !saved.nextNodeIds.includes(name))
      // One line for the Clerk and one for the rest; events.jsonl has every step.
      const later = skipped.filter(step => step !== 'clerk' && step !== 'claim')
      for (const step of skipped) outer.event(role(step), `${step} already checkpointed`, undefined, { event: 'skipped', step,
        human: options.quiet ? false : step === 'clerk' ? `already done: reading the pull request${skipped.includes('claim') ? ', claim' : ''}` : false })
      if (later.length && !options.quiet) outer.event('crew', 'steps already checkpointed', undefined, { event: 'skipped', human: `already done: ${later.map(stepName).join(', ')}` })
    }
    if (saved?.status === 'succeeded') {
      const final = loadArtifact<Review>(ctx, saved.values?.review)
      if (!final?.clerk) throw new Error('finished checkpoint is missing its review evidence')
      return verdict(ctx, final.clerk, final.evidence, final.claim ?? undefined)
    }
    // Expected review failures are data, not failed Omega runs. A failed run here
    // is an interrupted/infrastructure attempt, which remains resumable. Omega
    // otherwise treats a terminal failure as permission to start a new graph.
    if (head?.status === 'failed' && !head.metadata?.[WORKFLOW_CHECKPOINT_RUNNING_METADATA_KEY]) {
      await store.save({ ...head, metadata: { ...head.metadata, [WORKFLOW_CHECKPOINT_RUNNING_METADATA_KEY]: recovery.owner.token } })
    }
    const result = await app.runWorkflow(graph, {}, { threadId: id, checkpointer, signal: recovery.controller.signal })
    if (result.status !== 'succeeded') throw new Error(`workflow ${result.status}: ${result.steps.at(-1)?.error ?? result.stopReason ?? 'no terminal result'}`)
    if (result.steps.at(-1)?.nodeId !== finalNode) throw new Error(`workflow stopped before its ${finalNode} step`)
    const final = loadArtifact<Review>(ctx, result.state?.review)
    return verdict(ctx, final.clerk!, final.evidence, final.claim ?? undefined)
  } finally { store.close() }
}
