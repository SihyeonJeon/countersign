// What the plug test checks, as functions over records. Each one says what it saw.
// A record that shows nothing to check fails: an empty log proves nothing.

export interface Expected { pull: number; verdict: string; action: string; calls: string[]; pushes: number; comments: number; merged: boolean }
export interface CrewEvent { time: string; pr: string; role: string; step: string; attempt: number; repair?: number; event: string; message: string; data: Record<string, any> }
export interface TirionCall { time: string; pullRequest: number | null; session: string; call: string; continued: boolean; pid: number; finished: string | null; status: string }
export interface Effect { time: string; action: string; pull: number; text: string }
export interface Kill {
  pull: number; step: string; pid: number; words: string
  landed: boolean; seen: string    // whether the crew was where it was meant to be, and how that is known
  left: { pid: number; program: string }[] // what the crew left running
}
export interface Records {
  expected: Expected[]
  kills: Kill[]
  events: CrewEvent[]; log: string                                   // the crew's
  outcomes: Record<number, { verdict: string; action: string; gate: { status: string; commit: string } | null } | undefined>
  calls: TirionCall[]                                                // Tirion's
  effects: Effect[]                                                  // GitHub's
  onGitHub: { pull: number; comments: number; labels: string[]; pushed: string[] }[] // pushed: our commits on the branch
  merges: { commit: string; base: string; head: string }[]           // main, oldest first
  gates: { pull: number; commit: string; status: string }[]          // SonarQube's
  second: { while: number; stillAlive: boolean; code: number | null; output: string } | null
  running: { pid: number; command: string }[]                        // at the end
}
export interface Result { ok: boolean; seen: string }
export interface Check { name: string; title: string; run: (r: Records) => Result }

export const killsWanted = ['pinner 1', 'publish 1', 'comment 2', 'merge 3']
const short = (sha: string) => sha.slice(0, 7)
const clock = (time: string) => time.slice(11, 19)
const count = (n: number, thing: string) => `${n} ${thing}${n === 1 ? '' : 's'}`
const result = (wrong: string[], seen: string): Result => wrong.length ? { ok: false, seen: wrong.join('; ') } : { ok: true, seen }
const pullOf = (e: CrewEvent) => Number(e.pr.split('#')[1])
const crashOf = (r: Records, kill: Kill) => r.events.findIndex(e => e.role === 'crew' && e.event === 'crash' && e.data.pid === kill.pid)

function verdicts(r: Records): Result {
  const wrong: string[] = [], seen: string[] = []
  for (const e of r.expected) {
    const o = r.outcomes[e.pull], label = r.onGitHub.find(p => p.pull === e.pull)?.labels.join(', ')
    seen.push(`${e.pull} ${o?.verdict}, ${o?.action}`)
    if (o?.verdict !== e.verdict || o.action !== e.action) wrong.push(`${e.pull} is "${o?.verdict}, ${o?.action}" instead of "${e.verdict}, ${e.action}"`)
    if (label !== `countersign: ${e.verdict}`) wrong.push(`${e.pull} has the label "${label ?? ''}" on GitHub`)
  }
  if (!r.expected.length) wrong.push('no pull request was expected')
  return result(wrong, seen.join(' · '))
}

// A step is named by its pull request, name, attempt and repair round, as in the crew's journal.
// One that a kill cut off starts once more, and the crew marks that start as continued.
function repeatedSteps(r: Records): Result {
  const finished = new Set<string>(), begun = new Set<string>(), continued = new Set<string>(), wrong: string[] = []
  for (const e of r.events) {
    const key = `${e.step} of ${pullOf(e)}, attempt ${e.attempt}${e.repair ? `, after repair ${e.repair}` : ''}`
    if (e.event === 'start') {
      if (finished.has(key)) wrong.push(`${key} was started again after it was done`)
      if (e.data.continued === true) {
        if (!begun.has(key)) wrong.push(`${key} was continued without ever having been started`)
        continued.add(key)
      } else if (e.message === `${e.step} started`) {
        if (begun.has(key)) wrong.push(`${key} was started twice, and the second time not as a continued one`)
        begun.add(key)
      }
    } else if (e.message.startsWith(`${e.step} done`) || e.message === `${e.step} already done`) finished.add(key)
  }
  for (const { pull } of r.expected) if (![...finished].some(key => key.startsWith(`outcome of ${pull},`))) wrong.push(`the last step of ${pull} was never done`)
  for (const { step, pull } of r.kills) if (![...continued].some(key => key.startsWith(`${step} of ${pull},`))) wrong.push(`${step} of ${pull} was cut off by a kill, and no start of it is marked as continued`)
  if (!finished.size) wrong.push('no step was finished, so nothing was tested')
  return result([...new Set(wrong)], `${count(finished.size, 'step')} finished, none started again afterwards; ${continued.size} cut off and marked as continued: ${[...continued].map(key => key.split(',')[0]).join(', ')}`)
}

function tirionCalls(r: Records): Result {
  const wrong: string[] = [], began = r.calls.filter(c => c.status === 'started'), good = r.calls.filter(c => c.status === 'success')
  const kill = r.kills.find(k => k.step === 'pinner')
  for (const { pull, calls } of r.expected) {
    for (const call of calls) {
      const n = good.filter(c => c.pullRequest === pull && c.call === call).length
      if (n !== 1) wrong.push(`${call} for ${pull} finished ${n} times`)
    }
  }
  const expected = r.expected.reduce((n, e) => n + e.calls.length, 0)
  if (good.length !== expected) wrong.push(`${good.length} calls finished, ${expected} were needed`)
  const cut = began.filter(c => !r.calls.some(d => d.finished && d.pid === c.pid && d.call === c.call && d.session === c.session))
  if (cut.length !== 1 || cut[0]!.pullRequest !== kill?.pull) wrong.push(`${count(cut.length, 'call')} cut off, where the kill cut off one`)
  if (began.length !== good.length + 1) wrong.push(`${began.length} calls were started for ${good.length} finished ones`)
  const first = cut[0], next = first && began.find(c => c.pid !== first.pid && c.session === first.session && c.call === first.call && c.time > first.time)
  if (!next?.continued) wrong.push("the interrupted call wasn't continued in its session")
  const left = r.events.find(e => e.step === 'pinner' && pullOf(e) === kill?.pull && e.data.continued === true)?.data.left
  if (!left?.session) wrong.push("the crew doesn't say that it found the session of the interrupted call")
  return result(wrong, `${count(good.length, 'call')}, each finished once; ${first?.call} for ${first?.pullRequest} was cut off in process ${first?.pid} and continued in the same session by ${next?.pid}`)
}

function effects(r: Records): Result {
  const wrong: string[] = [], total = { push: 0, comment: 0, label: 0, merge: 0 }
  for (const e of r.expected) {
    const of = (action: string) => r.effects.filter(x => x.pull === e.pull && x.action === action)
    const now = r.onGitHub.find(p => p.pull === e.pull), merges = r.merges.filter(m => now?.pushed.includes(m.head))
    // What GitHub's record says, what is there, and what there should be.
    for (const [action, there, wanted] of [['push', now?.pushed.length, e.pushes], ['comment', now?.comments, e.comments], ['label', now?.labels.length, 1], ['merge', merges.length, Number(e.merged)]] as const) {
      const recorded = of(action).length
      total[action] += recorded
      if (recorded !== wanted || there !== wanted) wrong.push(`${e.pull}: ${recorded} × ${action} in GitHub's record and ${there} there, instead of ${wanted}`)
    }
    for (const p of of('push')) if (!now?.pushed.includes(p.text)) wrong.push(`${e.pull}: the push of ${short(p.text)} isn't on its branch`)
    for (const m of of('merge')) if (!merges.some(x => x.commit === m.text)) wrong.push(`${e.pull}: the merge ${short(m.text)} isn't on main`)
  }
  const known = Object.values(total).reduce((a, b) => a + b, 0)
  if (!known) wrong.push("GitHub's record is empty, so nothing was tested")
  if (r.effects.length !== known) wrong.push(`${r.effects.length - known} other entries in GitHub's record`)
  if (r.merges.length !== total.merge) wrong.push(`${r.merges.length} merges on main, ${total.merge} in GitHub's record`)
  return result(wrong, `${total.push} pushes, ${count(total.comment, 'comment')}, ${count(total.label, 'label')}, ${count(total.merge, 'merge')} in GitHub's record; the branches, comments and main hold exactly these`)
}

function leftovers(r: Records): Result {
  const wrong: string[] = [], kill = r.kills.find(k => k.step === 'pinner')
  const cut = r.calls.find(c => c.status === 'started' && kill?.left.some(p => p.pid === c.pid))
  const next = cut && r.calls.find(c => c.status === 'started' && c.pid !== cut.pid && c.time > cut.time)
  const ended = cut && r.events.find(e => e.role === 'recovery' && e.data.processes?.some((p: { pid: number }) => p.pid === cut.pid))
  if (!cut) wrong.push('the kill left no Tirion running, so nothing was tested')
  else if (!ended) wrong.push(`nothing says that the leftover Tirion ${cut.pid} was ended`)
  else if (!next || ended.time > next.time) wrong.push(`the leftover Tirion ${cut.pid} wasn't ended before the next one started`)
  if (r.running.length) wrong.push(`still running: ${r.running.map(p => `${p.pid} ${p.command.slice(0, 100)}`).join(', ')}`)
  return result(wrong, `the leftover Tirion ${cut?.pid} was ended at ${clock(ended?.time ?? '')}, the next one started at ${clock(next?.time ?? '')}; nothing is running now`)
}

function killsInLog(r: Records): Result {
  const wrong: string[] = [], seen: string[] = []
  // The log has one line per stop and one for where the crew went on, in the order of the kills.
  const stops = r.log.split('\n').filter(line => line.includes(' crash ')), went = r.log.split('\n').filter(line => line.includes(' resume '))
  for (const wanted of killsWanted) if (r.kills.filter(k => `${k.step} ${k.pull}` === wanted).length !== 1) wrong.push(`no kill in ${wanted.replace(' ', ' of ')}`)
  for (const [i, kill] of r.kills.entries()) {
    const at = crashOf(r, kill), crash = r.events[at], name = `kill ${i + 1} (${kill.pid})`
    if (!kill.landed) { wrong.push(`${name} didn't land where it was meant to: ${kill.seen}`); continue }
    if (!crash) { wrong.push(`${name} isn't in the log`); continue }
    if (pullOf(crash) !== kill.pull || !crash.message.includes(`during ${kill.step},`)) wrong.push(`${name} was meant for ${kill.step} of ${kill.pull}, but the log says "${crash.message}" of ${pullOf(crash)}`)
    const resume = r.events.slice(at + 1).find(e => e.event === 'crash' && e.role === 'crew' || e.event === 'resume')
    if (resume?.event !== 'resume' || resume.pr !== crash.pr || !stops[i] || !went[i]) { wrong.push(`the log doesn't say where the crew went on after ${name}`); continue }
    seen.push(`${kill.pid} ${stops[i].split('without warning ')[1]}, went on ${went[i].split(' resume ')[1]!.trim()}`)
  }
  if (stops.length !== r.kills.length) wrong.push(`${count(stops.length, 'stop')} in the log, ${count(r.kills.length, 'kill')} by this test`)
  return result(wrong, seen.join(' · '))
}

function gates(r: Records): Result {
  const wrong: string[] = [], seen: string[] = []
  for (const merge of r.merges) {
    const effect = r.effects.find(e => e.action === 'merge' && e.text === merge.commit)
    const name = `${short(merge.commit)}${effect ? ` (${effect.pull})` : ''}`
    if (!effect) { wrong.push(`${name} isn't in GitHub's record`); continue }
    const said = r.gates.find(g => g.pull === effect.pull)
    if (said?.commit !== merge.head || said.status !== 'OK') wrong.push(`${name} merged ${short(merge.head)}, for which SonarQube says ${said?.commit === merge.head ? said.status : 'nothing'}`)
    if (!r.events.some(e => pullOf(e) === effect.pull && e.data.gate === 'OK' && e.data.commit === merge.head && e.message.startsWith('gate OK') && e.time <= effect.time)) wrong.push(`the crew merged ${name} without having read an OK for ${short(merge.head)}`)
    seen.push(`${effect.pull}: gate OK on ${short(merge.head)}, merged ${short(merge.head)}`)
  }
  if (!r.merges.length) wrong.push('nothing was merged, so nothing was tested')
  return result(wrong, seen.join(' · '))
}

function secondCrew(r: Records): Result {
  const s = r.second
  if (!s) return { ok: false, seen: 'no second crew was started' }
  const said = s.output.split('\n').find(line => line.startsWith('crew ')) ?? s.output.trim().slice(0, 200)
  const wrong = [...(s.code === 1 && said.startsWith(`crew ${s.while} is running`) ? [] : [`the second crew ended with ${s.code} and said "${said}"`]), ...(s.stillAlive ? [] : ['the first crew was gone by then'])]
  return result(wrong, `exit code ${s.code}, "${said}"`)
}

export const checks: Check[] = [
  { name: 'verdicts', title: 'every pull request has the expected verdict and outcome', run: verdicts },
  { name: 'steps', title: 'no finished step was started again', run: repeatedSteps },
  { name: 'calls', title: 'each Tirion call was made once, the interrupted one was continued', run: tirionCalls },
  { name: 'effects', title: 'each push, comment, label and merge is on GitHub once', run: effects },
  { name: 'leftovers', title: 'the leftover Tirion was ended first, and nothing is left running', run: leftovers },
  { name: 'kills', title: 'all four kills are in the log, with where it went on', run: killsInLog },
  { name: 'gates', title: 'nothing was merged without a gate that was OK on that very commit', run: gates },
  { name: 'second', title: 'a second crew on the same state was refused', run: secondCrew }
]
