import path from 'node:path'
import { Gatekeeper } from './gatekeeper.ts'
import { Recovery } from './recovery.ts'
import { makeContext, readJSON } from './state.ts'
import type { Request } from './state.ts'
import type { Verdict } from './contracts.ts'

// For a person: brings our comment on a pull request in line with a finished review.
export async function recomment(root: string, run: string, pr: string): Promise<string> {
  if (!/^[\w.-]+$/.test(run) || ['.', '..'].includes(run)) throw new Error('invalid run name')
  if (!/^[\w.-]+\/[\w.-]+#[1-9]\d*$/.test(pr)) throw new Error('pull request must be OWNER/REPO#N')
  const artifacts = path.join(root, 'runs', run, pr.replace('/', '-').replace('#', '-'))
  const [replay, verdict, outcome] = await Promise.all(['replay', 'verdict', 'outcome'].map(name => readJSON<any>(path.join(artifacts, `${name}.json`))))
  if (!replay || !verdict || !outcome?.finishedAt) throw new Error(`run ${run} has no finished review of ${pr} with an outcome`)
  const state = path.resolve(artifacts, replay.state), request = await readJSON<Request>(path.join(state, 'reviews', replay.id, 'request.json'))
  if (!request) throw new Error('the state folder of this review is missing')
  const recovery = new Recovery(state, request.bins, pr, run)
  try {
    await recovery.recover([])
    const g = { repairs: 0, commits: outcome.commits, commit: outcome.commits.at(-1), gate: outcome.gate ?? undefined, merged: outcome.mergeCommit ?? undefined, reason: outcome.reason, comment: undefined as string | undefined }
    await new Gatekeeper(makeContext(root, state, request, recovery), recovery, replay.id).comment(verdict as Verdict, g)
    return g.comment ?? 'There is no comment of ours, and this outcome needs none.'
  } finally { await recovery.close() }
}
