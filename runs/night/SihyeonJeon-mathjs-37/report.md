# changed

Original: [vitatAkhil/mathjs pull request 21](https://github.com/vitatAkhil/mathjs/pull/21) · account: vitatAkhil · commit: b81e184bc8ea6eaf7fbef2ba2941314c099b0f15

## What differs: 71 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 26 | `` evaluate(`i \| 3`) ``<br>`` evaluate(`cm \| 3`) `` | `NaN` | `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)` | 26 |
| 10 | `` evaluate(`"abc" \| 3`) ``<br>`` evaluate(`"abc" \| "x"`) `` | `NaN` | `throws Error: Cannot convert "abc" to a number` | 10 |
| 10 | `` evaluate(`bigint(5) \| bigint(3)`) ``<br>`` evaluate(`a \| b`, { a: 5n, b: 3n }) `` | `throws TypeError: Cannot convert a BigInt value to a number` | `7n` | 10 |
| 4 | `` evaluate(`"abc" \| missing`) ``<br>`` evaluate(`5 cm \| missing`) `` | `NaN` | `throws Error: Undefined symbol missing` | 4 |
| 3 | `` evaluate(`"abc" \| []`) ``<br>`` evaluate(`undefined \| []`) `` | `NaN` | `DenseMatrix { _data: [], _size: [ 0 ], _datatype: undefined }` | 3 |
| 2 | `` evaluate(`a \| 3`, { a: 5n }) ``<br>`` evaluate(`a \| b`, { a: 5n, b: bignumber(3) }) `` | `throws TypeError: Cannot convert a BigInt value to a number` | `7` | 2 |
| 2 | `` evaluate(`a \| b`, { a: 5n, b: [1n, 2n] }) ``<br>`` evaluate(`f(x) = x \| 1; f(bigint(4))`).entries `` | `throws TypeError: Cannot convert a BigInt value to a number` | `[ 5n, 7n ]`<br>`[ 5 ]` | 2 |
| 1 | `` evaluate(`a \| 1.5`, { a: bignumber(NaN) }) `` | `NaN` | `throws Error: Integers expected in function bitOr` | 1 |
| 1 | `` evaluate(`a \| 1.5`, { a: 5n }) `` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws Error: Integers expected in function bitOr` | 1 |
| 1 | `` evaluate(`a \| 3`, { a: { valueOf: () => { throw new RangeError(`no value`) } } }) `` | `throws RangeError: no value` | `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)` | 1 |
| 1 | `` evaluate(`a \| 3`, { a: Symbol(`s`) }) `` | `throws TypeError: Cannot convert a Symbol value to a number` | `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)` | 1 |
| 1 | `` evaluate(`a \| missing`, { a: 5n }) `` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws Error: Undefined symbol missing` | 1 |

9 smaller groups hold the other 9 results.

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.isNaN` over `isNaN`", by using `Number.isNaN` instead of `isNaN` for the `condition1` check in `createBitOrTransform` (`src/expression/transform/bitOr.transform.js`). The message says it is carried over from commit b81e184bc8ea6eaf7fbef2ba2941314c099b0f15, pull request 21 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | `` evaluate(`undefined \| 3`) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`a \| 3`, { a: undefined }) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`"abc" \| 3`) `` | NaN | throws Error: Cannot convert "abc" to a number |
| public | `` evaluate(`"NaN" \| 3`) `` | NaN | throws Error: Cannot convert "NaN" to a number |
| public | `` evaluate(`"true" \| 3`) `` | NaN | throws Error: Cannot convert "true" to a number |
| public | `` evaluate(`"5n" \| 3`) `` | NaN | throws Error: Cannot convert "5n" to a number |
| public | `` evaluate(`"5 cm" \| 3`) `` | NaN | throws Error: Cannot convert "5 cm" to a number |
| public | `` evaluate(`a \| 1.5`, { a: bignumber(NaN) }) `` | NaN | throws Error: Integers expected in function bitOr |
| public | `` evaluate(`a \| b`, { a: 5n, b: 3n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 7n |
| public | `` evaluate(`a \| b`, { a: 0n, b: 3n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 3n |
| public | `` evaluate(`a \| b`, { a: -1n, b: 3n }) `` | throws TypeError: Cannot convert a BigInt value to a number | -1n |
| public | `` evaluate(`a \| b`, { a: 2n ** 70n, b: 3n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 1180591620717411303427n |
| public | `` evaluate(`a \| 3`, { a: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 7 |
| public | `` evaluate(`a \| 1.5`, { a: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Integers expected in function bitOr |
| public | `` evaluate(`a \| true`, { a: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 5n |
| public | `` evaluate(`a \| "3"`, { a: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 7n |
| public | `` evaluate(`a \| b`, { a: 5n, b: bignumber(3) }) `` | throws TypeError: Cannot convert a BigInt value to a number | 7 |
| public | `` evaluate(`a \| b`, { a: 5n, b: [1n, 2n] }) `` | throws TypeError: Cannot convert a BigInt value to a number | [ 5n, 7n ] |
| public | `` evaluate(`bigint(5) \| bigint(3)`) `` | throws TypeError: Cannot convert a BigInt value to a number | 7n |
| public | `` evaluate(`i \| 3`) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`2 + 3i \| 3`) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`a \| 3`, { a: complex(NaN, NaN) }) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`sqrt(-4) \| 3`) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`5 cm \| 3`) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`cm \| 3`) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`5 cm \| 3 cm`) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: Unit, index: 1) |
| public | `` evaluate(`{} \| 3`) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`{ b: 1 } \| 3`) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`sin \| 3`) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`a \| 3`, { a: (x) => x }) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`a \| 3`, { a: new math.Range(0, 3) }) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`a \| 3`, { a: math.index(1) }) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`a \| 3`, { a: evaluate(`1\n2`) }) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`a \| 3`, { a: math.parse(`x`) }) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`a \| 3`, { a: math.chain(NaN) }) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`a \| 3`, { a: new Date(NaN) }) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`a \| 3`, { a: Object(NaN) }) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`a \| 3`, { a: { valueOf: () => { throw new RangeError(`no value`) } } }) `` | throws RangeError: no value | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`a \| 3`, { a: new Map() }) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`a \| 3`, { a: /x/ }) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`a \| 3`, { a: new Float64Array([5, 6]) }) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`a \| 3`, { a: Symbol(`s`) }) `` | throws TypeError: Cannot convert a Symbol value to a number | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`"abc" \| "x"`) `` | NaN | throws Error: Cannot convert "abc" to a number |
| public | `` evaluate(`"abc" \| missing`) `` | NaN | throws Error: Undefined symbol missing |
| public | `` evaluate(`"abc" \| [1, 2]`) `` | NaN | throws Error: Cannot convert "abc" to a number |
| public | `` evaluate(`"abc" \| []`) `` | NaN | DenseMatrix { _data: [], _size: [ 0 ], _datatype: undefined } |
| public | `` evaluate(`undefined \| missing`) `` | NaN | throws Error: Undefined symbol missing |
| public | `` evaluate(`undefined \| [1, 2]`) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`undefined \| []`) `` | NaN | DenseMatrix { _data: [], _size: [ 0 ], _datatype: undefined } |
| public | `` evaluate(`5 cm \| missing`) `` | NaN | throws Error: Undefined symbol missing |
| public | `` evaluate(`i \| [1, 2]`) `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` evaluate(`a \| missing`, { a: bignumber(NaN) }) `` | NaN | throws Error: Undefined symbol missing |
| public | `` evaluate(`a \| [1, 2]`, { a: bignumber(NaN) }) `` | NaN | DenseMatrix { _data: [ NaN, NaN ], _size: [ 2 ], _datatype: undefined } |
| public | `` evaluate(`a \| missing`, { a: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Undefined symbol missing |
| public | `` { const s = { a: `abc` }; evaluate(`a \| (b = 3)`, s); return s } `` | { a: 'abc' } | throws Error: Cannot convert "abc" to a number |
| public | `` { const s = { a: undefined }; evaluate(`a \| (b = 3)`, s); return s } `` | { a: undefined } | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` { const s = { a: bignumber(NaN) }; evaluate(`a \| (b = 3)`, s); return s.b } `` | undefined | 3 |
| public | `` { const s = { a: 5n }; try { evaluate(`a \| (b = 3)`, s) } catch {} return s } `` | { a: 5n } | { a: 5n, b: 3 } |
| public | `` evaluate(`bitOr("abc", 3)`) `` | NaN | throws Error: Cannot convert "abc" to a number |
| public | `` evaluate(`bitOr(a, b)`, { a: 5n, b: 3n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 7n |
| public | `` evaluate(`bitOr("abc")`) `` | NaN | throws TypeError: Cannot read properties of undefined (reading 'compile') |
| public | `` evaluate(`f(x) = x \| 1; f("abc")`).entries `` | [ NaN ] | throws Error: Cannot convert "abc" to a number |
| public | `` evaluate(`f(x) = x \| 1; f(bigint(4))`).entries `` | throws TypeError: Cannot convert a BigInt value to a number | [ 5 ] |
| public | `` evaluate(`map(["4", "abc"], f(x) = x \| 1)`).toArray() `` | [ 5, NaN ] | throws TypeError: Function map cannot apply callback arguments to function f: Cannot convert "abc" to a number |
| public | `` evaluate(`"abc" \| 1 \| 2`) `` | NaN | throws Error: Cannot convert "abc" to a number |
| public | `` evaluate(`1 \| ("abc" \| 2)`) `` | throws Error: Integers expected in function bitOr | throws Error: Cannot convert "abc" to a number |
| public | `` evaluate(`[5, 6, 7][a \| 1]`, { a: `abc` }) `` | throws IndexError: Invalid index (NaN) | throws Error: Cannot convert "abc" to a number |
| public | `` { const p = math.parser(); p.set(`a`, undefined); return p.evaluate(`a \| 1`) } `` | NaN | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` math.parse(`a \| 1`).compile().evaluate(new Map([[`a`, `abc`]])) `` | NaN | throws Error: Cannot convert "abc" to a number |
| public | `` math.create({ number: 'bigint' }).evaluate(`5 \| 3`) `` | throws TypeError: Cannot convert a BigInt value to a number | 7n |
| public | `` math.create({ number: 'bigint' }).evaluate(`-1 \| 3`) `` | throws TypeError: Cannot convert a BigInt value to a number | -1n |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-37'
```

## Executed evidence

public: 144 tests; direct: 0 tests. Base: 2 runs, passed. Head: 144 tests, differed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: direct. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/expression/transform/bitOr.transform.js:14 | isNaN(condition1) → true | noticed |
| base src/expression/transform/bitOr.transform.js:14 | isNaN(condition1) → false | noticed |

Test names, executed lines and commands: verdict.json.
