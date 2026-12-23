import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { clerk, checkout } from '../src/clerk.ts'
import { referee } from '../src/referee.ts'
import { verdict, report } from '../src/verdict.ts'
import { runTests } from '../src/runner.ts'
import type { Context } from '../src/contracts.ts'

const exec = promisify(execFile)
const original = 'export function f(x) {\n  return x + 1\n}\n'
const helper = `const outcome = fn => { try { return inspect(fn()) } catch (e) { return 'throws ' + e.name + ': ' + e.message } }\n`
function tests(module: string, cases = [["f(1)", '2']]) {
  return `import { test } from 'node:test'\nimport assert from 'node:assert/strict'\nimport { inspect } from 'node:util'\nimport { f } from '${module}'\n${helper}`
    + cases.map(([input, expected]) => `test(${JSON.stringify(input)}, () => assert.equal(outcome(() => ${input}), ${JSON.stringify(expected)}))`).join('\n') + '\n'
}

async function fixture(t: { after: (fn: () => Promise<void>) => void }, base: string, head: string, options: { publicHead?: string; publicBase?: string } = {}) {
  const root = await mkdtemp(path.join(tmpdir(), 'countersign-test-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const origin = path.join(root, 'origin')
  await mkdir(origin)
  const git = async (...args: string[]) => (await exec('git', args, { cwd: origin })).stdout.trimEnd()
  await git('init', '-b', 'main'); await git('config', 'user.email', 'tests@example.invalid'); await git('config', 'user.name', 'Tests')
  await writeFile(path.join(origin, 'package.json'), '{"type":"module"}\n')
  await writeFile(path.join(origin, 'index.js'), options.publicBase ?? "export { f } from './module.js'\n")
  await writeFile(path.join(origin, 'module.js'), base)
  await git('add', '.'); await git('commit', '-m', 'base')
  await git('branch', 'base')
  await writeFile(path.join(origin, 'module.js'), head)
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
  assert.match(e.feedback, /did not execute: base module.js:3/)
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
  assert.deepEqual(e.faults?.map(f => f.fault.replacement), ['true', 'false', 'true', 'false'])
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
  assert.match(e.feedback, /did not execute: head module.js:3/)
})

test('head file load failure caused by an internal path is not labelled public', async t => {
  const { ctx, scope, add } = await fixture(t, original, "import './missing.js'\n" + original)
  await add('public')
  const e = await referee(ctx, scope), v = verdict(ctx, scope, e)
  assert.equal(v.verdict, 'changed', e.feedback)
  assert.equal(v.failures[0]?.kind, 'load'); assert.equal(v.failures[0]?.level, 'direct')
  assert.match(v.failures[0]?.import ?? '', /missing.js/)
  assert.match(report(ctx, v), /internal path/)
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

test('a head hang is changed, labelled non-public, and bounded', async t => {
  const { ctx, scope, add } = await fixture(t, original, original.replace('return x + 1', 'while (true) {}'))
  ctx.target.timeoutMs = 5000 // enough for a normal run on a busy machine
  await add('public')
  const start = Date.now(), e = await referee(ctx, scope), v = verdict(ctx, scope, e)
  assert.equal(v.verdict, 'changed', e.feedback)
  assert.equal(v.failures[0]?.kind, 'hang'); assert.equal(v.failures[0]?.level, 'direct')
  assert.ok(Date.now() - start < 25000)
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
  assert.equal(replayed, 1); assert.equal(executed, 3)
  assert.equal(await readFile(path.join(ctx.referee, 'module.js'), 'utf8'), base.replace('x > 0', 'x >= 1'))
})

test('a timed out run also ends its spawned child process', async t => {
  const { ctx, scope } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await checkout(ctx, scope.base, ctx.referee)
  ctx.target.timeoutMs = 5000 // enough for a normal run on a busy machine
  const text = `import { spawn } from 'node:child_process'\nimport { writeFileSync } from 'node:fs'\nconst child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'])\nwriteFileSync('child.pid', String(child.pid))\nwhile (true) {}\n`
  await writeFile(path.join(ctx.referee, ctx.target.directTest), text)
  const run = await runTests(ctx, ctx.referee, [ctx.target.directTest])
  assert.equal(run.ok, false); assert.equal(run.failures[0]?.kind, 'hang')
  const pid = (await readFile(path.join(ctx.referee, 'child.pid'), 'utf8')).trim()
  const stat = await readFile(`/proc/${pid}/stat`, 'utf8').catch(() => '')
  assert.ok(!stat || /\) Z /.test(stat), `child is still running: ${stat}`)
})

test('a base test inventory change is rejected before faults', async t => {
  const { ctx, scope, add } = await fixture(t, original, original.replace('+ 1', '+ 2'))
  await add('direct', `import { test } from 'node:test'\nimport { f } from './module.js'\nimport { existsSync, writeFileSync } from 'node:fs'\nconst name = existsSync('ran') ? 'second' : 'first'\nwriteFileSync('ran', '')\ntest(name, () => f(1))\n`)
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
  await add('direct', `import { existsSync, writeFileSync } from 'node:fs'\n` + tests('./module.js', [['f(x)', '2']]).replace('const outcome', "const x = existsSync('ran') ? 2 : 1; writeFileSync('ran', ''); const outcome"))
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
