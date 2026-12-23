# kept

Original: [Atharva2026/mathjs pull request 27](https://github.com/Atharva2026/mathjs/pull/27) · account: Atharva2026 · commit: 6b112615cdfe359d4dd7eca7c64b1f65cd2b521d

## What the change claims

The change claims to resolve the Sonar issue `javascript:S7773` in `src/type/unit/physicalConstants.js` by replacing `parseFloat(valueStr)` with `Number.parseFloat(valueStr)`. The functions it names are `unitFactory`, `parseFloat` and `Number.parseFloat`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-70'
```

## Executed evidence

public: 49 tests; direct: 16 tests. Base: 2 runs, passed. Head: 65 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/type/unit/physicalConstants.js:82 | parseFloat(valueStr) → undefined | noticed |
| head src/type/unit/physicalConstants.js:82 | Number.parseFloat(valueStr) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
