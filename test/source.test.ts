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
  assert.deepEqual(planted(' ' + base, ' ' + head), [['base', 'fee + (express ? 500 : 0)', 'undefined'], ['head', 'express', 'true'], ['head', 'express', 'false']])
  assert.deepEqual(planted(' const total = fee + 1', ' sum.total = tax * 2'), [['base', 'fee + 1', 'undefined'], ['head', 'sum.total = tax * 2', 'undefined']])
})

test('standalone additions and removals are inventoried on the side where they exist', () => {
  const addition = 'diff --git a/a.js b/a.js\n--- a/a.js\n+++ b/a.js\n@@ -0,0 +1 @@\n+x = Math.abs(x)\n'
  const added = analyze('a.js', '', 'x = Math.abs(x)\n', addition)
  assert.deepEqual(added.lines.map(l => [l.side, l.line]), [['head', 1]])
  assert.equal(added.faults[0]?.original, 'Math.abs(x)')
  const removed = analyze('a.js', '--x\n', '', 'diff --git a/a.js b/a.js\n--- a/a.js\n+++ b/a.js\n@@ -1 +0,0 @@\n---x\n')
  assert.deepEqual(removed.lines.map(l => [l.side, l.line]), [['base', 1]])
})
