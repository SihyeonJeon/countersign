// Runs the real shift with SonarQube answered from sonar.json and short waits.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { shift } from '../src/shift.ts'
const root = process.cwd(), run = process.argv[2]!
const read = (name: string) => JSON.parse(readFileSync(path.join(root, name), 'utf8'))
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
await shift({ root, state: 'state', shift: 'shift.json', run }, { retryMs: [20], ...options, fetch: fake as typeof fetch, ...(free ? { freeMb: async () => free.length > 1 ? free.shift() : free[0] } : {}) })
