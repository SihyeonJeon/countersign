# kept

Original: [vitatAkhil/mathjs pull request 32](https://github.com/vitatAkhil/mathjs/pull/32) · account: vitatAkhil · commit: 055760b8856a285398337220923f1550be58dabb

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.parseFloat` over `parseFloat`", by replacing `parseFloat(valueStr)` with `Number.parseFloat(valueStr)` in `src/type/unit/Unit.js`. It names the functions `parseFloat` and `Number.parseFloat`, with `createUnitClass` appearing as the surrounding context, and says it was carried over from commit 055760b8856a285398337220923f1550be58dabb, pull request 32 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-48'
```

## Executed evidence

public: 97 tests; direct: 11 tests. Base: 2 runs, passed. Head: 108 tests, passed.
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
