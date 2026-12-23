# changed

Original: [Atharva2026/mathjs pull request 5](https://github.com/Atharva2026/mathjs/pull/5) · account: Atharva2026 · commit: 018b04b1b4161036fb935e28c50a74577eae1a49

## What differs: 35 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 13 | `` math.evaluate(`bigint(5) \| bigint(2)`) ``<br>`` math.evaluate(`x \| true`, { x: 5n }) `` | `throws TypeError: Cannot convert a BigInt value to a number` | `7n`<br>`5n` | 13 |
| 5 | `` math.evaluate(`x \| 2i`, { x: 5n }) ``<br>`` math.evaluate(`x \| null`, { x: 5n }) `` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws TypeError: Unexpected type of argument in function bitOr (expected: bigint or string or boolean or number or BigNumber or Fraction or Array or DenseMatrix or SparseMatrix or Matrix, actual: Co…`<br>`throws TypeError: Unexpected type of argument in function bitOr (expected: bigint or string or boolean or number or BigNumber or Fraction or Array or DenseMatrix or SparseMatrix or Matrix, actual: id…` | 5 |
| 2 | `` math.evaluate(`x \| missing`, { x: 5n }) ``<br>`` math.evaluate(`x \| missing`, { x: -1n }) `` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws Error: Undefined symbol missing` | 2 |
| 2 | `` math.evaluate(`x \| 2`, { x: 5n }) ``<br>`` math.evaluate(`x \| bignumber(2)`, { x: 5n }) `` | `throws TypeError: Cannot convert a BigInt value to a number` | `7` | 2 |
| 2 | `` math.evaluate(`x \| 1.5`, { x: 5n }) ``<br>`` math.evaluate(`x \| NaN`, { x: 5n }) `` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws Error: Integers expected in function bitOr` | 2 |
| 2 | `` math.evaluate(`x \| [1, 2]`, { x: 5n }) ``<br>`` math.evaluate(`x \| sparse([[1, 0]])`, { x: 5n }) `` | `throws TypeError: Cannot convert a BigInt value to a number` | `DenseMatrix { _data: [ 5, 7 ], _size: [ 2 ], _datatype: undefined }`<br>`DenseMatrix { _data: [ [ 5, 5n ] ], _size: [ 1, 2 ], _datatype: undefined }` | 2 |
| 2 | `` math.evaluate(`x \| y`, { x: 5n, y: [1n, 2n] }) ``<br>`` math.evaluate(`f(x) = x \| bigint(2); f(bigint(5))`).valueOf() `` | `throws TypeError: Cannot convert a BigInt value to a number` | `[ 5n, 7n ]`<br>`[ 7n ]` | 2 |
| 1 | `` math.evaluate(`x \| 2`, { x: 2n ** 64n }) `` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws TypeError: Cannot implicitly convert bigint to number: value exceeds the max safe integer value (value: 18446744073709551616)` | 1 |
| 1 | `` math.evaluate(`x \| "abc"`, { x: 5n }) `` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws Error: Cannot convert "abc" to BigInt` | 1 |
| 1 | `` math.evaluate(`x \| fraction(2)`, { x: 5n }) `` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.` | 1 |
| 1 | `` math.evaluate(`bitOr(x)`, { x: 5n }) `` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws TypeError: Cannot read properties of undefined (reading 'compile')` | 1 |
| 1 | `` math.evaluate(`map(x, f(v) = v \| v)`, { x: [5n] }) `` | `throws TypeError: Function map cannot apply callback arguments to function f: Cannot convert a BigInt value to a number` | `[ 5n ]` | 1 |

1 smaller group holds the other 2 results.

## What the change claims

The change claims to resolve the Sonar rule `javascript:S7773` in `src/expression/transform/bitOr.transform.js`. It names `createBitOrTransform`, along with `isNaN`, which is replaced by `Number.isNaN(Number(condition1))`, and `NaN`, which is replaced by `Number.NaN`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | `` math.evaluate(`x \| y`, { x: 5n, y: 2n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 7n |
| public | `` math.evaluate(`bitOr(x, y)`, { x: 5n, y: 2n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 7n |
| public | `` math.evaluate(`bigint(5) \| bigint(2)`) `` | throws TypeError: Cannot convert a BigInt value to a number | 7n |
| public | `` math.evaluate(`x \| y`, { x: 0n, y: 2n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 2n |
| public | `` math.evaluate(`x \| y`, { x: -1n, y: 2n }) `` | throws TypeError: Cannot convert a BigInt value to a number | -1n |
| public | `` math.evaluate(`x \| missing`, { x: -1n }) `` | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Undefined symbol missing |
| public | `` math.evaluate(`x \| y`, { x: 2n ** 64n, y: 1n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 18446744073709551617n |
| public | `` math.evaluate(`x \| y`, { x: 10n ** 400n, y: 1n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000001n |
| public | `` math.evaluate(`x \| 2`, { x: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 7 |
| public | `` math.evaluate(`x \| 2`, { x: 2n ** 64n }) `` | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Cannot implicitly convert bigint to number: value exceeds the max safe integer value (value: 18446744073709551616) |
| public | `` math.evaluate(`x \| 1.5`, { x: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Integers expected in function bitOr |
| public | `` math.evaluate(`x \| NaN`, { x: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Integers expected in function bitOr |
| public | `` math.evaluate(`x \| true`, { x: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 5n |
| public | `` math.evaluate(`x \| "2"`, { x: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 7n |
| public | `` math.evaluate(`x \| "abc"`, { x: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Cannot convert "abc" to BigInt |
| public | `` math.evaluate(`x \| bignumber(2)`, { x: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 7 |
| public | `` math.evaluate(`x \| fraction(2)`, { x: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction. |
| public | `` math.evaluate(`x \| 2i`, { x: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Unexpected type of argument in function bitOr (expected: bigint or string or boolean or number or BigNumber or Fraction or Array or DenseMatrix or SparseMatrix or Matrix, actual: Complex, index: 1) |
| public | `` math.evaluate(`x \| null`, { x: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Unexpected type of argument in function bitOr (expected: bigint or string or boolean or number or BigNumber or Fraction or Array or DenseMatrix or SparseMatrix or Matrix, actual: identifier \| null, index: 1) |
| public | `` math.evaluate(`x \| [1, 2]`, { x: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | DenseMatrix { _data: [ 5, 7 ], _size: [ 2 ], _datatype: undefined } |
| public | `` math.evaluate(`x \| y`, { x: 5n, y: [1n, 2n] }) `` | throws TypeError: Cannot convert a BigInt value to a number | [ 5n, 7n ] |
| public | `` math.evaluate(`x \| sparse([[1, 0]])`, { x: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | DenseMatrix { _data: [ [ 5, 5n ] ], _size: [ 1, 2 ], _datatype: undefined } |
| public | `` math.evaluate(`x \| missing`, { x: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | throws Error: Undefined symbol missing |
| public | `` math.evaluate(`bitOr(x)`, { x: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Cannot read properties of undefined (reading 'compile') |
| public | `` math.compile(`x \| y`).evaluate(new Map([[`x`, 5n], [`y`, 2n]])) `` | throws TypeError: Cannot convert a BigInt value to a number | 7n |
| public | `` math.evaluate(`f(x) = x \| bigint(2); f(bigint(5))`).valueOf() `` | throws TypeError: Cannot convert a BigInt value to a number | [ 7n ] |
| public | `` math.evaluate(`map(x, f(v) = v \| v)`, { x: [5n] }) `` | throws TypeError: Function map cannot apply callback arguments to function f: Cannot convert a BigInt value to a number | [ 5n ] |
| public | `` math.evaluate(`{ f: bitOr }.f(x, x)`, { x: 5n }) `` | throws TypeError: Cannot convert a BigInt value to a number | 5n |
| public | `` math.create({ number: `bigint` }).evaluate(`5 \| 2`) `` | throws TypeError: Cannot convert a BigInt value to a number | 7n |
| public | `` math.create({ number: `bigint` }).evaluate(`-1 \| 2`) `` | throws TypeError: Cannot convert a BigInt value to a number | -1n |
| public | `` math.evaluate(`x \| 2`, { x: math.chain(5n) }) `` | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` math.evaluate(`x \| 2`, { x: Object(5n) }) `` | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| public | `` math.evaluate(`x \| 2`, { x: { valueOf: () => 5n } }) `` | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1) |
| direct | steps(() => 5n) | 'x: throws TypeError: Cannot convert a BigInt value to a number' | 'x, y: 7' |
| direct | steps(converts(5n)) | 'x, to number: throws TypeError: Cannot convert a BigInt value to a number' | 'x, to number, y: throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)' |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-11'
```

## Executed evidence

public: 105 tests; direct: 9 tests. Base: 2 runs, passed. Head: 114 tests, differed.
Changed lines: 2 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/expression/transform/bitOr.transform.js:14 | isNaN(condition1) → true | noticed |
| base src/expression/transform/bitOr.transform.js:14 | isNaN(condition1) → false | noticed |
| base src/expression/transform/bitOr.transform.js:15 | NaN → undefined | noticed |

Test names, executed lines and commands: verdict.json.
