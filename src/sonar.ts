import { clip } from './log.ts'
import type { Target } from './contracts.ts'

export type Gate = NonNullable<Target['gate']>
export interface Finding { rule?: string; component: string; line?: number; message: string }
export interface Condition { status: string; metricKey: string; actualValue?: string; errorThreshold?: string }
export type Range = [first: number, last: number]
// copies: the duplicated lines per file, read only when they fail the gate; null when SonarQube does not tell.
export interface Reading { status: string; conditions: Condition[]; issues: number; findings: Finding[]; truncated: boolean; copies: Record<string, Range[] | null> }
export const copiedLines = 'new_duplicated_lines_density'
export class SonarError extends Error {
  readonly status: number
  constructor(status: number, message: string) { super(message); this.status = status }
}
// 401 and 403 are what a private or half-created project answers.
export const missingProject = (error: unknown): error is SonarError => error instanceof SonarError && [401, 403, 404].includes(error.status)

const unreadable = () => new SonarError(0, 'SonarQube sent an unreadable answer')
// A list that an answer must have.
function rows(value: unknown): any[] {
  if (!Array.isArray(value) || value.some(row => !row || typeof row !== 'object')) throw unreadable()
  return value
}

export class Sonar {
  readonly gate: Gate
  readonly fetcher: typeof fetch
  readonly signal: AbortSignal
  constructor(gate: Gate, signal: AbortSignal, fetcher: typeof fetch = fetch) { this.gate = gate; this.signal = signal; this.fetcher = fetcher }
  private get url() { return this.gate.url.replace(/\/$/, '') }
  private get project() { return encodeURIComponent(this.gate.project) }
  page(number: number) { return `${this.url}/dashboard?id=${this.project}&pullRequest=${number}` }
  private async get(endpoint: string): Promise<any> {
    let response: Response
    try { response = await this.fetcher(`${this.url}/api/${endpoint}`, { signal: AbortSignal.any([this.signal, AbortSignal.timeout(30000)]) }) }
    catch (error) {
      this.signal.throwIfAborted()
      const cause = (error as Error).cause as NodeJS.ErrnoException | undefined
      throw new SonarError(0, `SonarQube doesn't answer (${cause?.code ?? (error as Error).message})`)
    }
    if (!response.ok) throw new SonarError(response.status, `SonarQube answered ${response.status}`)
    let answer: unknown
    try { answer = await response.json() } catch { this.signal.throwIfAborted() }
    if (!answer || typeof answer !== 'object') throw unreadable()
    return answer
  }
  // The analysed commit of every pull request the project knows.
  async analysed(): Promise<Map<number, string>> {
    const list = await this.get(`project_pull_requests/list?project=${this.project}`)
    return new Map(rows(list.pullRequests).map(p => [Number(p.key), String(p.commit?.sha ?? '')]))
  }
  private async duplicated(number: number, file: string): Promise<Range[] | null> {
    const key = `${this.gate.project}:${file}`
    let answer: any
    try { answer = await this.get(`duplications/show?key=${encodeURIComponent(key)}&pullRequest=${number}`) } catch (error) {
      if (!missingProject(error)) throw error
      return error.status === 404 ? [] : null // 404: not a file SonarQube analyses
    }
    const groups = rows(answer.duplications)
    const blocks: Range[] = groups.flatMap(g => rows(g.blocks)).filter(b => answer.files?.[b._ref]?.key === key).map(b => [Number(b.from), Number(b.from) + Number(b.size) - 1])
    if (groups.length && !blocks.length) return null
    const ranges: Range[] = []
    for (const [first, last] of blocks.sort((a, b) => a[0] - b[0])) {
      const before = ranges.at(-1)
      if (before && first <= before[1] + 1) before[1] = Math.max(before[1], last)
      else ranges.push([first, last])
    }
    return ranges
  }
  // Undefined unless the result belongs to exactly this commit, before and after reading it.
  // `files` are the ones to look into when duplicated lines fail the gate. `none`: what
  // SonarQube says instead of OK or ERROR, which is no result of the gate.
  async read(number: number, commit: string, files: string[] = []): Promise<{ reading?: Reading; seen?: string; none?: string }> {
    const seen = (await this.analysed()).get(number)
    if (seen !== commit) return { seen }
    const scope = `pullRequest=${number}`
    const status = (await this.get(`qualitygates/project_status?projectKey=${this.project}&${scope}`)).projectStatus
    if (!status || typeof status !== 'object') throw unreadable()
    if (!['OK', 'ERROR'].includes(status.status)) return { seen, none: clip(String(status.status ?? ''), 40) || 'nothing' }
    const issues = await this.get(`issues/search?componentKeys=${this.project}&${scope}&resolved=false&ps=500`)
    const hotspots = await this.get(`hotspots/search?projectKey=${this.project}&${scope}&status=TO_REVIEW&ps=500`)
    const conditions: Condition[] = rows(status.conditions ?? []), copies: Reading['copies'] = {}
    if (conditions.some(c => typeof c.metricKey !== 'string') || !Number.isFinite(issues.total)) throw unreadable()
    if (conditions.some(c => c.metricKey === copiedLines && c.status !== 'OK')) for (const file of files) copies[file] = await this.duplicated(number, file)
    const again = (await this.analysed()).get(number)
    if (again !== commit) return { seen: again }
    const findings: Finding[] = [...rows(issues.issues), ...rows(hotspots.hotspots)].map(({ rule, component, line, message }) => ({ rule, line, message: String(message), component: String(component).replace(`${this.gate.project}:`, '') }))
    return { seen, reading: { status: status.status, conditions, copies, issues: Number(issues.total), findings, truncated: issues.total > issues.issues.length || (hotspots.paging?.total ?? 0) > hotspots.hotspots.length } }
  }
}
