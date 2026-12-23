import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { atomic, count, clip as oneLine, relativeText } from './log.ts'
import { checkout, git, install } from './clerk.ts'
import { refusedCases, runTests } from './runner.ts'
import { Forge } from './forge.ts'
import type { Comment, Pull } from './forge.ts'
import { copiedLines, missingProject, Sonar } from './sonar.ts'
import type { Finding, Range, Reading } from './sonar.ts'
import { groupFailures, groupTable } from './verdict.ts'
import type { GroupedFailures } from './verdict.ts'
import { networkFailure, plainReason, unavailable, Unavailable } from './outside.ts'
import type { Context, Verdict } from './contracts.ts'
import type { Recovery } from './recovery.ts'

export interface Parking { commit: string; seen?: string; missing?: number; reason: string }
export interface GateRuntime {
  now?: () => number; sleep?: (ms: number) => Promise<void>; fetch?: typeof fetch
  openedAt?: number; spentMs?: number // this visit's start and the time of earlier visits
  bestEffort?: boolean                // a last word: record it even if GitHub does not answer
  parked?: Parking                    // set by the gate step before it stops the workflow
}
export interface GateState {
  repairs: number; commits: string[]; commit?: string; testedBase?: string
  reason?: string; merged?: string; comment?: string; findings?: Finding[]
  about?: string // with findings: whose lines SonarQube objects to, in words
  gate?: { status: string; commit: string; url: string; issues: number }
}
export const interruptibleSleep = (signal: AbortSignal) => (ms: number) => new Promise<void>((resolve, reject) => {
  const finish = () => { clearTimeout(timer); signal.removeEventListener('abort', abort); resolve() }
  const abort = () => { clearTimeout(timer); reject(signal.reason) }
  const timer = setTimeout(finish, ms); signal.addEventListener('abort', abort, { once: true })
  if (signal.aborted) abort()
})
const short = (sha: string) => sha.slice(0, 7)
const list = (findings: Finding[]) => findings.slice(0, 10).map(f => `${f.component}:${f.line ?? '?'} ${f.rule ?? 'hotspot'}: ${f.message}`).join('; ')
const copied = (component: string, ranges: Range[]): Finding => ({ component, rule: copiedLines, line: ranges[0]![0],
  message: `${count(ranges.reduce((sum, [first, last]) => sum + last - first + 1, 0), 'duplicated line')}: ${ranges.map(([first, last]) => first === last ? first : `${first}-${last}`).join(', ')}` })

const ourMark = '<!-- countersign '
// What a comment of an earlier review said, as one dated line, after the lines it already kept.
export function earlierLines(comment: Comment): string[] {
  const lines = comment.body.split('\n'), kept = lines.filter(line => line.startsWith('Earlier, '))
  const after = (start: string) => lines.find(line => line.startsWith(start))?.slice(start.length).replace(/\.$/, '')
  // The first wording is today's, the second one stands in comments written before.
  const why = (after("Why it wasn't merged: ") ?? after('Why it was not merged: '))?.replace("SonarQube's gate is ", "SonarQube's gate was "), missing = after('What is missing: ')
  const words = lines.find(line => /\bresults? differs?\b/.test(line))?.split(' ') ?? [], at = words.findIndex(word => word.startsWith('differ'))
  const said = why ? `not merged, ${why}` : missing ? `the tests couldn't tell, ${missing}` : at > 1 ? `behaviour changed, ${words.slice(at - 2, at).join(' ')} differed`
    : (lines.find(line => line.startsWith('**')) ?? 'an earlier result').replaceAll('**', '').replace(/\.$/, '')
  const time = new Date(comment.updatedAt ?? comment.createdAt ?? Number.NaN)
  const when = Number.isNaN(time.getTime()) ? '' : `, ${time.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })} ${time.toISOString().slice(11, 16)} UTC`
  return [...kept, `Earlier${when}: ${oneLine(said, 500)}.`]
}

// Acts on verdicts. Every effect outside is looked for before it is tried, so a
// restart after "it happened, but we did not hear back" finds it and goes on.
export class Gatekeeper {
  readonly ctx: Context
  readonly recovery: Recovery
  readonly id: string
  readonly runtime: GateRuntime
  readonly forge: Forge
  readonly now: () => number
  readonly sleep: (ms: number) => Promise<void>
  constructor(ctx: Context, recovery: Recovery, id: string, runtime: GateRuntime = {}) {
    this.ctx = ctx; this.recovery = recovery; this.id = id; this.runtime = runtime
    this.forge = new Forge(ctx, recovery); this.now = runtime.now ?? Date.now
    this.sleep = runtime.sleep ?? interruptibleSleep(recovery.controller.signal)
  }
  effect(action: string, subject = '') { return createHash('sha256').update(`${this.id}:${action}:${subject}`).digest('hex').slice(0, 32) }
  private note(action: string, subject: string) { return path.join(this.ctx.state, 'reviews', this.id, 'effects', this.effect(action, subject) + '.json') }
  private event(action: string, subject: string, message: string, extra: Record<string, unknown> = {}) {
    this.ctx.event('Gatekeeper', message, undefined, { event: 'done', effect: this.effect(action, subject), human: message, ...extra })
  }
  private stop(g: GateState, reason: string) { g.reason = reason; this.ctx.event('Gatekeeper', `not merging: ${reason}`, undefined, { event: 'done', commit: g.commit, gate: g.gate?.status, human: `not merging: ${oneLine(reason, 300)}` }) }
  private local(...args: string[]) { return git(this.ctx, args, this.ctx.referee) }
  private get tests() { return [this.ctx.target.publicTest, this.ctx.target.directTest] }
  private accepted(v: Verdict) { return this.tests.filter((_, i) => v.evidence?.present.includes(i === 0 ? 'public' : 'direct')) }
  private closed(pull: Pull): string | undefined {
    if (pull.merged || pull.merged_at) return 'someone else merged the pull request'
    if (pull.state === 'closed') return 'the pull request was closed'
    return undefined
  }

  async publish(v: Verdict, g: GateState) {
    if (v.verdict !== 'kept' || g.reason) return
    const pull = await this.forge.pull(), repository = this.ctx.target.pullRequests!.repository
    const closed = this.closed(pull)
    if (closed) return this.stop(g, closed)
    if (pull.base.ref !== this.ctx.target.branch) return this.stop(g, `the pull request goes to ${pull.base.ref}, and this crew only merges into ${this.ctx.target.branch}`)
    if (pull.head.repo?.full_name !== repository) return this.stop(g, "the branch of the pull request is in another repository, where the tests can't be added")
    const parent = g.commit ?? v.head, subject = String(g.repairs), files = this.accepted(v)
    // Same head, files, author, date and message give the same commit, so after a
    // restart it is made again and compared, not remembered.
    await checkout(this.ctx, parent, this.ctx.referee)
    for (const file of files) {
      await mkdir(path.dirname(path.join(this.ctx.referee, file)), { recursive: true })
      await writeFile(path.join(this.ctx.referee, file), await readFile(path.join(this.ctx.state, 'tests', this.id, v.evidence!.fingerprint!, file)))
    }
    // The branch may carry our tests from an earlier review; these take their place.
    const old = (await this.local('ls-tree', '-r', '--name-only', '-z', parent, '--', ...this.tests)).split('\0').filter(Boolean), gone = old.filter(file => !files.includes(file))
    if (gone.length) await this.local('rm', '-q', '-f', '--', ...gone)
    await this.local('add', '-f', '--', ...files)
    const who = this.ctx.target.commitAs!, date = await this.local('show', '-s', '--format=%cI', v.head)
    const message = this.forge.text(`${old.length ? 'Replace the' : 'Add'} tests that record the behaviour this change keeps\n\n${count(v.evidence?.base?.tests ?? 0, 'test')} gave the same results before and after the change.`)
    const made = await this.ctx.exec([this.recovery.bins.node, fileURLToPath(new URL('./commit.ts', import.meta.url)), this.recovery.bins.git, this.ctx.referee, who.name, who.email, date, parent, message], this.ctx.root, 'git')
    if (made.exitCode) throw new Error(`can't make the commit with the tests: ${made.stderr}`)
    const commit = made.stdout.trim()
    await this.local('push', '--quiet', '--force', this.ctx.mirror, `${commit}:refs/countersign/${this.id}/tests-${g.repairs}`)
    const adopt = () => { g.commit = commit; if (!g.commits.includes(commit)) g.commits.push(commit) }
    const remote = await this.forge.tip(pull.head.ref)
    if (remote === commit) { adopt(); return this.event('push', subject, commit === parent ? `nothing to push: ${short(commit)} already has these tests` : `already there: the tests, as ${short(commit)}`, { event: 'skipped', commit, humanNext: 'SonarQube' }) }
    if (remote !== parent) return this.stop(g, `someone moved the branch of the pull request from ${short(parent)} to ${remote ? short(remote) : 'nothing'}`)
    const what = `${count(files.length, 'test file')}${gone.length ? ` and the removal of ${count(gone.length, 'old one')}` : ''}`
    this.event('push', subject, `pushing ${what} as ${short(commit)}`, { event: 'start', commit })
    try { await this.forge.git(['push', this.ctx.target.repository, `${commit}:refs/heads/${pull.head.ref}`], { cwd: this.ctx.referee }) }
    catch (error) {
      if (/\[remote rejected\]/.test(String(error))) return this.stop(g, `GitHub refused the push: ${plainReason(error)}`)
      throw error
    }
    adopt(); this.event('push', subject, `pushed ${what} as ${short(commit)}`, { commit, humanNext: 'SonarQube' })
  }

  // Whose lines SonarQube objects to: our tests', the change's, or, in words, what is not known.
  private async whose(v: Verdict, r: Reading, changed: string[]) {
    const own = r.findings.filter(f => this.tests.includes(f.component)), change = r.findings.filter(f => changed.includes(f.component))
    const unknown = r.findings.filter(f => !own.includes(f) && !change.includes(f)).map(f => `${list([f])} (not a file of this pull request)`)
    const failed = r.conditions.filter(c => c.status !== 'OK')
    for (const { metricKey } of failed) {
      if (metricKey === copiedLines) {
        let found = false
        for (const [file, ranges] of Object.entries(r.copies)) {
          if (!ranges) { unknown.push(`${metricKey}: SonarQube doesn't show the duplicated lines of ${file}`); continue }
          if (!ranges.length) continue
          if (this.tests.includes(file)) { own.push(copied(file, ranges)); found = true; continue }
          // The gate counts new lines only; older copies in a changed file are not the change's.
          const hunks = [...(await git(this.ctx, ['diff', '--no-ext-diff', '--no-renames', '--unified=0', v.base, v.head, '--', file])).matchAll(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/gm)].map(h => [Number(h[1]), Number(h[1]) + Number(h[2] ?? 1) - 1] as const)
          const fresh = ranges.flatMap(([first, last]) => hunks.map(([from, to]): Range => [Math.max(first, from), Math.min(last, to)])).filter(([first, last]) => first <= last)
          if (fresh.length) { change.push(copied(file, fresh)); found = true }
        }
        if (!found) unknown.push(`${metricKey}: whose lines these are isn't known`)
      } else {
        const kind = /hotspot|security_review/.test(metricKey) ? r.findings.filter(f => !f.rule) : metricKey.endsWith('_rating') || /violations|issues|bugs|vulnerabilities|code_smells/.test(metricKey) ? r.findings.filter(f => f.rule) : []
        if (!kind.length) unknown.push(`${metricKey}: SonarQube doesn't say whose files this is about`)
      }
    }
    if (r.status !== 'OK' && !failed.length) unknown.push('it names no failed condition')
    return { own, change, unknown, failed: failed.map(c => `${c.metricKey} is ${c.actualValue}, limit ${c.errorThreshold}`).join('; ') }
  }
  async gate(v: Verdict, g: GateState) {
    if (!g.commit || g.reason) return
    const config = this.ctx.target.gate!, commit = g.commit, number = this.forge.number
    const pull = await this.forge.pull(), closed = this.closed(pull)
    if (closed) return this.stop(g, closed)
    if (await this.forge.tip(pull.head.ref) !== commit) return this.stop(g, `someone moved the branch of the pull request after the tests were pushed as ${short(commit)}`)
    const file = this.note('gate', commit)
    let since = this.now()
    try { since = JSON.parse(await readFile(file, 'utf8')).since } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e; atomic(file, { since }) }
    const sonar = new Sonar(config, this.recovery.controller.signal, this.runtime.fetch)
    const changed = (await git(this.ctx, ['diff', '--name-only', '-z', '--no-renames', '--diff-filter=d', v.base, v.head])).split('\0').filter(file => file && !this.tests.includes(file))
    for (;;) {
      let seen: string | undefined, why = `no SonarQube result for ${short(commit)} after ${count(config.waitMinutes, 'minute')}`
      try {
        const answer = await sonar.read(number, commit, [...this.accepted(v), ...changed])
        seen = answer.seen
        if (answer.reading) {
          const r = answer.reading
          g.gate = { status: r.status, commit, issues: r.issues, url: sonar.page(number) }
          this.event('gate', commit, `gate ${r.status} on ${short(commit)}, ${count(r.issues, 'new issue')}`, { commit, gate: r.status })
          if (r.truncated) return this.stop(g, 'SonarQube has more findings than it lists')
          const { own, change, unknown, failed } = await this.whose(v, r, changed)
          g.findings = own; delete g.about
          if (own.length) {
            g.about = `SonarQube objects to the tests that Countersign added${change.length ? `, and to the change itself: ${list(change)}` : unknown.length ? `; whether it also objects to the change itself isn't known: ${unknown.join('; ')}` : ', not to the change itself, which has no findings'}`
            if (g.repairs >= 2) this.stop(g, `${g.about}. Left in the tests after two repairs: ${list(own)}`)
          } else if (r.status !== 'OK') {
            this.stop(g, change.length && !unknown.length ? `SonarQube's gate is ${r.status} for the change itself (${failed}): ${list(change)}`
              : `SonarQube's gate is ${r.status}${failed && ` (${failed})`}. ${[...unknown, ...(change.length ? [`in the change itself: ${list(change)}`] : [])].join('; ')}`)
          }
          return
        }
      } catch (error) {
        this.recovery.controller.signal.throwIfAborted()
        if (missingProject(error)) return this.park(v, g, { commit, missing: error.status, reason: `SonarQube has no readable project ${config.project}` })
        why = `${plainReason(error)} for ${count(config.waitMinutes, 'minute')}`
      }
      if (this.now() - since >= config.waitMinutes * 60000) return this.park(v, g, { commit, seen, reason: why })
      await this.sleep(config.pollSeconds * 1000)
    }
  }
  // Stops the workflow before the gate step's checkpoint; the shift comes back to it.
  private async park(v: Verdict, g: GateState, parking: Parking): Promise<never> {
    try { await this.label(v, g) } catch (error) { if (!unavailable(error)) throw error } // the label step does it later
    await this.outcome(v, { ...g, reason: parking.reason }, 'kept, waiting for SonarQube')
    this.runtime.parked = parking
    throw new Error(`PARKED: ${parking.reason}`)
  }

  async mergeCheck(v: Verdict, g: GateState) {
    if (!g.commit || g.reason || g.findings?.length || g.gate?.status !== 'OK' || g.gate.commit !== g.commit) return
    const { ctx } = this, branch = ctx.target.branch, tip = await this.forge.tip(branch)
    if (!tip) return this.stop(g, `the branch ${branch} doesn't exist`)
    g.testedBase = tip
    if (tip === v.base) return
    const fetched = await ctx.exec(['git', 'fetch', '--no-tags', '--force', ctx.target.repository, `+refs/heads/${branch}:refs/countersign/${this.id}/target`], ctx.mirror, 'git')
    if (fetched.exitCode) throw new (networkFailure(fetched.stderr) ? Unavailable : Error)(`can't fetch ${branch}: ${fetched.stderr}`)
    await checkout(ctx, tip, ctx.referee)
    await git(ctx, ['fetch', '--no-tags', ctx.mirror, g.commit], ctx.referee)
    const merge = await ctx.exec(['git', '-c', 'user.name=Countersign', '-c', 'user.email=countersign@localhost', 'merge', '--no-ff', '--no-edit', '-m', 'merge check', g.commit], ctx.referee, 'git')
    if (merge.exitCode) {
      const conflicts = (await this.local('diff', '--name-only', '--diff-filter=U')).split('\n').filter(Boolean)
      if (!conflicts.length) throw new Error(`can't build the merge: ${merge.stderr || merge.stdout}`)
      return this.stop(g, `merge conflict with ${branch} at ${short(tip)} in ${conflicts.join(', ')}`)
    }
    await install(ctx, await this.local('rev-parse', 'HEAD'), ctx.referee)
    const patterns = (ctx.testPatterns ?? this.tests).map(template => new RegExp('^' + template.split('{number}').map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\d+') + '$'))
    const files = (await this.local('ls-files', '-z')).split('\0').filter(file => patterns.some(p => p.test(file)))
    if (!this.accepted(v).every(file => files.includes(file))) throw new Error('the merged result lacks the tests of this pull request')
    // Pull-request code: the same restricted runs as the Referee's, one per file.
    let tests = 0
    const failed: { input: string; file: string; error: string }[] = []
    for (const file of files) {
      const run = await runTests(ctx, ctx.referee, [file], { coverage: false })
      tests += run.tests
      failed.push(...run.failures.map(f => ({ input: f.input, file, error: oneLine(f.after ? `${f.before ?? 'passed'} became ${f.after}` : f.error) })))
      failed.push(...refusedCases(run).map(f => ({ ...f, file })))
      if (!run.ok && !run.failures.length) failed.push({ input: file, file, error: "the test run didn't finish" })
    }
    const ok = !failed.length && tests > 0
    atomic(path.join(ctx.artifacts, 'merge-check.json'), JSON.parse(relativeText(JSON.stringify({ target: tip, commit: g.commit, ok, tests, files, failures: failed.slice(0, 20) }), ctx)))
    if (!ok) return this.stop(g, `the merge with ${branch} at ${short(tip)} fails ${failed.length} of ${count(tests, 'test')}: ${failed.slice(0, 3).map(f => `${f.input} (${f.file}): ${f.error}`).join('; ') || 'no test ran'}`)
    this.event('merge-check', `${g.commit}:${tip}`, `merged with ${branch} at ${short(tip)}: ${count(tests, 'test')} in ${count(files.length, 'file')} passed`, { commit: g.commit, gate: 'OK' })
  }

  async merge(v: Verdict, g: GateState) {
    if (g.reason || !g.commit || !g.testedBase || g.gate?.status !== 'OK' || g.gate.commit !== g.commit) return
    const commit = g.commit, tried = this.note('merge', commit), facts = { commit, gate: 'OK' }
    for (let round = 1; ; round++) {
      const pull = await this.forge.pull(), closed = this.closed(pull)
      if (closed) {
        const ours = pull.merged || pull.merged_at ? await readFile(tried, 'utf8').then(() => true, () => false) : false
        if (!ours) return this.stop(g, closed)
        g.merged = pull.merge_commit_sha ?? undefined
        return this.event('merge', commit, `already there: merged as ${short(g.merged ?? 'unknown')}`, { event: 'skipped', ...facts, merge: g.merged })
      }
      if (pull.head.sha !== commit || await this.forge.tip(pull.head.ref) !== commit) return this.stop(g, `someone moved the branch of the pull request after the gate on ${short(commit)}`)
      if (await this.forge.tip(this.ctx.target.branch) === g.testedBase) break
      if (round === 3) return this.stop(g, `${this.ctx.target.branch} keeps moving while the merged result is tested`)
      await this.mergeCheck(v, g)
      if (g.reason) return
    }
    this.event('merge', commit, `merging ${short(commit)}`, { event: 'start', ...facts })
    atomic(tried, { commit, base: g.testedBase })
    const result = await this.forge.api(`pulls/${this.forge.number}/merge`, 'PUT', { sha: commit, merge_method: 'merge', commit_title: 'Merge a change that keeps behaviour',
      commit_message: `${count(v.evidence?.base?.tests ?? 0, 'test')} gave the same results before and after the change. SonarQube's gate is OK on ${short(commit)}.` })
    if (!result.merged) return this.stop(g, `GitHub refused the merge: ${result.message}`)
    g.merged = result.sha; this.event('merge', commit, `merged as ${short(result.sha)}`, { ...facts, merge: result.sha })
  }

  commentText(v: Verdict, g: GateState): string {
    if (v.verdict === 'out of scope') return `**This pull request is outside what Countersign checks.**\n\n${oneLine(v.reason ?? 'It changes no code that is checked', 1000)}.`
    const { evidence: e } = v, kept = v.verdict === 'kept', lines: string[] = []
    const runs = `${count(e?.base?.tests ?? 0, 'test')} recorded what the changed code does before this pull request; then the same tests ran with it.`
    if (g.merged) lines.push('**This change keeps the behaviour that was tested, and it was merged.**', '', runs + ' The results are the same.', '', `Merged as ${short(g.merged)}. SonarQube's gate was ${g.gate?.status} on ${short(g.gate?.commit ?? '')}, which holds the change and these tests.`)
    else if (kept) lines.push("**This change keeps the behaviour that was tested, but it wasn't merged automatically.**", '', runs + ' The results are the same.', '', `Why it wasn't merged: ${oneLine(g.reason ?? "the merge couldn't be completed", 1000)}.`)
    else if (v.verdict === 'changed') {
      const saved = v as Verdict & { failuresNotListed?: number; grouped?: GroupedFailures } // as in verdict.json
      const n = v.failures.length + (saved.failuresNotListed ?? 0)
      lines.push('**This change alters behaviour.**', '', `${runs} ${count(n, 'result')} differ${n === 1 ? 's' : ''}${n > 1 ? ', grouped by what changed' : ''}:`, '', ...groupTable(saved.grouped ?? groupFailures(v.failures)),
        '', 'Whether the new results are wanted is for a person to decide. This check changed nothing on the branch.')
    } else lines.push("**The tests couldn't establish whether this change keeps behaviour.**", '', v.reason === 'the crew failed on this one' ? 'The check itself stopped with an error, which says nothing about this change.' : `What is missing: ${e?.missing?.length ? 'no test reached ' + e.missing.slice(0, 10).map(l => `line ${l.line} of ${l.file} ${l.side === 'base' ? 'before' : 'after'} the change`).join(', ') : oneLine(v.reason ?? 'no complete set of results', 1000)}.`, '', 'This check changed nothing on the branch.')
    if (v.claim && !v.claim.startsWith('Claim missing')) lines.push('', 'What the change says it does, summarised from its commit message and diff:', '', ...v.claim.trim().split('\n').map(line => `> ${line}`))
    if (e?.present.length && v.base) lines.push('', 'To run the same tests on both versions again, in the folder of the Countersign crew that made this check:', '', '```sh', v.reproduce, '```')
    return lines.join('\n')
  }
  async comment(v: Verdict, g: GateState) {
    const marker = `${ourMark}${this.effect('comment')} -->`, number = this.forge.number
    await this.lastWord(g, 'comment', async () => {
      const ours = await this.forge.ourComments(), existing = ours.find(c => c.body.includes(marker))
      if (existing) { g.comment = existing.url; return this.event('comment', '', 'already there: the comment', { event: 'skipped' }) }
      // One comment per pull request: that of an earlier review is brought up to date.
      const earlier = ours.findLast(c => c.body.includes(ourMark))
      if (earlier) {
        this.event('comment', '', "updating the earlier review's comment", { event: 'start', human: false })
        const updated = await this.forge.api(`issues/comments/${earlier.databaseId}`, 'PATCH', { body: [this.commentText(v, g), ...earlierLines(earlier), marker].join('\n\n') })
        g.comment = updated.html_url; return this.event('comment', '', "updated the earlier review's comment")
      }
      if (v.verdict === 'out of scope' || g.merged) return
      this.event('comment', '', 'commenting the result', { event: 'start', human: false })
      const posted = await this.forge.api(`issues/${number}/comments`, 'POST', { body: `${this.commentText(v, g)}\n\n${marker}` })
      g.comment = posted.html_url; this.event('comment', '', 'commented the result')
    })
  }
  async label(v: Verdict, g: GateState) {
    const label = `countersign: ${v.verdict}`
    await this.lastWord(g, 'label', async () => {
      const pull = await this.forge.pull()
      if (pull.labels?.some(l => (typeof l === 'string' ? l : l.name) === label)) return this.event('label', label, `already there: label "${label}"`, { event: 'skipped' })
      this.event('label', label, `labelling "${label}"`, { event: 'start', human: false })
      await this.forge.api(`issues/${this.forge.number}/labels`, 'POST', { labels: [label] })
      this.event('label', label, `labelled "${label}"`)
    })
  }
  private async lastWord(g: GateState, what: string, act: () => Promise<void>) {
    try { await act() } catch (error) {
      this.recovery.controller.signal.throwIfAborted()
      if (!this.runtime.bestEffort) throw error
      this.ctx.event('Gatekeeper', `no ${what} on GitHub: ${plainReason(error)}`, undefined, { event: 'done' })
      g.reason = `${g.reason ? g.reason + '; ' : ''}no ${what} on GitHub: ${plainReason(error)}`
    }
  }
  async outcome(v: Verdict, g: GateState, waiting?: string) {
    const { ctx } = this, tokens = { input: 0, cached: 0, output: 0 }, folder = path.join(ctx.artifacts, 'calls')
    for (const file of await readdir(folder).catch(() => [])) {
      const call = JSON.parse(await readFile(path.join(folder, file), 'utf8'))
      tokens.input += call.inputTokens ?? 0; tokens.cached += call.cachedTokens ?? 0; tokens.output += call.outputTokens ?? 0
    }
    const action = waiting ?? (g.merged ? 'merged' : v.verdict === 'kept' ? 'not merged' : g.comment ? 'commented' : 'labelled only')
    const reason = [v.reason, g.reason].filter(Boolean).join('; ') || (g.merged ? 'the tests gave the same results on base and head, and the gate is OK' : v.verdict === 'changed' ? `${count(v.failures.length, 'result')} differ on head` : undefined)
    const result = { action, verdict: v.verdict, reason, original: v.origin ?? null, commits: g.commits, gate: g.gate ?? null, mergeCommit: g.merged ?? null, comment: g.comment ?? null,
      durationMs: (this.runtime.spentMs ?? 0) + this.now() - (this.runtime.openedAt ?? this.now()), tokens, finishedAt: waiting ? null : new Date(this.now()).toISOString() }
    atomic(path.join(ctx.artifacts, 'outcome.json'), JSON.parse(relativeText(JSON.stringify(result), ctx)))
    if (!waiting) this.event('outcome', '', `${action}${result.reason ? ': ' + result.reason : ''}`, { commit: g.commit, gate: g.gate?.status, human: `outcome: ${action}${result.reason && !g.merged ? ': ' + oneLine(result.reason, 300) : ''}` })
  }
}
