# kept

Original: [vitatAkhil/mathjs pull request 19](https://github.com/vitatAkhil/mathjs/pull/19) · account: vitatAkhil · commit: 818d6c78dd514d3fee4d1f7aa2d3bf37333f2de0

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.NaN` over `NaN`", carried over from commit 818d6c78dd514d3fee4d1f7aa2d3bf37333f2de0 in pull request 19 of vitatAkhil/mathjs. The function it names is `promoteLogarithm` in `src/utils/bigint.js`, where the value returned when `b <= 0` is now written `Number.NaN`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-33'
```

## Executed evidence

public: 81 tests; direct: 37 tests. Base: 2 runs, passed. Head: 118 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/utils/bigint.js:20 | NaN → undefined | noticed |
| head src/utils/bigint.js:20 | Number.NaN → undefined | noticed |

Test names, executed lines and commands: verdict.json.
