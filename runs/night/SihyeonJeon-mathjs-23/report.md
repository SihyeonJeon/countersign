# kept

Original: [Atharva2026/mathjs pull request 9](https://github.com/Atharva2026/mathjs/pull/9) · account: Atharva2026 · commit: 1cb9895b091e80169726ff551a1c1ce384163201

## What the change claims

The change claims to fix the SonarQube issue `javascript:S7773` in `src/function/arithmetic/invmod.js`, where `NaN` is replaced with `Number.NaN` in two return statements. The functions it names are `createInvmod` (the enclosing factory export), `factory`, `isZero` and `equalScalar`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-23'
```

## Executed evidence

public: 127 tests; direct: 11 tests. Base: 2 runs, passed. Head: 138 tests, passed.
Changed lines: 2 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/arithmetic/invmod.js:58 | NaN → undefined | noticed |
| base src/function/arithmetic/invmod.js:61 | NaN → undefined | noticed |
| head src/function/arithmetic/invmod.js:58 | Number.NaN → undefined | noticed |
| head src/function/arithmetic/invmod.js:61 | Number.NaN → undefined | noticed |

Test names, executed lines and commands: verdict.json.
