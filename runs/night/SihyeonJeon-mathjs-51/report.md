# kept

Original: [Atharva2026/mathjs pull request 19](https://github.com/Atharva2026/mathjs/pull/19) · account: Atharva2026 · commit: 246ac8ea9da707fec24d27bada1365912940a9f4

## What the change claims

The change claims to resolve the Sonar issue `javascript:S7773` in `src/function/utils/hasNumericValue.js`. It names `createHasNumericValue`, where `isNaN(Number(x))` is replaced with `Number.isNaN(Number(x))`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-51'
```

## Executed evidence

public: 89 tests; direct: 5 tests. Base: 2 runs, passed. Head: 94 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/utils/hasNumericValue.js:42 | !isNaN(Number(x)) → undefined | noticed |
| head src/function/utils/hasNumericValue.js:42 | Number.isNaN(Number(x)) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
