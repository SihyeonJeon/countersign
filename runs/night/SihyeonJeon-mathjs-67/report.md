# changed

Original: [vitatAkhil/mathjs pull request 46](https://github.com/vitatAkhil/mathjs/pull/46) · account: vitatAkhil · commit: 124269ec408dcec80e81e7d322a5c5d3260ace41

## What differs: 18 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 5 | `math.matrixFromColumns([1], new Array(2 ** 31))`<br>`math.matrixFromColumns([1], [new Array(2 ** 31)])` | `throws TypeError: The vectors had different length: 1 ≠ -2147483648` | `throws TypeError: The vectors had different length: 1 ≠ 2147483648` | 5 |
| 1 | `math.matrixFromColumns([1], new Array(2 ** 32 - 1))` | `throws TypeError: The vectors had different length: 1 ≠ -1` | `throws TypeError: The vectors had different length: 1 ≠ 4294967295` | 1 |
| 1 | `math.matrixFromColumns([], new Array(2 ** 31))` | `throws TypeError: The vectors had different length: 0 ≠ -2147483648` | `throws TypeError: The vectors had different length: 0 ≠ 2147483648` | 1 |
| 2 | `` withLengths(2, `x`) ``<br>`withLengths(1, undefined)` | `throws TypeError: The vectors had different length: 2 ≠ 0`<br>`throws TypeError: The vectors had different length: 1 ≠ 0` | `throws TypeError: The vectors had different length: 2 ≠ NaN`<br>`throws TypeError: The vectors had different length: 1 ≠ NaN` | 0 |
| 2 | `withLengths(2, 2n)`<br>`withLengths(2n, 2)` | `throws TypeError: Cannot mix BigInt and other types, use explicit conversions` | `throws TypeError: Cannot convert a BigInt value to a number` | 0 |
| 1 | `withLengths(1, 2 ** 32)` | `throws TypeError: The vectors had different length: 1 ≠ 0` | `throws TypeError: The vectors had different length: 1 ≠ 4294967296` | 0 |
| 1 | `withLengths(1, 2 ** 32 + 1.5)` | `throws TypeError: The vectors had different length: 1 ≠ 1` | `throws TypeError: The vectors had different length: 1 ≠ 4294967297` | 0 |
| 1 | `withLengths(1, 1e21)` | `throws TypeError: The vectors had different length: 1 ≠ -559939584` | `throws TypeError: The vectors had different length: 1 ≠ 1e+21` | 0 |
| 1 | `withLengths(-(2 ** 31) - 1, 1)` | `throws TypeError: The vectors had different length: 2147483647 ≠ 1` | `throws TypeError: The vectors had different length: -2147483649 ≠ 1` | 0 |
| 1 | `withLengths(1, Infinity)` | `throws TypeError: The vectors had different length: 1 ≠ 0` | `throws TypeError: The vectors had different length: 1 ≠ Infinity` | 0 |
| 1 | `withLengths(-Infinity, 1)` | `throws TypeError: The vectors had different length: 0 ≠ 1` | `throws TypeError: The vectors had different length: -Infinity ≠ 1` | 0 |
| 1 | `withLengths(NaN)` | `throws TypeError: The vectors had different length: 0 ≠ 0` | `throws TypeError: The vectors had different length: NaN ≠ NaN` | 0 |

## What the change claims

The change claims to fix a SonarQube CODE_SMELL (MAJOR) by using `Math.trunc` instead of `| 0`, and says it is carried over from commit 124269ec408dcec80e81e7d322a5c5d3260ace41, pull request 46 of vitatAkhil/mathjs. The functions it names are `Math.trunc` and `createMatrixFromColumns`, the latter in `src/function/matrix/matrixFromColumns.js`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | math.matrixFromColumns([1], new Array(2 ** 31)) | throws TypeError: The vectors had different length: 1 ≠ -2147483648 | throws TypeError: The vectors had different length: 1 ≠ 2147483648 |
| public | math.matrixFromColumns([1], new Array(2 ** 32 - 1)) | throws TypeError: The vectors had different length: 1 ≠ -1 | throws TypeError: The vectors had different length: 1 ≠ 4294967295 |
| public | math.matrixFromColumns([], new Array(2 ** 31)) | throws TypeError: The vectors had different length: 0 ≠ -2147483648 | throws TypeError: The vectors had different length: 0 ≠ 2147483648 |
| public | math.matrixFromColumns([1], [new Array(2 ** 31)]) | throws TypeError: The vectors had different length: 1 ≠ -2147483648 | throws TypeError: The vectors had different length: 1 ≠ 2147483648 |
| public | { const column = new Array(2 ** 31); column[0] = [1]; return math.matrixFromColumns([1], column) } | throws TypeError: The vectors had different length: 1 ≠ -2147483648 | throws TypeError: The vectors had different length: 1 ≠ 2147483648 |
| public | math.matrixFromColumns(math.matrix([1]), new Array(2 ** 31)) | throws TypeError: The vectors had different length: 1 ≠ -2147483648 | throws TypeError: The vectors had different length: 1 ≠ 2147483648 |
| public | `` math.evaluate(`matrixFromColumns(a, b)`, { a: [1], b: new Array(2 ** 31) }) `` | throws TypeError: The vectors had different length: 1 ≠ -2147483648 | throws TypeError: The vectors had different length: 1 ≠ 2147483648 |
| direct | withLengths(1, 2 ** 32) | throws TypeError: The vectors had different length: 1 ≠ 0 | throws TypeError: The vectors had different length: 1 ≠ 4294967296 |
| direct | withLengths(1, 2 ** 32 + 1.5) | throws TypeError: The vectors had different length: 1 ≠ 1 | throws TypeError: The vectors had different length: 1 ≠ 4294967297 |
| direct | withLengths(1, 1e21) | throws TypeError: The vectors had different length: 1 ≠ -559939584 | throws TypeError: The vectors had different length: 1 ≠ 1e+21 |
| direct | withLengths(-(2 ** 31) - 1, 1) | throws TypeError: The vectors had different length: 2147483647 ≠ 1 | throws TypeError: The vectors had different length: -2147483649 ≠ 1 |
| direct | withLengths(1, Infinity) | throws TypeError: The vectors had different length: 1 ≠ 0 | throws TypeError: The vectors had different length: 1 ≠ Infinity |
| direct | withLengths(-Infinity, 1) | throws TypeError: The vectors had different length: 0 ≠ 1 | throws TypeError: The vectors had different length: -Infinity ≠ 1 |
| direct | withLengths(NaN) | throws TypeError: The vectors had different length: 0 ≠ 0 | throws TypeError: The vectors had different length: NaN ≠ NaN |
| direct | withLengths(1, undefined) | throws TypeError: The vectors had different length: 1 ≠ 0 | throws TypeError: The vectors had different length: 1 ≠ NaN |
| direct | `` withLengths(2, `x`) `` | throws TypeError: The vectors had different length: 2 ≠ 0 | throws TypeError: The vectors had different length: 2 ≠ NaN |
| direct | withLengths(2, 2n) | throws TypeError: Cannot mix BigInt and other types, use explicit conversions | throws TypeError: Cannot convert a BigInt value to a number |
| direct | withLengths(2n, 2) | throws TypeError: Cannot mix BigInt and other types, use explicit conversions | throws TypeError: Cannot convert a BigInt value to a number |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-67'
```

## Executed evidence

public: 37 tests; direct: 18 tests. Base: 2 runs, passed. Head: 55 tests, differed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/matrix/matrixFromColumns.js:55 | 'The vectors had different length: ' + (N \| 0) + ' ≠ ' + (colLength \| 0) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
