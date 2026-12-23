# kept

Original: [Atharva2026/mathjs pull request 28](https://github.com/Atharva2026/mathjs/pull/28) · account: Atharva2026 · commit: 5d016bda14af8f240196b0abde81997f04468c43

## What the change claims

The change claims to fix the Sonar issue `javascript:S7773` in `src/type/unit/Unit.js`, replacing `parseFloat(valueStr)` with `Number.parseFloat(valueStr)`. The functions it names are `parseFloat`, `Number.parseFloat`, `createUnitClass` and `factory`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-75'
```

## Executed evidence

public: 102 tests; direct: 9 tests. Base: 2 runs, passed. Head: 111 tests, passed.
Changed lines: 2 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/type/unit/Unit.js:298 | parseFloat(valueStr) → undefined | noticed |
| base src/type/unit/Unit.js:301 | parseFloat(valueStr) → undefined | noticed |
| head src/type/unit/Unit.js:298 | Number.parseFloat(valueStr) → undefined | noticed |
| head src/type/unit/Unit.js:301 | Number.parseFloat(valueStr) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
