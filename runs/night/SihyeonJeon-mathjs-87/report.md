# changed

Original: [Atharva2026/mathjs pull request 33](https://github.com/Atharva2026/mathjs/pull/33) · account: Atharva2026 · commit: 10d80b23ed1459cd606b5be88a2e0924dc323f5d

## What differs: 22 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 11 | `approxEqual(new Number(NaN), 3)`<br>`approxDeepEqual([new Number(NaN)], [3])` | `throws AssertionError: Expected values to be strictly equal: 'NaN' !== '3'` | `throws AssertionError: NaN ~= 3 (epsilon: 0.0001)` | 0 |
| 10 | `approxEqual(new Number(NaN), NaN)`<br>`approxDeepEqual(new Number(NaN), NaN)` | `undefined` | `throws AssertionError: NaN ~= NaN (epsilon: 0.0001)` | 0 |
| 1 | `approxEqual(Object.assign(new Number(5), { valueOf: () => 5n }), 5)` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws TypeError: Cannot mix BigInt and other types, use explicit conversions` | 0 |

## What the change claims

The change claims to fix the Sonar finding `javascript:S7773` in `tools/approx.js` by replacing `isNaN(a)` with `Number.isNaN(a)`. The functions it names are `approxEqual(a, b, epsilon)`, `isNaN` and `Number.isNaN`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| direct | approxEqual(new Number(NaN), NaN) | undefined | throws AssertionError: NaN ~= NaN (epsilon: 0.0001) |
| direct | approxEqual(new Number(NaN), new Number(NaN)) | undefined | throws AssertionError: NaN ~= NaN (epsilon: 0.0001) |
| direct | approxEqual(new Number(NaN), 3) | throws AssertionError: Expected values to be strictly equal: | throws AssertionError: NaN ~= 3 (epsilon: 0.0001) |
| direct | approxEqual(new Number(NaN), 0) | throws AssertionError: Expected values to be strictly equal: | throws AssertionError: NaN ~= 0 |
| direct | approxEqual(new Number(NaN), -0) | throws AssertionError: Expected values to be strictly equal: | throws AssertionError: NaN ~= 0 |
| direct | approxEqual(new Number(NaN), Infinity) | throws AssertionError: Expected values to be strictly equal: | throws AssertionError: NaN ~= Infinity (epsilon: 0.0001) |
| direct | approxEqual(new Number(NaN), new Number(3)) | throws AssertionError: Expected values to be strictly equal: | throws AssertionError: NaN ~= 3 (epsilon: 0.0001) |
| direct | approxEqual(new Number(NaN), new Number(0)) | throws AssertionError: Expected values to be strictly equal: | throws AssertionError: NaN ~= 0 (epsilon: 0.0001) |
| direct | approxEqual(new (class Reading extends Number {})(NaN), NaN) | undefined | throws AssertionError: NaN ~= NaN (epsilon: 0.0001) |
| direct | approxEqual(Object.assign(new Number(5), { valueOf: () => NaN }), 5) | undefined | throws AssertionError: NaN ~= 5 (epsilon: 0.0001) |
| direct | approxEqual(Object.assign(new Number(5), { valueOf: () => 5n }), 5) | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Cannot mix BigInt and other types, use explicit conversions |
| direct | approxEqual(new Number(NaN), NaN, 0.5) | undefined | throws AssertionError: NaN ~= NaN (epsilon: 0.5) |
| direct | approxEqual(new Number(NaN), 3, 0.5) | throws AssertionError: Expected values to be strictly equal: | throws AssertionError: NaN ~= 3 (epsilon: 0.5) |
| direct | approxEqual(new Number(NaN), 0, Infinity) | throws AssertionError: Expected values to be strictly equal: | throws AssertionError: NaN ~= 0 |
| direct | approxEqual(new Number(NaN), math.bignumber(NaN)) | undefined | throws AssertionError: NaN ~= NaN (epsilon: 0.0001) |
| direct | approxEqual(new Number(NaN), math.bignumber(3)) | throws AssertionError: Expected values to be strictly equal: | throws AssertionError: NaN ~= 3 (epsilon: 0.0001) |
| direct | approxEqual(new Number(NaN), math.complex(NaN, 0)) | undefined | throws AssertionError: NaN ~= NaN (epsilon: 0.0001) |
| direct | approxEqual(new Number(NaN), math.complex(3, 0)) | throws AssertionError: Expected values to be strictly equal: | throws AssertionError: NaN ~= 3 (epsilon: 0.0001) |
| direct | approxDeepEqual(new Number(NaN), NaN) | undefined | throws AssertionError: NaN ~= NaN (epsilon: 0.0001) |
| direct | approxDeepEqual([new Number(NaN)], [NaN]) | undefined | throws AssertionError: NaN ~= NaN (epsilon: 0.0001) |
| direct | approxDeepEqual([new Number(NaN)], [3]) | throws AssertionError: Expected values to be strictly equal: | throws AssertionError: NaN ~= 3 (epsilon: 0.0001) |
| direct | approxDeepEqual({ a: new Number(NaN) }, { a: NaN }) | undefined | throws AssertionError: NaN ~= NaN (epsilon: 0.0001) |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-87'
```

## Executed evidence

public: 0 tests; direct: 72 tests. Base: 2 runs, passed. Head: 72 tests, differed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: public. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base tools/approx.js:30 | isNaN(a) → true | noticed |
| base tools/approx.js:30 | isNaN(a) → false | noticed |

Test names, executed lines and commands: verdict.json.
