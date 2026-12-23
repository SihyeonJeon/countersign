# changed

Original: [Atharva2026/mathjs pull request 4](https://github.com/Atharva2026/mathjs/pull/4) · account: Atharva2026 · commit: df5ef2a91c42156dd74fb3e3026c1c91316ac999

## What the change claims

The change claims to resolve the Sonar rule `javascript:S7773` in `src/expression/transform/bitAnd.transform.js` by replacing the global `isNaN(condition1)` with `Number.isNaN(condition1)` and the returned `NaN` with `Number.NaN`. It touches the transform function created inside the `createBitAndTransform` factory; no other function appears in the diff.

## Differences

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | math.evaluate('sqrt(-4) & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('undefined & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('bigint(6) & bigint(3)') | throws TypeError: Cannot convert a BigInt value to a number | 2n |
| public | math.evaluate('bigint(6) & 3') | throws TypeError: Cannot convert a BigInt value to a number | 2 |
| public | math.evaluate('bigint(0) & bigint(3)') | throws TypeError: Cannot convert a BigInt value to a number | 0n |
| public | math.evaluate('bigint(0) & 3') | throws TypeError: Cannot convert a BigInt value to a number | 0 |
| public | math.evaluate('bigint(-1) & bigint(3)') | throws TypeError: Cannot convert a BigInt value to a number | 3n |
| public | math.evaluate('bigint(-1) & 3') | throws TypeError: Cannot convert a BigInt value to a number | 3 |
| public | math.evaluate('bigint("123456789012345678901234567890") & bigint(3)') | throws TypeError: Cannot convert a BigInt value to a number | 2n |
| public | math.evaluate('bigint("123456789012345678901234567890") & 3') | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Cannot implicitly convert bigint to number: value exceeds the max safe integer value (value: 123456789012345678901234567890) |
| public | math.evaluate('bigint(6) & bignumber(3)') | throws TypeError: Cannot convert a BigInt value to a number | 2 |
| public | math.evaluate('bigint(6) & true') | throws TypeError: Cannot convert a BigInt value to a number | 0n |
| public | math.evaluate('bigint(6) & "3"') | throws TypeError: Cannot convert a BigInt value to a number | 2n |
| public | math.evaluate('bigint(6) & NaN') | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Integers expected in function bitAnd |
| public | math.evaluate('bigint(6) & [3, 5]') | throws TypeError: Cannot convert a BigInt value to a number | DenseMatrix { _data: [ 2, 4 ], _size: [ 2 ], _datatype: undefined } |
| public | math.evaluate('bigint(6) & 1.5') | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Integers expected in function bitAnd |
| public | math.evaluate('bignumber(NaN) & 1.5') | NaN | throws Error: Integers expected in function bitAnd |
| public | math.evaluate('bignumber(NaN) & [1, 2]') | NaN | DenseMatrix { _data: [ NaN, NaN ], _size: [ 2 ], _datatype: undefined } |
| public | math.evaluate('bignumber(NaN) & "abc"') | NaN | throws Error: Cannot convert "abc" to BigNumber |
| public | math.evaluate('bignumber(NaN) & missing') | NaN | throws Error: Undefined symbol missing |
| public | math.evaluate('complex(2, 3) & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('complex(NaN, NaN) & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('i & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('2 cm & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('0 cm & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('cm & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('unit(NaN, "cm") & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('"abc" & 3') | NaN | throws Error: Cannot convert "abc" to a number |
| public | math.evaluate('"NaN" & 3') | NaN | throws Error: Cannot convert "NaN" to a number |
| public | math.evaluate('"6n" & 3') | NaN | throws Error: Cannot convert "6n" to a number |
| public | math.evaluate('"2 cm" & 3') | NaN | throws Error: Cannot convert "2 cm" to a number |
| public | math.evaluate('"true" & 3') | NaN | throws Error: Cannot convert "true" to a number |
| public | math.evaluate('{} & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('{a: 1} & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('sin & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('(f(x) = x) & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('index(1) & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('parse("x") & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('parser() & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('help("sin") & 3') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('"abc" & missing') | NaN | throws Error: Undefined symbol missing |
| public | math.evaluate('2 cm & missing') | NaN | throws Error: Undefined symbol missing |
| public | math.evaluate('undefined & missing') | NaN | throws Error: Undefined symbol missing |
| public | math.evaluate('complex(2, 3) & missing') | NaN | throws Error: Undefined symbol missing |
| public | math.evaluate('bigint(6) & missing') | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Undefined symbol missing |
| public | math.evaluate('"abc" & "def"') | NaN | throws Error: Cannot convert "abc" to a number |
| public | math.evaluate('2 cm & 3 cm') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: Unit, index: 1) |
| public | math.evaluate('undefined & undefined') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: identifier \| undefined, index: 1) |
| public | math.evaluate('complex(2, 3) & complex(1, 1)') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: Complex, index: 1) |
| public | math.evaluate('bitAnd("abc", 3)') | NaN | throws Error: Cannot convert "abc" to a number |
| public | math.evaluate('bitAnd(bigint(6), bigint(3))') | throws TypeError: Cannot convert a BigInt value to a number | 2n |
| public | math.evaluate('bitAnd(2 cm, 3)') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('bitAnd(undefined, 3)') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('bitAnd("abc")') | NaN | throws TypeError: Cannot read properties of undefined (reading 'compile') |
| public | math.evaluate('bitAnd(bigint(6))') | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Cannot read properties of undefined (reading 'compile') |
| public | math.evaluate('bitAnd(bigint(7), bigint(6), bigint(1))') | throws TypeError: Cannot convert a BigInt value to a number | 6n |
| public | math.evaluate('bigint(7) & bigint(6) & bigint(3)') | throws TypeError: Cannot convert a BigInt value to a number | 2n |
| public | math.evaluate('"abc" & 6 \| 1') | NaN | throws Error: Cannot convert "abc" to a number |
| public | math.evaluate('(2 cm & 1) + 1') | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('typeOf(bignumber(NaN) & 3)') | 'number' | 'BigNumber' |
| public | math.evaluate('map([bigint(6), bigint(7)], f(x) = x & bigint(3))') | throws TypeError: Function map cannot apply callback arguments to function f: Cannot convert a BigInt value to a number | DenseMatrix { _data: [ 2n, 3n ], _size: [ 2 ], _datatype: undefined } |
| public | math.evaluate('map(["abc", "6"], f(x) = x & 3)') | DenseMatrix { _data: [ NaN, 2 ], _size: [ 2 ], _datatype: undefined } | throws TypeError: Function map cannot apply callback arguments to function f: Cannot convert "abc" to a number |
| public | math.evaluate('f(x, y) = x & y; f(bigint(6), bigint(3))') | throws TypeError: Cannot convert a BigInt value to a number | ResultSet { entries: [ 2n ] } |
| public | math.evaluate('f(x, y) = x & y; f("abc", 3)') | ResultSet { entries: [ NaN ] } | throws Error: Cannot convert "abc" to a number |
| public | math.evaluate('x & 3', { x: 6n }) | throws TypeError: Cannot convert a BigInt value to a number | 2 |
| public | math.evaluate('x & 3', { x: 0n }) | throws TypeError: Cannot convert a BigInt value to a number | 0 |
| public | math.evaluate('x & 3', { x: -6n }) | throws TypeError: Cannot convert a BigInt value to a number | 2 |
| public | math.evaluate('x & 3', { x: undefined }) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('x & 3', { x: 'abc' }) | NaN | throws Error: Cannot convert "abc" to a number |
| public | math.evaluate('x & 3', { x: Symbol('s') }) | throws TypeError: Cannot convert a Symbol value to a number | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('x & 3', { x: new Date(NaN) }) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('x & 3', { x: new Map() }) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('x & 3', { x: () => 6 }) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('x & 3', { x: /6/ }) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('x & 3', { x: Object(NaN) }) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('x & 3', { x: new Error('e') }) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('x & 3', { x: new Uint8Array([6, 7]) }) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('x & 3', { x: math.unit('2 cm') }) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('x & 3', { x: math.complex(2, 3) }) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('x & 3', { x: new math.Range(0, 3) }) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('x & 3', { x: math.evaluate('1; 2') }) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | math.evaluate('x & y', { x: 6n, y: 3n }) | throws TypeError: Cannot convert a BigInt value to a number | 2n |
| public | math.evaluate('x & y', { x: 6n, y: 3 }) | throws TypeError: Cannot convert a BigInt value to a number | 2 |
| public | math.evaluate('x & 3', new Map([['x', 6n]])) | throws TypeError: Cannot convert a BigInt value to a number | 2 |
| public | math.evaluate('x & 3', new Map([['x', 'abc']])) | NaN | throws Error: Cannot convert "abc" to a number |
| public | (() => { const scope = { x: 'abc' }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })() | false | true |
| public | (() => { const scope = { x: undefined }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })() | false | true |
| public | (() => { const scope = { x: 6n }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })() | false | true |
| public | (() => { const scope = { x: math.bignumber(NaN) }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })() | false | true |
| public | (() => { const scope = { x: math.unit('2 cm') }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })() | false | true |
| public | math.evaluate(['NaN & 3', '"abc" & 3', '6 & 3']) | [ NaN, NaN, 2 ] | throws Error: Cannot convert "abc" to a number |
| public | math.compile('x & 3').evaluate({ x: 6n }) | throws TypeError: Cannot convert a BigInt value to a number | 2 |
| public | math.compile('x & 3').evaluate({ x: 'abc' }) | NaN | throws Error: Cannot convert "abc" to a number |
| public | math.parse('x & y').evaluate({ x: 6n, y: 3n }) | throws TypeError: Cannot convert a BigInt value to a number | 2n |
| public | math.parser().evaluate('bigint(6) & bigint(3)') | throws TypeError: Cannot convert a BigInt value to a number | 2n |
| public | math.chain('bigint(6) & bigint(3)').evaluate().done() | throws TypeError: Cannot convert a BigInt value to a number | 2n |
| public | withConfig({ number: 'bigint' }, () => math.evaluate('6 & 3')) | throws TypeError: Cannot convert a BigInt value to a number | 2n |
| public | withConfig({ number: 'bigint' }, () => math.evaluate('0 & 3')) | throws TypeError: Cannot convert a BigInt value to a number | 0n |
| public | withConfig({ number: 'bigint' }, () => math.evaluate('-1 & 3')) | throws TypeError: Cannot convert a BigInt value to a number | 3n |
| public | withConfig({ number: 'bigint' }, () => math.evaluate('6 & 1.5')) | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Integers expected in function bitAnd |
| public | withConfig({ number: 'bigint' }, () => math.evaluate('6 & missing')) | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Undefined symbol missing |
| public | withConfig({ number: 'bigint' }, () => math.evaluate('bitAnd(6, 3)')) | throws TypeError: Cannot convert a BigInt value to a number | 2n |
| public | math.typeOf(math.evaluate('bignumber(NaN) & bignumber(3)')) | 'number' | 'BigNumber' |
| public | math.typeOf(math.evaluate('x & 3', { x: math.bignumber(NaN) })) | 'number' | 'BigNumber' |
| public | withConfig({ number: 'BigNumber' }, () => math.typeOf(math.evaluate('0 / 0 & 3'))) | 'number' | 'BigNumber' |
| direct | bitAndTransform([node(undefined), node(3)]) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node(6n), node(3)]) | throws TypeError: Cannot convert a BigInt value to a number | 2 |
| direct | bitAndTransform([node(0n), node(3)]) | throws TypeError: Cannot convert a BigInt value to a number | 0 |
| direct | bitAndTransform([node(-1n), node(3)]) | throws TypeError: Cannot convert a BigInt value to a number | 3 |
| direct | bitAndTransform([node(2n ** 70n), node(3)]) | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Cannot implicitly convert bigint to number: value exceeds the max safe integer value (value: 1180591620717411303424) |
| direct | bitAndTransform([node('abc'), node(3)]) | NaN | throws Error: Cannot convert "abc" to a number |
| direct | bitAndTransform([node('NaN'), node(3)]) | NaN | throws Error: Cannot convert "NaN" to a number |
| direct | bitAndTransform([node('6n'), node(3)]) | NaN | throws Error: Cannot convert "6n" to a number |
| direct | bitAndTransform([node(math.complex(2, 3)), node(3)]) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node(math.complex(NaN, 0)), node(3)]) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node(math.unit('2 cm')), node(3)]) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node(math.unit('cm')), node(3)]) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node({}), node(3)]) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node({ valueOf: () => NaN }), node(3)]) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node({ valueOf () { throw new RangeError('valueOf called') } }), node(3)]) | throws RangeError: valueOf called | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node(Symbol('s')), node(3)]) | throws TypeError: Cannot convert a Symbol value to a number | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node(new Date(NaN)), node(3)]) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node(() => 6), node(3)]) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node(Object(NaN)), node(3)]) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node(Object(6n)), node(3)]) | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node(new Map()), node(3)]) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node(new math.Range(0, 3)), node(3)]) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node(math.parse('x')), node(3)]) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node(6n), node(3n)]) | throws TypeError: Cannot convert a BigInt value to a number | 2n |
| direct | bitAndTransform([node(0n), node(3n)]) | throws TypeError: Cannot convert a BigInt value to a number | 0n |
| direct | bitAndTransform([node(-1n), node(3n)]) | throws TypeError: Cannot convert a BigInt value to a number | 3n |
| direct | bitAndTransform([node(2n ** 70n), node(2n ** 70n + 1n)]) | throws TypeError: Cannot convert a BigInt value to a number | 1180591620717411303424n |
| direct | bitAndTransform([node(6n), node(NaN)]) | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Integers expected in function bitAnd |
| direct | bitAndTransform([node(6n), node('3')]) | throws TypeError: Cannot convert a BigInt value to a number | 2n |
| direct | bitAndTransform([node(6n), node('abc')]) | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Cannot convert "abc" to BigInt |
| direct | bitAndTransform([node(6n), node(undefined)]) | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Unexpected type of argument in function bitAnd (expected: bigint or string or boolean or number or BigNumber or Fraction or Array or DenseMatrix or SparseMatrix or Matrix, actual: identifier \| undefined, index: 1) |
| direct | bitAndTransform([node(6n), node(math.bignumber(3))]) | throws TypeError: Cannot convert a BigInt value to a number | 2 |
| direct | bitAndTransform([node(6n), node([3n, 5n])]) | throws TypeError: Cannot convert a BigInt value to a number | [ 2n, 4n ] |
| direct | bitAndTransform([node('abc'), node('def')]) | NaN | throws Error: Cannot convert "abc" to a number |
| direct | bitAndTransform([node(undefined), node(undefined)]) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: identifier \| undefined, index: 1) |
| direct | bitAndTransform([node(math.bignumber(NaN)), node(1.5)]) | NaN | throws Error: Integers expected in function bitAnd |
| direct | bitAndTransform([node(math.unit('2 cm')), node([1, 2])]) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | bitAndTransform([node('abc')]) | NaN | throws TypeError: Cannot read properties of undefined (reading 'compile') |
| direct | bitAndTransform([node('abc'), math.parse('missing')], math, new Map()) | NaN | throws Error: Undefined symbol missing |
| direct | bitAndTransform([node(undefined)]) | NaN | throws TypeError: Cannot read properties of undefined (reading 'compile') |
| direct | bitAndTransform([node(undefined), math.parse('missing')], math, new Map()) | NaN | throws Error: Undefined symbol missing |
| direct | bitAndTransform([node(6n)]) | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Cannot read properties of undefined (reading 'compile') |
| direct | bitAndTransform([node(6n), math.parse('missing')], math, new Map()) | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Undefined symbol missing |
| direct | bitAndTransform([node(math.bignumber(NaN))]) | NaN | throws TypeError: Cannot read properties of undefined (reading 'compile') |
| direct | bitAndTransform([node(math.bignumber(NaN)), math.parse('missing')], math, new Map()) | NaN | throws Error: Undefined symbol missing |
| direct | bitAndTransform([node(math.unit('2 cm'))]) | NaN | throws TypeError: Cannot read properties of undefined (reading 'compile') |
| direct | bitAndTransform([node(math.unit('2 cm')), math.parse('missing')], math, new Map()) | NaN | throws Error: Undefined symbol missing |
| direct | bitAndTransform([math.parse('x'), math.parse('y')], math, new Map([['x', 6n], ['y', 3]])) | throws TypeError: Cannot convert a BigInt value to a number | 2 |
| direct | bitAndTransform([math.parse('x'), math.parse('y')], math, new Map([['x', 'abc'], ['y', 3]])) | NaN | throws Error: Cannot convert "abc" to a number |
| direct | math.typeOf(bitAndTransform([node(math.bignumber(NaN)), node(3)])) | 'number' | 'BigNumber' |
| direct | math.typeOf(bitAndTransform([node(math.bignumber(NaN)), node(math.bignumber(3))])) | 'number' | 'BigNumber' |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/first-real/SihyeonJeon-mathjs-1'
```

## Executed evidence

public: 215 tests; direct: 102 tests. Base: 2 runs, passed. Head: 317 tests, differed.
Changed lines: 2 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/expression/transform/bitAnd.transform.js:16 | isNaN(condition1) → true | noticed |
| base src/expression/transform/bitAnd.transform.js:16 | isNaN(condition1) → false | noticed |
| base src/expression/transform/bitAnd.transform.js:17 | NaN → undefined | noticed |

Test names, executed lines and commands: verdict.json.
