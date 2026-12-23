# kept

Original: [Atharva2026/mathjs pull request 11](https://github.com/Atharva2026/mathjs/pull/11) · account: Atharva2026 · commit: fc80942bc163949c9edff2d1fbb15e59268f5ac2

## What the change claims

The change claims to resolve the Sonar issue `javascript:S7773` in `src/function/arithmetic/norm.js`. It names `createNorm`, along with `isNaN` and its replacement `Number.isNaN`, used in the check on `p`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-29'
```

## Executed evidence

public: 103 tests; direct: 0 tests. Base: 2 runs, passed. Head: 103 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: direct. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/arithmetic/norm.js:171 | typeof p === 'number' && !isNaN(p) → true | noticed |
| base src/function/arithmetic/norm.js:171 | typeof p === 'number' && !isNaN(p) → false | noticed |
| head src/function/arithmetic/norm.js:171 | typeof p === 'number' && !Number.isNaN(p) → true | noticed |
| head src/function/arithmetic/norm.js:171 | typeof p === 'number' && !Number.isNaN(p) → false | noticed |

Test names, executed lines and commands: verdict.json.
