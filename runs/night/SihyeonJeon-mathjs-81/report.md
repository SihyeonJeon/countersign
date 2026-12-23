# changed

Original: [Atharva2026/mathjs pull request 31](https://github.com/Atharva2026/mathjs/pull/31) · account: Atharva2026 · commit: 9facb05f2ae42095a34e07afbbb4490d890d8fb0

## What differs: 26 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 16 | `math.format(complexOf(2n, 3n))`<br>`math.format(complexOf(2, 0n))` | `throws TypeError: Cannot convert a BigInt value to a number` | `'2 + 3i'`<br>`'2 + 0i'` | 4 |
| 7 | `math.equal(complexOf(1n, 2n), complexOf(1n, 2n))`<br>`math.equal(complexOf(1n, 2n), complexOf(1n, 3n))` | `throws TypeError: Cannot convert a BigInt value to a number` | `true`<br>`false` | 4 |
| 3 | `` toFixed(Symbol(`s`)) ``<br>`` toEngineering(Symbol(`s`)) `` | `throws TypeError: Cannot convert a Symbol value to a number` | `'Symbol(s)'` | 0 |

## What the change claims

The change claims to resolve the Sonar rule `javascript:S7773` in `src/utils/number.js`, replacing global `isNaN`, `parseFloat` and `parseInt` calls with their `Number.*` equivalents, in some places wrapping the `isNaN` argument in `Number(...)`. The functions it names are `format`, `splitNumber`, `toEngineering`, `toFixed`, `toExponential`, `toPrecision` and `nearlyEqual`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | Object.assign(new math.Range(0, 4), { end: 9n }).toString() | throws TypeError: Cannot convert a BigInt value to a number | '0:9' |
| public | math.format(complexOf(2n, 3n)) | throws TypeError: Cannot convert a BigInt value to a number | '2 + 3i' |
| public | math.format(complexOf(2, 0n)) | throws TypeError: Cannot convert a BigInt value to a number | '2 + 0i' |
| public | math.format(complexOf(123456n, 1)) | throws TypeError: Cannot convert a BigInt value to a number | '123456 + i' |
| public | math.equal(complexOf(1n, 2n), complexOf(1n, 2n)) | throws TypeError: Cannot convert a BigInt value to a number | true |
| public | math.equal(complexOf(1n, 2n), complexOf(1n, 3n)) | throws TypeError: Cannot convert a BigInt value to a number | false |
| public | math.equal(complexOf(1n, 2n), math.complex(1, 2)) | throws TypeError: Cannot convert a BigInt value to a number | false |
| public | math.equal(math.complex(1, 2), complexOf(1, 2n)) | throws TypeError: Cannot convert a BigInt value to a number | false |
| direct | `` format(255n, { notation: `fixed`, precision: 2 }) `` | throws TypeError: Cannot convert a BigInt value to a number | '255' |
| direct | `` format(255n, { notation: `exponential` }) `` | throws TypeError: Cannot convert a BigInt value to a number | '2.55e+2' |
| direct | `` format(255n, { notation: `engineering` }) `` | throws TypeError: Cannot convert a BigInt value to a number | '255' |
| direct | `` format(255n, { notation: `hex` }) `` | throws TypeError: Cannot convert a BigInt value to a number | '0xff' |
| direct | format(255n, 2) | throws TypeError: Cannot convert a BigInt value to a number | '255' |
| direct | format(10n ** 400n) | throws TypeError: Cannot convert a BigInt value to a number | '10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000' |
| direct | toFixed(12n, 1) | throws TypeError: Cannot convert a BigInt value to a number | '12' |
| direct | `` toFixed(Symbol(`s`)) `` | throws TypeError: Cannot convert a Symbol value to a number | 'Symbol(s)' |
| direct | toEngineering(12345n) | throws TypeError: Cannot convert a BigInt value to a number | '12345' |
| direct | `` toEngineering(Symbol(`s`)) `` | throws TypeError: Cannot convert a Symbol value to a number | 'Symbol(s)' |
| direct | toPrecision(125n, 2) | throws TypeError: Cannot convert a BigInt value to a number | '125' |
| direct | `` toPrecision(Symbol(`s`)) `` | throws TypeError: Cannot convert a Symbol value to a number | 'Symbol(s)' |
| direct | toExponential(125n) | throws TypeError: Cannot convert a BigInt value to a number | '1.25e+2' |
| direct | toExponential(125n, 2) | throws TypeError: Cannot convert a BigInt value to a number | '1.3e+2' |
| direct | toExponential(10n ** 400n) | throws TypeError: Cannot convert a BigInt value to a number | '10000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000' |
| direct | nearlyEqual(2n, 2n) | throws TypeError: Cannot convert a BigInt value to a number | true |
| direct | nearlyEqual(1, 2n) | throws TypeError: Cannot convert a BigInt value to a number | false |
| direct | nearlyEqual(2n, NaN) | throws TypeError: Cannot convert a BigInt value to a number | false |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-81'
```

## Executed evidence

public: 84 tests; direct: 65 tests. Base: 2 runs, passed. Head: 149 tests, differed.
Changed lines: 8 on base, 8 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/utils/number.js:268 | isNaN(value) → true | noticed |
| base src/utils/number.js:268 | isNaN(value) → false | noticed |
| base src/utils/number.js:367 | parseFloat(match[4] \|\| '0') → undefined | noticed |
| base src/utils/number.js:382 | parseInt(d) → undefined | noticed |
| base src/utils/number.js:399 | isNaN(value) \|\| !Number.isFinite(value) → true | noticed |
| base src/utils/number.js:399 | isNaN(value) \|\| !Number.isFinite(value) → false | noticed |
| base src/utils/number.js:454 | isNaN(value) \|\| !Number.isFinite(value) → true | noticed |
| base src/utils/number.js:454 | isNaN(value) \|\| !Number.isFinite(value) → false | noticed |
| base src/utils/number.js:493 | isNaN(value) \|\| !Number.isFinite(Number(value)) → true | noticed |
| base src/utils/number.js:493 | isNaN(value) \|\| !Number.isFinite(Number(value)) → false | noticed |
| base src/utils/number.js:525 | isNaN(value) \|\| !Number.isFinite(value) → true | noticed |
| base src/utils/number.js:525 | isNaN(value) \|\| !Number.isFinite(value) → false | noticed |
| base src/utils/number.js:669 | isNaN(a) \|\| isNaN(b) → true | noticed |
| base src/utils/number.js:669 | isNaN(a) \|\| isNaN(b) → false | noticed |

Test names, executed lines and commands: verdict.json.
