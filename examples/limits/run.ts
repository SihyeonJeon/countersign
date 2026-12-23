// Reads every example from docs/limits.md, runs it through the crew's own Clerk, Referee and
// verdict, and prints its table row anew: node examples/limits/run.ts
// Only Tirion is missing: the calls that the tests make are those in the page's row.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { availableParallelism, tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkout, clerk } from '../../src/clerk.ts'
import { referee } from '../../src/referee.ts'
import { verdict } from '../../src/verdict.ts'
import type { CommandResult, Context } from '../../src/contracts.ts'

interface Example {
  name: string
  before: string // module.js
  after: string
  tests: string[] // calls; what the old code gives is what the tests expect
  differs?: string // a call that gives something else after the change
}
const here = path.dirname(fileURLToPath(import.meta.url))
// The Clerk's helpers load the compiler; from this cache, as in `npm test`, that's quicker.
process.env.NODE_COMPILE_CACHE ??= path.join(here, '../../node_modules/.cache/compile')

// What the diffs don't show: the other files of an example, before the change and changed by it.
const otherFiles: Record<string, Record<'before' | 'after', Record<string, string>>> = {
  'text file, name put together': { before: { 'help/size.txt': 'Up to 60 cm\n', 'help/weight.txt': 'Up to 20 kg\n' }, after: { 'help/weight.txt': 'Up to 30 kg\n' } },
  'text file, whole folder read': { before: { 'countries/fr.txt': 'France\n' }, after: { 'countries/it.txt': 'Italy\n' } },
  "file the crew can't check": { before: { 'settings.json': '{ "color": "red" }\n' }, after: { 'settings.json': '{ "color": "blue" }\n' } }
}

// The page is the only source of the examples, so whatever can't be read in it is an error.
function readDiff(page: string, { index, 1: diff }: RegExpExecArray) {
  const title = page.slice(0, index).trimEnd().split('\n').at(-1)!, lines = diff!.split('\n')
  assert.match(title, /^\*\*.+\*\*$/, 'a diff has no bold name above it')
  for (const line of lines) assert.match(line, /^[ +-]/, `not a line of a diff, under ${title}`)
  const without = (sign: string) => lines.filter(line => line[0] !== sign).map(line => `${line.slice(1)}\n`).join('')
  return { title: title.slice(2, -2), before: without('+'), after: without('-') }
}
// A `|` inside a cell is written `\|`.
const cells = (line: string) => line.split(/(?<!\\)\|/).map(cell => cell.trim().replaceAll(String.raw`\|`, '|'))
function readRow(line: string, columns: string[]) {
  const row = cells(line), [, name = '', tests = '', , last = ''] = row
  assert.equal(row.length, columns.length, `wrong number of cells: ${line}`)
  const calls = [...tests.matchAll(/`([^`]+)` is `[^`]+`/g)]
  assert.ok(calls.length && calls.map(([text]) => text).join(', ') === tests, `can't read the tests: ${line}`)
  const differs = /^`([^`]+)` was `[^`]+`, is `[^`]+`$/.exec(last)?.[1]
  assert.equal(differs !== undefined, columns[4] === 'Input that shows the difference', `can't read the last column: ${line}`)
  return { name, tests: calls.map(([, call]) => call!), differs }
}
function readExamples(page: string): Example[] {
  const diffs = [...page.matchAll(/^```diff\n([\s\S]*?)\n```$/gm)].map(found => readDiff(page, found))
  const rows = page.split('\n\n').filter(block => block.startsWith('| Example |')).flatMap(table => {
    const [head, , ...lines] = table.trimEnd().split('\n')
    return lines.map(line => readRow(line, cells(head!)))
  })
  const names = rows.map(({ name }) => name)
  assert.deepEqual(diffs.map(({ title }) => title), names.map(name => name.charAt(0).toUpperCase() + name.slice(1)), 'each diff needs a row and each row a diff, in the same order')
  for (const name of Object.keys(otherFiles)) assert.ok(names.includes(name), `no example is called ${name}`)
  return rows.map((row, i) => ({ ...row, before: diffs[i]!.before, after: diffs[i]!.after }))
}


const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'Example', GIT_AUTHOR_EMAIL: 'example@example.invalid', GIT_COMMITTER_NAME: 'Example', GIT_COMMITTER_EMAIL: 'example@example.invalid' }
function command(argv: string[], cwd: string): Promise<CommandResult> {
  const start = Date.now()
  return new Promise(resolve => {
    execFile(argv[0]!, argv.slice(1), { cwd, env, maxBuffer: 8 * 1024 * 1024 }, (error, stdout, stderr) => {
      resolve({ exitCode: error ? typeof error.code === 'number' ? error.code : 1 : 0, stdout, stderr: stderr || (error?.message ?? ''), durationMs: Date.now() - start })
    })
  })
}
async function must(argv: string[], cwd: string): Promise<string> {
  const result = await command(argv, cwd)
  if (result.exitCode) throw new Error(`${argv.join(' ')}: ${result.stderr}`)
  return result.stdout
}
async function put(folder: string, files: Record<string, string>) {
  for (const [file, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(folder, file)), { recursive: true })
    await writeFile(path.join(folder, file), text)
  }
}

const outcome = "const outcome = async call => { try { return inspect(await call()) } catch (e) { return `throws ${e.name}: ${e.message}` } }\n"
const imports = (example: Example) => `import { inspect } from 'node:util'\nimport { ${/export (?:async function|function|const) (\w+)/.exec(example.before)![1]} } from './index.js'\n${outcome}`
// What the code in this folder gives for each call.
async function results(folder: string, example: Example, calls: string[]): Promise<string[]> {
  const code = `${imports(example)}console.log(JSON.stringify([${calls.map(call => `await outcome(() => ${call})`).join(', ')}]))`
  return JSON.parse(await must([process.execPath, '--input-type=module', '--eval', code], folder))
}

const code = (text: string) => `\`${text.replaceAll('|', String.raw`\|`)}\``
async function row(example: Example, root: string): Promise<string> {
  const origin = path.join(root, 'origin'), git = (...args: string[]) => must(['git', ...args], origin)
  await put(origin, { 'package.json': '{ "type": "module" }\n', 'index.js': "export * from './module.js'\n", 'module.js': example.before, ...otherFiles[example.name]?.before })
  await git('init', '-b', 'main'); await git('add', '.'); await git('commit', '-m', 'before')
  const calls = [...example.tests, ...(example.differs ? [example.differs] : [])]
  const before = await results(origin, example, calls)
  await git('checkout', '-b', 'change')
  await put(origin, { 'module.js': example.after, ...otherFiles[example.name]?.after })
  await git('add', '.'); await git('commit', '-m', 'after'); await git('update-ref', 'refs/pull/1/head', 'HEAD')
  const after = await results(origin, example, calls)

  const ctx: Context = {
    root, state: path.join(root, 'state'), artifacts: path.join(root, 'artifacts'), pinner: path.join(root, 'pinner'), referee: path.join(root, 'referee'), mirror: path.join(root, 'mirror.git'),
    pr: 'example/limits#1', run: 'limits', event: () => {}, activity: (_key, fn) => fn(), exec: command,
    target: { repository: origin, branch: 'main', install: [], publicEntry: 'index.js', publicTest: 'public.test.mjs', directTest: 'direct.test.mjs', excluded: [], maxLines: 300, maxFiles: 10, timeoutMs: 5000 }
  }
  const scope = await clerk(ctx)
  await checkout(ctx, scope.base, ctx.pinner)
  await put(ctx.pinner, { 'public.test.mjs': `import { test } from 'node:test'\nimport assert from 'node:assert/strict'\n${imports(example)}`
    + example.tests.map((call, i) => `test(${JSON.stringify(call)}, async () => assert.equal(await outcome(() => ${call}), ${JSON.stringify(before[i])}))\n`).join('') })
  const evidence = await referee(ctx, scope), result = verdict(ctx, scope, evidence)

  const tests = example.tests.map((call, i) => `${code(call)} is ${code(before[i]!)}`).join(', ')
  let last: string
  if (example.differs) last = `${code(example.differs)} was ${code(before.at(-1)!)}, is ${before.at(-1) === after.at(-1) ? 'the same' : code(after.at(-1)!)}`
  else last = `${evidence.ok ? 'once' : 'three times'} | ${(result.reason ?? '').split('\n')[0]!.replaceAll('|', String.raw`\|`)}`
  return `| ${example.name} | ${tests} | ${result.verdict} | ${last} |`
}

async function main() {
  const list = readExamples(await readFile(path.join(here, '../../docs/limits.md'), 'utf8')), rows: Promise<string>[] = [], root = await mkdtemp(path.join(tmpdir(), 'countersign-limits-'))
  try {
    let next = 0
    const work = async () => { while (next < list.length) { const i = next++; await (rows[i] = row(list[i]!, path.join(root, String(i)))) } }
    await Promise.all(Array.from({ length: Math.min(8, Math.max(2, availableParallelism())) }, work))
    for (const line of await Promise.all(rows)) console.log(line)
  } finally { await rm(root, { recursive: true, force: true }) }
}
await main()
