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
  assert.deepEqual(planted(' ' + base, ' ' + head), [['base', 'fee + (express ? 500 : 0)', 'undefined'], ['base', 'express', 'true'], ['base', 'express', 'false'], ['base', '500', '501'], ['base', '0', '1'],
    ['head', 'express', 'true'], ['head', 'express', 'false'], ['head', '500', '501']])
  assert.deepEqual(planted(' const total = fee + 1', ' sum.total = tax * 2'), [['base', 'fee + 1', 'undefined'], ['base', '1', '2'], ['head', 'sum.total = tax * 2', 'undefined'], ['head', '2', '3']])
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
    'in a template literal': ["return `${b} it's ${a}`", "return `${b} it's ${a ? c : d}`", 'a ? c : d -> undefined', 'a -> true', 'a -> false'],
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
    'default of a parameter': ['const f = (a, b) => g()', 'const f = (a, b = 5) => g()', '5 -> undefined', '5 -> 6'],
    'default in a pattern': ['const { k, j } = a', 'const { k = 1, j = 2 } = a', '1 -> undefined', '1 -> 2', '2 -> undefined', '2 -> 3'],
    'default in an assignment': ['[a, b] = c', '[a = 1, b = 2] = c', '[a = 1, b = 2] -> undefined', '1 -> undefined', '1 -> 2', '2 -> undefined', '2 -> 3']
  }
  for (const [name, [without, branch, ...faults]] of Object.entries(cases)) {
    assert.deepEqual(planted('head', without, branch), faults, name)
    assert.deepEqual(planted('base', branch, without), faults, `${name}, removed`)
  }
})

test('a change within one side needs only the fault of that side, and equal sides need none', () => {
  assert.deepEqual(planted('head', 'return a ? b : c', 'return a ? d : c'), ['d -> undefined'])
  assert.deepEqual(planted('head', 'return a && b', 'return a && c'), ['c -> undefined'])
  assert.deepEqual(planted('head', 'return a?.b', 'return a?.c'), ['a?.c -> undefined'])
  assert.deepEqual(planted('head', 'if (a && b) f()', 'if (a && c) f()'), ['a && c -> true', 'a && c -> false', 'a && c -> a'])
  assert.deepEqual(planted('head', 'return a', 'return a ? b : b'), ['a ? b : b -> undefined'])
})

test('the faults of a side have an id by place and say what a test has to show', () => {
  const { faults } = analyze('a.js', 'return a', 'return a ? b : c', diff('return a', 'return a ? b : c'))
  assert.deepEqual(faults.map(f => [f.id, f.unseen]), [['base:a.js:1:undefined', undefined], ['head:a.js:1:undefined', undefined],
    ['head:a.js:1:8-9:true', '`a` being false never decided a result'], ['head:a.js:1:8-9:false', '`a` being true never decided a result']])
})

test('a comparison gets both results, its limit and the number after it', () => {
  const added = (without: string, line: string) => planted('head', without, line).slice(1) // after the line's own
  assert.deepEqual(added('return n', 'return n + (n > 1000)'), ['n > 1000 -> true', 'n > 1000 -> false', 'n > 1000 -> n >= 1000', '1000 -> 1001'])
  assert.deepEqual(added('return a', 'return a.filter(n => n.k === b)'), ['n.k === b -> true', 'n.k === b -> false'])
  assert.deepEqual(planted('base', 'return n < 5', 'return n <= 5'), ['n < 5 -> undefined', 'n < 5 -> true', 'n < 5 -> false', 'n < 5 -> n <= 5'])
  assert.deepEqual(planted('head', 'return n < 5', 'return n <= 5'), ['n <= 5 -> undefined', 'n <= 5 -> true', 'n <= 5 -> false', 'n <= 5 -> n < 5', '5 -> 6'])
  // A condition's own faults ask for both sides already, and one test at the limit notices 6 for `>= 5` too.
  assert.deepEqual(planted('head', 'if (n > 5) f()', 'if (n >= 5) f()'), ['n >= 5 -> true', 'n >= 5 -> false', 'n >= 5 -> n > 5'])
  assert.deepEqual(planted('head', 'if (a) f()', 'if (a && !(b !== 5)) f()'), ['a && !(b !== 5) -> true', 'a && !(b !== 5) -> false', 'a && !(b !== 5) -> a', 'a -> true'])
  assert.deepEqual(planted('head', 'return n > 5 ? 1 : 2', 'return n > 5 ? 1 : 3'), ['3 -> undefined', '3 -> 4'])
})

test('a number that changes, or whose calculation or call does, is raised by one', () => {
  const cases: [base: string, head: string, ...numbers: string[]][] = [
    ['const a = 100', 'const a = 1_000', '1_000 -> 1001'], ['return Math.min(n, 1000)', 'return Math.min(m, 1000)', '1000 -> 1001'], ['return n % 1000', 'return m % 1000', '1000 -> 1001'],
    ['return s.slice(0, 30)', 'return t.slice(0, 30)', '0 -> 1', '30 -> 31'], ['return n * 5n', 'return m * 0x5n', '0x5n -> 6n'], ['return n * -1', 'return n * -3', '-3 -> -2'], ['return a', 'return 5..toFixed()', '5. -> (6)'],
    // Neither those beside the change, nor names, types and `void 0`.
    ['return [a, 7, n * 2]', 'return [b, 7, n * 2]'], ['return f(() => a, 7)', 'return f(() => b, 7)'], ['return a ? b : 7', 'return a ? c : 7'], ['return { 1: a }', 'return { 2: a }'], ['return a', 'return void 0'], ['const a: 1 = b', 'const a: 2 = c']
  ]
  for (const [base, head, ...numbers] of cases) {
    const { faults } = analyze('a.ts', base, head, diff(base, head))
    assert.deepEqual(faults.filter(f => f.side === 'head' && f.unseen?.startsWith('no test notices')).map(f => `${f.original} -> ${f.replacement}`), numbers, head)
  }
})

test('the reason for a number names the value that notices it', () => {
  const above = (number: string, next: string, where: string) => `no test notices a value just above \`${number}\`, such as \`${next}\`, in \`${where}\``
  const more = (number: string, where: string) => `no test notices when \`${number}\` is one more in \`${where}\``
  for (const [code, ...reasons] of [
    ['n > 5', above('5', '6', 'n > 5')], ['n <= 5', above('5', '6', 'n <= 5')], ['5 < n', above('5', '6', '5 < n')], ['5 >= n', above('5', '6', '5 >= n')], ['n > -3', above('-3', '-2', 'n > -3')], ['n <= (5n)', above('5n', '6n', 'n <= (5n)')],
    // The faults of the comparison itself ask for enough.
    ['n < 5'], ['n >= 5'], ['5 > n'], ['5 <= n'], ['n === 5'], ['n != 5'],
    ['Math.min(n, 100)', more('100', 'Math.min(n, 100)')], ['n % 1000', more('1000', 'n % 1000')], ['s.slice(0, 30)', more('0', 's.slice(0, 30)'), more('30', 's.slice(0, 30)')], ['n + 7', more('7', 'n + 7')]
  ] as [string, ...string[]][]) {
    const { faults } = analyze('a.js', '', `return ${code}`, `@@ -0,0 +1 @@\n+return ${code}\n`)
    assert.deepEqual(faults.filter(f => f.unseen && /^-?\d+n?$/.test(f.original)).map(f => f.unseen), reasons, code)
  }
  assert.equal(analyze('a.js', '', 'const max = 100', '@@ -0,0 +1 @@\n+const max = 100\n').faults.at(-1)?.unseen, more('100', 'max = 100'))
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

// Whole files, with the hunk that Git would give for lines `from` to `to` of each side.
const inFile = (file: string, base: string[], head: string[], [at, old, next]: [number, number, number]) => analyze(file, base.join('\n'), head.join('\n'),
  `diff --git a/a b/a\n@@ -${old ? at : at - 1},${old} +${next ? at : at - 1},${next} @@\n${[...base.slice(at - 1, at - 1 + old).map(l => `-${l}`), ...head.slice(at - 1, at - 1 + next).map(l => `+${l}`)].join('\n')}\n`)
const places = (found: ReturnType<typeof analyze>) => found.lines.map(l => `${l.side} ${l.line}`)

test('the text of a literal is code, also where only a blank or something like a comment differs', () => {
  const cases: Record<string, [base: string, head: string, original: string]> = {
    'a blank in a string': ["return 'a b'", "return 'a  b'", "'a b'"], '// in a string': ["return 'http:'", "return 'http://x'", "'http:'"], '/* in a string': ['return "a"', 'return "a/* b */"', '"a"'],
    'a blank in a template': ['return `a b`', 'return `a  b`', '`a b`'], 'after a substitution': ['return `${a} b`', 'return `${a}  b`', '`${a} b`'], '// in a template': ['return `${a}`', 'return `${a}// b`', '`${a}`'],
    'a tagged template': ['return String.raw`a b`', 'return String.raw`a  b`', 'String.raw`a b`'], 'a blank in a regular expression': ['return /a b/.test(c)', 'return /a  b/.test(c)', '/a b/']
  }
  for (const [name, [base, head, original]] of Object.entries(cases)) for (const [from, to, side] of [[base, head, 'base'], [head, base, 'head']] as const) {
    const found = analyze('a.js', from, to, diff(from, to))
    assert.deepEqual(places(found), ['base 1', 'head 1'], name)
    assert.deepEqual(found.faults.filter(f => f.side === side).map(f => [f.original, f.replacement]), [[original, 'undefined']], name)
  }
  assert.deepEqual(analyze('a.js', cases['a blank in a regular expression']![0], '', diff('return /a b/.test(c)', '')).faults[0]?.alternatives, ['/(?!)/', '/(?:)/'])
  assert.deepEqual(places(analyze('a.jsx', 'const a = <b>c d</b>', 'const a = <b>c  d</b>', diff('const a = <b>c d</b>', 'const a = <b>c  d</b>'))), ['base 1', 'head 1'])
})

test('a template over several lines is code on each of them, a blank line in it included', () => {
  const text = ['const t = `a', '', '// b', '  c`', 'f(t)'], edit = (line: number, value: string) => text.map((l, i) => i === line - 1 ? value : l)
  for (const [line, value] of [[2, '  '], [3, ' // b'], [3, '/* b'], [4, '    c`']] as const) {
    const found = inFile('a.js', text, edit(line, value), [line, 1, 1])
    assert.deepEqual(places(found), [`base ${line}`, `head ${line}`]); assert.ok(found.faults.every(f => f.original.startsWith('`a')) && found.faults.length === 2)
  }
  assert.deepEqual(places(inFile('a.js', text, [...text.slice(0, 2), '', ...text.slice(2)], [3, 0, 1])), ['head 3'])
})

test('comments, white space between tokens and types hold no code', () => {
  for (const [base, head] of [['f(a) // b', 'f(a) // c'], ['f(a)', 'f(a) // b'], ['f(a) /* b */', 'f(a)'], ['f(a)', 'f(/* b */ a)'], ['f(a)', '    f(a)'], ['f(a,b)', 'f( a,  b )'], ['f(a)', 'f(a)\r'],
    ['const a = 1', 'const a: number = 1'], ['f(a as b)', 'f(a)'], ['const f = (a) => a', 'const f = <T,>(a?: T): T => a'], ['// `a b`', '// `a  b`']]) assert.deepEqual(analyze('a.ts', base!, head!, diff(base!, head!)).lines, [], head)
  const comment = ['/*', " * 'a b'", ' */', 'f()']
  assert.deepEqual(inFile('a.js', comment, comment.map(l => l.replace('a b', 'a  b')), [2, 1, 1]).lines, [])
  assert.deepEqual(inFile('a.js', comment, comment.slice(3), [1, 3, 0]).lines, [])
})

test('a line that stayed is changed where it became a comment, and brackets and semicolons count', () => {
  const base = ['f()', 'g()', 'h()'], head = ['f()', '/*', 'g()', '*/', 'h()']
  const patch = 'diff --git a/a b/a\n@@ -1,0 +2 @@\n+/*\n@@ -2,0 +4 @@\n+*/\n'
  assert.deepEqual(places(analyze('a.js', base.join('\n'), head.join('\n'), patch)), ['base 2'])
  assert.deepEqual(places(analyze('a.js', head.join('\n'), base.join('\n'), patch.replaceAll('+', '!').replaceAll('-', '+').replaceAll('!', '-').replace(/@@ \+(\S+) -(\S+) @@/g, '@@ -$2 +$1 @@'))), ['head 2'])
  for (const [a, b] of [['if (a) f()', 'if (a); f()'], ['f([1,,2])', 'f([1,2])'], ['return void f()', 'return f()'], ['class A extends B {}', 'class A extends C {}']]) assert.deepEqual(places(analyze('a.js', a!, b!, diff(a!, b!))), ['base 1', 'head 1'], b)
})

test('a line of only commas or semicolons is listed, without having to run; one of only brackets is not', () => {
  const listed = (base: string[], head: string[], hunk: [number, number, number]) => { const { lines, faults } = inFile('a.js', base, head, hunk); assert.deepEqual(faults, []); return lines.map(l => [l.side, l.line, l.unrunnable, /only commas or semicolons/.test(l.noFault ?? '')]) }
  const array = ['f([1,', '2])'], hole = ['f([1,', ',', '2])'], loop = ['while (next())', 'f()'], empty = ['while (next())', '; // none', 'f()'], open = ['{', 'f()'], bare = ['f()']
  assert.deepEqual(listed(array, hole, [2, 0, 1]), [['head', 2, true, true]]); assert.deepEqual(listed(hole, array, [2, 1, 0]), [['base', 2, true, true]])
  assert.deepEqual(listed(loop, empty, [2, 0, 1]), [['head', 2, true, true]]); assert.deepEqual(listed(empty, loop, [2, 1, 0]), [['base', 2, true, true]])
  // Nothing stands against it if the other line is empty.
  assert.deepEqual(listed(hole, ['f([1,', '', '2])'], [2, 1, 1]), [['base', 2, true, true]])
  assert.deepEqual(listed(empty, ['while (next())', ';', 'f()'], [2, 1, 1]), [])
  assert.deepEqual(listed([...bare, '}'], [...open, '}'], [1, 0, 1]), []); assert.deepEqual(listed(['f(a', ')'], ['f(a', ');'], [2, 1, 1]), [])
})

test('standalone additions and removals are inventoried on the side where they exist', () => {
  const addition = 'diff --git a/a.js b/a.js\n--- a/a.js\n+++ b/a.js\n@@ -0,0 +1 @@\n+x = Math.abs(x)\n'
  const added = analyze('a.js', '', 'x = Math.abs(x)\n', addition)
  assert.deepEqual(added.lines.map(l => [l.side, l.line]), [['head', 1]])
  assert.equal(added.faults[0]?.original, 'Math.abs(x)')
  const removed = analyze('a.js', '--x\n', '', 'diff --git a/a.js b/a.js\n--- a/a.js\n+++ b/a.js\n@@ -1 +0,0 @@\n---x\n')
  assert.deepEqual(removed.lines.map(l => [l.side, l.line]), [['base', 1]])
})
