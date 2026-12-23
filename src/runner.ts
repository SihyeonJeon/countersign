import { execFile, spawn } from 'node:child_process'
import { mkdtemp, readdir, readlink, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { inspect, promisify } from 'node:util'
import type { CaseFailure, Command, Context, TestRun } from './contracts.ts'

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
    if (type === 'test:coverage') kept = { files: data.summary.files.map((f: any) => ({ path: f.path, lines: f.lines.filter((l: any) => l.count > 0).map((l: any) => l.line) })) }
    else if (type === 'test:diagnostic') kept = { message: data.message }
    else if (type === 'test:pass' || type === 'test:fail') kept = { name: data.name, skip: data.skip, todo: data.todo,
      details: { type: data.details?.type, ...(data.details?.error ? { error: errorData(data.details.error) } : {}) } }
    else continue
    yield `\n${mark}${JSON.stringify({ type, data: kept })}\n`
  }
}

// Stands for the run's own temporary folder; whoever creates that folder fills it in.
export const temporaryFolder = '{countersign-temporary-folder}'
// Under --permission, Node 24 collects no coverage without --allow-inspector, which
// would also hand pull-request code the inspector. Coverage has started when this
// runs, before any test file loads, so give the inspector up again here. Node
// 24.22.3 then aborts in its own inspector clean-up; leave before that, but after
// every other exit handler.
const dropInspector = `process.permission.drop('inspector')
if (process.permission.has('inspector')) throw new Error('the inspector is still available to pull-request code')
const end = () => process.reallyExit(process.exitCode ?? 0)
process.on('beforeExit', () => { process.off('exit', end); process.on('exit', end) })`
const inspectorFlags = new Map<string, Promise<boolean>>()
function hasInspectorFlag(node: string): Promise<boolean> {
  if (node === process.execPath) return Promise.resolve(process.allowedNodeEnvironmentFlags.has('--allow-inspector'))
  let known = inspectorFlags.get(node)
  if (!known) inspectorFlags.set(node, known = promisify(execFile)(node, ['-p', "process.allowedNodeEnvironmentFlags.has('--allow-inspector')"], { env: {} }).then(r => r.stdout.trim() === 'true'))
  return known
}
async function restricted(node: string, checkout: string, collectCoverage: boolean): Promise<string[]> {
  return [node, '--permission', `--allow-fs-read=${checkout}`, `--allow-fs-read=${fileURLToPath(import.meta.url)}`,
    `--allow-fs-read=${temporaryFolder}`, `--allow-fs-write=${temporaryFolder}`,
    ...(collectCoverage && await hasInspectorFlag(node) ? ['--allow-inspector', '--disable-warning=PERM0004', '--import', `data:text/javascript,${encodeURIComponent(dropInspector)}`] : [])]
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
    const kill = () => { if (child.pid) { try { process.kill(-child.pid, 'SIGKILL') } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ESRCH') throw error } } }
    const timer = setTimeout(() => { timedOut = true; kill() }, timeout)
    child.once('error', error => { clearTimeout(timer); reject(error) })
    child.once('close', code => { clearTimeout(timer); kill(); resolve({ code: code ?? -1, stdout, stderr, timedOut, duration: Date.now() - start }) })
  })
}

function coverage(files: { path: string; lines: number[] }[], cwd: string, included?: string[]): Record<string, number[]> {
  return Object.fromEntries(files.map(f => [path.relative(cwd, f.path), f.lines] as const).filter(([file]) => !included || included.includes(file)))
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
  if (data.skip || data.todo) return { ...failure, error: 'skipped/todo tests are not executed evidence' }
  if (assert && !/^doesNot(Throw|Reject)$/.test(assert.operator)) {
    const missing = /^(throws|rejects)$/.test(assert.operator) && assert.message.startsWith('Missing expected')
    Object.assign(failure, { kind: 'assertion', before: missing ? 'throws' : assert.expected, after: missing ? 'does not throw' : assert.actual })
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
  const result: TestRun = { ok: true, assertions: 0, tests: 0, names: [], failures: [], covered: {}, coverageByLevel: {}, output: '', durationMs: 0 }
  const commands: string[] = []
  const cwd = await realpath(folder), node = ctx.target.binaries?.node ?? process.execPath
  const link = await escapingLink(cwd)
  if (link) return { ...result, ok: false, failures: [{ input: link, level: 'direct', kind: 'runner', error: `a symbolic link leads out of the checkout, past the read restriction: ${link}` }] }
  // The one way pull-request code is started. `limit` multiplies the time limit.
  const start = async (args: string[], collectCoverage: boolean, limit = 1) => {
    const argv: Command = [...await restricted(node, cwd, collectCoverage), ...args]
    commands.push(`cd ${quote(cwd)} && ${argv.map(quote).join(' ')}`)
    let run: Awaited<ReturnType<typeof execute>>
    if (ctx.managedTests) {
      argv.timeoutFactor = limit
      const done = await ctx.exec(argv, cwd, 'target')
      run = { code: done.exitCode, stdout: done.stdout, stderr: done.stderr, timedOut: !!done.timedOut, duration: done.durationMs }
    } else {
      const temp = await mkdtemp(path.join(await realpath(tmpdir()), `countersign-run-${process.pid}-`))
      try { run = await execute(argv.map(arg => arg.replaceAll(temporaryFolder, temp)), cwd, ctx.target.timeoutMs * limit, temp) }
      finally { await rm(temp, { recursive: true, force: true }) }
    }
    result.durationMs += run.duration
    result.output += run.stdout + run.stderr
    return run
  }
  for (const file of files) {
    const route = file === ctx.target.publicTest ? 'public' : 'direct'
    const collectCoverage = options.coverage !== false
    const args = ['--test', '--experimental-test-isolation=none', // no child per file; Node 24 keeps this older name as an alias
      ...(collectCoverage ? ['--experimental-test-coverage', ...(options.coverageFiles ?? []).map(source => `--test-coverage-include=${source}`)] : []),
      '--test-reporter', fileURLToPath(import.meta.url), '--test-reporter-destination', 'stdout', file]
    let run = await start(args, collectCoverage)
    // A busy machine can use up the limit too: only the same outcome twice is a hang.
    if (run.timedOut) run = await start(args, collectCoverage, 2)
    const events = run.stdout.split('\n').filter(line => line.startsWith(mark)).flatMap(line => { try { return [JSON.parse(line.slice(mark.length))] } catch { return [] } })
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
        if (!namedModule(diagnostic)) diagnostic += `\n${(await start([file], false)).stderr.trim()}`
        const imported = namedModule(diagnostic)
        whole({ kind: 'load', import: imported, error: `the file no longer loads${imported ? `: ${imported}` : ''}\n${diagnostic}` }, ownPackage(diagnostic, path.join(cwd, file)) ? 'direct' : route)
      } else whole({ kind: late ? 'throw' : 'runner', ...(late ? { after: `throws ${firstLine(late)}` } : {}), error: `runner failed after executing tests${diagnostic ? `\n${diagnostic}` : ''}` })
    } else if (fileTests === 0) whole({ kind: 'runner', error: 'no tests executed' })
    result.failures.push(...failures)
    result.ok &&= run.code === 0 && !run.timedOut && failures.length === 0
    const covered = coverage(events.findLast(e => e.type === 'test:coverage')?.data.files ?? [], cwd, options.coverageFiles)
    result.coverageByLevel![route] = covered
    for (const [source, lines] of Object.entries(covered)) result.covered[source] = [...new Set([...(result.covered[source] ?? []), ...lines])].sort((a, b) => a - b)
  }
  result.command = commands.join('\n')
  return result
}
