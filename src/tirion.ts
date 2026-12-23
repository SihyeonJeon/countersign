import { CommandSubagentRunner, messageToText } from './omega.ts'
import type { ModelProvider, ModelRequest, Sandbox } from '@future-agi/omega-core'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { atomic, relativeText } from './log.ts'
import type { Context } from './contracts.ts'
import type { Recovery } from './recovery.ts'

export interface AgentAnswer { text: string; files: Record<string, string> }
export class Tirion implements ModelProvider {
  readonly id = 'tirion'
  readonly supports = ['text'] as const
  readonly ctx: Context
  readonly recovery: Recovery
  readonly reviewId: string
  constructor(ctx: Context, recovery: Recovery, reviewId: string) { this.ctx = ctx; this.recovery = recovery; this.reviewId = reviewId }
  private file(role: string, attempt: number, retry: number) { return path.join(this.ctx.state, 'calls', this.reviewId, `${role}-${attempt}-${retry}.json`) }
  async interrupted(role: string, attempt: number): Promise<boolean> {
    return !!await readFile(`${this.file(role, attempt, 0)}.started`, 'utf8').catch(() => '')
      || this.recovery.previous?.pr === this.ctx.pr && this.recovery.previous.step === role && this.recovery.previous.attempt === attempt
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
    const files: Record<string, string> = {}
    if (role === 'pinner') for (const name of [this.ctx.target.publicTest, this.ctx.target.directTest]) {
      try { files[name] = await readFile(path.join(this.ctx.pinner, name), 'utf8') }
      catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error }
    }
    const answer = { text: String(result.final_text ?? ''), files }
    atomic(`${file}.answer`, answer)
    return answer
  }
  async generate(request: ModelRequest) {
    const role = request.agent.id, attempt = Number(request.metadata?.attempt ?? 0), retry = Number(request.metadata?.callTry ?? 0)
    const answer = await this.ctx.activity(`tirion:${role}:${attempt}:${retry}`, async () => {
      const completed = await this.completed(role, attempt, retry)
      if (completed) return completed
      const file = this.file(role, attempt, retry)
      const existing = await readFile(file, 'utf8').catch(() => '')
      if (existing) {
        let terminal: any
        try { terminal = JSON.parse(existing) } catch {}
        if (terminal?.exit_classification && terminal.exit_classification !== 'success') throw new Error(`Tirion ${role} failed: ${terminal.error ?? terminal.exit_classification}`)
      }
      await mkdir(path.dirname(file), { recursive: true })
      atomic(`${file}.started`, { role, attempt })
      const cwd = this.ctx.pinner
      const prompt = request.messages.map(m => `[${m.role}]\n${messageToText(m)}`).join('\n\n')
      const timeoutMs = this.ctx.target.agentTimeoutMs ?? 900000
      const args = ['--in-process', '--session-id', `countersign-${this.reviewId}-${role}`, '--resume-existing',
        '--session-storage-dir', path.join(this.ctx.state, 'sessions', this.reviewId), '--mode', role === 'pinner' ? 'build' : 'ask',
        '--no-subagents', '--format', 'result-json', '--result-file', file, '--timeout', String(Math.ceil(timeoutMs / 1000)), '--prompt', '-']
      let peakRssKb = 0
      const sandbox: Sandbox = { mode: 'none',
        run: async command => {
          const r = await this.recovery.exec([command.command, ...(command.args ?? [])], cwd, 'tirion', command.stdin, timeoutMs + 5000)
          peakRssKb = r.peakRssKb ?? 0
          return { ...r, timedOut: !!r.timedOut }
        }, readFile: f => readFile(path.resolve(cwd, f), 'utf8'),
        writeFile: (f, text) => writeFile(path.resolve(cwd, f), text), listFiles: f => readdir(path.resolve(cwd, f)) }
      const run = await new CommandSubagentRunner().run({ task: prompt, stdin: prompt, profile: {
        id: role, name: role === 'pinner' ? 'Pinner' : 'Clerk', runtime: 'code-agent', command: this.recovery.bins.tirion, args, cwd, timeoutMs: timeoutMs + 5000
      }, sandbox, signal: request.signal, parent: { agentId: role, sessionId: `countersign-${this.reviewId}-${role}` } })
      this.recovery.controller.signal.throwIfAborted()
      let aggregate: any
      try { aggregate = JSON.parse(await readFile(file, 'utf8').catch(() => run.stdout)) } catch {}
      const usage = aggregate?.usage?.turn
      const metrics = { role, attempt, retry, wallMs: run.durationMs, peakRssKb, requests: aggregate?.model_steps ?? null,
        inputTokens: usage?.input_tokens ?? null, cachedTokens: usage?.cached_input_tokens ?? null, outputTokens: usage?.output_tokens ?? null,
        model: aggregate?.effective_model ?? aggregate?.configured_model ?? null, status: run.status }
      this.ctx.event(role, `Tirion call ${run.status}, ${run.durationMs}ms`, undefined, { event: 'done', ...metrics,
        human: role === 'claim' && run.status === 'succeeded' ? `claims: ${JSON.stringify(String(aggregate?.final_text ?? '').slice(0, 2000))} (Tirion, ${(run.durationMs / 1000).toFixed(1)} s, ${usage?.input_tokens?.toLocaleString('en-US') ?? '?'} tokens in, ${usage?.output_tokens?.toLocaleString('en-US') ?? '?'} out)` : role === 'pinner' ? `Tirion ${run.status} (${(run.durationMs / 1000).toFixed(1)} s, ${usage?.input_tokens?.toLocaleString('en-US') ?? '?'} tokens in, ${usage?.output_tokens?.toLocaleString('en-US') ?? '?'} out)` : false,
        humanNext: role === 'claim' && run.status === 'succeeded' ? 'Pinner' : undefined })
      atomic(path.join(this.ctx.artifacts, 'calls', `${role}-${attempt}-${retry}.json`), JSON.parse(relativeText(JSON.stringify({ ...metrics, result: aggregate ?? null, stderr: run.stderr }), this.ctx)))
      if (run.status !== 'succeeded' || aggregate?.exit_classification !== 'success' || aggregate?.exit_code !== 0) throw new Error(`Tirion ${role} failed: ${aggregate?.error ?? run.stderr ?? run.status}`)
      // Some compatible executables write the aggregate only to stdout.
      if (!await readFile(file, 'utf8').catch(() => '')) atomic(file, aggregate)
      const result = await this.completed(role, attempt, retry)
      if (!result) throw new Error('Tirion completed without a valid result')
      return result
    })
    return { content: answer.text, toolCalls: [] }
  }
}
