# changed

Original: [Atharva2026/mathjs pull request 13](https://github.com/Atharva2026/mathjs/pull/13) · account: Atharva2026 · commit: e09bb8c6edd0a34957911df7420b42d76b5c9d46

## What differs: 26 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 21 | `` number(`abc`) ``<br>`` number(`2i`) `` | `NaN` | `Complex { re: 0, im: NaN }` | 21 |
| 1 | `` math.map([4, NaN, `abc`], math.sqrt.signatures.number) `` | `[ 2, NaN, NaN ]` | `[ 2, NaN, Complex { re: 0, im: NaN } ]` | 1 |
| 2 | `` sqrt({}).number(`abc`) ``<br>`sqrt({}).number(undefined)` | `NaN` | `{ rootOf: [ 'abc', 0 ] }`<br>`{ rootOf: [ undefined, 0 ] }` | 0 |
| 2 | `` sqrt(unreadable).number(`abc`) ``<br>`sqrt(unreadable).number({})` | `NaN` | `throws Error: config was read` | 0 |

## What the change claims

The change claims to resolve the Sonar issue `javascript:S7773` in `src/function/arithmetic/sqrt.js`. It names `createSqrt`, where `isNaN(x)` is replaced with `Number.isNaN(x)` and the returned `NaN` with `Number.NaN`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | `` number(`NaN`) `` | NaN | Complex { re: 0, im: NaN } |
| public | `` number(`abc`) `` | NaN | Complex { re: 0, im: NaN } |
| public | `` number(`2i`) `` | NaN | Complex { re: 0, im: NaN } |
| public | `` number(`4 m`) `` | NaN | Complex { re: 0, im: NaN } |
| public | number(undefined) | NaN | Complex { re: 0, im: 0 } |
| public | `` number([`abc`]) `` | NaN | Complex { re: 0, im: NaN } |
| public | number([4, 9]) | NaN | Complex { re: 0, im: NaN } |
| public | number({}) | NaN | Complex { re: 0, im: NaN } |
| public | number({ re: 4, im: 0 }) | NaN | Complex { re: 0, im: NaN } |
| public | number({ re: 0, im: 2 }) | NaN | Complex { re: 0, im: NaN } |
| public | number({ valueOf: () => NaN }) | NaN | Complex { re: 0, im: NaN } |
| public | number(Object(NaN)) | NaN | Complex { re: 0, im: NaN } |
| public | number(new Date(NaN)) | NaN | Complex { re: 0, im: NaN } |
| public | number(() => 4) | NaN | Complex { re: 0, im: NaN } |
| public | number(math.bignumber(NaN)) | NaN | Complex { re: 0, im: NaN } |
| public | number(math.complex(0, 2)) | NaN | Complex { re: 0, im: NaN } |
| public | number(math.complex(NaN, 0)) | NaN | Complex { re: 0, im: NaN } |
| public | `` number(math.unit(`4 m`)) `` | NaN | Complex { re: 0, im: NaN } |
| public | number(math.matrix([4])) | NaN | Complex { re: 0, im: NaN } |
| public | `` bigNumber({ isNegative: () => true, toNumber: () => `abc` }) `` | NaN | Complex { re: 0, im: NaN } |
| public | bigNumber({ isNegative: () => true, toNumber: () => undefined }) | NaN | Complex { re: 0, im: 0 } |
| public | `` math.map([4, NaN, `abc`], math.sqrt.signatures.number) `` | [ 2, NaN, NaN ] | [ 2, NaN, Complex { re: 0, im: NaN } ] |
| direct | `` sqrt({}).number(`abc`) `` | NaN | { rootOf: [ 'abc', 0 ] } |
| direct | sqrt({}).number(undefined) | NaN | { rootOf: [ undefined, 0 ] } |
| direct | `` sqrt(unreadable).number(`abc`) `` | NaN | throws Error: config was read |
| direct | sqrt(unreadable).number({}) | NaN | throws Error: config was read |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-35'
```

## Executed evidence

public: 128 tests; direct: 11 tests. Base: 2 runs, passed. Head: 139 tests, differed.
Changed lines: 2 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/arithmetic/sqrt.js:63 | isNaN(x) → true | noticed |
| base src/function/arithmetic/sqrt.js:63 | isNaN(x) → false | noticed |
| base src/function/arithmetic/sqrt.js:64 | NaN → undefined | noticed |

Test names, executed lines and commands: verdict.json.
