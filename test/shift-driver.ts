// Runs the real shift with SonarQube answered from sonar.json and short waits.
import { execFileSync } from 'node:child_process'
import fs, { existsSync, readFileSync } from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import path from 'node:path'
import { program } from '../plug-test/programs.mjs'
const root = process.cwd(), run = process.argv[2]!
const read = (name: string) => JSON.parse(readFileSync(path.join(root, name), 'utf8'))
// `killAtDone`: dies right after each new line of the log that ends a step, before
// anything else is written, so every start gets one such line further.
if (existsSync(path.join(root, 'kill-at-done.json'))) {
  const append = fs.appendFileSync
  fs.appendFileSync = ((file: any, text: any, ...rest: any[]) => {
    append(file, text, ...rest)
    const line = /^\S+Z +(\S+ +(?:Clerk|Pinner|Referee|Gatekeeper) +(?:done|retry|verdict) .*)$/m.exec(String(text))?.[1], seen = read('kill-at-done.json')
    if (!line || seen.includes(line)) return
    fs.writeFileSync(path.join(root, 'kill-at-done.json'), JSON.stringify([...seen, line]))
    process.kill(process.pid, 'SIGKILL')
    for (;;);
  }) as typeof fs.appendFileSync
  syncBuiltinESMExports()
}
const { shift } = await import('../src/shift.ts'), { review } = await import('../src/state.ts')
const git = (...args: string[]) => execFileSync(program('git'), args, { cwd: path.join(root, 'origin'), encoding: 'utf8' }).trim()
const fake = async (input: string | URL | Request) => {
  const url = new URL(String(input)), sonar = read('sonar.json'), number = Number(url.searchParams.get('pullRequest'))
  if (sonar.missing) return new Response('{}', { status: 404 })
  const branch = (n: number) => read('forge.json').pulls.find((p: any) => p.number === n).branch
  const findings = () => {
    const file = `test/countersign/pr-${number}-public.test.mjs`
    const own = git('show', `${branch(number)}:${file}`).includes('const unused') ? [{ rule: 'javascript:S1481', component: `key:${file}`, line: 5, message: "Remove the unused 'unused' variable" }] : []
    return [...own, ...(sonar.findings?.[number] ?? [])]
  }
  // Like the real answer: blocks refer to files by number, may overlap, and name the other copy too.
  const duplicated = (file: string): number[][] => sonar.duplicated?.[number]?.[file]
    ?? (file === `test/countersign/pr-${number}-public.test.mjs` && git('show', `${branch(number)}:${file}`).includes('// copied rows') ? [[30, 20], [6, 5], [8, 4]] : [])
  const conditions = () => {
    const failed = (metricKey: string, actualValue: string, errorThreshold: string) => ({ status: 'ERROR', metricKey, comparator: 'GT', errorThreshold, actualValue })
    const files = [`test/countersign/pr-${number}-public.test.mjs`, ...Object.keys(sonar.duplicated?.[number] ?? {})]
    return [...(findings().length ? [failed('new_violations', String(findings().length), '0')] : []), ...(files.some(f => duplicated(f).length) ? [failed('new_duplicated_lines_density', '31.1', '3')] : []), ...(sonar.uncovered?.includes(number) ? [failed('new_coverage', '0.0', '80')] : [])]
  }
  const answers: Record<string, () => unknown> = {
    'project_pull_requests/list': () => ({ pullRequests: read('forge.json').pulls.filter((p: any) => !sonar.held?.includes(p.number)).map((p: any) => ({ key: String(p.number), commit: { sha: git('rev-parse', p.branch) } })) }),
    'qualitygates/project_status': () => ({ projectStatus: { status: conditions().length ? 'ERROR' : 'OK', conditions: conditions() } }),
    'issues/search': () => ({ total: findings().length, issues: findings() }),
    'hotspots/search': () => ({ hotspots: [] }),
    'duplications/show': () => {
      const key = url.searchParams.get('key')!, blocks = duplicated(key.replace('key:', ''))
      return { duplications: blocks.map(([from, size]) => ({ blocks: [{ from, size, _ref: '1' }, { from: 900, size, _ref: '2' }] })), files: blocks.length ? { 1: { key, name: key }, 2: { key: 'key:elsewhere.js', name: 'elsewhere.js' } } : {} }
    }
  }
  if (url.pathname.endsWith('/duplications/show') && sonar.closed?.includes(number)) return new Response('{}', { status: 403 })
  const endpoint = url.pathname.replace('/api/', '')
  return Response.json(sonar.given?.[endpoint] ?? answers[endpoint]!()) // given: an answer as it stands
}
const { free, ...options } = existsSync(path.join(root, 'driver.json')) ? read('driver.json') : {} as any
if (run === 'alone') console.log((await review({ root, state: 'state', run, target: 'target.json', pr: 'test/repo#1' }, { waits: [20] })).verdict)
else await shift({ root, state: 'state', shift: 'shift.json', run }, { retryMs: [20], ...options, fetch: fake as typeof fetch, ...(free ? { freeMb: async () => free.length > 1 ? free.shift() : free[0] } : {}) })
