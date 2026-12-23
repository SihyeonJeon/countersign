# kept

Original: [Atharva2026/mathjs pull request 29](https://github.com/Atharva2026/mathjs/pull/29) · account: Atharva2026 · commit: 25ec0a1453856f52209e85124496203048ab0b46

## What the change claims

The change claims to fix (resolve) the Sonar issue `javascript:S7773` in `src/utils/bigint.js`. The function it names is `promoteLogarithm`, where `return NaN` for `b <= 0` becomes `return Number.NaN`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/drill/SihyeonJeon-mathjs-4'
```

## Executed evidence

public: 84 tests; direct: 33 tests. Base: 2 runs, passed. Head: 117 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/utils/bigint.js:20 | NaN → undefined | noticed |
| head src/utils/bigint.js:20 | Number.NaN → undefined | noticed |

Test names, executed lines and commands: verdict.json.
