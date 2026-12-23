# kept

Original: [Atharva2026/mathjs pull request 18](https://github.com/Atharva2026/mathjs/pull/18) · account: Atharva2026 · commit: 79f02e43f3566020e0f426d4c178c64f013005a6

## What the change claims

The change claims to fix (resolve) the Sonar issue `javascript:S7773` in `src/function/special/zeta.js`, by using `Number.NaN` in place of `NaN`. The commit message names no functions; the diff names `createZeta`, along with `factory`, `createValue`, `isNegative` and the `Complex` constructor.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-47'
```

## Executed evidence

public: 96 tests; direct: 13 tests. Base: 2 runs, passed. Head: 109 tests, passed.
Changed lines: 4 on base, 4 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/special/zeta.js:58 | NaN → undefined | noticed |
| base src/function/special/zeta.js:61 | NaN → undefined | noticed |
| base src/function/special/zeta.js:76 | NaN → undefined | noticed |
| base src/function/special/zeta.js:82 | NaN → undefined | noticed |
| head src/function/special/zeta.js:58 | Number.NaN → undefined | noticed |
| head src/function/special/zeta.js:61 | Number.NaN → undefined | noticed |
| head src/function/special/zeta.js:76 | new Complex(Number.NaN, Number.NaN) → undefined | noticed |
| head src/function/special/zeta.js:82 | new Complex(Number.NaN, Number.NaN) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
