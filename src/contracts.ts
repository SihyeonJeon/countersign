export interface Target {
  // The repository, its GitHub and its SonarQube are the ones of plug-test/, on this machine:
  // reports have nothing to link to, and their reader stands in the top folder of the clone.
  standIn?: boolean
  pullRequests?: { repository: string; command: string[]; git: string[] }
  commitAs?: { name: string; email: string }
  gate?: { url: string; project: string; pollSeconds: number; waitMinutes: number }
  repository: string
  branch: string
  install: string[]
  publicEntry: string
  publicTest: string
  directTest: string
  excluded: string[]
  maxLines: number
  maxFiles: number
  timeoutMs: number
  agentTimeoutMs?: number
  binaries?: Partial<Record<'git' | 'node' | 'tirion' | 'ps' | 'npm', string>>
}
export interface Fault {
  id: string
  file: string
  line: number
  start: number
  end: number
  replacement: string
  original: string
  description: string
  side: 'base' | 'head'
  alternatives?: string[]
  unseen?: string // for a side of a branch, a limit or a number: what no test has shown if this isn't noticed
}
// unrunnable: no test is asked to execute it, and `noFault` says why nothing can be shown about it.
export interface CodeLine { file: string; line: number; side: 'base' | 'head'; noFault?: string; unrunnable?: boolean }
// What the crew did with one changed file of the pull request; `why` where that needs a reason.
export interface ChangedFile { file: string; status: 'checked' | 'no executable change' | 'excluded' | 'documentation' | 'not checkable'; why?: string }
export interface ClerkResult {
  status: 'ready' | 'out of scope' | 'cannot tell'
  reason?: string
  base: string
  head: string
  diff: string
  files: string[] // the source files to check
  changed?: ChangedFile[] // every changed file; records of earlier versions have none
  lines: CodeLine[]
  faults: Fault[]
  message: string
}
export interface CommandResult {
  exitCode: number
  stdout: string
  stderr: string
  timedOut?: boolean
  durationMs: number
  peakRssKb?: number
}
export type CommandKind = 'target' | 'tirion' | 'git' | 'forge' | 'look' // look: a forge call that only reads
// A command may ask for a multiple of the time limit its caller configured.
export interface Command extends Array<string> { timeoutFactor?: number }
export interface Context {
  root: string
  state: string
  artifacts: string
  pinner: string
  referee: string
  mirror: string
  pr: string
  run: string
  target: Target
  managedTests?: boolean
  reviewId?: string
  testPatterns?: string[]
  forcedReason?: string
  origin?: import('./publication.ts').Origin
  reproduce?: string
  exec: (argv: string[], cwd: string, kind?: CommandKind, stdin?: string) => Promise<CommandResult>
  freeze?: (result: Verdict) => Promise<void>
  event: (role: string, message: string, next?: string, extra?: Record<string, unknown>) => void
  activity: <T>(key: string, fn: () => Promise<T>) => Promise<T>
  // What the journal knows about an activity: begun, complete, or nothing.
  known?: (key: string) => Promise<'started' | 'succeeded' | undefined>
}
export interface CaseFailure {
  input: string
  level: 'public' | 'direct'
  kind?: 'assertion' | 'throw' | 'load' | 'hang' | 'runner'
  import?: string
  before?: string
  after?: string
  error: string
}
// What the restricted process refused to code of the checkout, caught or not.
export interface Refusal {
  file: string        // the test file that ran
  test?: string       // none: while the file loaded, or between tests
  permission: string  // as Node names it, such as FileSystemRead
  target: string
  at?: string         // the innermost line of the checkout that asked
}
export interface TestRun {
  ok: boolean         // about the tests alone; `refusals` is judged apart
  refusals?: Refusal[]
  assertions: number
  tests: number
  names: string[]
  failures: CaseFailure[]
  covered: Record<string, number[]>
  output: string
  durationMs: number
  command?: string
  coverageByLevel?: Partial<Record<'public' | 'direct', Record<string, number[]>>>
}
export interface FaultResult {
  fault: Fault
  status: 'noticed' | 'miss' | 'left out: only throws' | 'left out: only hangs'
  attempts: { replacement: string; run: TestRun }[]
}
export interface Evidence {
  ok: boolean
  reason?: string
  feedback: string
  present: string[]
  omitted: string[]
  missing: CodeLine[]
  survivors: Fault[]
  base?: TestRun
  head?: TestRun
  baseRuns?: TestRun[]
  faults?: FaultResult[]
  noFault?: CodeLine[]
  commands?: string[]
  fingerprint?: string
  lines?: { base: number; head: number }
}
export interface Verdict {
  verdict: 'kept' | 'changed' | 'cannot tell' | 'out of scope'
  reason?: string
  pr: string
  base: string
  head: string
  failures: CaseFailure[]
  evidence: Evidence | null
  noFault: CodeLine[]
  files?: ChangedFile[]
  reproduce: string
  claim?: string
  origin?: import('./publication.ts').Origin
}
