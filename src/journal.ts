import { cp, mkdir, readdir, readFile, rm } from 'node:fs/promises'
import { homedir, hostname, userInfo } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { git } from './clerk.ts'
import { Forge } from './forge.ts'
import { plainReason } from './outside.ts'
import type { Context } from './contracts.ts'
import type { Recovery } from './recovery.ts'

export interface PublishSettings { repository: string; branch: string; everyMinutes: number }
const secrets: [string, RegExp][] = [
  ['a private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['a GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,})/],
  ['a GitLab token', /\bglpat-[\w-]{20,}/],
  ['an npm token', /\bnpm_[A-Za-z0-9]{36}\b/],
  ['a SonarQube token', /\bsq[aup]_[a-f0-9]{40}\b/],
  ['an API key', /\b(?:sk-[\w-]{20,}|AIza[\w-]{35}|hf_[A-Za-z0-9]{30,})/],
  ['an AWS key', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['a Slack token', /\bxox[abprs]-[\w-]{10,}/],
  ['a signed web token', /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/],
  ['an authorization header', /\bauthorization["']?\s*[:=]\s*["']?(?:bearer|basic|token)\s+[\w.~+/=-]{12,}/i],
  ['a password in a URL', /\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@"'<>]+:[^\s/@"'<>]+@/i]
]
const word = (text: string) => new RegExp(`(?<![A-Za-z0-9])${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9])`, 'i')

const thisMachine = () => ({ home: homedir(), user: userInfo().username, host: hostname() })

// Names the first file with something that must not be public, and the kind of
// thing; never the thing itself.
export async function scan(folder: string, machine = thisMachine()): Promise<{ file: string; kind: string } | undefined> {
  const checks: [string, RegExp][] = [...secrets, ["this machine's home folder", new RegExp(machine.home.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))],
    ["this machine's user name", word(machine.user)], ...(machine.host && machine.host !== 'localhost' ? [["this machine's host name", word(machine.host)] as [string, RegExp]] : [])]
  for (const entry of (await readdir(folder, { withFileTypes: true, recursive: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(entry.parentPath, entry.name), file = path.relative(folder, full)
    if (entry.isDirectory()) continue
    if (!entry.isFile()) return { file, kind: 'something that is not a plain file' }
    const text = await readFile(full, 'utf8')
    for (const [kind, pattern] of checks) if (pattern.test(text) || pattern.test(file)) return { file, kind }
  }
  return undefined
}

// Commits runs/<run> to a branch of the crew's own repository. Every commit is made
// on the branch as it is on GitHub now, so nothing here needs to survive a crash.
export class Journal {
  readonly ctx: Context
  readonly recovery: Recovery
  readonly settings: PublishSettings
  readonly author: { name: string; email: string }
  readonly now: () => number
  readonly folder: string
  private last?: number
  private stopped = false
  private failing = false
  constructor(ctx: Context, recovery: Recovery, settings: PublishSettings, author: { name: string; email: string }, now: () => number) {
    this.ctx = ctx; this.recovery = recovery; this.settings = settings; this.author = author; this.now = now
    this.folder = path.join(ctx.state, 'publish', settings.repository.replace('/', '-'))
  }
  get due() { return !this.stopped && (this.last === undefined || this.now() - this.last >= this.settings.everyMinutes * 60000) }
  async publish(message: string) {
    if (this.stopped) return
    this.last = this.now()
    const say = (text: string, word: string) => this.ctx.event('crew', text, undefined, { event: word, human: text })
    try {
      const { ctx, folder } = this, { repository, branch } = this.settings, url = `https://github.com/${repository}.git`
      const local = (...args: string[]) => git(ctx, args, folder)
      const outside = (...args: string[]) => new Forge(ctx, this.recovery).git(args, { cwd: folder, repository })
      await mkdir(folder, { recursive: true }); await local('init', '--quiet')
      const refs = (await outside('ls-remote', url, `refs/heads/${branch}`, 'HEAD')).split('\n').filter(Boolean).map(line => line.split(/\s+/)[1])
      const from = refs.includes(`refs/heads/${branch}`) ? `refs/heads/${branch}` : refs.includes('HEAD') ? 'HEAD' : undefined
      let parent = ''
      if (from) {
        await outside('fetch', '--quiet', '--no-tags', url, from)
        parent = await local('rev-parse', 'FETCH_HEAD')
        await local('reset', '--quiet', '--hard', parent); await local('clean', '-ffdxq')
      }
      const target = path.join(folder, 'runs', ctx.run)
      await rm(target, { recursive: true, force: true })
      await cp(path.join(ctx.root, 'runs', ctx.run), target, { recursive: true, filter: file => !file.endsWith('.tmp') })
      const found = await scan(target)
      if (found) { this.stopped = true; await rm(target, { recursive: true, force: true }); return say(`publishing stopped: ${found.file} contains ${found.kind}`, 'done') }
      await local('add', '-A', '-f', '--', `runs/${ctx.run}`)
      const made = await ctx.exec([this.recovery.bins.node, fileURLToPath(new URL('./commit.ts', import.meta.url)), this.recovery.bins.git, folder, this.author.name, this.author.email, new Date(this.now()).toISOString(), parent, message], ctx.root, 'git')
      if (made.exitCode) throw new Error(made.stderr)
      const commit = made.stdout.trim()
      if (commit !== parent) await outside('push', '--quiet', url, `${commit}:refs/heads/${branch}`)
      ctx.event('crew', `published ${commit}`, undefined, { event: 'done', commit, human: this.failing ? 'publishing the log works again' : false })
      this.failing = false
    } catch (error) {
      this.recovery.controller.signal.throwIfAborted()
      if (!this.failing) say(`cannot publish the log, trying again every ${this.settings.everyMinutes} minutes: ${plainReason(error)}`, 'retry')
      this.failing = true
    }
  }
}
