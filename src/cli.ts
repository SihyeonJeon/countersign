import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { review } from './state.ts'
import { reproduce } from './reproduce.ts'
import { recomment } from './recomment.ts'
import { shift } from './shift.ts'
import { plainReason, unavailable } from './outside.ts'
import { intakeCommand } from './intake.ts'
import { writeReport } from './report.ts'

export async function main(argv = process.argv.slice(2)) {
  const command = argv.shift()
  if (command === 'reproduce') {
    if (argv.length !== 1) throw new Error('usage: node src/cli.ts reproduce runs/<run>/<pr>')
    const { text, same, why, note } = await reproduce(argv[0]!, line => console.log(`${line}\n`))
    console.log(text)
    if (why) console.error(why)
    if (note) console.log(`\n${note}`)
    if (!same) process.exitCode = 1
    return
  }
  if (command === 'recomment') {
    if (argv.length !== 3 || argv[0] !== '--run') throw new Error('usage: node src/cli.ts recomment --run NAME OWNER/REPO#N')
    console.log(await recomment(process.cwd(), argv[1]!, argv[2]!)); return
  }
  if (command === 'report') {
    const options: Record<string, string> = {}
    while (argv.length) {
      const key = argv.shift()!, value = argv.shift()
      if (!['--run', '--published-list', '--state'].includes(key) || !value || value.startsWith('--') || key in options) throw new Error('usage: node src/cli.ts report --run NAME [--published-list FILE] [--state DIR]')
      options[key] = value
    }
    if (!options['--run']) throw new Error('report needs --run')
    console.log((await writeReport({ root: process.cwd(), run: options['--run'], state: options['--state'], publishedList: options['--published-list'] })).join('\n')); return
  }
  if (command === 'shift') {
    const options: Record<string, string> = {}
    while (argv.length) {
      const key = argv.shift()!, value = argv.shift()
      if (!['--shift', '--run', '--state'].includes(key) || !value || value.startsWith('--') || key in options) throw new Error('usage: node src/cli.ts shift --shift NAME-or-path --run NAME [--state DIR]')
      options[key] = value
    }
    if (!options['--shift'] || !options['--run']) throw new Error('shift needs --shift and --run')
    await shift({ root: process.cwd(), state: options['--state'] ?? '.countersign', shift: options['--shift'], run: options['--run'] }); return
  }
  if (command === 'intake') { await intakeCommand(argv); return }
  if (command !== 'review') throw new Error('usage: node src/cli.ts review --target TARGET [--state DIR] [--run NAME] owner/repository#number')
  let target = '', state = '.countersign', run = new Date().toISOString().slice(0, 10)
  const positional: string[] = [], seen = new Set<string>()
  while (argv.length) {
    const arg = argv.shift()!
    if (['--target', '--state', '--run'].includes(arg)) {
      const value = argv.shift()
      if (!value || value.startsWith('--') || seen.has(arg)) throw new Error(`${arg} needs one value and may appear only once`)
      seen.add(arg)
      if (arg === '--target') target = value
      if (arg === '--state') state = value
      if (arg === '--run') run = value
    } else if (arg.startsWith('-')) throw new Error(`unknown option ${arg}`)
    else positional.push(arg)
  }
  if (!target || positional.length !== 1) throw new Error('review needs --target and one owner/repository#number')
  let found = ''
  const result = await review({ root: process.cwd(), state, run, target, pr: positional[0]! }, { found: before => {
    const unused = seen.has('--run') && before.run !== run ? ` --run ${run} wasn't used; for a fresh review give another --state folder.` : ''
    if (before.finished) found = `This review is already finished; its files are in ${before.folder}/.${unused}`
    else console.error(`Continuing the review begun as run ${before.run}; its files are in ${before.folder}/.${unused}`)
  } })
  console.log(`${result.verdict}${result.claim ? `\n${result.claim}` : ''}\n${result.reproduce}${found ? `\n${found}` : ''}`)
}
// By name, not by path: Node resolves links in one of the two and not in the other, and on
// a Mac everything under /tmp is reached through one.
if (path.basename(process.argv[1] ?? '') === path.basename(fileURLToPath(import.meta.url))) {
  process.on('SIGUSR1', () => {}) // else this signal opens our inspector, also to pull-request code
  main().catch(error => {
    if (unavailable(error)) { console.error(`${plainReason(error)}. This says nothing about the pull request, so no verdict was saved; the same command continues.`); process.exitCode = 75; return }
    console.error(error instanceof Error ? error.message : String(error)); process.exitCode = String(error).includes('SIGTERM') ? 143 : String(error).includes('SIGINT') ? 130 : 1 })
}
