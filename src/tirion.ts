import { CommandSubagentRunner, messageToText } from './omega.ts'
import type { ModelProvider, ModelRequest, Sandbox } from '@future-agi/omega-core'
import { lstat, mkdir, readFile, readdir, writeFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { atomic, relativeText } from './log.ts'
import type { Context } from './contracts.ts'
import { tirionFailure, Unavailable } from './outside.ts'
import { changedFiles, unexpected } from './policy.ts'
import type { Recovery } from './recovery.ts'

// `rejected` keeps what the session changed beyond its two files: the checkout it
// left is not looked at again.
export interface AgentAnswer { text: string; files: Record<string, string>; rejected?: string[] }
// What an attempt that was cut off finds to go on with.
export interface Left { session: boolean; present: string[]; absent: string[] }
export class Tirion implements ModelProvider {
  readonly id = 'tirion'
  readonly supports = ['text'] as const
  readonly ctx: Context
  readonly recovery: Recovery
  readonly reviewId: string
  begin = () => {}    // called when a call really starts, not when a saved answer is adopted
  answered = () => {} // called when one succeeded
  constructor(ctx: Context, recovery: Recovery, reviewId: string) { this.ctx = ctx; this.recovery = recovery; this.reviewId = reviewId }
  private file(role: string, attempt: number, retry: number) { return path.join(this.ctx.state, 'calls', this.reviewId, `${role}-${attempt}-${retry}.json`) }
  async interrupted(role: string, attempt: number): Promise<boolean> {
    return !!await readFile(`${this.file(role, attempt, 0)}.started`, 'utf8').catch(() => '')
      || this.recovery.previous?.pr === this.ctx.pr && this.recovery.previous.step === role && this.recovery.previous.attempt === attempt
  }
  // The checkout serves every review of the target. A note beside it says whose
  // unfinished tests are in it; when it is released they are kept in the state folder.
  private get ownerFile() { return `${this.ctx.pinner}.owner` }
  private kept(attempt: number) { return `${this.file('pinner', attempt, 0)}.kept` }
  own(attempt: number) { atomic(this.ownerFile, `${this.reviewId}:${attempt}`, true) }
  async release(attempt: number, files?: Record<string, string>) {
    atomic(this.kept(attempt), files ?? await this.testFiles())
    await rm(this.ownerFile, { force: true })
  }
  async unfinished(attempt: number): Promise<Record<string, string> | undefined> {
    if (!await this.interrupted('pinner', attempt)) return undefined
    if (await readFile(this.ownerFile, 'utf8').catch(() => '') === `${this.reviewId}:${attempt}`) return this.testFiles()
    return readFile(this.kept(attempt), 'utf8').then(text => JSON.parse(text), () => undefined)
  }
  private session(role: string) { return `countersign-${this.reviewId}-${role}` }
  private get sessions() { return path.join(this.ctx.state, 'sessions', this.reviewId) }
  // Tirion 0.6.0 names a file after the session's id once the session exists.
  async left(files: Record<string, string>): Promise<Left> {
    const names = [this.ctx.target.publicTest, this.ctx.target.directTest], saved = await readdir(this.sessions).catch(() => [])
    return { session: saved.some(name => name.includes(this.session('pinner'))), present: names.filter(name => name in files), absent: names.filter(name => !(name in files)) }
  }
  private async testFiles(): Promise<Record<string, string>> {
    const files: Record<string, string> = {}
    for (const name of [this.ctx.target.publicTest, this.ctx.target.directTest]) {
      const file = path.join(this.ctx.pinner, name)
      try { if ((await lstat(file)).isFile()) files[name] = await readFile(file, 'utf8') }
      catch (error) { if (!['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException).code!)) throw error }
    }
    return files
  }
  async completed(role: string, attempt: number, retry = 0): Promise<AgentAnswer | undefined> {
    const file = this.file(role, attempt, retry)
    const saved = await readFile(`${file}.answer`, 'utf8').catch(() => undefined)
    if (saved) return JSON.parse(saved)
    // Tirion publishes its own aggregate before exiting. Adopt that result if the
    // crew died in the small interval before our activity was committed.
    const raw = await readFile(file, 'utf8').catch(() => undefined)
    if (!raw) return undefined
    let result: any
    try { result = JSON.parse(raw) } catch { return undefined }
    if (result.exit_classification !== 'success' || result.exit_code !== 0) return undefined
    const answer: AgentAnswer = { text: String(result.final_text ?? ''), files: {} }
    if (role === 'pinner') {
      answer.files = await this.testFiles()
      answer.rejected = (await changedFiles(this.ctx)).filter(file => !(file in answer.files)).slice(0, 20).map(unexpected)
    }
    atomic(`${file}.answer`, answer)
    return answer
  }
  async generate(request: ModelRequest) {
    const role = request.agent.id, attempt = Number(request.metadata?.attempt ?? 0), retry = Number(request.metadata?.callTry ?? 0)
    const answer = await this.ctx.activity(`tirion:${role}:${attempt}:${retry}`, async () => {
      const completed = await this.completed(role, attempt, retry)
      if (completed) return completed
      const file = this.file(role, attempt, retry)
      await rm(file, { force: true }) // what an earlier failed call left says nothing now
      this.begin()
      await mkdir(path.dirname(file), { recursive: true })
      atomic(`${file}.started`, { role, attempt })
      const cwd = this.ctx.pinner
      const prompt = request.messages.map(m => `[${m.role}]\n${messageToText(m)}`).join('\n\n')
      const timeoutMs = this.ctx.target.agentTimeoutMs ?? 900000
      const args = ['--in-process', '--session-id', this.session(role), '--resume-existing',
        '--session-storage-dir', this.sessions, '--mode', role === 'pinner' ? 'build' : 'ask',
        '--no-subagents', '--format', 'result-json', '--result-file', file, '--timeout', String(Math.ceil(timeoutMs / 1000)), '--prompt', '-']
      let peakRssKb = 0, exitCode = 0, timedOut = false
      const sandbox: Sandbox = { mode: 'none',
        run: async command => {
          const r = await this.recovery.exec([command.command, ...(command.args ?? [])], cwd, 'tirion', command.stdin, timeoutMs + 5000)
          peakRssKb = r.peakRssKb ?? 0; exitCode = r.exitCode; timedOut = !!r.timedOut
          return { ...r, timedOut: !!r.timedOut }
        }, readFile: f => readFile(path.resolve(cwd, f), 'utf8'),
        writeFile: (f, text) => writeFile(path.resolve(cwd, f), text), listFiles: f => readdir(path.resolve(cwd, f)) }
      const run = await new CommandSubagentRunner().run({ task: prompt, stdin: prompt, profile: {
        id: role, name: role === 'pinner' ? 'Pinner' : 'Clerk', runtime: 'code-agent', command: this.recovery.bins.tirion, args, cwd, timeoutMs: timeoutMs + 5000
      }, sandbox, signal: request.signal, parent: { agentId: role, sessionId: this.session(role) } })
      this.recovery.controller.signal.throwIfAborted()
      let aggregate: any
      try { aggregate = JSON.parse(await readFile(file, 'utf8').catch(() => run.stdout)) } catch {}
      const usage = aggregate?.usage?.turn
      const metrics = { role, attempt, retry, wallMs: run.durationMs, peakRssKb, requests: aggregate?.model_steps ?? null,
        inputTokens: usage?.input_tokens ?? null, cachedTokens: usage?.cached_input_tokens ?? null, outputTokens: usage?.output_tokens ?? null,
        model: aggregate?.effective_model ?? aggregate?.configured_model ?? null, status: run.status }
      const tokens = usage ? `, ${(usage.input_tokens ?? 0).toLocaleString('en-US')} tokens in, ${(usage.output_tokens ?? 0).toLocaleString('en-US')} out` : ''
      const succeeded = run.status === 'succeeded' && aggregate?.exit_classification === 'success' && aggregate.exit_code === 0
      this.ctx.event(role, `Tirion call ${run.status}, ${run.durationMs}ms`, undefined, { event: 'done', ...metrics,
        human: !succeeded ? false : role === 'claim' ? `claims: ${JSON.stringify(String(aggregate?.final_text ?? '').slice(0, 2000))} (Tirion, ${(run.durationMs / 1000).toFixed(1)} s${tokens})` : `Tirion answered (${(run.durationMs / 1000).toFixed(1)} s${tokens})`,
        humanNext: role === 'claim' && succeeded ? 'Pinner' : undefined })
      atomic(path.join(this.ctx.artifacts, 'calls', `${role}-${attempt}-${retry}.json`), JSON.parse(relativeText(JSON.stringify({ ...metrics, error: aggregate?.error, stderr: run.stderr.slice(0, 1000) }), this.ctx)))
      if (!succeeded) {
        await rm(file, { force: true })
        const { reason, unclear } = tirionFailure({ code: Number(aggregate?.exit_code ?? exitCode), ms: run.durationMs, timedOut: timedOut || aggregate?.exit_classification !== 'connection_lost' && run.durationMs >= timeoutMs,
          classification: aggregate?.exit_classification, outcome: aggregate?.outcome?.reason, error: aggregate?.error ? String(aggregate.error.message ?? aggregate.error) : undefined, stderr: run.stderr })
        throw new Unavailable(reason, unclear)
      }
      this.answered()
      // Some compatible executables write the aggregate only to stdout.
      if (!await readFile(file, 'utf8').catch(() => '')) atomic(file, aggregate)
      const result = await this.completed(role, attempt, retry)
      if (!result) throw new Error('Tirion completed without a valid result')
      return result
    })
    return { content: answer.text, toolCalls: [] }
  }
}
