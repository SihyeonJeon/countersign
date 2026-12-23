import { appendFileSync, closeSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { homedir, tmpdir, userInfo } from 'node:os'
import { fileURLToPath } from 'node:url'
import type { Context, Target } from './contracts.ts'

// Publish a complete file, never a partial JSON document, including across a power loss.
export function atomic(file: string, value: unknown, raw = false) {
  mkdirSync(path.dirname(file), { recursive: true })
  const temp = `${file}.${process.pid}.tmp`
  const fd = openSync(temp, 'w', 0o600)
  try { writeFileSync(fd, raw ? (Buffer.isBuffer(value) ? value : String(value)) : JSON.stringify(value, null, 2) + '\n'); fsyncSync(fd) } finally { closeSync(fd) }
  renameSync(temp, file)
  const dir = openSync(path.dirname(file), 'r')
  try { fsyncSync(dir) } finally { closeSync(dir) }
}
// What a step is called where people read it.
export const stepName = (step: string) => ({ clerk: 'the Clerk', claim: 'the claim', pinner: 'the Pinner', tests: 'the check of the test files', base: 'the base runs', 'base-faults': 'the faults on base',
  head: 'the tests on head', 'head-faults': 'the faults on head', verdict: 'the verdict', publish: 'the push', gate: 'SonarQube', 'sonar-repair': 'the repair for SonarQube', 'merge-check': 'the test of the merged result',
  merge: 'the merge', comment: 'the comment', label: 'the label', 'old-label': 'the removal of the earlier label', outcome: 'the outcome' }[step] ?? step)
export const count = (n: number, thing: string) => `${n} ${thing}${n === 1 ? '' : 's'}`
export const answeredEarlier = 'answered in an earlier shift' // the report leaves these out too
const days = new Map<string, string>() // several loggers may write one file
export function relativeText(text: string, ctx: Pick<Context, 'root' | 'state' | 'artifacts'> & { target?: Target }): string {
  const programs = Object.values(ctx.target?.binaries ?? {}).filter((p): p is string => !!p).map(p => [p, path.basename(p)])
  const code = fileURLToPath(new URL('../', import.meta.url))
  for (const [from, to] of [...programs, [ctx.artifacts, path.relative(ctx.root, ctx.artifacts)], [ctx.state, path.relative(ctx.root, ctx.state)], [code, ''], [ctx.root, '.'], [homedir(), '<home>'], [tmpdir(), '<tmp>']]) {
    // On a Mac /tmp and /var are links into /private, and programs print either form.
    if (from) text = text.replaceAll(`/private${from}`, to ?? '.').replaceAll(from, to ?? '.')
  }
  // As a word of its own: a user called ted must not turn "started" into something else.
  // In JSON a line break is \n, whose n belongs to no word.
  const user = userInfo().username.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)
  return text.replace(new RegExp(String.raw`(?:(?<=\\[nrt])|(?<![A-Za-z0-9]))${user}(?![A-Za-z0-9])`, 'g'), '<user>')
}
// Each run of whitespace is visited once; only runs that break the line are folded.
export const oneLine = (text: string) => text.replaceAll(/\s+/g, run => run.includes('\n') ? ' ' : run)
// One line of at most `max` characters.
export const clip = (text: string, max = 200) => { const line = oneLine(text).trim(); return line.length > max ? line.slice(0, max - 1) + '…' : line }
export function logger(ctx: Pick<Context, 'root' | 'state' | 'artifacts' | 'run' | 'pr'> & { target?: Target }, now: () => Date = () => new Date()) {
  const dir = path.dirname(ctx.artifacts)
  mkdirSync(dir, { recursive: true })
  // `repair`: a repair for SonarQube runs the push and the gate again with the same attempt.
  const state = { step: 'crew', attempt: 0, repair: 0 }
  if (!days.has(dir)) try { days.set(dir, [...readFileSync(path.join(dir, 'crew.log'), 'utf8').matchAll(/^\d{4}-\d{2}-\d{2}$/gm)].at(-1)?.[0] ?? '') } catch {}
  const event: Context['event'] = (role, message, next, extra = {}) => {
    const { event = 'done', step = state.step, attempt = state.attempt, human, humanNext, ...data } = extra
    if (!['start', 'done', 'skipped', 'retry', 'crash', 'resume', 'verdict'].includes(String(event))) throw new Error(`invalid event word: ${event}`)
    const record = { time: now().toISOString(), run: ctx.run, pr: ctx.pr, role, step, attempt, ...(state.repair ? { repair: state.repair } : {}), event, message, data: { ...data, ...(next ? { next } : {}) } }
    const json = relativeText(JSON.stringify(record), ctx)
    const safe = JSON.parse(json)
    const visible = human !== false && (typeof human === 'string' || !['command', 'Tirion', 'recovery', 'claim', 'pinner'].includes(role) && !(role === 'crew' && data.key))
    let line = ''
    if (visible) {
      const date = safe.time.slice(0, 10)
      if (date !== days.get(dir)) { line += date + '\n'; days.set(dir, date) }
      const label = role === 'claim' ? 'Clerk' : role === 'pinner' ? 'Pinner' : role === 'recovery' ? 'crew' : role
      const text = oneLine(relativeText(String(human ?? safe.message), ctx))
      const destination = humanNext ?? (typeof human === 'string' ? undefined : next)
      line += `${safe.time.slice(11, 19)}Z  ${safe.pr.split('/').at(-1).padEnd(9)}  ${label.padEnd(12)}${String(event).padEnd(9)}${text}${destination ? ` → ${destination}` : ''}\n`
    }
    for (const [file, text] of [['events.jsonl', json + '\n'], ...(line ? [['crew.log', line]] : [])]) {
      const fd = openSync(path.join(dir, file!), 'a', 0o600)
      try { appendFileSync(fd, text!); fsyncSync(fd) } finally { closeSync(fd) }
    }
  }
  return { state, event }
}
