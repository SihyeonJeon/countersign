// The checks of `npm run plug-test`: each has to fail on a record with one thing wrong.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checks } from '../plug-test/checks.ts'
import type { CrewEvent, Records, TirionCall } from '../plug-test/checks.ts'

const sha = (c: string) => c.repeat(40), at = (second: number) => `2026-12-23T06:${String(Math.floor(second / 60)).padStart(2, '0')}:${String(second % 60).padStart(2, '0')}.000Z`
const names = checks.map(c => c.name)

// A small shift: 1 is killed at the Pinner and the push, 2 at the comment, 3 at the merge.
function good(): Records {
  const events: CrewEvent[] = [], log: string[] = [], calls: TirionCall[] = []
  let now = 0
  const add = (pull: number, role: string, step: string, event: string, message: string, data = {}) => {
    events.push({ time: at(++now), pr: `practice/parcel#${pull}`, role, step, attempt: step === 'pinner' ? 1 : 0, event, message, data })
    if (['crash', 'resume'].includes(event)) log.push(`06:00:00Z  parcel#${pull}   crew        ${event.padEnd(9)}${event === 'crash' ? `the crew stopped without warning during ${step}` : message}`)
  }
  const start = (pull: number, step: string) => add(pull, 'x', step, 'start', `${step} started`)
  const goesOn = (pull: number, step: string, more = {}) => add(pull, 'x', step, 'start', `${step} continued`, { continued: true, ...more })
  const done = (pull: number, step: string) => add(pull, 'x', step, 'done', `${step} done`)
  const killed = (pull: number, step: string, pid: number) => { add(pull, 'crew', step, 'crash', `prior crew disappeared during ${step}, attempt 0`, { pid }) }
  const resumed = (pull: number, step: string) => add(pull, 'crew', step, 'resume', `from the checkpoint before ${step}`)
  const call = (pull: number, name: string, pid: number, status: string, continued = false) => calls.push({ time: at(++now), pullRequest: pull, session: `s-${pull}`, call: name, continued, pid, finished: status === 'started' ? null : at(now), status })
  start(1, 'pinner'); call(1, 'pinner-1-0', 50, 'started')
  killed(1, 'pinner', 101); add(1, 'recovery', 'crew', 'done', 'ended 2 owned processes', { processes: [{ pid: 50, program: 'node' }] }); resumed(1, 'pinner')
  goesOn(1, 'pinner', { left: { session: true, present: ['public'], absent: ['direct'] } }); call(1, 'pinner-1-0', 51, 'started', true); call(1, 'pinner-1-0', 51, 'success', true); done(1, 'pinner')
  start(1, 'publish'); killed(1, 'publish', 102); resumed(1, 'publish'); goesOn(1, 'publish'); done(1, 'publish')
  add(1, 'Gatekeeper', 'gate', 'done', 'gate OK on aaaaaaa, 0 new issues', { gate: 'OK', commit: sha('a') })
  start(1, 'outcome'); done(1, 'outcome')
  const merge1 = at(++now)
  start(2, 'comment'); killed(2, 'comment', 103); resumed(2, 'comment'); goesOn(2, 'comment'); done(2, 'comment'); done(2, 'outcome')
  add(3, 'Gatekeeper', 'gate', 'done', 'gate OK on bbbbbbb, 0 new issues', { gate: 'OK', commit: sha('b') })
  start(3, 'merge'); const merge3 = at(++now); killed(3, 'merge', 104); resumed(3, 'merge'); goesOn(3, 'merge'); done(3, 'merge'); done(3, 'outcome')
  const gate = (c: string) => ({ status: 'OK', commit: sha(c) }), kill = (pull: number, step: string, pid: number, left: number) => ({ pull, step, pid, words: step, landed: true, seen: 'seen', left: [{ pid: left, program: 'node' }] })
  return {
    expected: [
      { pull: 1, verdict: 'kept', action: 'merged', calls: ['pinner-1-0'], pushes: 1, comments: 0, merged: true },
      { pull: 2, verdict: 'changed', action: 'commented', calls: [], pushes: 0, comments: 1, merged: false },
      { pull: 3, verdict: 'kept', action: 'merged', calls: [], pushes: 1, comments: 0, merged: true }],
    kills: [kill(1, 'pinner', 101, 50), kill(1, 'publish', 102, 60), kill(2, 'comment', 103, 61), kill(3, 'merge', 104, 62)],
    events, log: log.join('\n') + '\n', calls,
    outcomes: { 1: { verdict: 'kept', action: 'merged', gate: gate('a') }, 2: { verdict: 'changed', action: 'commented', gate: null }, 3: { verdict: 'kept', action: 'merged', gate: gate('b') } },
    effects: [{ time: at(1), action: 'push', pull: 1, text: sha('a') }, { time: merge1, action: 'merge', pull: 1, text: sha('c') }, { time: at(2), action: 'comment', pull: 2, text: 'changed' }, { time: at(3), action: 'push', pull: 3, text: sha('b') }, { time: merge3, action: 'merge', pull: 3, text: sha('d') },
      { time: at(4), action: 'label', pull: 1, text: 'countersign: kept' }, { time: at(4), action: 'label', pull: 2, text: 'countersign: changed' }, { time: at(4), action: 'label', pull: 3, text: 'countersign: kept' }],
    onGitHub: [{ pull: 1, comments: 0, labels: ['countersign: kept'], pushed: [sha('a')] }, { pull: 2, comments: 1, labels: ['countersign: changed'], pushed: [] }, { pull: 3, comments: 0, labels: ['countersign: kept'], pushed: [sha('b')] }],
    merges: [{ commit: sha('c'), base: sha('0'), head: sha('a') }, { commit: sha('d'), base: sha('c'), head: sha('b') }],
    gates: [{ pull: 1, commit: sha('a'), status: 'OK' }, { pull: 3, commit: sha('b'), status: 'OK' }],
    second: { while: 103, stillAlive: true, code: 1, output: 'crew 103 is running practice/parcel#1 (run plug-test, step gate)\n' },
    running: []
  }
}
const failing = (r: Records) => checks.filter(c => !c.run(r).ok).map(c => c.name)

test('a good record passes every check, and each check says what it saw', () => {
  for (const check of checks) { const { ok, seen } = check.run(good()); assert.ok(ok, `${check.name}: ${seen}`); assert.ok(seen.length > 10) }
})

const wrong: [what: string, check: string, spoil: (r: Records) => void][] = [
  ['another verdict', 'verdicts', r => { r.outcomes[2]!.verdict = 'kept' }],
  ['another outcome', 'verdicts', r => { r.outcomes[1]!.action = 'not merged' }],
  ['a missing outcome', 'verdicts', r => { delete r.outcomes[3] }],
  ['a repeated step', 'steps', r => { r.events.push({ ...r.events.find(e => e.message === 'publish started')!, time: at(900) }) }],
  ['a finished step that calls itself continued', 'steps', r => { r.events.push({ ...r.events.find(e => e.message === 'publish continued')!, time: at(900) }) }],
  ['a cut-off step that starts as if it were new', 'steps', r => { const e = r.events.find(e => e.message === 'merge continued')!; e.message = 'merge started'; e.data = {} }],
  ['a cut-off step that nobody went on with', 'steps', r => { r.events = r.events.filter(e => e.message !== 'comment continued') }],
  ['a continued step that never began', 'steps', r => { r.events = r.events.filter(e => e.message !== 'comment started') }],
  ['a pull request that never ended', 'steps', r => { r.events = r.events.filter(e => !(e.step === 'outcome' && e.pr.endsWith('#3'))) }],
  ['a finished Tirion call made again', 'calls', r => { r.calls.push({ ...r.calls.at(-1)!, pid: 52, status: 'started', finished: null }, { ...r.calls.at(-1)!, pid: 52 }) }],
  ['an interrupted call that began from nothing', 'calls', r => { for (const c of r.calls) c.continued = false }],
  ['an interrupted call whose session was gone', 'calls', r => { r.events.find(e => e.message === 'pinner continued')!.data.left.session = false }],
  ['a second push in the record', 'effects', r => { r.effects.push({ ...r.effects[0]! }) }],
  ['a second push on the branch', 'effects', r => { r.onGitHub[0]!.pushed.push(sha('9')) }],
  ['a second comment', 'effects', r => { r.onGitHub[1]!.comments = 2 }],
  ['a second label', 'effects', r => { r.effects.push({ ...r.effects.at(-1)! }) }],
  ['a second merge in the record', 'effects', r => { r.effects.push({ ...r.effects[1]! }) }],
  ['a leftover process', 'leftovers', r => { r.running.push({ pid: 50, command: 'node tirion.mjs' }) }],
  ['a leftover Tirion ended too late', 'leftovers', r => { r.events.find(e => e.role === 'recovery')!.time = at(900) }],
  ['a kill that left no Tirion', 'leftovers', r => { r.kills[0]!.left = [] }],
  ['a missing kill', 'kills', r => { r.kills.pop() }],
  ['a kill that did not land', 'kills', r => { r.kills[2]!.landed = false }],
  ['a kill that is not in the log', 'kills', r => { r.events = r.events.filter(e => e.data.pid !== 104) }],
  ['a log without where it went on', 'kills', r => { r.log = r.log.split('\n').filter(line => !line.includes(' resume ')).join('\n') }],
  ['a merge without a gate', 'gates', r => { r.gates.pop() }],
  ['a merge after a refused gate', 'gates', r => { r.gates[0]!.status = 'ERROR' }],
  ['a gate that was OK on another commit', 'gates', r => { r.gates[0]!.commit = sha('8') }],
  ['a gate the crew never read', 'gates', r => { r.events = r.events.filter(e => e.data.commit !== sha('b')) }],
  ['no merge at all', 'gates', r => { r.merges = [] }],
  ['a second crew that worked', 'second', r => { r.second!.code = 0; r.second!.output = '' }],
  ['no second crew', 'second', r => { r.second = null }]
]
for (const [what, check, spoil] of wrong) test(`${check} fails on ${what}`, () => {
  const record = good(); spoil(record)
  assert.ok(failing(record).includes(check), `only ${failing(record).join(', ') || 'nothing'} failed`)
})
test('every check has a record it fails on, and an empty record passes none', () => {
  assert.deepEqual([...new Set(wrong.map(([, check]) => check))].sort(), [...names].sort())
  assert.deepEqual(failing({ expected: [], kills: [], events: [], log: '', outcomes: {}, calls: [], effects: [], onGitHub: [], merges: [], gates: [], second: null, running: [] }).sort(), [...names].sort())
})
