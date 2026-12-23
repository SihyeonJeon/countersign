// Collects what the crew, Tirion, GitHub and SonarQube each recorded, for checks.ts.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { program } from './programs.mjs'
import { plainGit, readJSON } from './desk.ts'
import type { Desk } from './desk.ts'
import type { CrewEvent, Effect, Expected, Kill, Records } from './checks.ts'

export const text = (file: string) => existsSync(file) ? readFileSync(file, 'utf8') : ''
// A line that is still being written is left for the next look.
const whole = (file: string) => { const all = text(file); return all.slice(0, all.lastIndexOf('\n') + 1).split('\n').filter(Boolean) }
export const jsonLines = <T>(file: string): T[] => whole(file).map(line => JSON.parse(line))
export const crewEvents = (desk: Desk) => jsonLines<CrewEvent>(desk.events)
// "2026-12-23T06:15:52.858Z push PR 1 4d2a57b…"
export const effects = (desk: Desk): Effect[] => whole(desk.record).map(line => {
  const [time = '', action = '', , pull, ...rest] = line.split(' ')
  return { time, action, pull: Number(pull), text: rest.join(' ') }
})

export async function readRecords(desk: Desk, expected: Expected[], kills: Kill[], second: Records['second']): Promise<Omit<Records, 'running'>> {
  const git = (...args: string[]) => execFileSync(program('git'), ['--git-dir', desk.file('github.git'), ...args], { encoding: 'utf8', env: { ...process.env, ...plainGit } }).trim().split('\n').filter(Boolean)
  const github = readJSON(desk.file('github.json')), events = crewEvents(desk)
  const answer = await (await fetch(`${desk.url}/api/project_pull_requests/list?project=parcel`)).json() as { pullRequests: { key: string; commit: { sha: string }; status: { qualityGateStatus: string } }[] }
  const outcome = (pull: number) => { const file = desk.file('runs', desk.run, `practice-parcel-${pull}`, 'outcome.json'); return existsSync(file) ? readJSON(file) : undefined }
  return {
    expected, kills, second, events, log: text(desk.log), effects: effects(desk), calls: jsonLines(desk.file('tirion-calls.log')),
    outcomes: Object.fromEntries(expected.map(e => [e.pull, outcome(e.pull)])),
    onGitHub: github.pulls.map((p: { number: number; comments: unknown[]; labels: string[] }) => ({ pull: p.number, comments: p.comments.length, labels: p.labels,
      pushed: git('log', '--author=countersign@example.invalid', '--format=%H', `refs/heads/pr-${p.number}`) })),
    merges: git('log', '--first-parent', '--merges', '--reverse', '--format=%H %P', 'refs/heads/main').map(line => { const [commit = '', base = '', head = ''] = line.split(' '); return { commit, base, head } }),
    gates: answer.pullRequests.map(p => ({ pull: Number(p.key), commit: p.commit.sha, status: p.status.qualityGateStatus }))
  }
}
