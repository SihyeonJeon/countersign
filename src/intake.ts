import { spawn } from 'node:child_process'
import { access, mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { atomic } from './log.ts'
import { words } from './outside.ts'
import type { Target } from './contracts.ts'

export type How = 'as it was' | 'carried over'
export interface Origin { repository: string; number: number; account: string; url: string; commit: string; title: string; how: How }
export interface Row { number: number; ours?: number; note: string; how?: How; title: string; failed?: boolean }
export interface IntakeOptions { root: string; state: string; target: string; from: string; pulls?: string; dryRun?: boolean }
export interface IntakeHooks { source?: string; sleep?: (ms: number) => Promise<void>; print?: (text: string) => void }
interface Pull { number: number; title: string; body: string | null; state: string; head: { ref: string; repo: { full_name: string } | null } }
interface Plan { tip: string; commit: string; how: How; title: string; authors: string[] }

// The one decision about what GitHub may see in a title, body or commit message.
// Text is harmless exactly when this returns it unchanged. References become
// plain words, so the reader keeps the information and GitHub finds no link.
export function harmless(text: string): string {
  for (let before = ''; before !== text;) {
    before = text // removing one character can join the two halves of another reference
    text = text.replace(/&(?:commat|#0*64|#x0*40);/gi, '@').replace(/&(?:num|#0*35|#x0*23);/gi, '#')
      .replace(/(?:https?:\/\/|\b(?:[\w-]+\.)*github\.com(?::\d+)?\/)[^\s<>()[\]"'`]+/gi, link => {
        let plain = link
        try { plain = decodeURIComponent(link) } catch {}
        const found = /^(.*?)\/+(pulls?|issues?|merge_requests|discussions|commits?)\/+(\d+|[0-9a-f]{7,64})(?![\w-])/i.exec(plain)
        if (!found) return link
        const kind = found[2]!.toLowerCase(), commit = kind.startsWith('commit')
        if (!commit && !/^\d+$/.test(found[3]!)) return link
        const owner = found[1]!.replace(/^https?:\/\//i, '').split('/').slice(1).filter(part => part && part !== '-').slice(-2).join('/')
        const name = commit ? 'commit' : kind.startsWith('issue') ? 'issue' : kind.startsWith('discussion') ? 'discussion' : 'pull request'
        return `${name} ${found[3]}${owner ? ` of ${owner}` : ''}${/[.,;:!?]*$/.exec(link)![0]}`
      })
      .replace(/(?<=[\w.+-])@(?=\w)/g, ' at ').replaceAll('@', '')
      .replace(/(?<=\w)#(?=\d)/g, ' number ').replace(/#(?=\d)/g, 'number ')
      .replace(/(?<![a-z0-9])(GH)-(?=\d)/gi, '$1 ')
  }
  return text
}
function sendable(text: string): string {
  if (harmless(text) !== text) throw new Error('refusing to send text that GitHub would turn into a reference')
  return text
}
const line = (text: string) => harmless(text.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ')).trim()
const titleOf = (subject: string, number: number) => [...line(subject)].slice(0, 240).join('') || `Pull request ${number}`

function bodyOf(repository: string, number: number, plan: Plan) {
  const account = repository.split('/')[0]!
  return `This change is the work of the account \`${account}\`. It was brought into this fork to be reviewed here.

- Repository: \`${repository}\`
- Original: \`pull request ${number}\`
- Author: ${plan.authors.map(name => `\`${line(name.replaceAll('`', ' ')) || 'unknown'}\``).join(', ')}
- Commit: \`${plan.commit}\`
- How it came here: ${plan.how}${plan.how === 'as it was' ? ', with the original commits' : ', as one commit with the same change and the original author'}
`
}
function readBody(body: string) {
  const field = (pattern: RegExp) => pattern.exec(body)?.[1]
  const repository = field(/^- Repository: `([^`]+)`/m), number = Number(field(/^- Original: `pull request (\d+)`/m))
  const commit = field(/^- Commit: `([0-9a-f]{40,64})`/m), how = field(/^- How it came here: (as it was|carried over)/m) as How | undefined
  return repository && number && commit && how ? { repository, number, commit, how } : undefined
}
const carriedLine = (repository: string, number: number, commit: string) => `Carried over from commit ${commit}, pull request ${number} of ${repository}.`

export function pullNumbers(text: string): number[] {
  const result = new Set<number>()
  for (const part of text.split(',')) {
    const range = /^\s*([1-9]\d{0,8})(?:-([1-9]\d{0,8}))?\s*$/.exec(part)
    const from = Number(range?.[1]), to = Number(range?.[2] ?? range?.[1])
    if (!range || to < from || to - from >= 10000) throw new Error(`--pulls takes numbers and ranges such as 4,7-12, not "${part}"`)
    for (let n = from; n <= to; n++) result.add(n)
  }
  return [...result].sort((a, b) => a - b)
}

interface Result { code: number; stdout: string; stderr: string }
function run(argv: string[], cwd: string, env: NodeJS.ProcessEnv, input = '', timeout = 600000): Promise<Result> {
  return new Promise((resolve, reject) => {
    const child = spawn(argv[0]!, argv.slice(1), { cwd, env, timeout, stdio: ['pipe', 'pipe', 'pipe'] })
    const out: Buffer[] = [], err: Buffer[] = []
    child.stdout.on('data', chunk => out.push(chunk)); child.stderr.on('data', chunk => err.push(chunk))
    child.stdin.on('error', error => { if ((error as NodeJS.ErrnoException).code !== 'EPIPE') reject(error) })
    child.once('error', reject)
    child.once('close', code => resolve({ code: code ?? -1, stdout: Buffer.concat(out).toString(), stderr: Buffer.concat(err).toString() }))
    child.stdin.end(input)
  })
}
const checked = (what: string, r: Result) => {
  if (r.code) throw new Error(`${what}: ${(r.stderr || r.stdout).trim() || `exit code ${r.code}`}`)
  return r.stdout.trim()
}
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

export async function intake(options: IntakeOptions, hooks: IntakeHooks = {}): Promise<Row[]> {
  const { from, dryRun = false } = options
  if (!/^[A-Za-z0-9][A-Za-z0-9-]*\/[\w.-]+$/.test(from) || /\/\.{1,2}$/.test(from)) throw new Error('--from must be OWNER/REPO')
  const root = path.resolve(options.root), wanted = options.pulls === undefined ? undefined : pullNumbers(options.pulls)
  const config = path.resolve(root, options.target.endsWith('.json') ? options.target : `targets/${options.target}.json`)
  const target: Target = JSON.parse(await readFile(config, 'utf8'))
  const forge = target.pullRequests, who = target.commitAs
  if (!forge?.command?.length || !forge.git?.length || !who?.name || !who.email || !target.branch) throw new Error('intake needs branch, pullRequests and commitAs in the target file')
  if (!/^[\w.-]+\/[\w.-]+$/.test(forge.repository)) throw new Error('invalid pullRequests repository')
  const local = !/^[\w+.-]+:/.test(target.repository) && !target.repository.includes('@')
  const ourUrl = local ? path.resolve(root, target.repository) : target.repository
  const sourceUrl = hooks.source ?? `https://github.com/${from}.git`
  const pushesTo = /github\.com(?::\d+)?[/:]+([^/]+\/[^/]+?)(?:\.git)?\/*$/i.exec(ourUrl)?.[1]
  if (same(from, forge.repository) || same(ourUrl, sourceUrl) || (pushesTo && same(pushesTo, from))) throw new Error('the source is our own repository; nothing to bring in')
  if (pushesTo && !same(pushesTo, forge.repository)) throw new Error(`repository (${pushesTo}) and pullRequests.repository (${forge.repository}) are not the same`)

  const account = from.split('/')[0]!, print = hooks.print ?? console.log
  const sleep = hooks.sleep ?? (ms => new Promise<void>(resolve => setTimeout(resolve, ms)))
  const file = path.join(root, 'intake', `${path.basename(config, '.json')}.json`)
  const folder = path.join(path.resolve(root, options.state), 'intake', `${path.basename(config, '.json')}-${from.replace('/', '-')}.git`)
  const known: Record<string, Origin> = await readFile(file, 'utf8').then(JSON.parse, error => { if (error.code === 'ENOENT') return {}; throw error })

  // The source and local work get no Git settings of ours, hence no credentials.
  const ourEnv = { ...process.env, GIT_TERMINAL_PROMPT: '0' }
  const bareEnv = { ...ourEnv, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' }
  const git = async (args: string[], env: NodeJS.ProcessEnv = {}, input = '') => checked(`git ${args[0]}`, await run(['git', ...args], folder, { ...bareEnv, ...env }, input))
  const ours = (command: string[], args: string[], cwd: string, input?: string, timeout?: number) => {
    const program = command[0]!.includes('/') ? path.resolve(root, command[0]!) : command[0]!
    return run([...words(process.env.COUNTERSIGN_FORGE_PREFIX ?? ''), program, ...command.slice(1), ...args], cwd, ourEnv, input, timeout)
  }
  const ourGit = async (...args: string[]) => checked(`git ${args[0]}`, await ours(forge.git, args, folder))
  const api = async (args: string[], body?: unknown) => {
    const text = checked('GitHub', await ours(forge.command, ['api', ...args], root, body === undefined ? undefined : JSON.stringify(body), 120000))
    try { return JSON.parse(text) } catch { throw new Error(`GitHub did not answer with JSON: ${text.slice(0, 200)}`) }
  }

  await mkdir(folder, { recursive: true })
  if (!await access(path.join(folder, 'HEAD')).then(() => true, () => false)) await git(['init', '--quiet', '--bare', '.'])
  await git(['config', 'gc.auto', '0'])
  const refs = (await git(['ls-remote', '--symref', sourceUrl, 'HEAD', 'refs/pull/*/head'])).split('\n')
  const mainRef = refs.map(row => /^ref: (refs\/heads\/\S+)\tHEAD$/.exec(row)?.[1]).find(Boolean)
  if (!mainRef) throw new Error('the source does not name a default branch')
  const main = mainRef.slice('refs/heads/'.length)
  const offered = refs.flatMap(row => /\trefs\/pull\/(\d+)\/head$/.exec(row)?.[1] ?? []).map(Number).sort((a, b) => a - b)
  const numbers = wanted ?? offered, present = numbers.filter(n => offered.includes(n))
  await git(['fetch', '--quiet', '--no-tags', '--no-write-fetch-head', sourceUrl, `+${mainRef}:refs/source/default`,
    ...(wanted ? present.map(n => `+refs/pull/${n}/head:refs/source/pull/${n}`) : offered.length ? ['+refs/pull/*/head:refs/source/pull/*'] : [])])
  await ourGit('fetch', '--quiet', '--no-tags', '--no-write-fetch-head', ourUrl, `+refs/heads/${target.branch}:refs/ours/target`)

  const pulls: Pull[] = []
  for (let page = 1; ; page++) {
    const rows: Pull[] = await api([`repos/${forge.repository}/pulls?state=all&sort=created&direction=asc&per_page=100&page=${page}`])
    pulls.push(...rows); if (rows.length < 100) break
  }

  const commits = async (...range: string[]) => (await git(['rev-list', '--reverse', '--topo-order', ...range])).split('\n').filter(Boolean)
  const show = (commit: string, format: string) => git(['show', '-s', `--format=${format}`, '--date=raw', commit])
  const describe = async (own: string[], number: number) => {
    const authors: string[] = []
    for (const commit of own) { const name = await show(commit, '%an'); if (!authors.includes(name)) authors.push(name) }
    return { title: titleOf(await show(own[0]!, '%s'), number), authors }
  }
  // Decide what to push. A string is the reason to leave the pull request out.
  const prepare = async (number: number): Promise<Plan | string> => {
    const head = await git(['rev-parse', `refs/source/pull/${number}^{commit}`])
    const all = await commits(head, '^refs/source/default')
    if (!all.length) return `nothing left to bring in: the source's ${main} already contains it`
    const plain = await commits('--no-merges', head, '^refs/source/default'), own = plain.length ? plain : all
    const sent = await commits(head, '^refs/ours/target')
    if (!sent.length) return `our ${target.branch} already contains it`
    const about = await describe(own, number)
    // Everything a push would add must be the pull request's own commits.
    if (sent.every(commit => all.includes(commit))) {
      let clean = true
      for (const commit of sent) { const message = await show(commit, '%B'); if (harmless(message) !== message) { clean = false; break } }
      if (clean) return { tip: head, commit: head, how: 'as it was', ...about }
    }
    const base = await run(['git', 'merge-base', 'refs/source/default', head], folder, bareEnv)
    if (base.code) return `it shares no history with the source's ${main}`
    const merged = await run(['git', 'merge-tree', '--write-tree', '--name-only', '--no-messages', `--merge-base=${base.stdout.trim()}`, 'refs/ours/target', head], folder, bareEnv)
    if (merged.code === 1) return `does not apply cleanly to our ${target.branch}: ${line(merged.stdout.split('\n').slice(1).filter(Boolean).join(', '))}`
    const tree = checked('git merge-tree', merged).split('\n')[0]!
    if (tree === await git(['rev-parse', 'refs/ours/target^{tree}'])) return `our ${target.branch} already has this change`
    const first = own[0]!, message = `${harmless(await show(first, '%B')).trim()}\n\n${carriedLine(from, number, head)}`.trim()
    const tip = await git(['commit-tree', tree, '-p', 'refs/ours/target'], {
      GIT_AUTHOR_NAME: await show(first, '%an'), GIT_AUTHOR_EMAIL: await show(first, '%ae'), GIT_AUTHOR_DATE: `@${await show(first, '%ad')}`,
      GIT_COMMITTER_NAME: who.name, GIT_COMMITTER_EMAIL: who.email }, sendable(message) + '\n')
    return { tip, commit: head, how: 'carried over', ...about }
  }
  // A branch without a pull request is what a stop between push and creation
  // leaves. Describe what is on it, not what the source has become since.
  const resume = async (number: number, tip: string, branch: string): Promise<Plan | string> => {
    await ourGit('fetch', '--quiet', '--no-tags', '--no-write-fetch-head', ourUrl, `+refs/heads/${branch}:refs/ours/intake/${number}`)
    const last = /^Carried over from commit ([0-9a-f]{40,64}), pull request (\d+) of (\S+)\.$/.exec((await show(tip, '%B')).split('\n').at(-1)!)
    const carried = last && await show(tip, '%ce') === who.email
    if (carried && (last[3] !== from || Number(last[2]) !== number)) return `our branch ${branch} holds pull request ${last[2]} of ${last[3]}`
    const own = carried ? [tip] : await commits('--no-merges', tip, '^refs/source/default', '^refs/ours/target')
    return { tip, commit: carried ? last[1]! : tip, how: carried ? 'carried over' : 'as it was', ...await describe(own.length ? own : [tip], number) }
  }
  const remember = (ourNumber: number, number: number, about: { commit: string; how: How; title: string }) => {
    if (dryRun || known[ourNumber]) return
    known[ourNumber] = { repository: from, number, account, url: `https://github.com/${from}/pull/${number}`, commit: about.commit, title: about.title, how: about.how }
    atomic(file, known)
  }

  const rows: Row[] = []
  let failures = 0, sent = false
  for (const number of numbers) {
    const branch = `intake/${account}/${number}`
    const row: Row = { number, note: '', title: '' }; rows.push(row)
    if (!present.includes(number)) { row.note = 'the source has no such pull request'; continue }
    if (failures >= 3) { row.note = 'not tried after three failures'; row.failed = true; continue }
    row.title = titleOf(await show(`refs/source/pull/${number}`, '%s'), number)
    try {
      const mine = pulls.filter(p => p.head.ref === branch && p.head.repo && same(p.head.repo.full_name, forge.repository))
      const existing = mine.find(p => p.state === 'open') ?? mine.at(-1)
      if (existing) {
        const saved = known[existing.number] ?? readBody(existing.body ?? '')
        if (saved && (!same(saved.repository, from) || saved.number !== number)) { row.note = `our pull request ${existing.number} from ${branch} holds pull request ${saved.number} of ${saved.repository}`; continue }
        row.ours = existing.number; row.note = 'already there'; row.title = line(existing.title); row.how = saved?.how
        if (saved) remember(existing.number, number, { commit: saved.commit, how: saved.how, title: row.title })
        else { row.note = 'already there, but its body no longer names the source commit; not recorded'; row.failed = true }
        continue
      }
      const found = (await ourGit('ls-remote', ourUrl, `refs/heads/${branch}`)).split('\n').map(text => text.split('\t')).find(([, ref]) => ref === `refs/heads/${branch}`)?.[0]
      const plan = found ? await resume(number, found, branch) : await prepare(number)
      if (typeof plan === 'string') { row.note = plan; continue }
      row.how = plan.how; row.title = plan.title
      if (dryRun) { row.note = found ? 'to be created; branch already there' : 'to be created'; continue }
      const request = { title: sendable(plan.title), head: branch, base: target.branch, body: sendable(bodyOf(from, number, plan)) }
      if (sent) await sleep(2000)
      sent = true
      if (!found) await ourGit('push', ourUrl, `${plan.tip}:refs/heads/${branch}`)
      const created = await api(['-X', 'POST', `repos/${forge.repository}/pulls`, '--input', '-'], request)
      if (!Number.isSafeInteger(created.number)) throw new Error('GitHub did not name the new pull request')
      row.ours = created.number; remember(created.number, number, plan); failures = 0
    } catch (error) { row.note = `failed: ${line(error instanceof Error ? error.message : String(error)).slice(0, 300)}`; row.failed = true; failures++ }
  }
  print(table(rows))
  return rows
}

export function table(rows: Row[]): string {
  const cells = [['source', 'ours', 'how', 'title'], ...rows.map(r => [String(r.number), [r.ours, r.note].filter(Boolean).join(', '), r.how ?? '-', r.title])]
  const width = [0, 1, 2].map(i => Math.max(...cells.map(c => c[i]!.length)))
  return cells.map(c => c.map((text, i) => i < 3 ? text.padEnd(width[i]!) : text).join('  ').trimEnd()).join('\n')
}

export async function intakeCommand(argv: string[]) {
  const usage = 'usage: node src/cli.ts intake --target TARGET --from OWNER/REPO [--pulls 4,7-12] [--dry-run]'
  const options: Record<string, string> = {}
  let dryRun = false
  while (argv.length) {
    const key = argv.shift()!
    if (key === '--dry-run' && !dryRun) { dryRun = true; continue }
    const value = argv.shift()
    if (!['--target', '--from', '--pulls'].includes(key) || !value || value.startsWith('--') || key in options) throw new Error(usage)
    options[key] = value
  }
  if (!options['--target'] || !options['--from']) throw new Error(usage)
  const rows = await intake({ root: process.cwd(), state: '.countersign', target: options['--target'], from: options['--from'], pulls: options['--pulls'], dryRun })
  if (rows.some(row => row.failed)) process.exitCode = 1
}
