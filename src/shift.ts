import { createHash } from 'node:crypto'
import { mkdir, readFile, statfs } from 'node:fs/promises'
import path from 'node:path'
import { binaries } from './binaries.ts'
import { Recovery } from './recovery.ts'
import { Forge } from './forge.ts'
import { answeredEarlier, atomic, logger, relativeText } from './log.ts'
import { review, readJSON } from './state.ts'
import { interruptibleSleep } from './gatekeeper.ts'
import type { GateRuntime, Parking } from './gatekeeper.ts'
import { writeReport } from './report.ts'
import { Journal } from './journal.ts'
import type { PublishSettings } from './journal.ts'
import { missingProject, Sonar } from './sonar.ts'
import { duration, forgePrefix, plainReason, unavailable, unclear } from './outside.ts'
import type { Context, Target } from './contracts.ts'

interface ShiftConfig { targets: { target: string; pulls: 'open' | number[] }[]; hours: number; idlePollSeconds: number; minFreeMb: number; publish?: PublishSettings }
interface Entry {
  target: number; number: number
  verdict?: string; action?: string        // finished
  parked?: Parking & { lookAfter?: number } // kept, waiting for SonarQube
  tries?: number; waitedMs?: number; deferred?: number // a tool or service that did not work
  unclear?: number                         // failures in a row that nobody recognised
  aside?: { at: number; reason: string }   // no verdict yet: tried again later
  again?: boolean                          // set aside by an earlier start; may start after `hours`
  errors?: number; failureReason?: string; spentMs?: number
  visit?: { from: number; seen: number }   // the visit under way, for its time after a crash
}
interface SavedShift {
  startedAt: number; config: ShiftConfig; targets: Target[]; queue: Entry[]
  active?: { target: number; number: number }
  idleSince?: number; closed?: boolean
  missing: Record<string, { count: number; saidAt: number }>
  answered?: string[] // left out of the queue: an earlier shift labelled them
}
export interface ShiftOptions { root: string; state: string; shift: string; run: string }
export interface ShiftHooks extends GateRuntime { freeMb?: () => Promise<number>; retryMs?: number[]; giveUpMs?: number; diskPollMs?: number }
const minute = 60000
export const retryDelay = (tries: number, waits = [1, 2, 5, 10, 20].map(m => m * minute)) => waits[Math.min(tries, waits.length - 1)]!

async function start(root: string, configPath: string, now: number): Promise<SavedShift> {
  const config: ShiftConfig = JSON.parse(await readFile(configPath, 'utf8')), targets: Target[] = []
  if (!config.targets?.length || !(config.hours >= 0) || !(config.idlePollSeconds > 0) || !(config.minFreeMb >= 0)) throw new Error('the shift needs targets, hours, idlePollSeconds and minFreeMb')
  const { publish } = config
  if (publish && (!/^[\w.-]+\/[\w.-]+$/.test(publish.repository) || !/^[\w./-]+$/.test(publish.branch) || !(publish.everyMinutes > 0))) throw new Error('publish needs repository, branch and everyMinutes')
  for (const item of config.targets) {
    if (item.pulls !== 'open' && (!Array.isArray(item.pulls) || item.pulls.some(n => !Number.isSafeInteger(n) || n < 1))) throw new Error('pulls must be "open" or a list of numbers')
    const target: Target = JSON.parse(await readFile(path.resolve(root, item.target.endsWith('.json') ? item.target : `targets/${item.target}.json`), 'utf8'))
    if (!target.pullRequests?.command?.length || !target.pullRequests.git?.length || !target.commitAs?.name || !target.commitAs.email || !(target.gate && target.gate.pollSeconds > 0 && target.gate.waitMinutes >= 0)) throw new Error(`${item.target}: a shift needs pullRequests, commitAs and gate`)
    if (!/^[\w.-]+\/[\w.-]+$/.test(target.pullRequests.repository)) throw new Error(`${item.target}: pullRequests.repository must be OWNER/REPO`)
    if (!/^[\w+.-]+:/.test(target.repository) && !target.repository.includes('@')) target.repository = path.resolve(root, target.repository)
    targets.push(target)
  }
  return { startedAt: now, config, targets, queue: [], missing: {} }
}

export async function shift(options: ShiftOptions, hooks: ShiftHooks = {}) {
  if (!/^[\w.-]+$/.test(options.run) || ['.', '..'].includes(options.run)) throw new Error('invalid run name')
  const root = path.resolve(options.root), state = path.resolve(root, options.state), now = hooks.now ?? Date.now
  const configPath = path.resolve(root, options.shift.endsWith('.json') ? options.shift : `shifts/${options.shift}.json`)
  const file = path.join(state, 'shifts', createHash('sha256').update(`${configPath}:${options.run}`).digest('hex').slice(0, 24) + '.json')
  forgePrefix('') // a malformed prefix is said now, not in the middle of the night
  await mkdir(state, { recursive: true })
  const s = await readJSON<SavedShift>(file) ?? await start(root, configPath, now())
  const save = () => atomic(file, s)
  const pr = (e: { target: number; number: number }) => `${s.targets[e.target]!.pullRequests!.repository}#${e.number}`
  const current = () => s.active && s.queue.find(e => e.target === s.active!.target && e.number === s.active!.number)

  const recovery = new Recovery(state, await binaries(s.targets[0]!, root), s.active ? pr(s.active) : 'shift', options.run)
  const ctx: Context = { root, state, artifacts: path.join(root, 'runs', options.run, 'shift'), run: options.run, pr: s.active ? pr(s.active) : 'shift', target: s.targets[s.active?.target ?? 0]!,
    pinner: '', referee: '', mirror: '', exec: recovery.exec, event: () => {}, activity: (_key, fn) => fn() }
  const log = logger(ctx, () => new Date(now())); ctx.event = log.event; recovery.event = log.event
  const sleep = hooks.sleep ?? interruptibleSleep(recovery.controller.signal)
  const stopInt = () => recovery.abort('SIGINT'), stopTerm = () => recovery.abort('SIGTERM')
  process.on('SIGINT', stopInt); process.on('SIGTERM', stopTerm)
  const say = (text: string, word = 'done') => ctx.event('crew', text, undefined, { event: word, human: text })
  const expired = () => s.config.hours > 0 && now() - s.startedAt >= s.config.hours * 60 * minute
  const summary = () => {
    const n = (test: (e: Entry) => unknown) => s.queue.filter(test).length
    return `${n(e => e.verdict || e.parked)} of ${s.queue.length} reviewed, ${n(e => e.action === 'merged')} merged, ${n(e => e.verdict === 'changed')} changed behaviour`
  }
  const journal = s.config.publish && new Journal(ctx, recovery, s.config.publish, s.targets[0]!.commitAs!, now)
  const publish = async () => { if (journal?.due) await journal.publish(`Night shift: ${summary()}`) }

  const refresh = async () => {
    for (const [index, item] of s.config.targets.entries()) {
      ctx.target = s.targets[index]!
      const pulls = item.pulls === 'open' ? (await new Forge(ctx, recovery).open()).filter(p => p.base.ref === ctx.target.branch) : item.pulls.map(number => ({ number, labels: [] }))
      for (const { number, labels } of pulls) {
        // The queue is saved before any of its pull requests is opened, so a label on
        // one that is not in it comes from an earlier shift.
        if (s.queue.some(e => e.target === index && e.number === number)) continue
        const label = labels?.map(l => typeof l === 'string' ? l : l.name).find(name => name.startsWith('countersign: '))
        if (!label) { s.queue.push({ target: index, number }); continue }
        const key = pr({ target: index, number })
        if (s.answered?.includes(key)) continue
        s.answered = [...s.answered ?? [], key]; save()
        const before = ctx.pr
        ctx.pr = key; say(`${answeredEarlier}: ${label.slice('countersign: '.length)}`, 'skipped'); ctx.pr = before
      }
    }
    save()
  }
  // One line for a project that is not there: at first, when the number of waiting
  // pull requests changes, and once an hour.
  const sayMissing = (target: number, status: number) => {
    const project = s.targets[target]!.gate!.project, count = s.queue.filter(e => e.target === target && e.parked).length, said = s.missing[project]
    if (said && said.count === count && now() - said.saidAt < 60 * minute) return
    s.missing[project] = { count, saidAt: now() }; save()
    say(`SonarQube has ${status === 404 ? `no project ${project} yet` : `not opened project ${project} yet`} (${status}); ${count} kept pull request${count === 1 ? ' is' : 's are'} waiting for it`)
  }
  // Quietly asks SonarQube for every waiting pull request; the first with news is next.
  const lookAtParked = async (): Promise<Entry | undefined> => {
    for (const [index, target] of s.targets.entries()) {
      const waiting = s.queue.filter(e => e.target === index && e.parked && !(e.parked.lookAfter! > now()))
      if (!waiting.length) continue
      try {
        const analysed = await new Sonar(target.gate!, recovery.controller.signal, hooks.fetch).analysed()
        if (s.missing[target.gate!.project]) { delete s.missing[target.gate!.project]; save(); say(`SonarQube has project ${target.gate!.project} now`) }
        const next = waiting.find(e => { const seen = analysed.get(e.number); return seen !== undefined && (seen === e.parked!.commit || seen !== e.parked!.seen && !e.parked!.missing) })
        // An older analysis in a project that just appeared is not news.
        for (const e of waiting) if (e !== next && e.parked!.missing) { e.parked!.seen = analysed.get(e.number); delete e.parked!.missing }
        if (next) return next
      } catch (error) {
        recovery.controller.signal.throwIfAborted()
        if (missingProject(error)) sayMissing(index, error.status) // any other silence: look again next time
      }
    }
    return undefined
  }

  // First to the end of the queue. The second time it is set aside without a verdict:
  // looked at again when the queue has been empty for a while, or by a later start.
  const postpone = (e: Entry, reason: string) => {
    e.deferred = (e.deferred ?? 0) + 1
    delete e.tries; delete e.waitedMs; delete e.unclear; delete e.again; delete s.active
    s.queue.splice(s.queue.indexOf(e), 1); s.queue.push(e)
    if (e.deferred >= 2 || expired()) {
      e.aside = { at: now(), reason }
      atomic(outcomeFile(e), JSON.parse(relativeText(JSON.stringify({ action: 'not finished', verdict: null, reason }), ctx)))
    }
    save(); say(`${e.aside ? 'set aside without a verdict, to be tried again later' : 'put at the end of the queue'}: ${reason}`)
  }
  const outcomeFile = (e: Entry) => path.join(root, 'runs', options.run, pr(e).replaceAll('/', '-').replace('#', '-'), 'outcome.json')
  const visited = new Set<Entry>() // by this process; their resume lines are not repeated
  // One visit to one pull request: it ends finished, parked, or still in hand after a wait.
  const visit = async (e: Entry) => {
    const outcome = outcomeFile(e)
    const runtime: GateRuntime = { now, sleep, fetch: hooks.fetch, openedAt: now(), spentMs: e.spentMs ?? 0, bestEffort: !!e.failureReason }
    const quiet = visited.has(e) || !!e.parked
    let answered = false
    visited.add(e)
    e.visit = { from: runtime.openedAt!, seen: runtime.openedAt! }; save()
    try {
      const result = await review({ root, state, run: options.run, target: s.config.targets[e.target]!.target, pr: pr(e) },
        { recovery, target: s.targets[e.target], namespace: `${configPath}:${options.run}`, shared: true, gatekeeper: true, failureReason: e.failureReason, runtime, quiet, answered: () => { answered = true }, progress: () => { e.visit!.seen = now(); save() } })
      e.verdict = result.verdict; e.action = (await readJSON<{ action: string }>(outcome))?.action
      delete e.parked; delete e.visit; delete s.active; save()
    } catch (error) {
      recovery.controller.signal.throwIfAborted()
      recovery.event = log.event
      e.spentMs = (e.spentMs ?? 0) + now() - runtime.openedAt!; delete e.visit
      const reason = plainReason(error)
      if (answered) { delete e.unclear; delete e.tries; delete e.waitedMs } // it worked in between
      if (runtime.parked) {
        const first = !e.parked
        // The listing named our commit, yet the result was not readable: not at once again.
        e.parked = { ...runtime.parked, ...(first ? {} : { lookAfter: now() + s.config.idlePollSeconds * 1000 }) }
        delete e.tries; delete e.waitedMs; delete s.active; save()
        if (e.parked.missing) sayMissing(e.target, e.parked.missing)
        else if (first) say(`${e.parked.reason}; it stays waiting, and the crew goes on with the next pull request`)
      } else if (e.failureReason) {
        // Even the last word failed. It is recorded here, and the night goes on.
        say(`could not finish: ${reason}`)
        atomic(outcome, JSON.parse(relativeText(JSON.stringify({ action: 'recorded only', verdict: 'cannot tell', reason: `${e.failureReason}; ${reason}` }), ctx)))
        e.verdict = 'cannot tell'; e.action = 'recorded only'; delete e.parked; delete s.active; save()
      } else if (unavailable(error)) {
        // Nothing was learned about the pull request: no attempt is used, no verdict saved.
        if (unclear(error)) e.unclear = (e.unclear ?? 0) + 1; else delete e.unclear
        e.waitedMs = (e.waitedMs ?? 0) + now() - runtime.openedAt!
        if (e.unclear! >= 3 || e.waitedMs >= (hooks.giveUpMs ?? 180 * minute) || expired() && (e.tries ?? 0) >= 3) return postpone(e, reason)
        const wait = retryDelay(e.tries ?? 0, hooks.retryMs)
        e.tries = (e.tries ?? 0) + 1; e.waitedMs += wait; save()
        say(`waiting ${duration(wait)}: ${reason}`, 'retry')
        await sleep(wait)
      } else {
        e.errors = (e.errors ?? 0) + 1
        if (e.errors >= 2) e.failureReason = 'the crew failed on this one'
        save(); say(`an error in the crew${e.errors < 2 ? ', trying once more' : ' again; going on without it'}: ${reason}`, 'retry')
      }
    } finally { recovery.event = log.event }
  }

  try {
    const waiting = () => s.queue.filter(e => e.parked)
    if (s.closed && !waiting().length && !s.queue.some(e => e.aside)) { say('this shift is finished', 'skipped'); return }
    delete s.closed
    for (const e of s.queue) if (e.visit) { e.spentMs = (e.spentMs ?? 0) + e.visit.seen - e.visit.from; delete e.visit }
    for (const e of s.queue) if (e.aside) { delete e.aside; delete e.deferred; e.again = true }
    save()
    await recovery.recover(journal ? [journal.folder] : [])
    const finished = s.queue.filter(e => e.verdict)
    ctx.pr = 'shift'
    if (finished.length) say(`already finished: ${finished.map(e => pr(e).split('/')[1]).join(', ')}`, 'skipped')
    let listed = s.queue.length > 0, listTries = 0, low = false
    await publish()
    for (;;) {
      recovery.controller.signal.throwIfAborted()
      let e = current()
      if (!e) {
        ctx.pr = 'shift'; recovery.select('shift', options.run, 'waiting')
        await publish()
        e = await lookAtParked()
        const again = s.queue.find(x => x.again && !x.verdict && !x.parked)
        if (!e && expired() && !again) break
        if (!e) {
          const free = hooks.freeMb ? await hooks.freeMb() : await statfs(state).then(f => f.bavail * f.bsize / 1048576)
          if (free < s.config.minFreeMb) {
            if (!low) say(`only ${Math.floor(free)} MB of disk free, less than ${s.config.minFreeMb}; no new pull request until there is more`, 'retry')
            low = true; await sleep(hooks.diskPollMs ?? 5 * minute); continue
          }
          if (low) say(`${Math.floor(free)} MB of disk free again`); low = false
          const next = () => s.queue.find(x => !x.verdict && !x.parked && !x.aside)
          e = expired() ? again : listed ? next() : undefined
          if (!e) {
            try { await refresh(); listed = true; listTries = 0 }
            catch (error) {
              recovery.controller.signal.throwIfAborted()
              if (!unavailable(error)) throw error
              const wait = retryDelay(listTries++, hooks.retryMs)
              say(`waiting ${duration(wait)} to read the list of pull requests: ${plainReason(error)}`, 'retry'); await sleep(wait); continue
            }
            e = next()
          }
          if (!e) {
            if (s.config.hours === 0) break
            e = s.queue.find(x => x.aside && now() - x.aside.at >= 30 * minute)
            if (e) delete e.aside
          }
          if (!e) {
            if (s.idleSince === undefined || now() - s.idleSince >= 30 * minute) { s.idleSince = now(); save(); say('the queue is empty; waiting for new pull requests') }
            await sleep(s.config.idlePollSeconds * 1000); continue
          }
        }
        delete s.idleSince; s.active = { target: e.target, number: e.number }; save()
      }
      ctx.pr = pr(e); ctx.target = s.targets[e.target]!; recovery.select(ctx.pr, options.run)
      await visit(e)
    }
    for (const e of s.queue) {
      ctx.pr = pr(e)
      say(e.verdict ? `${e.verdict}${e.action ? `, ${e.action}` : ''}` : e.parked ? 'kept, waiting for SonarQube' : e.aside ? `no verdict yet, a later start tries again: ${e.aside.reason}` : e.deferred ? 'no verdict yet, a later start tries again' : 'not reached')
    }
    ctx.pr = 'shift'; say(`end of the shift: ${summary()}`)
    // Before the last publish, so that the branch gets it.
    try { await writeReport(options) }
    catch (error) { say(`cannot write the morning report: ${plainReason(error)}`) }
    s.closed = true; save()
    await journal?.publish(`Night shift: ${summary()}`)
  } finally { process.off('SIGINT', stopInt); process.off('SIGTERM', stopTerm); await recovery.close() }
}
