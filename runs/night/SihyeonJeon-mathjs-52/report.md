# kept

Original: [Atharva2026/mathjs pull request 20](https://github.com/Atharva2026/mathjs/pull/20) · account: Atharva2026 · commit: 131ed5b51688a85f4973c40f1d92e21d681121e8

## What the change claims

The change claims to fix the Sonar issue `javascript:S7773` in `src/json/replacer.js`. It names `createReplacer`, where the global `isNaN(value)` call is replaced with `Number.isNaN(value)` alongside the existing `Number.isFinite(value)` check.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-52'
```

## Executed evidence

public: 90 tests; direct: 0 tests. Base: 2 runs, passed. Head: 90 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: direct. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/json/replacer.js:21 | typeof value === 'number' && (!Number.isFinite(value) \|\| isNaN(value)) → true | noticed |
| base src/json/replacer.js:21 | typeof value === 'number' && (!Number.isFinite(value) \|\| isNaN(value)) → false | noticed |
| head src/json/replacer.js:21 | typeof value === 'number' && (!Number.isFinite(value) \|\| Number.isNaN(value)) → true | noticed |
| head src/json/replacer.js:21 | typeof value === 'number' && (!Number.isFinite(value) \|\| Number.isNaN(value)) → false | noticed |

Test names, executed lines and commands: verdict.json.
