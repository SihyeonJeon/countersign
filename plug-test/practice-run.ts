// npm run practice: a shift of four to five minutes over all eight practice pull
// requests, to pull the plug on by hand. The same command continues it.
import { existsSync } from 'node:fs'
import { Desk, shown, Tail } from './desk.ts'
import { text } from './records.ts'
import { pause, signal } from '../src/processes.ts'

const desk = new Desk('practice-run'), args = process.argv.slice(2), fresh = args.includes('--fresh')
const settings = { tirionSeconds: 3, gateSeconds: 6, answerSeconds: 2 }

function whereToLook() {
  console.log(`
  the crew's log     ${shown(desk.log)}
  GitHub's record    ${shown(desk.record)}
  the shift's report ${shown(desk.file('runs', desk.run, 'report.md'))}
`)
}

async function practice() {
  if (args.some(arg => arg !== '--fresh')) throw new Error('usage: npm run practice [-- --fresh]')
  // Killing npm leaves its script behind; a new one takes over from it. The crew stays.
  const earlier = desk.earlierScript()
  if (earlier) signal(earlier.pid, 'SIGKILL')
  if (!fresh && desk.ready && desk.finished && !desk.crew()) {
    const left = desk.sonarqube() // its script was killed before the shift ended
    if (left) signal(left.pid, 'SIGTERM')
    console.log('This practice shift is finished. npm run practice -- --fresh starts a new one. Where to look:')
    return whereToLook()
  }
  const going = !fresh && desk.ready
  if (going) {
    if (!desk.sonarqube()) await desk.startSonarqube()
  } else {
    await desk.endAll()
    console.log(`Building the practice repository in ${shown(desk.dir)}/ …`)
    await desk.build({}, settings)
  }
  desk.claim()
  const tail = new Tail(desk.log, true), errors = text(desk.errors).length, running = desk.crew()
  const pid = running?.pid ?? desk.startCrew().pid!
  const how = running ? 'is still running' : going ? 'goes on where it was stopped' : 'has started'
  console.log(`
The crew ${how}, as process ${pid}. The whole shift takes four to five minutes, longer on a busy machine; pull the plug whenever you like, from another terminal:

    kill -9 ${pid}

Then run npm run practice again: it continues. Killing everything at once is fine too. The crew's log, as it happens:
`)
  // Ctrl+C reaches the crew by itself in a terminal; a signal to this script alone is passed on.
  let stopping = false
  const stop = () => { stopping = true; signal(pid, 'SIGTERM') }
  process.on('SIGINT', stop); process.on('SIGTERM', stop)
  for (let looks = 0; looks % 5 || desk.crew()?.pid === pid; looks++) { tail.print(); await pause(100) }
  tail.print()
  const sonarqube = desk.sonarqube()
  if (sonarqube) signal(sonarqube.pid, 'SIGTERM')
  if (existsSync(desk.file('state')) && desk.finished) { console.log('\nThe shift is finished. Where to look:'); return whereToLook() }
  const said = text(desk.errors).slice(errors).split('\n').filter(line => line.trim() && !line.includes('Warning')).join('\n')
  console.log(`\n── the crew (process ${pid}) ${stopping ? 'stopped' : 'is gone'} ──\n${said && !stopping ? `\n${said}\n` : ''}\nnpm run practice continues this shift; npm run practice -- --fresh starts over.`)
}

try { await practice() } catch (error) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1 }
