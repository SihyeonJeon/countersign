// Runs the real shift with SonarQube answered from sonar.json and short waits.
import { execFileSync } from 'node:child_process'
import fs, { existsSync, readFileSync } from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import path from 'node:path'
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
const git = (...args: string[]) => execFileSync('git', args, { cwd: path.join(root, 'origin'), encoding: 'utf8' }).trim()
const fake = async (input: string | URL | Request) => {
  const url = new URL(String(input)), sonar = read('sonar.json'), number = Number(url.searchParams.get('pullRequest'))
  if (sonar.missing) return new Response('{}', { status: 404 })
  const branch = (n: number) => read('forge.json').pulls.find((p: any) => p.number === n).branch
  const findings = () => {
    const file = `test/countersign/pr-${number}-public.test.mjs`
    const own = git('show', `${branch(number)}:${file}`).includes('const unused') ? [{ rule: 'javascript:S1481', component: `key:${file}`, line: 5, message: "Remove the unused 'unused' variable" }] : []
    return [...own, ...(sonar.findings?.[number] ?? [])]
  }
  const answers: Record<string, () => unknown> = {
    'project_pull_requests/list': () => ({ pullRequests: read('forge.json').pulls.filter((p: any) => !sonar.held?.includes(p.number)).map((p: any) => ({ key: String(p.number), commit: { sha: git('rev-parse', p.branch) } })) }),
    'qualitygates/project_status': () => ({ projectStatus: { status: findings().length ? 'ERROR' : 'OK', conditions: [] } }),
    'issues/search': () => ({ total: findings().length, issues: findings() }),
    'hotspots/search': () => ({ hotspots: [] })
  }
  return Response.json(answers[url.pathname.replace('/api/', '')]!())
}
const { free, ...options } = existsSync(path.join(root, 'driver.json')) ? read('driver.json') : {} as any
if (run === 'alone') console.log((await review({ root, state: 'state', run, target: 'target.json', pr: 'test/repo#1' }, { waits: [20] })).verdict)
else await shift({ root, state: 'state', shift: 'shift.json', run }, { retryMs: [20], ...options, fetch: fake as typeof fetch, ...(free ? { freeMb: async () => free.length > 1 ? free.shift() : free[0] } : {}) })
