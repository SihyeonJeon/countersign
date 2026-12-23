# changed

Original: [vitatAkhil/mathjs pull request 17](https://github.com/vitatAkhil/mathjs/pull/17) · account: vitatAkhil · commit: 836806beb22bcf0a04ed8543d5f32f8ce65920ca

## What differs: 27 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 7 | `` math.equal(withRe(`abc`), withRe(`abc`)) ``<br>`` math.deepEqual([withRe(`abc`)], [withRe(`abc`)]) `` | `false` | `true` | 5 |
| 5 | `math.equal(assignRe(5n), assignRe(5n))`<br>`math.equal(assignRe(5n), withRe(5))` | `throws TypeError: Cannot convert a BigInt value to a number` | `true`<br>`false` | 4 |
| 1 | `math.equal(assignRe(Symbol.iterator), assignRe(Symbol.iterator))` | `throws TypeError: Cannot convert a Symbol value to a number` | `true` | 1 |
| 9 | `toEngineering(5n)`<br>`toExponential(5n)` | `throws TypeError: Cannot convert a BigInt value to a number` | `'5'`<br>`'5e+0'` | 0 |
| 3 | `` toEngineering(Symbol(`x`)) ``<br>`` toFixed(Symbol(`x`)) `` | `throws TypeError: Cannot convert a Symbol value to a number` | `'Symbol(x)'` | 0 |
| 1 | `` toFixed({ valueOf () { throw new RangeError(`no value`) } }) `` | `throws RangeError: no value` | `'[object Object]'` | 0 |
| 1 | `withItself(Object.create(null), nearlyEqual)` | `throws TypeError: Cannot convert object to primitive value` | `true` | 0 |

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.isNaN` over `isNaN`", by replacing `isNaN` with `Number.isNaN` in `src/utils/number.js`, and says it is carried over from commit 836806beb22bcf0a04ed8543d5f32f8ce65920ca, pull request 17 of vitatAkhil/mathjs. The functions it names are `toEngineering`, `toFixed`, `toExponential`, `toPrecision` and `nearlyEqual`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | math.equal(withRe(undefined), withRe(undefined)) | false | true |
| public | `` math.equal(withRe(`abc`), withRe(`abc`)) `` | false | true |
| public | math.equal(assignRe(5n), assignRe(5n)) | throws TypeError: Cannot convert a BigInt value to a number | true |
| public | math.equal(assignRe(Symbol.iterator), assignRe(Symbol.iterator)) | throws TypeError: Cannot convert a Symbol value to a number | true |
| public | math.unequal(withRe(undefined), withRe(undefined)) | true | false |
| public | `` math.deepEqual([withRe(`abc`)], [withRe(`abc`)]) `` | false | true |
| public | math.equal(new math.Complex({ re: 1, im: undefined }), new math.Complex({ re: 1, im: undefined })) | false | true |
| public | math.equal(assignRe(5n), withRe(5)) | throws TypeError: Cannot convert a BigInt value to a number | false |
| public | math.equal(withRe(5), assignRe(5n)) | throws TypeError: Cannot convert a BigInt value to a number | false |
| public | math.equal(assignRe(5n), withRe(NaN)) | throws TypeError: Cannot convert a BigInt value to a number | false |
| direct | toEngineering(5n) | throws TypeError: Cannot convert a BigInt value to a number | '5' |
| direct | toFixed(5n, 2) | throws TypeError: Cannot convert a BigInt value to a number | '5' |
| direct | toExponential(5n) | throws TypeError: Cannot convert a BigInt value to a number | '5e+0' |
| direct | toExponential(-1250n, 2) | throws TypeError: Cannot convert a BigInt value to a number | '-1.3e+3' |
| direct | toExponential(0n) | throws TypeError: Cannot convert a BigInt value to a number | '0e+0' |
| direct | toExponential(10n ** 309n) | throws TypeError: Cannot convert a BigInt value to a number | '1000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000' |
| direct | toPrecision(5n) | throws TypeError: Cannot convert a BigInt value to a number | '5' |
| direct | toPrecision(1234567n, 3) | throws TypeError: Cannot convert a BigInt value to a number | '1234567' |
| direct | `` toEngineering(Symbol(`x`)) `` | throws TypeError: Cannot convert a Symbol value to a number | 'Symbol(x)' |
| direct | `` toFixed(Symbol(`x`)) `` | throws TypeError: Cannot convert a Symbol value to a number | 'Symbol(x)' |
| direct | `` toPrecision(Symbol(`x`)) `` | throws TypeError: Cannot convert a Symbol value to a number | 'Symbol(x)' |
| direct | `` toFixed({ valueOf () { throw new RangeError(`no value`) } }) `` | throws RangeError: no value | '[object Object]' |
| direct | toPrecision({ valueOf: () => 5n }) | throws TypeError: Cannot convert a BigInt value to a number | '[object Object]' |
| direct | nearlyEqual(5n, 6n) | throws TypeError: Cannot convert a BigInt value to a number | false |
| direct | withItself({}, nearlyEqual) | false | true |
| direct | withItself(Object.create(null), nearlyEqual) | throws TypeError: Cannot convert object to primitive value | true |
| direct | nearlyEqual() | false | true |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-31'
```

## Executed evidence

public: 107 tests; direct: 41 tests. Base: 2 runs, passed. Head: 148 tests, differed.
Changed lines: 5 on base, 5 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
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
