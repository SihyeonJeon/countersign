# kept

Original: [Atharva2026/mathjs pull request 14](https://github.com/Atharva2026/mathjs/pull/14) · account: Atharva2026 · commit: 0477f357453cb08c9ebf0f74cd95939f4b3be8f0

## What the change claims

The change claims to resolve the Sonar issue `javascript:S7773` in `src/function/matrix/range.js`. It names `isNaN` and `Number.isNaN`, replacing the first with the second in `return isNaN(num)`, within `createRange`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-36'
```

## Executed evidence

public: 109 tests; direct: 8 tests. Base: 2 runs, passed. Head: 117 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/matrix/range.js:224 | isNaN(num) → undefined | noticed |
| head src/function/matrix/range.js:224 | Number.isNaN(num) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
