# changed

Original: [vitatAkhil/mathjs pull request 20](https://github.com/vitatAkhil/mathjs/pull/20) · account: vitatAkhil · commit: 07587e32b32500976beb5b158a1f467e8a2a58f7

## What differs: 70 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 20 | `` and(unit(`cm`), 3) ``<br>`and(/5/, 3)` | `NaN` | `throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)` | 20 |
| 11 | `` and(`ab`, 3) ``<br>`` and(`ab`, [1, 2]) `` | `NaN` | `throws Error: Cannot convert "ab" to a number` | 11 |
| 5 | `and(5n, 3n)`<br>`and(0n, 3n)` | `throws TypeError: Cannot convert a BigInt value to a number` | `1n`<br>`0n` | 5 |
| 5 | `evaluatesSecond(5n)`<br>`` evaluatesSecond(`ab`) `` | `false` | `true` | 5 |
| 4 | `typed(and(bignumber(NaN), 3))`<br>`typed(and(bignumber(NaN), [1, 2]))` | `[ 'number', NaN ]` | `[ 'BigNumber', NaN ]`<br>`[ 'Array', [ NaN, NaN ] ]` | 4 |
| 3 | `and(5n, [1n, 2n])`<br>`` evaluateWith({ number: `bigint` }, `5 & 3`) `` | `throws TypeError: Cannot convert a BigInt value to a number` | `[ 1n, 0n ]`<br>`[ 'bigint', 1n ]` | 3 |
| 2 | `and(5n, 3)`<br>`and(5n, bignumber(3))` | `throws TypeError: Cannot convert a BigInt value to a number` | `1` | 2 |
| 2 | `and(math.chain(5n), 3)`<br>`and({ valueOf: () => 5n }, 3)` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)` | 2 |
| 2 | `` and(`ab`, []) ``<br>`and(undefined, [])` | `NaN` | `[]` | 2 |
| 1 | `and(5n, 1.5)` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws Error: Integers expected in function bitAnd` | 1 |
| 1 | `` and(5n, `ab`) `` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws Error: Cannot convert "ab" to BigInt` | 1 |
| 1 | `typed(and(bignumber(NaN), 1.5))` | `[ 'number', NaN ]` | `throws Error: Integers expected in function bitAnd` | 1 |

9 smaller groups hold the other 13 results.

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.isNaN` over `isNaN`", by using `Number.isNaN` in place of `isNaN` on `condition1` in `createBitAndTransform`. It says it is carried over from commit 07587e32b32500976beb5b158a1f467e8a2a58f7, pull request 20 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | `` and(`ab`, 3) `` | NaN | throws Error: Cannot convert "ab" to a number |
| public | `` and(`NaN`, 3) `` | NaN | throws Error: Cannot convert "NaN" to a number |
| public | `` and(`true`, 3) `` | NaN | throws Error: Cannot convert "true" to a number |
| public | `` and(`5n`, 3) `` | NaN | throws Error: Cannot convert "5n" to a number |
| public | `` and(`5 cm`, 3) `` | NaN | throws Error: Cannot convert "5 cm" to a number |
| public | and(undefined, 3) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | and(5n, 3n) | throws TypeError: Cannot convert a BigInt value to a number | 1n |
| public | and(0n, 3n) | throws TypeError: Cannot convert a BigInt value to a number | 0n |
| public | and(-5n, 3n) | throws TypeError: Cannot convert a BigInt value to a number | 3n |
| public | and(2n ** 70n + 1n, 3n) | throws TypeError: Cannot convert a BigInt value to a number | 1n |
| public | and(5n, 3) | throws TypeError: Cannot convert a BigInt value to a number | 1 |
| public | and(5n, 1.5) | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Integers expected in function bitAnd |
| public | and(5n, bignumber(3)) | throws TypeError: Cannot convert a BigInt value to a number | 1 |
| public | `` and(5n, `ab`) `` | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Cannot convert "ab" to BigInt |
| public | and(5n, [1n, 2n]) | throws TypeError: Cannot convert a BigInt value to a number | [ 1n, 0n ] |
| public | typed(and(bignumber(NaN), 3)) | [ 'number', NaN ] | [ 'BigNumber', NaN ] |
| public | typed(and(bignumber(NaN), bignumber(3))) | [ 'number', NaN ] | [ 'BigNumber', NaN ] |
| public | typed(and(bignumber(NaN), 1.5)) | [ 'number', NaN ] | throws Error: Integers expected in function bitAnd |
| public | `` typed(and(bignumber(NaN), `ab`)) `` | [ 'number', NaN ] | throws Error: Cannot convert "ab" to BigNumber |
| public | typed(and(bignumber(NaN), [1, 2])) | [ 'number', NaN ] | [ 'Array', [ NaN, NaN ] ] |
| public | and(complex(2, 3), 3) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | and(complex(NaN, NaN), 3) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` and(unit(5, `cm`), 3) `` | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` and(unit(`cm`), 3) `` | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | and(new math.Range(0, 3), 3) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | and(math.index(1), 3) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` and(math.evaluate(`1; 2`), 3) `` | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` and(math.parse(`x`), 3) `` | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | and(math.chain(5n), 3) | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | and({ a: 1 }, 3) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | and({ valueOf: () => NaN }, 3) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | and({ valueOf: () => 5n }, 3) | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | and({ valueOf: () => ({}), toString: () => ({}) }, 3) | throws TypeError: Cannot convert object to primitive value | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | and(Object(NaN), 3) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | and(new Date(NaN), 3) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | and(new Map(), 3) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | and(/5/, 3) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | and(x => x, 3) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` and(Symbol(`s`), 3) `` | throws TypeError: Cannot convert a Symbol value to a number | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` and(`ab`, [1, 2]) `` | NaN | throws Error: Cannot convert "ab" to a number |
| public | `` and(`ab`, []) `` | NaN | [] |
| public | `` and(`ab`, sparse([[1, 0]])) `` | NaN | throws Error: Cannot convert "ab" to a number |
| public | and(undefined, []) | NaN | [] |
| public | and(undefined, undefined) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: identifier \| undefined, index: 1) |
| public | `` and(unit(`cm`), [1, 2]) `` | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | and(complex(2, 3), complex(2, 3)) | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: Complex, index: 1) |
| public | `` evaluatesSecond(`ab`) `` | false | true |
| public | evaluatesSecond(undefined) | false | true |
| public | evaluatesSecond(5n) | false | true |
| public | evaluatesSecond(bignumber(NaN)) | false | true |
| public | `` evaluatesSecond(unit(`cm`)) `` | false | true |
| public | `` math.evaluate(`"ab" & missing`) `` | NaN | throws Error: Undefined symbol missing |
| public | `` math.evaluate(`2 cm & 3`) `` | NaN | throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` math.evaluate(`bitAnd("ab", 3)`) `` | NaN | throws Error: Cannot convert "ab" to a number |
| public | `` math.evaluate(`bitAnd("ab")`) `` | NaN | throws TypeError: Cannot read properties of undefined (reading 'compile') |
| public | `` math.evaluate(`bitAnd("ab", 3, 1)`) `` | NaN | throws Error: Cannot convert "ab" to a number |
| public | `` math.evaluate(`"ab" & 3 & 1`) `` | NaN | throws Error: Cannot convert "ab" to a number |
| public | `` math.evaluate(`bigint(5) & bigint(3)`) `` | throws TypeError: Cannot convert a BigInt value to a number | 1n |
| public | `` math.evaluate(`f(x) = x & 3`)(`ab`) `` | NaN | throws Error: Cannot convert "ab" to a number |
| public | `` math.evaluate(`map(["5", "ab"], f(x) = bitAnd(x, 3))`).valueOf() `` | [ 1, NaN ] | throws TypeError: Function map cannot apply callback arguments to function f: Cannot convert "ab" to a number |
| public | `` evaluateWith({ number: `bigint` }, `5 & 3`) `` | throws TypeError: Cannot convert a BigInt value to a number | [ 'bigint', 1n ] |
| public | `` evaluateWith({ number: `bigint` }, `0 & 3`) `` | throws TypeError: Cannot convert a BigInt value to a number | [ 'bigint', 0n ] |
| public | `` evaluateWith({ number: `BigNumber` }, `0 / 0 & 3`) `` | [ 'number', NaN ] | [ 'BigNumber', NaN ] |
| direct | `` passes(`ab`, 3) `` | NaN | { operands: [ 'ab', 3 ] } |
| direct | passes(undefined, 3) | NaN | { operands: [ undefined, 3 ] } |
| direct | passes(5n, 3n) | throws TypeError: Cannot convert a BigInt value to a number | { operands: [ 5n, 3n ] } |
| direct | passes({ a: 1 }, 3) | NaN | { operands: [ { a: 1 }, 3 ] } |
| direct | `` transform([node(`ab`), 3], {}, new Map()) `` | NaN | throws TypeError: args[1].compile is not a function |
| direct | transform([scopeNode, node(3)]) | NaN | { operands: [ undefined, 3 ] } |
| direct | transform([scopeNode, node(3)], {}, new Map()) | NaN | { operands: [ Map(0) {}, 3 ] } |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-34'
```

## Executed evidence

public: 122 tests; direct: 17 tests. Base: 2 runs, passed. Head: 139 tests, differed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/expression/transform/bitAnd.transform.js:16 | isNaN(condition1) → true | noticed |
| base src/expression/transform/bitAnd.transform.js:16 | isNaN(condition1) → false | noticed |

Test names, executed lines and commands: verdict.json.
