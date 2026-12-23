# changed

Original: [Atharva2026/mathjs pull request 21](https://github.com/Atharva2026/mathjs/pull/21) · account: Atharva2026 · commit: 306546f29a705b626cad410a445e0156823bc728

## What differs: 24 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 7 | `` math.nthRoot.signatures.number(`16`) ``<br>`` nthRootNumber(`0`) `` | `4`<br>`0` | `'16'`<br>`'0'` | 1 |
| 6 | `` math.nthRoot.signatures[`number,number`](`4`, -2) ``<br>`` nthRootNumber(`0`, -2) `` | `0.5`<br>`Infinity` | `0` | 1 |
| 3 | `math.nthRoot.signatures.number(16n)`<br>`nthRootNumber(0n)` | `throws TypeError: Cannot convert a BigInt value to a number` | `16n`<br>`0n` | 1 |
| 2 | `nthRootNumber(true)`<br>`nthRootNumber(false)` | `1`<br>`0` | `true`<br>`false` | 0 |
| 2 | `nthRootNumber([])`<br>`nthRootNumber([16])` | `0`<br>`4` | `[]`<br>`[ 16 ]` | 0 |
| 1 | `nthRootNumber(null)` | `0` | `null` | 0 |
| 1 | `nthRootNumber(16n, -2)` | `throws TypeError: Cannot convert a BigInt value to a number` | `0` | 0 |
| 1 | `nthRootNumber(new Date(16))` | `4` | `1970-01-01T00:00:00.016Z` | 0 |
| 1 | `nthRootNumber(Object(16))` | `4` | `[Number: 16]` | 0 |

## What the change claims

The change claims to resolve the Sonar issue `javascript:S7773` in `src/plain/number/arithmetic.js`. It names `nthRootNumber`, where `isFinite` becomes `Number.isFinite`, and `roundNumber`, where `parseFloat` becomes `Number.parseFloat`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | `` math.nthRoot.signatures.number(`16`) `` | 4 | '16' |
| public | math.nthRoot.signatures.number(16n) | throws TypeError: Cannot convert a BigInt value to a number | 16n |
| public | `` math.nthRoot.signatures[`number,number`](`4`, -2) `` | 0.5 | 0 |
| direct | `` nthRootNumber(`16`) `` | 4 | '16' |
| direct | `` nthRootNumber(`4`, -2) `` | 0.5 | 0 |
| direct | `` nthRootNumber(`-8`, 3) `` | -2 | '-8' |
| direct | `` nthRootNumber(`0`) `` | 0 | '0' |
| direct | `` nthRootNumber(`0`, -2) `` | Infinity | 0 |
| direct | ``` nthRootNumber(``) ``` | 0 | '' |
| direct | `` nthRootNumber(` 16\n`) `` | 4 | ' 16\n' |
| direct | `` nthRootNumber(`0x10`) `` | 4 | '0x10' |
| direct | nthRootNumber(true) | 1 | true |
| direct | nthRootNumber(false) | 0 | false |
| direct | nthRootNumber(false, -2) | Infinity | 0 |
| direct | nthRootNumber(null) | 0 | null |
| direct | nthRootNumber(null, -2) | Infinity | 0 |
| direct | nthRootNumber(16n) | throws TypeError: Cannot convert a BigInt value to a number | 16n |
| direct | nthRootNumber(16n, -2) | throws TypeError: Cannot convert a BigInt value to a number | 0 |
| direct | nthRootNumber(0n) | throws TypeError: Cannot convert a BigInt value to a number | 0n |
| direct | nthRootNumber([]) | 0 | [] |
| direct | nthRootNumber([16]) | 4 | [ 16 ] |
| direct | nthRootNumber(new Date(16)) | 4 | 1970-01-01T00:00:00.016Z |
| direct | nthRootNumber(Object(16)) | 4 | [Number: 16] |
| direct | nthRootNumber(new Decimal(16)) | 4 | 16 |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-57'
```

## Executed evidence

public: 96 tests; direct: 54 tests. Base: 2 runs, passed. Head: 150 tests, differed.
Changed lines: 2 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/plain/number/arithmetic.js:191 | !isFinite(a) → true | noticed |
| base src/plain/number/arithmetic.js:191 | !isFinite(a) → false | noticed |
| base src/plain/number/arithmetic.js:316 | parseFloat(toFixed(value, decimals)) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
