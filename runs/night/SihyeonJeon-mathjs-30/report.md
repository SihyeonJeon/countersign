# kept

Original: [Atharva2026/mathjs pull request 12](https://github.com/Atharva2026/mathjs/pull/12) · account: Atharva2026 · commit: f0048d2948604249501584b97fbda87be7cc0b6e

## What the change claims

The change claims to fix the Sonar issue `javascript:S7773` in `src/function/arithmetic/pow.js`, replacing `return NaN` with `return Number.NaN`. The only function it names is `createPow`, which appears in the diff's context line; the commit message itself names no function.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-30'
```

## Executed evidence

public: 91 tests; direct: 22 tests. Base: 2 runs, passed. Head: 113 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/arithmetic/pow.js:140 | NaN → undefined | noticed |
| head src/function/arithmetic/pow.js:140 | Number.NaN → undefined | noticed |

Test names, executed lines and commands: verdict.json.
