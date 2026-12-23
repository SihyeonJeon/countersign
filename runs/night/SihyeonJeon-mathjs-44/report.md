# kept

Original: [vitatAkhil/mathjs pull request 29](https://github.com/vitatAkhil/mathjs/pull/29) · account: vitatAkhil · commit: fbfda179fe7a95e453da93b52c268dcbafb6fb55

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.parseFloat` over `parseFloat`", by using `Number.parseFloat(valueStr)` in place of `parseFloat(valueStr)` in `unitFactory` in `src/type/unit/physicalConstants.js`. The message says it is carried over from commit fbfda179fe7a95e453da93b52c268dcbafb6fb55, pull request 29 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-44'
```

## Executed evidence

public: 47 tests; direct: 20 tests. Base: 2 runs, passed. Head: 67 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/type/unit/physicalConstants.js:82 | parseFloat(valueStr) → undefined | noticed |
| head src/type/unit/physicalConstants.js:82 | Number.parseFloat(valueStr) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
