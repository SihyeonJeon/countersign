# kept

Original: [Atharva2026/mathjs pull request 24](https://github.com/Atharva2026/mathjs/pull/24) · account: Atharva2026 · commit: 50509844521dc5f214f3f75d74cc4aa576772706

## What the change claims

The change claims to resolve the Sonar rule `javascript:S7773` in `src/type/fraction/function/fraction.js` by replacing `isNaN(x)` with `Number.isNaN(x)` in the check alongside `Number.isFinite(x)`. The functions it names are `createFraction`, `isNaN`, `Number.isNaN`, `Number.isFinite` and `factory`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-64'
```

## Executed evidence

public: 98 tests; direct: 22 tests. Base: 2 runs, passed. Head: 120 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/type/fraction/function/fraction.js:55 | !Number.isFinite(x) \|\| isNaN(x) → true | noticed |
| base src/type/fraction/function/fraction.js:55 | !Number.isFinite(x) \|\| isNaN(x) → false | noticed |
| head src/type/fraction/function/fraction.js:55 | !Number.isFinite(x) \|\| Number.isNaN(x) → true | noticed |
| head src/type/fraction/function/fraction.js:55 | !Number.isFinite(x) \|\| Number.isNaN(x) → false | noticed |

Test names, executed lines and commands: verdict.json.
