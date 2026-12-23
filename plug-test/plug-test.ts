// npm run plug-test: a shift over five practice pull requests whose plug is pulled four
// times, each time at a moment this script can prove. Then it checks the records.
import type { ChildProcess } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { checks, killsWanted } from './checks.ts'
import type { Expected, Kill, Records } from './checks.ts'
import { allProcesses, Desk, readJSON, shown, Tail } from './desk.ts'
import { crewEvents, effects, jsonLines, readRecords, text } from './records.ts'
import { family, pause, sameProcess } from '../src/processes.ts'
import type { ProcessIdentity } from '../src/processes.ts'
import type { TirionCall } from './checks.ts'

const began = Date.now(), desk = new Desk('run'), tail = new Tail(desk.log)
const review = ['claim-0-0', 'pinner-1-0']
const expected: Expected[] = [
  { pull: 1, verdict: 'kept', action: 'merged', calls: [...review, 'pinner-101-0'], pushes: 2, comments: 0, merged: true }, // SonarQube has the first tests rewritten
  { pull: 2, verdict: 'changed', action: 'commented', calls: review, pushes: 0, comments: 1, merged: false },
  { pull: 3, verdict: 'kept', action: 'merged', calls: review, pushes: 1, comments: 0, merged: true },
  { pull: 4, verdict: 'out of scope', action: 'labelled only', calls: [], pushes: 0, comments: 0, merged: false },
  { pull: 7, verdict: 'kept', action: 'not merged', calls: review, pushes: 1, comments: 1, merged: false } // conflicts with 3
]
// Each answer the plug is pulled in is held back this long, which costs no time: the
// next crew ends whoever still waits for it.
const holdSeconds = 60
const settings = { tirionSeconds: 0.2, gateSeconds: 1, answerSeconds: 0.2 }
const held = { 'tests 1': holdSeconds, 'push 1': holdSeconds, 'comment 2': holdSeconds, 'merge 3': holdSeconds }

interface Moment { step: string; pull: number; words: string; holds: keyof typeof held; leaves: string[]; proof: () => string | undefined }
const exists = (file: string) => existsSync(file)
function halfWritten(): string | undefined {
  const call = jsonLines<TirionCall>(desk.file('tirion-calls.log')).at(-1)
  if (call?.status !== 'started' || call.pullRequest !== 1 || call.call !== 'pinner-1-0') return undefined
  const targets = desk.file('state', 'targets'), test = (kind: string) => readdirSync(targets).some(name => exists(path.join(targets, name, 'pinner', 'test', 'countersign', `pr-1-${kind}.test.mjs`)))
  return test('public') && !test('direct') ? 'pr-1-public.test.mjs was written, pr-1-direct.test.mjs was not' : undefined
}
// GitHub has recorded it, and the crew's own record of the call has a start and no end.
function unheard(action: string, pull: number): string | undefined {
  const effect = effects(desk).find(e => e.action === action && e.pull === pull)
  if (!effect) return undefined
  const call = crewEvents(desk).findLast(e => e.role === 'command' && e.data.kind === 'forge')
  return call?.event === 'start' && call.pr.endsWith(`#${pull}`) && call.time <= effect.time ? `GitHub recorded the ${action} at ${effect.time.slice(11, 23)}, and the crew's call was still open` : undefined
}
const moments: Moment[] = [
  { step: 'pinner', pull: 1, words: 'while Tirion was writing the tests for 1', holds: 'tests 1', leaves: ['tirion.mjs'], proof: halfWritten },
  { step: 'publish', pull: 1, words: 'after the push for 1 reached GitHub, before the crew heard back', holds: 'push 1', leaves: ['git push', 'pushed.mjs'], proof: () => unheard('push', 1) },
  { step: 'comment', pull: 2, words: 'after the comment on 2 was posted, before the crew heard back', holds: 'comment 2', leaves: ['gh.mjs'], proof: () => unheard('comment', 2) },
  { step: 'merge', pull: 3, words: 'after 3 was merged, before the crew heard back', holds: 'merge 3', leaves: ['gh.mjs'], proof: () => unheard('merge', 3) }
]
if (moments.map(m => `${m.step} ${m.pull}`).join() !== killsWanted.join()) throw new Error('the plug test and its checks disagree about the kills')

const mark = (words: string) => { tail.print(); console.log(`\n── ${words} ──\n`) }
const gone = (child: ChildProcess) => child.exitCode !== null || child.signalCode !== null
// Gives up when the crew's log stands still, not when a slow machine takes its time.
async function until(what: string, there: () => unknown, crew: ChildProcess, seconds = 90) {
  for (let end = Date.now() + seconds * 1000; !there();) {
    if (gone(crew)) throw new Error(`the crew ended by itself (${crew.signalCode ?? crew.exitCode}) before this moment: ${what}\n${text(desk.errors).trim()}`)
    if (Date.now() > end) throw new Error(`this moment didn't come, and the crew's log stood still for ${seconds} seconds: ${what}`)
    await pause(20)
    if (tail.print()) end = Date.now() + seconds * 1000
  }
}
const program = (p: ProcessIdentity) => p.command.replace(process.execPath, 'node').split(' ').slice(0, 2).map(word => path.basename(word)).join(' ')

async function pullThePlug(moment: Moment, crew: ChildProcess): Promise<Kill> {
  await until(moment.words, moment.proof, crew)
  const all = allProcesses(), children = family(all, all.filter(p => p.pid === crew.pid)).filter(p => p.pid !== crew.pid && path.basename(p.command.split(' ')[0]!) !== 'ps')
  crew.kill('SIGKILL') // the crew alone; what it started goes on
  while (!gone(crew)) await pause(5)
  // Looked at again now that it is dead: it can't have heard anything since.
  const seen = moment.proof(), now = allProcesses(), left = children.filter(p => now.some(q => sameProcess(p, q)))
  const waiting = left.some(p => moment.leaves.some(name => p.command.includes(name)))
  const landed = crew.signalCode === 'SIGKILL' && !!seen && waiting
  mark(`pulled the plug (kill -9 ${crew.pid}) ${moment.words}`)
  console.log(`   ${seen ?? 'but that moment had passed'}. Left running: ${left.map(p => `${program(p)} (${p.pid})`).join(', ') || 'nothing'}.`)
  delete (held as Partial<typeof held>)[moment.holds]
  desk.settings({ ...settings, held })
  return { pull: moment.pull, step: moment.step, pid: crew.pid!, words: moment.words, landed, seen: seen && waiting ? seen : seen ? 'nobody was waiting for the answer any more' : 'the moment had passed', left: left.map(p => ({ pid: p.pid, program: program(p) })) }
}

async function startSecond(crew: ChildProcess): Promise<NonNullable<Records['second']>> {
  mark('starting a second crew on the same state, while the first one works')
  const output = desk.file('second-crew.log'), second = desk.startCrew(output)
  await until('the second crew ends', () => gone(second), crew, 30)
  const said = text(output)
  mark(`the second crew ended with exit code ${second.exitCode}: ${said.split('\n').find(line => line.startsWith('crew ')) ?? said.trim()}`)
  return { while: crew.pid!, stillAlive: !gone(crew), code: second.exitCode, output: said }
}

async function run(): Promise<boolean> {
  const other = desk.earlierScript()
  if (other) throw new Error(`npm run plug-test is running already, as process ${other.pid}`)
  await desk.endAll()
  console.log(`Building the practice repository in ${shown(desk.dir)}/ …`)
  const sonarqube = await desk.build({ targets: [{ target: desk.file('targets', 'parcel.json'), pulls: expected.map(e => e.pull) }] }, { ...settings, held })
  desk.claim()
  console.log(`SonarQube's stand-in answers on ${desk.url}. Below are the crew's own log lines; what this test does stands between ── and ──.`)
  const kills: Kill[] = []
  let second: Records['second'] = null, crew = desk.startCrew()
  mark(`started the crew (process ${crew.pid}): node src/cli.ts shift, pull requests ${expected.map(e => e.pull).join(', ')}`)
  for (const moment of moments) {
    kills.push(await pullThePlug(moment, crew))
    desk.write('test-records.json', { kills }) // for a run that doesn't reach its end
    crew = desk.startCrew()
    mark(`started the same command again (process ${crew.pid})`)
    if (kills.length !== 2) continue
    await until('the crew goes on', () => crewEvents(desk).some(e => e.event === 'crash' && e.data.pid === kills[1]!.pid), crew)
    second = await startSecond(crew)
  }
  await until('the end of the shift', () => crew.exitCode === 0, crew)
  tail.print()

  const records = await readRecords(desk, expected, kills, second)
  sonarqube.kill('SIGTERM')
  while (!gone(sonarqube)) await pause(20)
  const running = desk.processes().map(p => ({ pid: p.pid, command: p.command }))
  desk.write('test-records.json', { kills, second, running })
  console.log('\n── the checks ──\n')
  let passed = true
  for (const check of checks) {
    const { ok, seen } = check.run({ ...records, running })
    passed &&= ok
    console.log(`${ok ? '✔' : '✖'} ${check.title}\n    ${seen.replaceAll(' · ', '\n    ')}`)
  }
  return passed
}

let passed = false
const interrupted = () => { void desk.endAll().finally(() => process.exit(130)) }
process.once('SIGINT', interrupted); process.once('SIGTERM', interrupted)
try { passed = await run() } catch (error) { tail.print(); console.log(`\n✖ ${error instanceof Error ? error.message : String(error)}`) }
if (!desk.earlierScript()) await desk.endAll() // whatever a failed run left
const seconds = Math.round((Date.now() - began) / 1000)
console.log(`\n${passed ? 'PASS' : 'FAIL'} after ${Math.floor(seconds / 60)} min ${seconds % 60} s

Worth reading:
  the crew's log     ${shown(desk.log)}
  GitHub's record    ${shown(desk.record)}
  the shift's report ${shown(desk.file('runs', desk.run, 'report.md'))}`)
process.exitCode = passed ? 0 : 1
