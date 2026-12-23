import { spawn } from 'node:child_process'
import fs, { existsSync, readFileSync } from 'node:fs'
import { mkdtemp, readdir, readlink, realpath, rm } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { inspect } from 'node:util'
import vm from 'node:vm'
import type { CaseFailure, Command, Context, Refusal, TestRun } from './contracts.ts'

// Loaded by node --test-reporter, inside the restricted process: this file is
// readable there, its siblings are not, so import only built-ins and types.
// Error's important properties are not enumerable. A thrown value that is not an
// error becomes its printed text.
function errorData(error: any): any {
  if (!error || typeof error !== 'object' || !('message' in error)) return inspect(error)
  const result: Record<string, unknown> = {}
  for (const key of ['name', 'message', 'code', 'failureType', 'operator', 'stack', 'permission', 'resource']) if (key in error) result[key] = error[key]
  for (const key of ['expected', 'actual']) if (key in error) result[key] = typeof error[key] === 'string' ? error[key] : inspect(error[key])
  if ('cause' in error) result.cause = errorData(error.cause)
  return result
}
// The code under test writes to the same stdout, possibly without a line break.
export const mark = '@countersign '
export default async function* reporter(events: AsyncIterable<any>) {
  for await (const { type, data } of events) {
    let kept: unknown
    if (type === 'test:diagnostic') kept = { message: data.message }
    else if (type === 'test:pass' || type === 'test:fail') kept = { name: data.name, skip: data.skip, todo: data.todo,
      details: { type: data.details?.type, ...(data.details?.error ? { error: errorData(data.details.error) } : {}) } }
    else continue
    yield `\n${mark}${JSON.stringify({ type, data: kept })}\n`
  }
  if (measured) yield `\n${mark}${JSON.stringify({ type: 'coverage', data: { files: takeCoverage(measured) } })}\n`
}

// Coverage inside the restricted process. --permission takes away the inspector, and
// with it Node's own coverage and NODE_V8_COVERAGE. V8's collector behind them is also
// reachable through its runtime functions; `restricted` switches their syntax on.
const noCoverage = 'countersign: this Node version offers no coverage under --permission'
function collector(step: 'start' | 'take'): any {
  try {
    const script = step === 'start' ? new vm.Script('%DebugTogglePreciseCoverage(true); %DebugToggleBlockCoverage(true)') : new vm.Script('%DebugCollectCoverage()')
    return script.runInThisContext()
  }
  catch (error) { throw new Error(noCoverage, { cause: error }) }
}
interface Measured { path: string; text: string; loaded: string }
let measured: Measured[] | undefined
export function startCoverage(files: string[]) {
  measured = files.filter(file => existsSync(file)).map(file => {
    const text = readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
    // Node blanks types out in place, so offsets and lines stay the same.
    let loaded = text
    if (/\.[cm]?ts$/.test(file)) try { loaded = stripTypeScriptTypes(text) } catch { /* it will not load either */ }
    return { path: file, text, loaded }
  })
  collector('start')
}
type Range = { start: number; end: number; count: number }
function takeCoverage(files: Measured[]): { path: string; lines: number[] }[] {
  // One entry per loaded script: its ranges, outer before inner, and its source text but no name.
  const scripts: (Range[] & { script: string })[] = collector('take')
  return files.flatMap(({ path, text, loaded }) => {
    const own = scripts.filter(({ script }) => script === loaded || (loaded !== text && script.startsWith(`${loaded}\n\n//# sourceURL=`)))
    if (!own.length) return []
    const original = text.split(/(?<=\n)/)
    let offset = 0
    const lines = loaded.split(/(?<=\n)/).flatMap((line, i) => {
      const start = offset, end = start + line.replace(/\r?\n$/, '').length
      offset += line.length
      if (!line.trim() && original[i]?.trim()) return [] // only types
      // The innermost range around the whole line decides. Files with the same text cannot
      // be told apart, so a line has to have run in each of them.
      return own.every(ranges => (ranges.findLast(r => r.start <= start && r.end >= end && r.end > start)?.count ?? Number(start === end)) > 0) ? [i + 1] : []
    })
    return [{ path, lines }]
  })
}
// Refusals inside the restricted process, also those that the code catches. Node 24 has
// diagnostics channels for them, but 22 has none, a mere permission.has() reports there too,
// and a subscriber can be taken off. On both, Node assigns `permission` and `resource` to
// every error of a refusal, and an assignment runs a setter further up the prototype chain.
// The setters can't be removed, and each refusal is written out before the code goes on.
const noRecording = "countersign: this Node version doesn't show what --permission refuses"
export function startRecording() {
  // The checkout's code can replace any of these later, an imported binding included.
  const { defineProperty, getPrototypeOf, setPrototypeOf } = Object, { apply } = Reflect, { stringify } = JSON, { from, byteLength } = Buffer, E = Error
  const write = fs.writeSync, { abort, dlopen } = process, standard = E.prepareStackTrace
  const plain = <T extends object>(object: T): T => setPrototypeOf(object, null)
  const lock = (target: object, key: string, descriptor: PropertyDescriptor) => { defineProperty(target, key, plain({ ...descriptor, configurable: false })) }
  const text = (value: unknown) => typeof value === 'string' ? stringify(value) : '""'
  const trace = () => { try { return E.prepareStackTrace === standard ? new E().stack : '' } catch { return '' } }
  let seen: Record<string, boolean> | undefined, checked = 0, running: string[] = [], names = '[]', permission: unknown
  const record = (kind: unknown, target: unknown) => {
    if (!seen) { checked++; return }
    const line = `\n${mark}{"type":"refused","data":{"permission":${text(kind)},"target":${text(target)},"running":${text(names)},"stack":${text(trace())}}}\n`
    if (seen[line]) return
    seen[line] = true
    try {
      const bytes = from(line), size = byteLength(line)
      for (let sent = 0; sent < size;) try { sent += write(1, bytes, sent, size - sent) } catch (error: any) { if (error?.code !== 'EAGAIN') throw error }
    } catch { abort() } // a refusal that can't be recorded must not pass
  }
  const watch = (prototype: object) => {
    for (const key of ['permission', 'resource']) lock(prototype, key, { enumerable: false, get: () => undefined, set(value: unknown) {
      defineProperty(this, key, plain({ value, writable: true, enumerable: true, configurable: true }))
      if (key === 'permission') permission = value
      else record(permission, value)
    } })
  }
  watch(E.prototype)
  // Errors that Node makes in JavaScript have one more prototype, which code could cover up.
  try { (process as any).binding('fs') } catch (error) { if (getPrototypeOf(error) !== E.prototype) watch(getPrototypeOf(error)) }
  try { fs.readdirSync('/') } catch { /* refused: that is the check */ }
  if (checked !== 2) throw new E(noRecording)
  // A native addon is refused with an error that names no permission.
  lock(process, 'dlopen', { enumerable: true, writable: false, value(this: unknown, ...args: unknown[]) {
    try { return apply(dlopen, this, args) } catch (error: any) { if (error?.code === 'ERR_DLOPEN_DISABLED') record('Addon', args[1]); throw error }
  } })
  const { beforeEach, afterEach } = process.getBuiltinModule('node:test')
  const change = (next: string[]) => { running = next; names = stringify(running) }
  beforeEach(t => change([...running, (t as { fullName: string }).fullName]))
  afterEach(t => { const at = running.lastIndexOf((t as { fullName: string }).fullName); change(running.filter((_, i) => i !== at)) })
  seen = plain({})
}
// One recorded refusal, read outside that process. Undefined: an error of the code's own
// that has fields of the same names.
function refusal(data: any, cwd: string, file: string): Refusal | undefined {
  const frames = String(data.stack).split('\n').slice(1).map(line => line.trim().slice('at '.length)).filter(line => !line.includes(import.meta.url) && !line.includes('(node:internal/errors:'))
  // Who made the error. One that Node makes later, for a promise, has only async frames.
  const maker = frames.find(line => !line.startsWith('async '))
  if (data.permission !== 'Addon' && maker && !/(?:^|\()node:/.test(maker)) return undefined
  let tests: string[] = []
  try { tests = JSON.parse(data.running) } catch { /* the code broke the list; the file is still known */ }
  const test = tests.filter(name => !tests.some(other => other.startsWith(`${name} > `))).join(' or ')
  const roots = [`${pathToFileURL(cwd).href}/`, `${cwd}/`]
  const at = frames.flatMap(line => roots.filter(root => line.includes(root)).slice(0, 1).map(root => line.slice(line.indexOf(root) + root.length).replace(/\)$/, '')))[0]
  // A few functions are switched off as a whole; which one only the stack tells.
  const whole = !data.permission
  const target = whole ? (frames[0] ?? 'a function that is switched off').split(' (')[0]!.replace(/^Object\./, '') : String(data.target)
  return { file, ...(test ? { test } : {}), permission: whole ? 'Function' : data.permission, target: target.startsWith(`${cwd}/`) ? target.slice(cwd.length + 1) : target === cwd ? '.' : target, ...(at ? { at } : {}) }
}
const asked: Record<string, string> = { FileSystemRead: 'reading', FileSystemWrite: 'writing', ChildProcess: 'starting the process', WorkerThreads: 'starting a worker', WASI: 'using WASI', Inspector: 'using the inspector:', Addon: 'loading the native addon', Function: 'calling' }
export const refusedText = (r: Refusal) => `${asked[r.permission] ?? r.permission} ${r.target}`.trim() + (r.at ? ` (${r.at})` : '')
// The refusals that no failure of the run tells already, one entry per test or file.
export function refusedCases(run: TestRun): { input: string; error: string }[] {
  const cases = new Map<string, Set<string>>()
  for (const r of run.refusals ?? []) {
    const input = r.test ?? r.file
    if (run.failures.some(f => needsMore(f) && (input === f.input || input.endsWith(` > ${f.input}`)))) continue
    cases.set(input, (cases.get(input) ?? new Set()).add(refusedText(r)))
  }
  return [...cases].map(([input, texts]) => ({ input, error: `the restricted run refused ${[...texts].join(', ')}` }))
}
// --permission alone leaves two ways to write any file: node:sqlite, and V8 options set
// while running, such as --redirect-code-traces-to. docs/how-it-works.md lists what stays open.
export const closed = ['--no-experimental-sqlite', '--freeze-flags-after-init']
// Node checks no permission for the crash report that process.report asks for, and its
// file name is free. Gone before any file of the checkout loads, and for good: nothing
// else that this code can reach leads to the same settings.
const withoutReport = "Object.defineProperty(process, 'report', { value: undefined, writable: false, enumerable: false, configurable: false })"
const preload = (code: string) => ['--import', `data:text/javascript,${encodeURIComponent(code)}`]
function restricted(node: string, checkout: string, measure: string[]): string[] {
  const start = `import { startCoverage, startRecording } from ${JSON.stringify(import.meta.url)}; startRecording(); ${measure.length ? `startCoverage(${JSON.stringify(measure.map(file => path.join(checkout, file)))})` : ''}`
  return [node, '--permission', ...closed, `--allow-fs-read=${checkout}`, `--allow-fs-read=${fileURLToPath(import.meta.url)}`, ...preload(withoutReport), ...preload(start),
    ...(measure.length ? ['--allow-natives-syntax'] : [])]
}
// --permission follows symbolic links, so one committed (or installed) in the
// checkout would open whatever it points at.
async function escapingLink(root: string): Promise<string | undefined> {
  const inside = (file: string) => file === root || file.startsWith(root + path.sep)
  for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isSymbolicLink()) continue
    const file = path.join(entry.parentPath, entry.name)
    const target = await realpath(file).catch(async () => path.resolve(entry.parentPath, await readlink(file)))
    if (!inside(target)) return path.relative(root, file)
  }
  return undefined
}
const denied = /ERR_ACCESS_DENIED|Access to this API has been restricted|API is disabled when Permission Model is enabled/
export const needsMore = (failure: CaseFailure) => denied.test(`${failure.after ?? ''}\n${failure.error}`)
export const quote = (arg: string) => `'${arg.replaceAll("'", "'\\''")}'`

async function execute(argv: string[], cwd: string, timeout: number, home: string) {
  const start = Date.now()
  return await new Promise<{ code: number; stdout: string; stderr: string; timedOut: boolean; duration: number }>((resolve, reject) => {
    const env: NodeJS.ProcessEnv = { PATH: process.env.PATH ?? '/usr/bin:/bin', HOME: home, TMPDIR: home, LANG: 'C.UTF-8', TZ: 'UTC' }
    const child = spawn(argv[0]!, argv.slice(1), { cwd, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env })
    let stdout = '', stderr = '', timedOut = false
    child.stdout.on('data', data => { stdout += data })
    child.stderr.on('data', data => { stderr += data })
    const kill = () => { if (child.pid) { try { process.kill(-child.pid, 'SIGKILL') } catch (error) { const { code } = error as NodeJS.ErrnoException; if (code !== 'ESRCH' && !(code === 'EPERM' && process.platform === 'darwin')) throw error } } } // as `nobody` in processes.ts
    const timer = setTimeout(() => { timedOut = true; kill() }, timeout)
    child.once('error', error => { clearTimeout(timer); reject(error) })
    child.once('close', code => { clearTimeout(timer); kill(); resolve({ code: code ?? -1, stdout, stderr, timedOut, duration: Date.now() - start }) })
  })
}

// The first quoted module whose own line goes on to say it was rejected. Both
// scans only move forward, so a long diagnostic is read once.
export function rejectedModule(diagnostic: string): string | undefined {
  const marks = diagnostic.matchAll(/does not provide|not found|[\n\r\u2028\u2029]/g)
  let mark = marks.next().value
  for (const found of diagnostic.matchAll(/module ['"](?=([^'"]+)['"])/g)) {
    const end = found.index + found[0].length + found[1]!.length + 1
    while (mark && mark.index < end) mark = marks.next().value
    if (mark && mark[0].length > 1) return found[1]
  }
  return undefined
}
const assertion = (error: any): any => error?.code === 'ERR_ASSERTION' ? error : error?.cause ? assertion(error.cause) : undefined
const thrown = (error: any) => `throws ${typeof error === 'object' ? `${error.name}: ${error.message}` : error}`
const firstLine = (text: string) => text.split('\n')[0]!

function caseFailure(data: any, level: CaseFailure['level']): CaseFailure {
  const error = data.details?.error, assert = assertion(error)
  const failure: CaseFailure = { input: data.name, level, kind: 'runner', error: assert?.message ?? error?.message ?? 'test failed' }
  if (data.skip || data.todo) return { ...failure, error: "skipped/todo tests aren't executed evidence" }
  if (assert && !/^doesNot(Throw|Reject)$/.test(assert.operator)) {
    const missing = /^(throws|rejects)$/.test(assert.operator) && assert.message.startsWith('Missing expected')
    Object.assign(failure, { kind: 'assertion', before: missing ? 'throws' : assert.expected, after: missing ? "doesn't throw" : assert.actual })
  } else if (assert) Object.assign(failure, { kind: 'throw', after: `throws ${firstLine(String(assert.actual))}` })
  else if (['testCodeFailure', 'hookFailed', 'uncaughtException', 'unhandledRejection'].includes(error?.failureType)) Object.assign(failure, { kind: 'throw', after: thrown(error.cause ?? error) })
  return explainDenied(failure, [error?.cause?.permission, error?.cause?.resource].filter(Boolean).join(' '))
}
function explainDenied(failure: CaseFailure, what = ''): CaseFailure {
  if (!needsMore(failure) || denied.test(failure.before ?? '')) return failure
  if (failure.after && !failure.after.includes('ERR_ACCESS_DENIED')) failure.after = `${firstLine(failure.after)} (ERR_ACCESS_DENIED)`
  return { ...failure, error: `ERR_ACCESS_DENIED: needs more than a restricted run may do${what ? ` (${what})` : ''}: ${failure.error}` }
}
const origin = (diagnostic: string) => /^(file:\/\/[^\s]+?):\d+(?::\d+)?\s*$/m.exec(diagnostic)?.[1]
// Which module a load error names, for the reader; the level does not follow from it.
const namedModule = (diagnostic: string) => /Cannot find (?:module|package) ['"]([^'"]+)['"]/.exec(diagnostic)?.[1] ?? rejectedModule(diagnostic) ?? origin(diagnostic)
// A package the test file itself asks for says nothing about the entry.
function ownPackage(diagnostic: string, file: string): boolean {
  const importer = /Cannot find package ['"][^'"]+['"] imported from ([^\r\n]+)/.exec(diagnostic)?.[1]
  if (importer) return path.resolve(importer) === file
  const rejected = rejectedModule(diagnostic), at = origin(diagnostic)
  return !!rejected && !/^(\.|\/|file:)/.test(rejected) && !!at && fileURLToPath(at) === file
}

export async function runTests(ctx: Context, folder: string, files: string[], options: { coverage?: boolean; coverageFiles?: string[] } = {}): Promise<TestRun> {
  const result: TestRun = { ok: true, refusals: [], assertions: 0, tests: 0, names: [], failures: [], covered: {}, coverageByLevel: {}, output: '', durationMs: 0 }
  const commands: string[] = []
  const cwd = await realpath(folder), node = ctx.target.binaries?.node ?? process.execPath
  const link = await escapingLink(cwd)
  if (link) return { ...result, ok: false, failures: [{ input: link, level: 'direct', kind: 'runner', error: `a symbolic link leads out of the checkout, past the read restriction: ${link}` }] }
  // The one way pull-request code is started. `limit` multiplies the time limit.
  const start = async (args: string[], measure: string[], limit = 1) => {
    const argv: Command = [...restricted(node, cwd, measure), ...args]
    commands.push(`cd ${quote(cwd)} && ${argv.map(quote).join(' ')}`)
    let run: Awaited<ReturnType<typeof execute>>
    if (ctx.managedTests) {
      argv.timeoutFactor = limit
      const done = await ctx.exec(argv, cwd, 'target')
      run = { code: done.exitCode, stdout: done.stdout, stderr: done.stderr, timedOut: !!done.timedOut, duration: done.durationMs }
    } else {
      const temp = await mkdtemp(path.join(await realpath(tmpdir()), `countersign-run-${process.pid}-`))
      try { run = await execute(argv, cwd, ctx.target.timeoutMs * limit, temp) }
      finally { await rm(temp, { recursive: true, force: true }) }
    }
    result.durationMs += run.duration
    result.output += run.stdout + run.stderr
    // No test can repair these, so they must not reach the Pinner as a failed run.
    for (const missing of [noRecording, ...(measure.length ? [noCoverage] : [])]) if (run.stderr.includes(missing)) throw new Error(`${missing}: ${node}`)
    return run
  }
  const eventsOf = (stdout: string): any[] => stdout.split('\n').filter(line => line.startsWith(mark)).flatMap(line => { try { return [JSON.parse(line.slice(mark.length))] } catch { return [] } })
  for (const file of files) {
    const route = file === ctx.target.publicTest ? 'public' : 'direct'
    const measure = options.coverage === false ? [] : options.coverageFiles ?? []
    const args = ['--test', '--experimental-test-isolation=none', // no child per file; Node 24 keeps this older name as an alias
      '--test-reporter', fileURLToPath(import.meta.url), '--test-reporter-destination', 'stdout', file]
    let run = await start(args, measure)
    // A busy machine can use up the limit too: only the same outcome twice is a hang.
    const first = run.timedOut ? eventsOf(run.stdout) : []
    if (run.timedOut) run = await start(args, measure, 2)
    const events = eventsOf(run.stdout)
    const refused = [...first, ...events].filter(e => e.type === 'refused').flatMap(e => refusal(e.data, cwd, file) ?? [])
    result.refusals!.push(...new Map(refused.map(r => [JSON.stringify(r), r])).values())
    const failures: CaseFailure[] = []
    let fileTests = 0, loadError: any
    for (const { type, data } of events) {
      if (type !== 'test:pass' && type !== 'test:fail') continue
      const error = data.details?.error
      if (data.details?.type === 'suite' || error?.failureType === 'subtestsFailed') continue
      // A file that does not load is reported as a test with the file's name.
      if (type === 'test:fail' && !assertion(error) && path.resolve(cwd, data.name) === path.resolve(cwd, file)) { loadError = error; continue }
      fileTests++; result.tests++; result.names.push(`${route}:${data.name}`)
      if (type === 'test:pass' && !data.skip && !data.todo) result.assertions++
      else failures.push(caseFailure(data, route))
    }
    // A failure of the file as a whole counts as one more test, as Node counts it.
    const whole = (failure: Omit<CaseFailure, 'input' | 'level'>, level: CaseFailure['level'] = route) => { result.tests++; failures.push(explainDenied({ input: file, level, ...failure })) }
    if (run.timedOut) whole({ kind: 'hang', error: 'hangs' })
    else if (loadError || (!failures.length && run.code !== 0)) {
      let diagnostic = [loadError?.stack ?? loadError?.message ?? '', ...events.filter(e => e.type === 'test:diagnostic').map(e => e.data.message).filter(text => /^(Error|Warning): /.test(text)), run.stderr].filter(Boolean).join('\n').trim()
      const late = /created the error "([^]*?)" (?:which|and) /.exec(diagnostic)?.[1]
      if (loadError || !fileTests) {
        // The test runner drops the place of a syntax error; a plain start prints it.
        if (!namedModule(diagnostic)) diagnostic += `\n${(await start([file], [])).stderr.trim()}`
        const imported = namedModule(diagnostic)
        whole({ kind: 'load', import: imported, error: `the file no longer loads${imported ? `: ${imported}` : ''}\n${diagnostic}` }, ownPackage(diagnostic, path.join(cwd, file)) ? 'direct' : route)
      } else whole({ kind: late ? 'throw' : 'runner', ...(late ? { after: `throws ${firstLine(late)}` } : {}), error: `runner failed after executing tests${diagnostic ? `\n${diagnostic}` : ''}` })
    } else if (fileTests === 0) whole({ kind: 'runner', error: 'no tests executed' })
    result.failures.push(...failures)
    result.ok &&= run.code === 0 && !run.timedOut && failures.length === 0
    const covered: Record<string, number[]> = Object.fromEntries((events.findLast(e => e.type === 'coverage')?.data.files ?? []).map((f: any) => [path.relative(cwd, f.path), f.lines]))
    result.coverageByLevel![route] = covered
    for (const [source, lines] of Object.entries(covered)) result.covered[source] = [...new Set([...(result.covered[source] ?? []), ...lines])].sort((a, b) => a - b)
  }
  result.command = commands.join('\n')
  return result
}
