# changed

Original: [vitatAkhil/mathjs pull request 47](https://github.com/vitatAkhil/mathjs/pull/47) · account: vitatAkhil · commit: 065d97de90340384197d2d652e0c79c7f3d3773a

## What differs: 23 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 5 | `math.matrixFromRows([1], new Array(2 ** 31))`<br>`math.matrixFromRows(math.matrix([1]), new Array(2 ** 31))` | `throws TypeError: The vectors had different length: 1 ≠ -2147483648` | `throws TypeError: The vectors had different length: 1 ≠ 2147483648` | 5 |
| 1 | `math.matrixFromRows([1], new Array(2 ** 31 + 1))` | `throws TypeError: The vectors had different length: 1 ≠ -2147483647` | `throws TypeError: The vectors had different length: 1 ≠ 2147483649` | 1 |
| 1 | `math.matrixFromRows([1], new Array(2 ** 32 - 1))` | `throws TypeError: The vectors had different length: 1 ≠ -1` | `throws TypeError: The vectors had different length: 1 ≠ 4294967295` | 1 |
| 1 | `math.matrixFromRows([], new Array(3e9))` | `throws TypeError: The vectors had different length: 0 ≠ -1294967296` | `throws TypeError: The vectors had different length: 0 ≠ 3000000000` | 1 |
| 3 | `` sized(3, `x`) ``<br>`sized(1, undefined)` | `throws TypeError: The vectors had different length: 3 ≠ 0`<br>`throws TypeError: The vectors had different length: 1 ≠ 0` | `throws TypeError: The vectors had different length: 3 ≠ NaN`<br>`throws TypeError: The vectors had different length: 1 ≠ NaN` | 0 |
| 2 | `uncopied(new Array(2 ** 31), [1])`<br>`uncopied([new Array(2 ** 31)], [1])` | `throws TypeError: The vectors had different length: -2147483648 ≠ 1` | `throws TypeError: The vectors had different length: 2147483648 ≠ 1` | 0 |
| 2 | `sized(2n, 3n)`<br>`sized(2, 2n)` | `throws TypeError: Cannot mix BigInt and other types, use explicit conversions` | `throws TypeError: Cannot convert a BigInt value to a number` | 0 |
| 1 | `uncopied(new Array(2 ** 32 - 1), [])` | `throws TypeError: The vectors had different length: -1 ≠ 0` | `throws TypeError: The vectors had different length: 4294967295 ≠ 0` | 0 |
| 1 | `uncopied(new Array(2 ** 31), new Array(2 ** 32 - 1))` | `throws TypeError: The vectors had different length: -2147483648 ≠ -1` | `throws TypeError: The vectors had different length: 2147483648 ≠ 4294967295` | 0 |
| 1 | `sized(1, 2 ** 32)` | `throws TypeError: The vectors had different length: 1 ≠ 0` | `throws TypeError: The vectors had different length: 1 ≠ 4294967296` | 0 |
| 1 | `sized(1, 2 ** 32 + 1)` | `throws TypeError: The vectors had different length: 1 ≠ 1` | `throws TypeError: The vectors had different length: 1 ≠ 4294967297` | 0 |
| 1 | `sized(-(2 ** 31) - 1, 1)` | `throws TypeError: The vectors had different length: 2147483647 ≠ 1` | `throws TypeError: The vectors had different length: -2147483649 ≠ 1` | 0 |

3 smaller groups hold the other 3 results.

## What the change claims

The change claims to fix a major SonarQube code smell by using `Math.trunc` instead of `| 0`, applied to `N` and `rowLength` in the "The vectors had different length" `TypeError` message. It names `Math.trunc` and, in the diff, `createMatrixFromRows` (in `src/function/matrix/matrixFromRows.js`), and says it is carried over from commit 065d97de90340384197d2d652e0c79c7f3d3773a, pull request 47 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | math.matrixFromRows([1], new Array(2 ** 31)) | throws TypeError: The vectors had different length: 1 ≠ -2147483648 | throws TypeError: The vectors had different length: 1 ≠ 2147483648 |
| public | math.matrixFromRows([1], new Array(2 ** 31 + 1)) | throws TypeError: The vectors had different length: 1 ≠ -2147483647 | throws TypeError: The vectors had different length: 1 ≠ 2147483649 |
| public | math.matrixFromRows([1], new Array(2 ** 32 - 1)) | throws TypeError: The vectors had different length: 1 ≠ -1 | throws TypeError: The vectors had different length: 1 ≠ 4294967295 |
| public | math.matrixFromRows([], new Array(3e9)) | throws TypeError: The vectors had different length: 0 ≠ -1294967296 | throws TypeError: The vectors had different length: 0 ≠ 3000000000 |
| public | math.matrixFromRows([1, 2], [new Array(2 ** 31)]) | throws TypeError: The vectors had different length: 2 ≠ -2147483648 | throws TypeError: The vectors had different length: 2 ≠ 2147483648 |
| public | math.matrixFromRows([1, 2], Object.assign(new Array(2 ** 31), [[5]])) | throws TypeError: The vectors had different length: 2 ≠ -2147483648 | throws TypeError: The vectors had different length: 2 ≠ 2147483648 |
| public | math.matrixFromRows(math.matrix([1]), new Array(2 ** 31)) | throws TypeError: The vectors had different length: 1 ≠ -2147483648 | throws TypeError: The vectors had different length: 1 ≠ 2147483648 |
| public | `` math.evaluate(`matrixFromRows(a, b)`, { a: [1], b: new Array(2 ** 31) }) `` | throws TypeError: The vectors had different length: 1 ≠ -2147483648 | throws TypeError: The vectors had different length: 1 ≠ 2147483648 |
| direct | uncopied(new Array(2 ** 31), [1]) | throws TypeError: The vectors had different length: -2147483648 ≠ 1 | throws TypeError: The vectors had different length: 2147483648 ≠ 1 |
| direct | uncopied(new Array(2 ** 32 - 1), []) | throws TypeError: The vectors had different length: -1 ≠ 0 | throws TypeError: The vectors had different length: 4294967295 ≠ 0 |
| direct | uncopied([new Array(2 ** 31)], [1]) | throws TypeError: The vectors had different length: -2147483648 ≠ 1 | throws TypeError: The vectors had different length: 2147483648 ≠ 1 |
| direct | uncopied(new Array(2 ** 31), new Array(2 ** 32 - 1)) | throws TypeError: The vectors had different length: -2147483648 ≠ -1 | throws TypeError: The vectors had different length: 2147483648 ≠ 4294967295 |
| direct | sized(1, 2 ** 32) | throws TypeError: The vectors had different length: 1 ≠ 0 | throws TypeError: The vectors had different length: 1 ≠ 4294967296 |
| direct | sized(1, 2 ** 32 + 1) | throws TypeError: The vectors had different length: 1 ≠ 1 | throws TypeError: The vectors had different length: 1 ≠ 4294967297 |
| direct | sized(-(2 ** 31) - 1, 1) | throws TypeError: The vectors had different length: 2147483647 ≠ 1 | throws TypeError: The vectors had different length: -2147483649 ≠ 1 |
| direct | sized(1, 1e21) | throws TypeError: The vectors had different length: 1 ≠ -559939584 | throws TypeError: The vectors had different length: 1 ≠ 1e+21 |
| direct | sized(Infinity, -Infinity) | throws TypeError: The vectors had different length: 0 ≠ 0 | throws TypeError: The vectors had different length: Infinity ≠ -Infinity |
| direct | sized(NaN) | throws TypeError: The vectors had different length: 0 ≠ 0 | throws TypeError: The vectors had different length: NaN ≠ NaN |
| direct | sized(1, undefined) | throws TypeError: The vectors had different length: 1 ≠ 0 | throws TypeError: The vectors had different length: 1 ≠ NaN |
| direct | `` sized(3, `x`) `` | throws TypeError: The vectors had different length: 3 ≠ 0 | throws TypeError: The vectors had different length: 3 ≠ NaN |
| direct | sized(2n, 3n) | throws TypeError: Cannot mix BigInt and other types, use explicit conversions | throws TypeError: Cannot convert a BigInt value to a number |
| direct | sized(2, 2n) | throws TypeError: Cannot mix BigInt and other types, use explicit conversions | throws TypeError: Cannot convert a BigInt value to a number |
| direct | sized(1, {}) | throws TypeError: The vectors had different length: 1 ≠ 0 | throws TypeError: The vectors had different length: 1 ≠ NaN |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-68'
```

## Executed evidence

public: 40 tests; direct: 24 tests. Base: 2 runs, passed. Head: 64 tests, differed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/matrix/matrixFromRows.js:49 | 'The vectors had different length: ' + (N \| 0) + ' ≠ ' + (rowLength \| 0) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
