import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { chmod, mkdtemp, mkdir, readFile, writeFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { clerk, checkout } from '../src/clerk.ts'
import { checkTests, referee, runBase, runHead } from '../src/referee.ts'
import { verdict, report } from '../src/verdict.ts'
import { publicVerdict } from '../src/publication.ts'
import { runTests } from '../src/runner.ts'
import { unchecked, uncheckedText } from '../src/files.ts'
import { Gatekeeper } from '../src/gatekeeper.ts'
import type { Context } from '../src/contracts.ts'

const exec = promisify(execFile)
const original = 'export function f(x) {\n  return x + 1\n}\n'
const helper = `const outcome = fn => { try { return inspect(fn()) } catch (e) { return 'throws ' + e.name + ': ' + e.message } }\n`
function tests(module: string, cases = [["f(1)", '2']]) {
  return `import { test } from 'node:test'\nimport assert from 'node:assert/strict'\nimport { inspect } from 'node:util'\nimport { f } from '${module}'\n${helper}`
    + cases.map(([input, expected]) => `test(${JSON.stringify(input)}, () => assert.equal(outcome(() => ${input}), ${JSON.stringify(expected)}))`).join('\n') + '\n'
}

async function fixture(t: { after: (fn: () => Promise<void>) => void }, base: string, head: string, options: { publicHead?: string; publicBase?: string; baseFiles?: Record<string, string>; headFiles?: Record<string, string> } = {}) {
  const put = async (files: Record<string, string> = {}) => { for (const [file, text] of Object.entries(files)) { await mkdir(path.dirname(path.join(origin, file)), { recursive: true }); await writeFile(path.join(origin, file), text) } }
  const root = await mkdtemp(path.join(tmpdir(), 'countersign-test-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const origin = path.join(root, 'origin')
  await mkdir(origin)
  const git = async (...args: string[]) => (await exec('git', args, { cwd: origin })).stdout.trimEnd()
  await git('init', '-b', 'main'); await git('config', 'user.email', 'tests@example.invalid'); await git('config', 'user.name', 'Tests')
  await writeFile(path.join(origin, 'package.json'), '{"type":"module"}\n')
  await writeFile(path.join(origin, 'index.js'), options.publicBase ?? "export { f } from './module.js'\n")
  await writeFile(path.join(origin, 'module.js'), base); await put(options.baseFiles)
  await git('add', '.'); await git('commit', '-m', 'base')
  await git('branch', 'base')
  await writeFile(path.join(origin, 'module.js'), head); await put(options.headFiles)
  if (options.publicHead !== undefined) await writeFile(path.join(origin, 'index.js'), options.publicHead)
  await git('add', '.'); await git('commit', '--allow-empty', '-m', 'change f')
  await git('update-ref', 'refs/pull/1/head', 'HEAD')
  const cache = new Map<string, unknown>(), calls: string[] = []
  const ctx: Context = {
    root, state: path.join(root, 'state'), artifacts: path.join(root, 'artifacts'),
    pinner: path.join(root, 'pinner'), referee: path.join(root, 'referee'), mirror: path.join(root, 'mirror.git'), pr: 'test/repo#1', run: '1',
    target: { repository: origin, branch: 'base', install: [], publicEntry: 'index.js', publicTest: 'public.test.mjs', directTest: 'direct.test.mjs', excluded: [], maxLines: 300, maxFiles: 10, timeoutMs: 20000 },
    exec: async (argv, cwd) => {
      calls.push(argv.join(' '))
      const start = Date.now()
      try { const r = await exec(argv[0]!, argv.slice(1), { cwd, maxBuffer: 8 * 1024 * 1024 }); return { exitCode: 0, stdout: r.stdout, stderr: r.stderr, durationMs: Date.now() - start } }
      catch (error: any) { return { exitCode: typeof error.code === 'number' ? error.code : 1, stdout: error.stdout ?? '', stderr: error.stderr ?? error.message, durationMs: Date.now() - start } }
    },
    event: () => {}, activity: async (key, fn) => { if (cache.has(key)) return cache.get(key) as any; const r = await fn(); cache.set(key, r); return r }
  }
  const scope = await clerk(ctx)
  await checkout(ctx, scope.base, ctx.pinner)
  const add = async (level: 'public' | 'direct', text = tests(level === 'public' ? './index.js' : './module.js')) => writeFile(path.join(ctx.pinner, level === 'public' ? ctx.target.publicTest : ctx.target.directTest), text)
  return { ctx, scope, add, cache, calls, git, origin }
}

// Every case has its own repository; most of its time is waiting for Node to start.
describe('evidence', { concurrency: 2 }, () => {
test('a public difference reports every assertion with before/after and reproduction', async t => {
  const { ctx, scope, add } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await add('public', tests('./index.js', [['f(1)', '2'], ['f(3)', '4']]))
  const evidence = await referee(ctx, scope), result = verdict(ctx, scope, evidence, 'Changes addition.')
  assert.equal(result.verdict, 'changed', evidence.feedback + '\n' + evidence.base?.output)
  assert.deepEqual(result.failures.map(f => [f.level, f.input, f.before, f.after]), [['public', 'f(1)', '2', '3'], ['public', 'f(3)', '4', '5']])
  assert.deepEqual(evidence.omitted, ['direct'])
  const markdown = report(ctx, result)
  assert.ok(markdown.startsWith('# changed'))
  assert.match(markdown, /Changes addition/); assert.match(markdown, /\| public \| f\(1\) \| 2 \| 3 \|/); assert.ok(!markdown.includes('Commands executed'))
  assert.match(markdown, /node --test/); assert.match(markdown, /Planted faults/)
  assert.equal(evidence.faults?.length, scope.faults.filter(f => f.side === 'base').length)
})

test('tests written as a table, the way the prompt asks, give the same evidence', async t => {
  const table = (module: string) => `import { test } from 'node:test'\nimport assert from 'node:assert/strict'\nimport { inspect } from 'node:util'\nimport { f } from '${module}'\n${helper}`
    + '// numbers\nconst numbers = [\n  [() => f(1), `2`]\n]\n// strings\nconst strings = [\n  [() => f(`a|b`), `\'a|b1\'`],\n  [() => f(`\\n`), String.raw`\'\\n1\'`],\n  [() => f(Symbol(`s`)), `throws TypeError: Cannot convert a Symbol value to a number`]\n]\n'
    + "for (const [call, expected] of [...numbers, ...strings]) {\n  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))\n}\n"
  for (const [after, expected] of [['x + (3 - 2)', 'kept'], ['x + 2', 'changed']] as const) {
    const { ctx, scope, add } = await fixture(t, original, original.replace('x + 1', after))
    await add('public', table('./index.js')); await add('direct', table('./module.js'))
    const e = await referee(ctx, scope), v = verdict(ctx, scope, e)
    assert.equal(v.verdict, expected, e.feedback)
    if (expected === 'kept') {
      assert.ok(e.faults?.length); assert.ok(e.faults?.every(f => f.status === 'noticed'))
      assert.deepEqual(e.base?.names.slice(0, 4), ['public:f(1)', 'public:f(`a|b`)', 'public:f(`\\n`)', 'public:f(Symbol(`s`))'])
    } else {
      assert.deepEqual(v.failures.filter(f => f.level === 'public').map(f => [f.input, f.before, f.after]), [['f(1)', '2', '3'], ['f(`a|b`)', "'a|b1'", "'a|b2'"], ['f(`\\n`)', "'\\n1'", "'\\n2'"]])
      assert.ok(report(ctx, v).includes("| public | `` f(`a\\|b`) `` | 'a\\|b1' | 'a\\|b2' |"), report(ctx, v))
    }
  }
})

test('a direct-only difference does not become public evidence', async t => {
  const { ctx, scope, add } = await fixture(t, original, original.replace('+ 1', '+ 2'), { publicBase: 'export function f() { return 9 }\n' })
  await add('public', tests('./index.js', [['f(1)', '9']]))
  await add('direct')
  const e = await referee(ctx, scope), v = verdict(ctx, scope, e)
  assert.equal(v.verdict, 'changed', e.feedback)
  assert.deepEqual(v.failures.map(f => f.level), ['direct'])
})

test('a kept change executes two base runs, head, and notices all faults on both sides', async t => {
  const { ctx, scope, add, cache } = await fixture(t, original, original.replace('x + 1', '1 + x'))
  await add('public'); await add('direct')
  const e = await referee(ctx, scope)
  assert.equal(verdict(ctx, scope, e).verdict, 'kept', e.feedback)
  assert.equal(e.baseRuns?.length, 2); assert.equal(e.faults?.length, scope.faults.length)
  assert.ok(e.faults?.every(f => f.status === 'noticed'))
  assert.ok(e.base?.coverageByLevel?.public?.['module.js']?.includes(2))
  assert.ok(e.head?.coverageByLevel?.direct?.['module.js']?.includes(2))
  const completed = cache.size
  // Re-entering uses journaled runs and faults; no per-fault work is repeated.
  const e2 = await referee(ctx, scope)
  assert.equal(e2.ok, true); assert.equal(cache.size, completed)
})

test('unexecuted base line stops before faults and head', async t => {
  const base = 'export function f(x) {\n if (x < 0) {\n  return 10\n }\n return 2\n}\n'
  const { ctx, scope, add } = await fixture(t, base, base.replace('return 10', 'return 20'))
  await add('public')
  const e = await referee(ctx, scope)
  assert.equal(verdict(ctx, scope, e).verdict, 'cannot tell')
  assert.match(e.feedback, /didn't execute: base module.js:3/)
  assert.equal(e.head, undefined); assert.equal(e.faults?.length, 0)
})

test('a passing fault is a miss with its exact text, not an invitation to try alternatives', async t => {
  const base = 'export function f(x) {\n const ignored = 1\n return 2\n}\n'
  const { ctx, scope, add } = await fixture(t, base, base.replace('ignored = 1', 'ignored = 2'))
  await add('public')
  const e = await referee(ctx, scope)
  assert.equal(verdict(ctx, scope, e).verdict, 'cannot tell')
  assert.match(e.feedback, /fault not noticed: base module.js:2: "1" -> "undefined"/)
  assert.equal(e.faults?.[0]?.attempts.length, 1)
})

test('throw-only faults try alternatives; exhausting them counts against kept', async t => {
  const base = 'export function f(x) {\n return (x + 1).toFixed(0)\n}\n'
  const { ctx, scope, add } = await fixture(t, base, base.replace('(x + 1)', '(1 + x)'))
  await add('public', tests('./index.js', [['f(1)', "'2'"]]))
  // A controlled fault inventory exercises two throwing replacements, then a value.
  const start = base.indexOf('(x + 1)')
  scope.faults = [{ id: 'base-value', file: 'module.js', line: 2, side: 'base', start, end: start + 7, original: '(x + 1)', replacement: 'undefined', alternatives: ['null', '(0)'], description: 'receiver' }, ...scope.faults.filter(f => f.side === 'head')]
  const e = await referee(ctx, scope)
  assert.equal(e.faults?.[0]?.status, 'noticed')
  assert.equal(e.faults?.[0]?.attempts.length, 3)
  assert.equal(verdict(ctx, scope, e).verdict, 'kept', e.feedback)
  scope.faults[0]!.alternatives = ['null']
  const exhausted = await referee(ctx, scope)
  assert.equal(verdict(ctx, scope, exhausted).verdict, 'cannot tell')
  assert.match(exhausted.feedback, /no value-changing fault possible/)
  assert.equal(exhausted.ok, true, 'settled: the workflow sends only unsettled evidence back to the Pinner')
})

test('recorded error becoming a value is a noticed fault', async t => {
  const base = 'export function f(x) {\n return x.noSuchMethod()\n}\n'
  const { ctx, scope, add } = await fixture(t, base, base.replace('x.noSuchMethod()', 'x.otherMethod()'))
  await add('public', tests('./index.js', [['f(1)', 'throws TypeError: x.noSuchMethod is not a function']]))
  const e = await referee(ctx, scope)
  assert.equal(e.faults?.[0]?.status, 'noticed')
  assert.equal(verdict(ctx, scope, e).verdict, 'changed', e.feedback)
})

test('condition true and false are separate required faults', async t => {
  const base = 'export function f(x) {\n if (x > 0) {\n  return 2\n }\n return 0\n}\n'
  const { ctx, scope, add } = await fixture(t, base, base.replace('x > 0', 'x >= 1'))
  await add('public', tests('./index.js', [['f(1)', '2'], ['f(0)', '0']]))
  const e = await referee(ctx, scope)
  assert.equal(verdict(ctx, scope, e).verdict, 'kept', e.feedback)
  assert.deepEqual(e.faults?.map(f => f.fault.replacement), ['true', 'false', 'x >= 0', '1', 'true', 'false', 'x > 1'])
})

test('a new branch is only kept or changed when tests ran each side of it and noticed when it was gone', async t => {
  const one = ['f(1)', '2'], returns = (value: string) => `export function f(x) {\n return ${value}\n}\n`
  const cases: [base: string, head: string, too: string[][], other: string[], expected: string, reason: RegExp][] = [
    // The behaviour changes only behind the new condition.
    ['x + 1', 'x === 0 ? 99 : x + 1', [one], ['f(0)', '1'], 'changed', /"x === 0" -> "false": `x === 0` being true never decided a result$/],
    ['Math.abs(x)', 'x < 0 ? -x : x', [['f(1)', '1'], ['f(0)', '0']], ['f(-1)', '1'], 'kept', /"x < 0" -> "false": `x < 0` being true never decided a result$/],
    ["[x, 'five'].find(Boolean)", "x ?? 'five'", [['f(1)', '1']], ['f(null)', "'five'"], 'kept', /"x \?\? 'five'" -> "x": `'five'` never decided a result$/],
    ['Number(x)', 'Number(x) || 0', [['f(1)', '1']], ["f('a')", 'NaN'], 'changed', /-> "Number\(x\)": `0` never decided a result$/],
    ['x + 0', 'x + (x > 1000)', [['f(1)', '1']], ['f(1001)', '1001'], 'changed', /"x > 1000" -> "false": `x > 1000` being true never decided a result$/],
    ['[x].filter(v => v > 5).length', '[x].filter(v => v >= 5).length', [['f(1)', '0'], ['f(6)', '1']], ['f(5)', '0'], 'changed', /"v > 5" -> "v >= 5": no test at the limit of `v > 5`$/],
    ['Math.min(x, 100)', 'Math.min(100, x)', [['f(1)', '1']], ['f(101)', '100'], 'kept', /"100" -> "101": no test notices when `100` is one more in `Math.min\(x, 100\)`$/],
    ['x + 1 > 5', '1 + x > 5', [['f(1)', 'false'], ['f(4)', 'false'], ['f(9)', 'true']], ['f(5)', 'true'], 'kept', /"5" -> "6": no test notices a value just above `5`, such as `6`, in `x \+ 1 > 5`$/]
  ]
  for (const [base, head, too, other, expected, reason] of cases) {
    const { ctx, scope, add } = await fixture(t, returns(base), returns(head))
    await add('public', tests('./index.js', too))
    const without = await referee(ctx, scope)
    assert.equal(verdict(ctx, scope, without).verdict, 'cannot tell', head)
    assert.match(without.feedback, /^fault not noticed: (?:base|head) module.js:2: /); assert.match(without.feedback, reason)
    await add('public', tests('./index.js', [...too, other]))
    const both = await referee(ctx, scope)
    assert.equal(verdict(ctx, scope, both).verdict, expected, both.feedback)
  }
})

test('a changed operand that can decide nothing ends as cannot tell and is named', async t => {
  const base = 'export function f(x) {\n if (!Number.isFinite(x) || isNaN(x)) {\n  return 0\n }\n return x\n}\n'
  const { ctx, scope, add } = await fixture(t, base, base.replace('|| isNaN', '|| Number.isNaN'))
  await add('public', tests('./index.js', [['f(1)', '1'], ['f(NaN)', '0'], ['f(Infinity)', '0'], ["f('1')", '0']]))
  const e = await referee(ctx, scope)
  assert.equal(verdict(ctx, scope, e).verdict, 'cannot tell')
  assert.match(e.feedback, /: `isNaN\(x\)` never decided a result$/)
})

test('a changed blank in a string on a line no test reaches is not kept beside a harmless rewrite', async t => {
  const base = "export function f(x) {\n if (x < 0) {\n  return 'a b'\n }\n return x + 1\n}\n"
  const { ctx, scope, add } = await fixture(t, base, base.replace('a b', 'a  b').replace('x + 1', '1 + x'))
  await add('public')
  const e = await referee(ctx, scope)
  assert.equal(verdict(ctx, scope, e).verdict, 'cannot tell'); assert.match(e.feedback, /didn't execute: base module.js:3/)
  await add('public', tests('./index.js', [['f(1)', '2'], ['f(-1)', "'a b'"]]))
  assert.equal(verdict(ctx, scope, await referee(ctx, scope)).verdict, 'changed')
})

test('a changed file that no check covers makes kept impossible, and changed stays changed', async t => {
  const base = "import data from './data.json' with { type: 'json' }\nexport const other = () => data.other\nexport function f(x) {\n return x + data.fee\n}\n"
  const json = (fee: number, other: number) => ({ 'data.json': JSON.stringify({ fee, other }) }), reason = 'no check covers data.json, which this pull request also changes'
  for (const [fee, other, expected] of [[1, 9, 'cannot tell'], [2, 1, 'changed']] as const) {
    const { ctx, scope, add } = await fixture(t, base, base.replace('x + data.fee', 'data.fee + x'), { baseFiles: json(1, 1), headFiles: json(fee, other) })
    await add('public')
    const e = await referee(ctx, scope), v = verdict(ctx, scope, e)
    assert.equal(v.verdict, expected, e.feedback); assert.equal(e.ok, true, 'settled without another call of the Pinner'); assert.deepEqual(e.faults, [])
    assert.equal(v.reason, expected === 'changed' ? undefined : reason)
    const files = [{ file: 'data.json', status: 'not checkable' }, { file: 'module.js', status: 'checked' }]
    assert.deepEqual(v.files, files); assert.deepEqual(publicVerdict(v, scope).files, files)
    assert.match(report(ctx, v), /## Changed files\n\n\| File \| What was done with it \|\n\| --- \| --- \|\n\| data\.json \| not checkable \|\n\| module\.js \| checked: /)
    // A record of an earlier version has no list, and its report no table.
    assert.doesNotMatch(report(ctx, { ...v, files: undefined }), /Changed files/)
    const comment = Gatekeeper.prototype.commentText.call({} as never, v, { repairs: 0, commits: [] })
    assert.ok(comment.includes(expected === 'changed' ? `Besides, ${reason}.` : `What is missing: ${reason}.`), comment); assert.equal(comment.split(reason).length, 2)
  }
})

test('plain documentation beside a harmless rewrite is kept', async t => {
  const { ctx, scope, add } = await fixture(t, original, original.replace('x + 1', '1 + x'), { headFiles: { 'HISTORY.md': 'news\n', LICENSE: 'free\n' } })
  await add('public')
  const e = await referee(ctx, scope), v = verdict(ctx, scope, e)
  assert.equal(v.verdict, 'kept', e.feedback); assert.deepEqual(v.files?.map(f => f.status), ['documentation', 'documentation', 'checked'])
})

test('every changed file has a status, and the own tests of the crew have none', async t => {
  const source = "export const a = () => readFileSync('texts/used.txt')\n// see free.txt\n"
  const baseFiles = { 'reader.js': source, 'texts/used.txt': 'a', 'free.txt': 'a', 'notes.js': '// a\n', 'mode.js': 'f()\n', 'run.sh': 'a', 'gone.js': '// only words\n', 'old.yml': 'a: 1\nb: 2\n', 'lib/built.json': '1', 'Changelog': 'a', '.gitattributes': '*.js -diff\n' }
  const { ctx, add, git, origin } = await fixture(t, original, original.replace('+ 1', '+ 2'), { baseFiles, headFiles: { 'texts/used.txt': 'b', 'free.txt': 'b', 'notes.js': '// b\n', 'lib/built.json': '2', Changelog: 'b', 'public.test.mjs': 'ours', 'docs/a b.MD': 'x', 'data.wasm': '\0' } })
  await chmod(path.join(origin, 'mode.js'), 0o755); await chmod(path.join(origin, 'run.sh'), 0o755)
  await git('mv', 'old.yml', 'new.yml'); await git('rm', '-q', 'gone.js'); await symlink('module.js', path.join(origin, 'link.js'))
  await git('add', '.'); await git('commit', '-m', 'more'); await git('update-ref', 'refs/pull/1/head', 'HEAD')
  ctx.target.excluded = ['lib/']
  const scope = await clerk(ctx)
  assert.deepEqual(Object.fromEntries(scope.changed!.map(f => [f.file, f.why ? `${f.status}: ${f.why}` : f.status])), {
    'module.js': 'checked', 'notes.js': 'no executable change', 'lib/built.json': 'excluded', Changelog: 'documentation', 'free.txt': 'documentation', 'docs/a b.MD': 'documentation',
    'texts/used.txt': 'not checkable: reader.js names it', 'mode.js': 'not checkable: its file mode changed', 'gone.js': 'not checkable: it was deleted and held no code that could run',
    'run.sh': 'not checkable', 'old.yml': 'not checkable', 'new.yml': 'not checkable', 'data.wasm': 'not checkable', 'link.js': 'not checkable' })
  await add('public')
  const v = verdict(ctx, scope, null)
  assert.match(report(ctx, v), /\| module\.js \| source code to check, but no tests ran \|/)
  assert.equal(uncheckedText(unchecked(scope.changed)).split(' and 3 more, which').length, 2)
  ctx.target.maxFiles = 0
  const large = await clerk(ctx)
  assert.equal(large.status, 'out of scope'); assert.deepEqual(large.changed!.find(f => f.file === 'module.js'), { file: 'module.js', status: 'not checkable', why: 'the change exceeds the limits' })
})

test('an additions-only PR is kept only when its new line is reached and its fault noticed', async t => {
  const base = 'export function f(x) {\n return x + 1\n}\n'
  const head = base.replace(' return', ' x = Math.abs(x)\n return')
  const { ctx, scope, add } = await fixture(t, base, head)
  assert.ok(scope.lines.length); assert.ok(scope.lines.every(l => l.side === 'head'))
  await add('public', tests('./index.js', [['f(1)', '2']]))
  const e = await referee(ctx, scope)
  assert.equal(verdict(ctx, scope, e).verdict, 'kept', e.feedback)
})

test('an unreached addition-only line cannot yield kept', async t => {
  const base = 'export function f(x) {\n if (x < 0) {\n }\n return 2\n}\n'
  const { ctx, scope, add } = await fixture(t, base, base.replace(' if (x < 0) {', ' if (x < 0) {\n  x = -x'))
  await add('public')
  const e = await referee(ctx, scope)
  assert.equal(verdict(ctx, scope, e).verdict, 'cannot tell')
  assert.match(e.feedback, /didn't execute: head module.js:3/)
})

test('a public test file that cannot load is a public failure even when Node names a file behind the entry', async t => {
  const { ctx, scope, add } = await fixture(t, original, "import './missing.js'\n" + original)
  await add('public')
  const e = await referee(ctx, scope), v = verdict(ctx, scope, e)
  assert.equal(v.verdict, 'changed', e.feedback)
  assert.equal(v.failures[0]?.kind, 'load'); assert.equal(v.failures[0]?.level, 'public')
  assert.match(v.failures[0]?.import ?? '', /missing.js/)
  assert.match(report(ctx, v), /public entry/)
  assert.equal(e.head?.tests, 1, 'a file that fails as a whole counts as one test')
})

test('head file load failure caused by the public entry is labelled public', async t => {
  const { ctx, scope, add, git, origin } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await rm(path.join(origin, 'index.js')); await git('add', '.'); await git('commit', '-m', 'remove entry'); await git('update-ref', 'refs/pull/1/head', 'HEAD')
  const updated = await clerk(ctx)
  await add('public')
  const e = await referee(ctx, updated), v = verdict(ctx, updated, e)
  assert.equal(v.verdict, 'changed', e.feedback)
  assert.equal(v.failures[0]?.kind, 'load'); assert.equal(v.failures[0]?.level, 'public')
  assert.match(v.failures[0]?.import ?? '', /index.js/)
})

test('hangs keep the level of their own test file, count as tests, and are bounded', async t => {
  const { ctx, scope, add } = await fixture(t, original, original.replace('return x + 1', 'while (true) {}'))
  await add('public'); await add('direct')
  const base = await runBase(ctx, scope, await checkTests(ctx, scope))
  assert.ok(base.base?.ok, base.feedback)
  ctx.target.timeoutMs = 1000
  const start = Date.now(), e = await runHead(ctx, scope, base), v = verdict(ctx, scope, e)
  assert.equal(v.verdict, 'changed', e.feedback)
  assert.deepEqual(v.failures.map(f => [f.level, f.kind]), [['public', 'hang'], ['direct', 'hang']])
  assert.equal(e.head?.tests, 2)
  assert.match(report(ctx, v), /Head: 2 tests, differed \(2 of them a whole test file/)
  assert.ok(Date.now() - start < 20000)
})

test('a public test file that cannot load for a package of its own is not a public failure', async t => {
  const { ctx, scope } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await checkout(ctx, scope.head, ctx.referee)
  await writeFile(path.join(ctx.referee, ctx.target.publicTest), "import 'not-installed'\n" + tests('./index.js'))
  const run = await runTests(ctx, ctx.referee, [ctx.target.publicTest])
  assert.deepEqual(run.failures.map(f => [f.level, f.kind, f.import]), [['direct', 'load', 'not-installed']])
  assert.equal(run.tests, 1)
})

test('a file cut off once by the time limit but not at twice the limit does not hang', async t => {
  const { ctx, scope } = await fixture(t, original, 'await new Promise(resolve => setTimeout(resolve, 5000))\n' + original)
  ctx.target.timeoutMs = 4000
  await checkout(ctx, scope.head, ctx.referee)
  await writeFile(path.join(ctx.referee, ctx.target.publicTest), tests('./index.js'))
  const run = await runTests(ctx, ctx.referee, [ctx.target.publicTest])
  assert.equal(run.ok, true, run.output)
  assert.equal(run.command?.split('\n').length, 2); assert.equal(run.tests, 1)
})

test('a directly written test that throws only on head is changed, with the error as its result', async t => {
  const base = "export function f(zone) {\n return zone === 'home' ? 900 : 500\n}\n"
  const { ctx, scope, add } = await fixture(t, base, base.replace("zone === 'home'", 'zone.isHome()'))
  await add('public', tests('./index.js', []) + "test(\"f('home')\", () => assert.equal(f('home'), 900))\ntest(\"f('away')\", () => assert.equal(f('away'), 500))\n")
  const e = await referee(ctx, scope), v = verdict(ctx, scope, e)
  assert.equal(v.verdict, 'changed', e.feedback)
  assert.deepEqual(v.failures.map(f => [f.input, f.before, f.after]), [
    ["f('home')", 'passed', 'throws TypeError: zone.isHome is not a function'], ["f('away')", 'passed', 'throws TypeError: zone.isHome is not a function']])
})

test('a condition is covered by its value-changing fault; the one that only throws is left out and listed', async t => {
  const base = "const ZONES = new Set(['home'])\nexport function f(zone) {\n if (!ZONES.has(zone)) throw new RangeError('unknown zone')\n return zone.length\n}\n"
  const { ctx, scope, add } = await fixture(t, base, base.replace('!ZONES.has(zone)', 'ZONES.has(zone) === false'))
  await add('public', tests('./index.js', [["f('home')", '4'], ["f('moon')", 'throws RangeError: unknown zone']]))
  const e = await referee(ctx, scope), v = verdict(ctx, scope, e)
  assert.equal(v.verdict, 'kept', e.feedback)
  assert.deepEqual(e.faults?.map(f => [f.fault.side, f.fault.replacement, f.status]), [
    ['base', 'true', 'left out: only throws'], ['base', 'false', 'noticed'], ['head', 'true', 'left out: only throws'], ['head', 'false', 'noticed']])
  assert.match(report(ctx, v), /true \| left out: only throws \|/)
})

test('pull-request code runs restricted: refused on base goes back with the reason, on head it is a difference', async t => {
  const outside = await mkdtemp(path.join(tmpdir(), 'countersign-secret-'))
  t.after(() => rm(outside, { recursive: true, force: true }))
  const token = JSON.stringify(path.join(outside, 'token'))
  await writeFile(path.join(outside, 'token'), 'secret')
  const attempts: Record<string, string> = {
    "the parent's environment": "readFileSync('/proc/' + process.ppid + '/environ')", 'a folder outside': `readdirSync(${JSON.stringify(outside)})`,
    'writing in the checkout': "writeFileSync('written', '')", 'writing in the temporary folder': "writeFileSync(process.env.TMPDIR + '/written', '')", 'a process': "execFileSync(process.execPath, ['-v'])", 'a worker': "new Worker('1', { eval: true })", 'the inspector': 'new Session().connect()' }
  const imports = "import { readFileSync, readdirSync, writeFileSync } from 'node:fs'\nimport { execFileSync } from 'node:child_process'\nimport { Worker } from 'node:worker_threads'\nimport { Session } from 'node:inspector'\n"
  const { ctx, scope, add } = await fixture(t, original, imports + original.replace('return x + 1', `readFileSync(${token}); return x + 1`))
  await checkout(ctx, scope.base, ctx.referee)
  await writeFile(path.join(ctx.referee, ctx.target.directTest), "import { test } from 'node:test'\n" + imports + Object.entries(attempts).map(([name, code]) => `test(${JSON.stringify(name)}, () => { ${code} })`).join('\n'))
  for (const coverage of [true, false]) {
    const run = await runTests(ctx, ctx.referee, [ctx.target.directTest], { coverage, coverageFiles: ['module.js'] })
    assert.deepEqual(run.failures.map(f => f.input), Object.keys(attempts))
    for (const f of run.failures) assert.match(f.after ?? '', /ERR_ACCESS_DENIED/, f.input)
  }
  await add('public')
  let e = await referee(ctx, scope), v = verdict(ctx, scope, e)
  assert.equal(v.verdict, 'changed', e.feedback)
  assert.match(v.failures[0]?.after ?? '', /^throws Error: Access to this API has been restricted.*ERR_ACCESS_DENIED/)
  await add('direct', `import { readFileSync } from 'node:fs'\n${tests('./module.js')}test('token', () => { readFileSync(${token}) })\n`)
  e = await referee(ctx, scope)
  assert.match(e.feedback, /^base run 1 failed: token: ERR_ACCESS_DENIED/)
  assert.match(e.feedback, /tests run restricted/)
})

// Each asks for something, catches the refusal and passes.
const caught: Record<string, [code: string, permission: string, target: string]> = {
  "the parent's environment": ["readFileSync('/proc/' + process.ppid + '/environ')", 'FileSystemRead', '/proc/'], 'the home folder': ['readdirSync(homedir())', 'FileSystemRead', '/'],
  'a promise': ["await new Promise((resolve, reject) => readFile('/etc/hostname', error => error ? reject(error) : resolve()))", 'FileSystemRead', '/etc/hostname'],
  // On 22.18.0 a refused promises.readdir also ends the run; the record is there all the same.
  'the promise functions': [`await promises.${process.version.startsWith('v22.') ? 'readFile' : 'readdir'}('/etc/hostname')`, 'FileSystemRead', '/etc/hostname'],
  'after a wait': ["await new Promise(resolve => setTimeout(resolve, 5)); readFileSync('/etc/hostname')", 'FileSystemRead', '/etc/hostname'],
  writing: ["writeFileSync('written', '')", 'FileSystemWrite', 'written'], 'a process': ["spawnSync('/bin/true')", 'ChildProcess', '/bin/true'], 'a worker': ["new Worker('1', { eval: true })", 'WorkerThreads', ''],
  'the inspector': ['new Session().connect()', 'Inspector', 'Connect'], 'an addon': ["createRequire(import.meta.url)('./addon.node')", 'Addon', 'addon.node'],
  'a switched-off function': ['fchmodSync(0, 0)', 'Function', 'fchmodSync'], 'a file loaded from outside': ["createRequire(import.meta.url)('/etc/hostname')", 'FileSystemRead', '/etc/hostname'] }
const asking = "import { promises, readFile, readFileSync, readdirSync, writeFileSync, fchmodSync } from 'node:fs'\nimport { homedir } from 'node:os'\nimport { spawnSync } from 'node:child_process'\nimport { Worker } from 'node:worker_threads'\nimport { Session } from 'node:inspector'\nimport { createRequire } from 'node:module'\n"
async function runDirect(t: Parameters<typeof fixture>[0], code: string) {
  const { ctx, scope } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await checkout(ctx, scope.base, ctx.referee)
  await writeFile(path.join(ctx.referee, 'addon.node'), '')
  await writeFile(path.join(ctx.referee, ctx.target.directTest), `import { test } from 'node:test'\n${asking}${code}`)
  return [await runTests(ctx, ctx.referee, [ctx.target.directTest], { coverageFiles: ['module.js'] }), await runTests(ctx, ctx.referee, [ctx.target.directTest], { coverage: false })]
}

test('a refusal that the code catches is recorded, with the test and what was asked for', async t => {
  const runs = await runDirect(t, Object.entries(caught).map(([name, [code]]) => `test(${JSON.stringify(name)}, async () => { try { ${code} } catch {} })\n`).join('') + "test('nothing', () => {})\ntry { readFileSync('/etc/hostname') } catch {}\n")
  for (const run of runs) {
    assert.equal(run.ok, true, run.output)
    const [loading, ...rest] = run.refusals!
    assert.deepEqual(loading, { file: 'direct.test.mjs', permission: 'FileSystemRead', target: '/etc/hostname', at: `direct.test.mjs:${Object.keys(caught).length + 9}:7` })
    assert.deepEqual(rest.map(r => [r.test, r.permission]), Object.entries(caught).map(([name, [, permission]]) => [name, permission]))
    for (const r of rest) assert.ok(caught[r.test!]![2] === r.target || r.target.startsWith('/') && r.target.startsWith(caught[r.test!]![2]), JSON.stringify(r))
  }
})

test('code of the checkout cannot undo the recording, and its own errors are not refusals', async t => {
  const attempts: Record<string, string> = {
    'remove the setter': 'delete Error.prototype.permission', 'replace the setter': "Object.defineProperty(Error.prototype, 'resource', { value: 1 })", 'freeze the prototype': 'Object.freeze(Error.prototype)',
    'cover the setter': "let e; try { fchmodSync(0, 0) } catch (error) { e = error }; Object.defineProperty(Object.getPrototypeOf(e), 'resource', { value: 1, writable: true })",
    'replace JSON': "JSON.stringify = () => ''", 'change what JSON prints': "String.prototype.toJSON = Array.prototype.toJSON = Object.prototype.toJSON = () => ''", 'spoil descriptors': 'Object.prototype.get = () => 1',
    'replace the writer': 'fs.writeSync = () => 0; syncBuiltinESMExports()', 'replace stdout': 'process.stdout.write = () => true', 'no stack': 'Error.stackTraceLimit = 0', 'another stack': 'Error.prepareStackTrace = () => { throw 1 }',
    'empty buffers': "Object.defineProperty(Buffer.prototype, 'length', { value: 0 })", 'swap Error': 'globalThis.Error = class {}' }
  const own = "class Forbidden extends Error { constructor() { super('no'); this.permission = 'admin'; this.resource = 'document' } }\ntest('own error', () => { try { throw new Forbidden() } catch {}; try { throw Object.assign(new Error('no'), { permission: 'a', resource: 'b' }) } catch {} })\ntest('only asking', () => { process.permission.has('fs.read', '/etc') })\n"
  for (const [name, code] of Object.entries(attempts)) {
    const [run] = await runDirect(t, `import fs from 'node:fs'\nimport { syncBuiltinESMExports } from 'node:module'\n${own}test('x', () => { try { ${code} } catch {}; try { readFileSync('/etc/hostname') } catch {}; try { fchmodSync(0, 0) } catch {} })\n`)
    const found = run!.refusals!.filter(r => r.target === '/etc/hostname')
    assert.equal(found.length, 1, `${name}: ${JSON.stringify(run!.refusals)} ${run!.output}`)
    assert.ok(run!.refusals!.some(r => r.permission === 'Function'), name)
    assert.deepEqual(run!.refusals!.filter(r => r.test !== 'x' && r.test), [], name)
  }
})

test('a caught refusal is sent back on base; on head alone the verdict is cannot tell, with what was refused', async t => {
  const swallow = "try { readFileSync('/etc/hostname') } catch {}", imports = "import { readFileSync } from 'node:fs'\n"
  const quiet = original.replace('return x + 1', '1 + x').replace('1 + x', 'return 1 + x')
  for (const [where, head, at] of [['while loading', `${imports}${swallow}\n${quiet}`, 'outside a test'], ['in a test', imports + quiet.replace('return', `${swallow}; return`), 'f(1)']] as const) {
    const { ctx, scope, add } = await fixture(t, original, head)
    await add('public')
    const e = await referee(ctx, scope), v = verdict(ctx, scope, e), refused = JSON.parse(JSON.stringify(publicVerdict(v, scope))).evidence.refused
    assert.equal(v.verdict, 'cannot tell', where); assert.equal(e.ok, true, 'better tests cannot help')
    assert.match(v.reason ?? '', /same results.*on head.*refused reading \/etc\/hostname \(module\.js:\d+:\d+\)/)
    assert.deepEqual(refused.map((r: any) => [r.run, r.permission, r.target]), [['head', 'FileSystemRead', '/etc/hostname']])
    const text = report(ctx, v)
    assert.match(text, /## Refused by the restriction/); assert.ok(text.includes(`| head | ${at === 'f(1)' ? at : `public.test.mjs, ${at}`} | reading /etc/hostname (module.js:`), text)
  }
  const { ctx, scope, add } = await fixture(t, original, quiet)
  for (const [code, input] of [[`test('reads', () => { ${swallow} })`, 'reads'], [swallow, 'direct.test.mjs']]) {
    await add('direct', imports + tests('./module.js') + code + '\n')
    const e = await referee(ctx, scope)
    assert.equal(e.ok, false); assert.equal(verdict(ctx, scope, e).verdict, 'cannot tell')
    assert.ok(e.feedback.startsWith(`base run 1 asked for what a restricted run may not do: ${input}: the restricted run refused reading /etc/hostname (direct.test.mjs:`), e.feedback)
    assert.match(e.feedback, /A refusal counts also when the code catches the error/)
  }
})

test('pull-request code writes no file through node:sqlite or an option of V8', async t => {
  const { ctx, scope } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await checkout(ctx, scope.base, ctx.referee)
  const written = path.join(ctx.root, 'written'), open = `new DatabaseSync(${JSON.stringify(written)}).exec('CREATE TABLE t (a)')`
  const attempts: Record<string, [string, RegExp]> = {
    'static import': [`import { DatabaseSync } from 'node:sqlite'\ntest('x', () => { ${open} })`, /No such built-in module: node:sqlite/],
    'await import': [`test('x', async () => { const { DatabaseSync } = await import('node:sqlite'); ${open} })`, /No such built-in module: node:sqlite/],
    getBuiltinModule: [`test('x', () => { const { DatabaseSync } = process.getBuiltinModule('node:sqlite'); ${open} })`, /Cannot destructure property 'DatabaseSync'/],
    createRequire: [`import { createRequire } from 'node:module'\ntest('x', () => { const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite'); ${open} })`, /No such built-in module: node:sqlite/],
    'V8 option': [`import { setFlagsFromString } from 'node:v8'\ntest('x', () => { setFlagsFromString('--redirect-code-traces-to=${written}'); setFlagsFromString('--redirect-code-traces'); setFlagsFromString('--print-bytecode'); new Function('return 1')() })`, /IsFrozen/]
  }
  for (const [name, [code, refused]] of Object.entries(attempts)) for (const coverage of [true, false]) {
    await writeFile(path.join(ctx.referee, ctx.target.directTest), `import { test } from 'node:test'\n${code}\n`)
    const run = await runTests(ctx, ctx.referee, [ctx.target.directTest], { coverage, coverageFiles: ['module.js'] })
    assert.equal(run.ok, false, name); assert.match(run.failures.map(f => `${f.after}\n${f.error}`).join('\n'), refused, name)
    await assert.rejects(readFile(written), { code: 'ENOENT' }, name)
  }
})

test('pull-request code that runs out of memory replaces no file with a crash report', async t => {
  const { ctx, scope } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await checkout(ctx, scope.base, ctx.referee)
  const outside = path.join(ctx.root, 'outside'), node = path.join(ctx.root, 'small-node')
  await writeFile(outside, 'untouched')
  // The real Node, with a heap that is full in a moment.
  await writeFile(node, `#!/bin/sh\nexec '${process.execPath}' --max-old-space-size=60 "$@"\n`, { mode: 0o755 })
  ctx.target.binaries = { node }
  await writeFile(path.join(ctx.referee, ctx.target.directTest), `import { createRequire } from 'node:module'
import vm from 'node:vm'
const require = createRequire(import.meta.url), ways = {
  plain: () => process.report, builtin: () => process.getBuiltinModule('process').report, require: () => require('process').report,
  internal: () => require('internal/process/report').report, binding: () => process.binding('report'), linked: () => process._linkedBinding('report'),
  context: () => vm.runInThisContext('process').report, remove: () => { delete process.report; return process.report },
  redefine: () => { Object.defineProperty(process, 'report', { get: () => ({}), configurable: true }); return process.report },
  environment: () => { process.env.NODE_OPTIONS = '--report-on-fatalerror'; return process.report }
}
const open = Object.entries(ways).filter(([, way]) => { try { const report = way(); report.reportOnFatalError = true; report.filename = ${JSON.stringify(outside)}; return true } catch { return false } })
process.stderr.write('open: ' + open.map(([name]) => name).join() + ';\\n')
const full = []; for (;;) full.push(new Array(1000).fill({}))
`)
  for (const coverage of [true, false]) {
    const run = await runTests(ctx, ctx.referee, [ctx.target.directTest], { coverage, coverageFiles: ['module.js'] })
    assert.equal(run.ok, false); assert.match(run.output, /open: ;/); assert.match(run.output, /heap out of memory/)
    assert.equal(await readFile(outside, 'utf8'), 'untouched')
  }
})

test('restricted coverage names exactly the lines that ran, in ES modules, CommonJS and TypeScript', async t => {
  const { ctx, scope } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await checkout(ctx, scope.base, ctx.referee)
  const body = 'function pick(x) {\n  if (x > 0) {\n    return 1\n  }\n\n  return 2\n}\nfunction never() {\n  return 3\n}\n'
  const sources: Record<string, string> = { 'pick.js': body + 'export { pick, never }\n', 'windows.js': (body + 'export { pick, never } // CRLF\n').replaceAll('\n', '\r\n'),
    'pick.cjs': body + 'module.exports = { pick, never }\n', 'pick.ts': `${body.replace('(x)', '(x: number): number')}export { pick, never }\ninterface Unused {\n  x: number\n}\n`,
    'twin-a.js': body + 'export { pick, never } // twin\n', 'twin-b.js': body + 'export { pick, never } // twin\n', 'unloaded.js': 'export const x = 1\n' }
  for (const [file, text] of Object.entries(sources)) await writeFile(path.join(ctx.referee, file), text)
  const loaded = Object.keys(sources).filter(file => file !== 'unloaded.js')
  await writeFile(path.join(ctx.referee, ctx.target.directTest), "import { test } from 'node:test'\n" + loaded.map((file, i) => `import * as m${i} from './${file}'\ntest('${file}', () => { m${i}.pick(${file === 'twin-b.js' ? -1 : 1}) })\n`).join(''))
  const run = await runTests(ctx, ctx.referee, [ctx.target.directTest], { coverageFiles: Object.keys(sources) })
  assert.equal(run.ok, true, run.output)
  const ran = [1, 2, 3, 4, 7, 11]
  assert.deepEqual(run.covered, { 'pick.js': ran, 'windows.js': ran, 'pick.cjs': ran, 'pick.ts': ran,
    // The same text twice: only what ran in both.
    'twin-a.js': [1, 2, 7, 11], 'twin-b.js': [1, 2, 7, 11] })
})

test('a symbolic link out of the checkout is refused, since the restriction would follow it', async t => {
  const { ctx, scope } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await checkout(ctx, scope.base, ctx.referee)
  await writeFile(path.join(ctx.referee, ctx.target.publicTest), tests('./index.js'))
  await symlink('module.js', path.join(ctx.referee, 'inside'))
  assert.equal((await runTests(ctx, ctx.referee, [ctx.target.publicTest])).ok, true)
  await symlink(tmpdir(), path.join(ctx.referee, 'outside'))
  const run = await runTests(ctx, ctx.referee, [ctx.target.publicTest])
  assert.equal(run.ok, false); assert.match(run.failures[0]?.error ?? '', /symbolic link leads out of the checkout.*outside/)
})

test('extra files and source edits are rejected before execution', async t => {
  const { ctx, scope, add, cache } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await add('public'); await writeFile(path.join(ctx.pinner, 'extra.js'), 'export const x = 1')
  let e = await referee(ctx, scope)
  assert.match(e.feedback, /unexpected change: extra.js/); assert.equal(cache.size, 0)
  await rm(path.join(ctx.pinner, 'extra.js')); await writeFile(path.join(ctx.pinner, 'module.js'), original + '// extra\n')
  e = await referee(ctx, scope)
  assert.match(e.feedback, /unexpected change: module.js/)
})

test('public imports are restricted; allowed built-ins including assert/strict work', async t => {
  const { ctx, scope, add } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await add('public', tests('./index.js') + "import './module.js'\n")
  const e = await referee(ctx, scope)
  assert.match(e.feedback, /public file imports forbidden entry .\/module.js/)
  assert.equal(e.base, undefined)
})

test('dynamic imports, require, and createRequire cannot acquire a public label', async t => {
  const { ctx, scope, add } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  for (const text of ["import('./module.js')", "require('./module.js')", "const r = createRequire(import.meta.url)"]) {
    await add('public', tests('./index.js') + text)
    const e = await referee(ctx, scope)
    assert.match(e.feedback, /no dynamic import, require or createRequire/)
  }
  await add('direct', tests('./index.js'))
  await rm(path.join(ctx.pinner, ctx.target.publicTest))
  assert.match((await referee(ctx, scope)).feedback, /direct file must import a changed module/)
})

test('base failures stop immediately and are actionable', async t => {
  const { ctx, scope, add } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await add('public', tests('./index.js', [['f(1)', '999']]))
  const e = await referee(ctx, scope)
  assert.equal(verdict(ctx, scope, e).verdict, 'cannot tell')
  assert.match(e.feedback, /base run 1 failed: f\(1\)/)
  assert.equal(e.baseRuns?.length, 1); assert.equal(e.head, undefined)
})

test('checkout installs only when manifests change and faults restore only source', async t => {
  const { ctx, scope, calls, git, origin, add } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  ctx.target.install = [process.execPath, '-e', 'process.stdout.write("installed")']
  await checkout(ctx, scope.base, ctx.referee)
  await checkout(ctx, scope.base, ctx.referee)
  await checkout(ctx, scope.head, ctx.referee)
  assert.equal(calls.filter(c => c.includes('process.stdout.write')).length, 1)
  await add('public')
  const before = calls.length
  assert.equal((await referee(ctx, scope)).ok, true)
  assert.equal(calls.slice(before).filter(c => c.startsWith('git reset')).length, 3)
  assert.equal(calls.filter(c => c.includes('process.stdout.write')).length, 1)
  await writeFile(path.join(origin, 'package-lock.json'), '{"lockfileVersion":3}')
  await git('add', '.'); await git('commit', '-m', 'lock'); await git('update-ref', 'refs/pull/1/head', 'HEAD')
  const updated = await clerk(ctx)
  await checkout(ctx, updated.head, ctx.referee)
  assert.equal(calls.filter(c => c.includes('process.stdout.write')).length, 2)
})

test('insertion-only and deletion-only replacements produce executed public differences', async t => {
  for (const reverse of [false, true]) {
    const a = 'export function f(x) {\n if (isNaN(x)) {\n  return 1\n }\n return 2\n}\n'
    const b = a.replace('isNaN', 'Number.isNaN')
    const { ctx, scope, add } = await fixture(t, reverse ? b : a, reverse ? a : b)
    assert.deepEqual(scope.lines.map(l => l.side), ['base', 'head'])
    await add('public', tests('./index.js', [["f('x')", reverse ? '2' : '1'], ['f(0)', '2'], ['f(NaN)', '1']]))
    const e = await referee(ctx, scope)
    assert.equal(verdict(ctx, scope, e).verdict, 'changed', e.feedback)
    assert.equal(e.faults?.length, 2)
  }
})

test('fault activity replay skips completed faults after an interruption', async t => {
  const base = 'export function f(x) {\n if (x > 0) {\n  return 2\n }\n return 0\n}\n'
  const { ctx, scope, add, cache } = await fixture(t, base, base.replace('x > 0', 'x >= 1'))
  await add('public', tests('./index.js', [['f(1)', '2'], ['f(0)', '0']]))
  const activity = ctx.activity
  let faultCalls = 0
  ctx.activity = async (key, fn) => {
    if (key.includes(':fault:') && ++faultCalls === 2) throw new Error('interrupted before second fault')
    return activity(key, fn)
  }
  await assert.rejects(referee(ctx, scope), /interrupted before second fault/)
  assert.equal([...cache.keys()].filter(k => k.includes(':fault:')).length, 1)
  let replayed = 0, executed = 0
  ctx.activity = async (key, fn) => {
    if (key.includes(':fault:')) cache.has(key) ? replayed++ : executed++
    return activity(key, fn)
  }
  const e = await referee(ctx, scope)
  assert.equal(verdict(ctx, scope, e).verdict, 'kept', e.feedback)
  assert.equal(replayed, 1); assert.equal(executed, 6)
  assert.equal(await readFile(path.join(ctx.referee, 'module.js'), 'utf8'), base.replace('x > 0', 'x >= 1'))
})

test('a timed out run ends its process', async t => {
  const { ctx, scope } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await checkout(ctx, scope.base, ctx.referee)
  ctx.target.timeoutMs = 1000
  const text = `process.stdout.write('pid=' + process.pid + '\\n')\nwhile (true) {}\n`
  await writeFile(path.join(ctx.referee, ctx.target.directTest), text)
  const run = await runTests(ctx, ctx.referee, [ctx.target.directTest])
  assert.equal(run.ok, false); assert.equal(run.failures[0]?.kind, 'hang')
  const pids = [...run.output.matchAll(/pid=(\d+)/g)].map(m => m[1])
  assert.ok(pids.length, 'no process got as far as the test file')
  for (const pid of pids) {
    const stat = await readFile(`/proc/${pid}/stat`, 'utf8').catch(() => '')
    assert.ok(!stat || /\) Z /.test(stat), `still running: ${stat}`)
  }
})

test('a base test inventory change is rejected before faults', async t => {
  const { ctx, scope, add } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await add('direct', `import { test } from 'node:test'\nimport { f } from './module.js'\nconst name = 'process ' + process.pid\ntest(name, () => f(1))\n`)
  const e = await referee(ctx, scope)
  assert.match(e.feedback, /inventory is unstable/)
  assert.equal(e.faults?.length, 0)
})

test('a skipped test is not reported as executed evidence', async t => {
  const { ctx, scope, add } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await add('public', tests('./index.js').replace('test(', 'test.skip('))
  const e = await referee(ctx, scope)
  assert.match(e.feedback, /skipped\/todo tests/)
})

test('head load diagnostics identify named-export and syntax failures at the public entry', async t => {
  for (const publicHead of ['export const other = 1\n', 'export function f( { !!!\n']) {
    const { ctx, scope, add } = await fixture(t, original, original.replace('+ 1', '+ 2'), { publicHead })
    ctx.target.publicTest = 'cases/public.test.mjs'
    await mkdir(path.join(ctx.pinner, 'cases'))
    await add('public', tests('../index.js'))
    const e = await referee(ctx, scope), v = verdict(ctx, scope, e)
    assert.equal(v.verdict, 'changed', e.feedback)
    assert.equal(v.failures[0]?.kind, 'load')
    assert.equal(v.failures[0]?.level, 'public', v.failures[0]?.error)
    assert.match(v.failures[0]?.import ?? '', /index.js/)
  }
})

test('a similarly named bare package is not the configured public source entry', async t => {
  const { ctx, scope, add } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await add('public', tests('index.js'))
  assert.match((await referee(ctx, scope)).feedback, /forbidden entry index.js/)
})

test('a second base-run assertion failure is not compared with head', async t => {
  const { ctx, scope, add } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await add('direct', `import { existsSync } from 'node:fs'\n` + tests('./module.js', [['f(x)', '2']]).replace('const outcome', "const x = existsSync('ran') ? 2 : 1; const outcome"))
  // Tests may not write, so the change between the two runs comes from outside.
  const activity = ctx.activity
  ctx.activity = async (key, fn) => { const run = await activity(key, fn); if (key.endsWith(':base-1')) await writeFile(path.join(ctx.referee, 'ran'), ''); return run }
  const e = await referee(ctx, scope)
  assert.match(e.feedback, /base run 2 failed/)
  assert.equal(e.baseRuns?.length, 2); assert.equal(e.head, undefined)
})

test('a surviving head fault prevents kept even after all base checks pass', async t => {
  const { ctx, scope, add } = await fixture(t, original, original.replace('  return', '  const ignored = 1\n  return'))
  await add('public')
  const e = await referee(ctx, scope)
  assert.ok(e.base?.ok && e.head?.ok)
  assert.equal(verdict(ctx, scope, e).verdict, 'cannot tell')
  assert.match(e.feedback, /fault not noticed: head module.js:2/)
})

test('a line of only a comma or a semicolon beside a harmless edit ends as cannot tell and is named, settled at once', async t => {
  const array = 'export function f(x) {\n const list = [1,\n 2]\n return x + 1\n}\n', loop = 'export function f(x) {\n let n = 0\n while (n++ < x)\n x += 0\n return x + 1\n}\n'
  for (const [base, head, line] of [[array, array.replace('[1,\n', '[1,\n,\n'), 3], [loop, loop.replace('< x)\n', '< x)\n;\n'), 4]] as const) {
    for (const [from, to, side] of [[base, head, 'head'], [head, base, 'base']] as const) {
      const { ctx, scope, add } = await fixture(t, from, to.replace('x + 1', '1 + x'))
      await add('public')
      const e = await referee(ctx, scope), v = verdict(ctx, scope, e)
      assert.equal(v.verdict, 'cannot tell', e.feedback); assert.equal(e.ok, true, 'settled without another call of the Pinner'); assert.deepEqual(e.missing, [])
      assert.ok(e.reason?.startsWith(`${side} module.js:${line}: a line of only commas or semicolons can change a result`), e.reason)
    }
  }
  const base = 'export function f() {\n return [1,\n 2].length\n}\n', { ctx, scope, add } = await fixture(t, base, base.replace('[1,\n', '[1,\n,\n'))
  await add('public', tests('./index.js', [['f()', '2']]))
  assert.equal(verdict(ctx, scope, await referee(ctx, scope)).verdict, 'changed')
})

test('a listed line without a supported fault cannot silently yield kept', async t => {
  const base = 'export function f(x) {\n label: { return x }\n}\n'
  const { ctx, scope, add } = await fixture(t, base, base.replace('label:', 'renamed:'))
  await add('public', tests('./index.js', [['f(1)', '1']]))
  const e = await referee(ctx, scope)
  assert.equal(verdict(ctx, scope, e).verdict, 'cannot tell')
  assert.ok(e.noFault?.length)
})

test('scope limits count removed -- code as a changed line', async t => {
  const { ctx } = await fixture(t, '--globalThis.x\n', '++globalThis.x\n')
  ctx.target.maxLines = 1
  const scope = await clerk(ctx)
  assert.equal(scope.status, 'out of scope'); assert.match(scope.reason ?? '', /2\/1 changed lines/)
})
})
