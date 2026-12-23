import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { CaseFailure, Context, TestRun } from './contracts.ts'

// Loaded by node --test-reporter. Error's important properties are not enumerable.
function errorData(error: any): any {
  if (!error || typeof error !== 'object') return error
  const result: Record<string, unknown> = {}
  for (const key of ['name', 'message', 'code', 'failureType', 'expected', 'actual', 'operator', 'stack', 'cause']) {
    if (key in error) result[key] = key === 'cause' ? errorData(error[key]) : error[key]
  }
  return result
}
export default async function* reporter(events: AsyncIterable<any>) {
  for await (const event of events) {
    if (!['test:pass', 'test:fail', 'test:stderr', 'test:stdout', 'test:diagnostic'].includes(event.type)) continue
    const data = { ...event.data }
    if (data.details?.error) data.details = { ...data.details, error: errorData(data.details.error) }
    yield JSON.stringify({ type: event.type, data }, (_key, value) => typeof value === 'bigint' ? `${value}n` : value) + '\n'
  }
}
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

function coverage(text: string, cwd: string, included?: string[]): Record<string, number[]> {
  const result: Record<string, number[]> = {}
  let file = ''
  for (const line of text.split('\n')) {
    if (line.startsWith('SF:')) { file = path.relative(cwd, path.resolve(cwd, line.slice(3))); if (included && !included.includes(file)) file = ''; if (file) result[file] ??= [] }
    const hit = /^DA:(\d+),(\d+)/.exec(line)
    if (hit && file && Number(hit[2]) > 0) result[file]!.push(Number(hit[1]))
  }
  return result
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

export async function runTests(ctx: Context, cwd: string, files: string[], options: { coverage?: boolean; coverageFiles?: string[] } = {}): Promise<TestRun> {
  const result: TestRun = { ok: true, assertions: 0, tests: 0, names: [], failures: [], covered: {}, coverageByLevel: {}, output: '', durationMs: 0 }
  const commands: string[] = []
  for (const file of files) {
    const route = file === ctx.target.publicTest ? 'public' : 'direct'
    const temp = await mkdtemp(path.join(tmpdir(), 'countersign-run-'))
    try {
      const lcov = path.join(temp, 'coverage.lcov')
      const argv = [ctx.target.binaries?.node ?? process.execPath, '--test', '--test-concurrency=1',
        ...(options.coverage === false ? [] : ['--experimental-test-coverage',
          ...(options.coverageFiles ?? []).map(source => `--test-coverage-include=${source}`),
          '--test-reporter', 'lcov', '--test-reporter-destination', lcov]),
        '--test-reporter', fileURLToPath(import.meta.url), '--test-reporter-destination', 'stdout', file]
      const command = `cd ${quote(cwd)} && ${argv.map(quote).join(' ')}`
      commands.push(command)
      const commandResult = ctx.managedTests ? await ctx.exec(argv, cwd, 'target') : undefined
      const run = commandResult ? { code: commandResult.exitCode, stdout: commandResult.stdout, stderr: commandResult.stderr,
        timedOut: !!commandResult.timedOut, duration: commandResult.durationMs } : await execute(argv, cwd, ctx.target.timeoutMs, temp)
      result.durationMs += run.duration
      result.output += run.stdout + run.stderr
      const events = run.stdout.split('\n').filter(Boolean).flatMap(line => { try { return [JSON.parse(line)] } catch { return [] } })
      const failures: CaseFailure[] = []
      let fileTests = 0
      for (const { type, data } of events) {
        if (type !== 'test:pass' && type !== 'test:fail') continue
        if (data.details?.type === 'suite' || data.details?.error?.failureType === 'subtestsFailed') continue
        const err = assertion(data.details?.error)
        // File-level failures are reported separately from individual inputs.
        if (data.details?.error?.failureType === 'testCodeFailure' && !err && path.resolve(cwd, data.name) === path.resolve(cwd, file)) continue
        fileTests++; result.tests++; result.names.push(`${route}:${data.name}`)
        if (data.skip || data.todo) failures.push({ input: data.name, level: route, kind: 'runner', error: 'skipped/todo tests are not executed evidence' })
        else if (type === 'test:pass') result.assertions++
        else failures.push({ input: data.name, level: route, kind: err ? 'assertion' : 'runner',
          ...(err ? { before: String(err.expected), after: String(err.actual) } : {}), error: err?.message ?? data.details?.error?.message ?? 'test failed' })
      }
      if (run.timedOut) failures.push({ input: file, level: 'direct', kind: 'hang', error: 'hangs' })
      else if (!failures.length && run.code !== 0) {
        const diagnostic = events.filter(e => e.type === 'test:stderr').map(e => e.data.message ?? '').join('') + run.stderr
        // Node reports the unresolved URL (not necessarily the test's top-level import).
        const imported = /Cannot find (?:module|package) ['"]([^'"]+)['"]/.exec(diagnostic)?.[1]
          ?? rejectedModule(diagnostic)
          ?? /^(file:\/\/[^\s]+?):\d+(?::\d+)?\s*$/m.exec(diagnostic)?.[1]
        const normalized = imported?.startsWith('file:') ? fileURLToPath(imported) : imported?.startsWith('.') ? path.resolve(cwd, path.dirname(file), imported) : imported
        const publicFailure = !!normalized && (path.resolve(cwd, normalized) === path.resolve(cwd, ctx.target.publicEntry))
        failures.push({ input: file, level: publicFailure ? 'public' : 'direct', kind: fileTests ? 'runner' : 'load', import: imported,
          error: `${fileTests ? 'runner failed after executing tests' : 'the file no longer loads'}${imported ? `: ${imported}` : ''}${diagnostic ? `\n${diagnostic.trim()}` : ''}` })
      }
      if (!run.timedOut && fileTests === 0 && run.code === 0) {
        failures.push({ input: file, level: route, kind: 'runner', error: 'no tests executed' })
      }
      result.failures.push(...failures)
      result.ok &&= run.code === 0 && !run.timedOut && failures.length === 0
      const covered = coverage(await readFile(lcov, 'utf8').catch(() => ''), cwd, options.coverageFiles)
      result.coverageByLevel![route] = covered
      for (const [source, lines] of Object.entries(covered)) result.covered[source] = [...new Set([...(result.covered[source] ?? []), ...lines])].sort((a, b) => a - b)
    } finally { await rm(temp, { recursive: true, force: true }) }
  }
  result.command = commands.join('\n')
  return result
}
