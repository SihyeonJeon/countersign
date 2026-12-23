import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyze } from '../src/source.ts'

const diff = (old: string, next: string) => `diff --git a/a.js b/a.js\n--- a/a.js\n+++ b/a.js\n@@ -1 +1 @@\n-${old}\n+${next}\n`

test('inserting into a line retains the base insertion-point expression and both condition faults', () => {
  const base = 'if (isNaN(x)) {', head = 'if (Number.isNaN(x)) {'
  const result = analyze('a.js', base, head, diff(base, head))
  assert.deepEqual(result.lines.map(l => [l.side, l.line]), [['base', 1], ['head', 1]])
  assert.deepEqual(result.faults.map(f => [f.side, f.original, f.replacement]), [
    ['base', 'isNaN(x)', 'true'], ['base', 'isNaN(x)', 'false'],
    ['head', 'Number.isNaN(x)', 'true'], ['head', 'Number.isNaN(x)', 'false']
  ])
})

test('deleting within a line retains the head expression at the deletion point', () => {
  const base = 'if (Number.isNaN(x)) {', head = 'if (isNaN(x)) {'
  const result = analyze('a.js', base, head, diff(base, head))
  assert.deepEqual(result.lines.map(l => l.side), ['base', 'head'])
  assert.deepEqual(result.faults.filter(f => f.side === 'head').map(f => f.original), ['isNaN(x)', 'isNaN(x)'])
})

test('a removed -- expression is code, not a diff header', () => {
  const base = '--x\n', head = '++x\n'
  const result = analyze('a.js', base, head, diff(base.trim(), head.trim()))
  assert.deepEqual(result.lines.map(l => [l.side, l.line]), [['base', 1], ['head', 1]])
  assert.equal(result.faults[0]?.original, '--x')
})

test('comment, trivia and type-only changes do not create obligations', () => {
  for (const [base, head] of [['// hi', '// bye'], ['const x = 1 // hi', 'const x = 1 // bye'], ['type X = number', 'type X = string'], ['let x=1', ' let x=1']]) {
    assert.deepEqual(analyze('a.ts', base!, head!, diff(base!, head!)).lines, [])
  }
})

test('value identifiers and property accesses are faults without escaping their statement', () => {
  for (const [base, head, expected] of [
    ['return NaN', 'return Infinity', 'NaN'],
    ['const x = value', 'const x = other', 'value'],
    ['send(value)', 'send(other)', 'value'],
    ['return x === value', 'return x === other', 'value'],
    ['return obj.value', 'return obj.other', 'obj.value'],
    ['return obj[key]', 'return obj[next]', 'obj[key]']
  ]) {
    const found = analyze('a.js', base!, head!, diff(base!, head!))
    assert.equal(found.faults.find(f => f.side === 'base')?.original, expected)
  }
  const base = 'const x = factory(() => {\n class Before {}\n return NaN\n})'
  const head = base.replace('Before', 'After').replace('NaN', 'Infinity')
  const found = analyze('a.js', base, head, 'diff --git a/a.js b/a.js\n@@ -2,2 +2,2 @@\n- class Before {}\n- return NaN\n+ class After {}\n+ return Infinity\n')
  assert.ok(found.lines.filter(l => l.line === 2).every(l => l.noFault))
  assert.deepEqual(found.faults.map(f => f.original), ['NaN', 'Infinity'])
  assert.ok(found.faults.every(f => !f.original.includes('factory')))
})

test('a statement rewritten as another kind still has a value to change', () => {
  const base = 'return fee + (express ? 500 : 0)', head = 'if (express) return fee + 500'
  const planted = (from: string, to: string) => analyze('a.js', from, to, diff(from, to)).faults.map(f => [f.side, f.original, f.replacement])
  assert.deepEqual(planted(' ' + base, ' ' + head), [['base', 'fee + (express ? 500 : 0)', 'undefined'], ['base', 'express', 'true'], ['base', 'express', 'false'], ['head', 'express', 'true'], ['head', 'express', 'false']])
  assert.deepEqual(planted(' const total = fee + 1', ' sum.total = tax * 2'), [['base', 'fee + 1', 'undefined'], ['head', 'sum.total = tax * 2', 'undefined']])
})

const planted = (side: 'base' | 'head', base: string, head: string) => {
  const { faults } = analyze('a.js', base, head, diff(base, head))
  assert.equal(new Set(faults.map(f => f.id)).size, faults.length)
  assert.equal(new Set(faults.map(f => `${f.side} ${f.start}-${f.end} ${f.replacement}`)).size, faults.length)
  return faults.filter(f => f.side === side).map(f => `${f.original} -> ${f.replacement}`)
}

test('a branch that a line brings in gets a fault for each side, on base when it goes and on head when it comes', () => {
  const cases: Record<string, [without: string, branch: string, ...faults: string[]]> = {
    '? :': ['return a', 'return a ? b : c', 'a ? b : c -> undefined', 'a -> true', 'a -> false'],
    'nested ? :': ['return a ? b : c', 'return a ? b : d ? c : e', 'd ? c : e -> undefined', 'd -> true', 'd -> false'],
    'in a call': ['return f(a)', 'return f(a ? b : c)', 'a ? b : c -> undefined', 'a -> true', 'a -> false'],
    'in a template literal': ["return `${b} it's ${a}`", "return `${b} it's ${a ? c : d}`", "`${b} it's ${a ? c : d}` -> undefined", 'a -> true', 'a -> false'],
    'in an arrow function': ['const f = a => a', 'const f = a => a ? b : c', 'a ? b : c -> undefined', 'a -> true', 'a -> false'],
    'in an object': ['return { k: a }', 'return { k: a ? b : c }', 'a ? b : c -> undefined', 'a -> true', 'a -> false'],
    'in an array': ['return [a]', 'return [a ? b : c]', 'a ? b : c -> undefined', 'a -> true', 'a -> false'],
    'after an if': ['if (a) return b', 'if (a) return b ? c : d', 'b ? c : d -> undefined', 'b -> true', 'b -> false'],
    '&&': ['return a', 'return a && b', 'a && b -> undefined', 'a && b -> a', 'a -> true'],
    '||': ['return a', 'return a || b', 'a || b -> undefined', 'a || b -> a', 'a -> false'],
    '??': ['return a || b', 'return (a ?? c) || b', 'a ?? c -> undefined', '(a ?? c) || b -> (a ?? c)', '(a ?? c) -> false', 'a ?? c -> a', 'a -> undefined'],
    'operand of a condition': ['if (a) f()', 'if (a && b) f()', 'a && b -> true', 'a && b -> false', 'a && b -> a', 'a -> true'],
    '&&=': ['a = b', 'a &&= b', 'a &&= b -> undefined', 'a &&= b -> a = b'],
    '||=': ['a = b', 'a ||= b', 'a ||= b -> undefined', 'a ||= b -> a = b'],
    '??= as a value': ['return (a = b)', 'return (a ??= b)', 'a ??= b -> undefined', 'a ??= b -> a = b', 'a ??= b -> a'],
    '?.': ['return a.k', 'return a?.k', 'a?.k -> undefined', 'a?.k -> a.k'],
    '?.[': ['return a[k].j', 'return a?.[k].j', 'a?.[k].j -> undefined', 'a?.[k] -> a[k]'],
    '?.(': ['return a(b)', 'return a?.(b)', 'a?.(b) -> undefined', 'a?.(b) -> a(b)'],
    'delete ?.': ['delete a.k', 'delete a?.k', 'delete a?.k -> undefined', 'a?.k -> a.k', 'a?.k -> void 0'],
    'default of a parameter': ['const f = (a, b) => g()', 'const f = (a, b = 5) => g()', '5 -> undefined'],
    'default in a pattern': ['const { k, j } = a', 'const { k = 1, j = 2 } = a', '1 -> undefined', '2 -> undefined'],
    'default in an assignment': ['[a, b] = c', '[a = 1, b = 2] = c', '[a = 1, b = 2] -> undefined', '1 -> undefined', '2 -> undefined']
  }
  for (const [name, [without, branch, ...faults]] of Object.entries(cases)) {
    assert.deepEqual(planted('head', without, branch), faults, name)
    assert.deepEqual(planted('base', branch, without), faults, `${name}, removed`)
  }
})

test('a change within one side needs only the fault of that side, and equal sides need none', () => {
  assert.deepEqual(planted('head', 'return a ? 1 : c', 'return a ? 2 : c'), ['2 -> undefined'])
  assert.deepEqual(planted('head', 'return a && b', 'return a && c'), ['c -> undefined'])
  assert.deepEqual(planted('head', 'return a?.b', 'return a?.c'), ['a?.c -> undefined'])
  assert.deepEqual(planted('head', 'if (a && b) f()', 'if (a && c) f()'), ['a && c -> true', 'a && c -> false', 'a && c -> a'])
  assert.deepEqual(planted('head', 'return a', 'return a ? b : b'), ['a ? b : b -> undefined'])
})

test('the faults of a side have an id by place and say what a test has to show', () => {
  const { faults } = analyze('a.js', 'return a', 'return a ? b : c', diff('return a', 'return a ? b : c'))
  assert.deepEqual(faults.map(f => [f.id, f.deciding]), [['base:a.js:1:undefined', undefined], ['head:a.js:1:undefined', undefined],
    ['head:a.js:1:8-9:true', '`a` being false'], ['head:a.js:1:8-9:false', '`a` being true']])
})

test('what is planted for three harmless changes of the kind that gets merged', () => {
  const number = "typeof p === 'number'"
  for (const [base, head, onBase, onHead] of [
    [`if (${number} && !isNaN(p)) {`, `if (${number} && !Number.isNaN(p)) {`,
      [`${number} && !isNaN(p) -> true`, `${number} && !isNaN(p) -> false`, `${number} && !isNaN(p) -> ${number}`],
      [`${number} && !Number.isNaN(p) -> true`, `${number} && !Number.isNaN(p) -> false`, `${number} && !Number.isNaN(p) -> ${number}`]],
    ['if (!Number.isFinite(x) || isNaN(x)) {', 'if (!Number.isFinite(x) || Number.isNaN(x)) {',
      ['!Number.isFinite(x) || isNaN(x) -> true', '!Number.isFinite(x) || isNaN(x) -> false', '!Number.isFinite(x) || isNaN(x) -> !Number.isFinite(x)'],
      ['!Number.isFinite(x) || Number.isNaN(x) -> true', '!Number.isFinite(x) || Number.isNaN(x) -> false', '!Number.isFinite(x) || Number.isNaN(x) -> !Number.isFinite(x)']],
    ['this.start = hasStart ? parseFloat(start) : 0', 'this.start = hasStart ? Number.parseFloat(start) : 0', ['parseFloat(start) -> undefined'], ['Number.parseFloat(start) -> undefined']]
  ] as const) {
    assert.deepEqual(planted('base', base, head), onBase)
    assert.deepEqual(planted('head', base, head), onHead)
  }
})

test('standalone additions and removals are inventoried on the side where they exist', () => {
  const addition = 'diff --git a/a.js b/a.js\n--- a/a.js\n+++ b/a.js\n@@ -0,0 +1 @@\n+x = Math.abs(x)\n'
  const added = analyze('a.js', '', 'x = Math.abs(x)\n', addition)
  assert.deepEqual(added.lines.map(l => [l.side, l.line]), [['head', 1]])
  assert.equal(added.faults[0]?.original, 'Math.abs(x)')
  const removed = analyze('a.js', '--x\n', '', 'diff --git a/a.js b/a.js\n--- a/a.js\n+++ b/a.js\n@@ -1 +0,0 @@\n---x\n')
  assert.deepEqual(removed.lines.map(l => [l.side, l.line]), [['base', 1]])
})
