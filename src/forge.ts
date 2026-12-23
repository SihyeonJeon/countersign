import { access } from 'node:fs/promises'
import { constants } from 'node:fs'
import path from 'node:path'
import type { Context } from './contracts.ts'
import type { Recovery } from './recovery.ts'
import { githubText, sendable, Unavailable } from './outside.ts'

export interface Pull {
  number: number; title: string; body: string; state: string; merged_at?: string | null; merged?: boolean; merge_commit_sha?: string | null; html_url: string
  head: { ref: string; sha: string; repo: { full_name: string } | null }; base: { ref: string; sha: string }; labels?: (string | { name: string })[]
}
export interface Comment { id: number; body: string; html_url: string; user?: { login: string } | null; created_at?: string; updated_at?: string }
// Every call to GitHub goes through here: `command` for the API, `git` for pushes and lookups.
export class Forge {
  readonly ctx: Context
  readonly recovery: Recovery
  constructor(ctx: Context, recovery: Recovery) { this.ctx = ctx; this.recovery = recovery }
  // Every text for GitHub: cleaned, then checked by the same gate intake uses.
  text(text: string) {
    const roots = [this.ctx.root, this.ctx.state, this.ctx.artifacts]
    return sendable(githubText(text, roots), roots)
  }
  get number() { return Number(this.ctx.pr.split('#')[1]) }
  async run(command: string[], args: string[], options: { body?: unknown; cwd?: string; repository?: string } = {}) {
    let program = command[0]!
    if (!path.isAbsolute(program)) {
      const candidates = program.includes('/') ? [path.resolve(this.ctx.root, program)] : (process.env.PATH ?? '').split(path.delimiter).filter(Boolean).map(p => path.join(p, program))
      let found: string | undefined
      for (const file of candidates) { try { await access(file, constants.X_OK); found = file; break } catch {} }
      if (!found) throw new Unavailable(`cannot run ${program}`)
      program = found
    }
    const stdin = options.body === undefined ? undefined : JSON.stringify(options.body, (_key, value) => typeof value === 'string' ? this.text(value) : value)
    const reads = options.body === undefined && args[0] !== 'push'
    return this.recovery.exec([program, ...command.slice(1), ...args], options.cwd ?? this.ctx.root, reads ? 'look' : 'forge', stdin, 120000, options.repository ?? this.ctx.target.pullRequests!.repository)
  }
  async api(endpoint: string, method?: string, body?: unknown): Promise<any> {
    const { command, repository } = this.ctx.target.pullRequests!
    const result = await this.run(command, ['api', ...(method ? ['-X', method] : []), `repos/${repository}/${endpoint}`, ...(body ? ['--input', '-'] : [])], { body })
    let value: any
    try { value = JSON.parse(result.stdout) } catch { throw new Unavailable(`GitHub does not answer: ${(result.stderr || result.stdout || 'no output').trim()}`) }
    if (result.exitCode || result.timedOut) {
      const status = Number(value?.status)
      if (endpoint.endsWith('/merge') && [405, 409].includes(status)) return { merged: false, message: value.message }
      const text = `GitHub: ${value?.message ?? (result.stderr.trim() || 'no answer')}`
      // These say something is wrong with this request; waiting does not change it.
      if ([404, 410, 422].includes(status)) throw new Error(text)
      throw new Unavailable(text)
    }
    return value
  }
  pull(): Promise<Pull> { return this.api(`pulls/${this.number}`) }
  private async pages(endpoint: string): Promise<any[]> {
    const result: any[] = []
    for (let page = 1; ; page++) {
      const rows: any[] = await this.api(`${endpoint}per_page=100&page=${page}`)
      result.push(...rows); if (rows.length < 100) return result
    }
  }
  // The account our comments are written by. A credential that belongs to no account
  // may not ask; then the account of `commitAs` counts.
  async account(): Promise<string> {
    const result = await this.run(this.ctx.target.pullRequests!.command, ['api', 'user'])
    let value: any
    try { value = JSON.parse(result.stdout) } catch { throw new Unavailable(`GitHub does not answer: ${(result.stderr || 'no output').trim()}`) }
    if (!result.exitCode && typeof value?.login === 'string') return value.login
    if ([403, 404].includes(Number(value?.status))) return this.ctx.target.commitAs!.name
    throw new Unavailable(`GitHub: ${value?.message ?? (result.stderr.trim() || 'no answer')}`)
  }
  comments(): Promise<Comment[]> { return this.pages(`issues/${this.number}/comments?`) }
  open(): Promise<Pull[]> { return this.pages('pulls?state=open&sort=created&direction=asc&') }
  async git(args: string[], options: { cwd?: string; repository?: string } = {}) {
    const result = await this.run(this.ctx.target.pullRequests!.git, args, options)
    if (result.exitCode || result.timedOut) throw new Unavailable(`git ${args[0]}: ${(result.stderr || result.stdout || 'no answer').trim().replaceAll('\n', ' ')}`)
    return result.stdout.trim()
  }
  async tip(branch: string) { return (await this.git(['ls-remote', this.ctx.target.repository, `refs/heads/${branch}`])).split(/\s+/)[0] ?? '' }
}
