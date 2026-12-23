# kept

Original: [vitatAkhil/mathjs pull request 2](https://github.com/vitatAkhil/mathjs/pull/2) · account: vitatAkhil · commit: f73a5e711f8fb763fe39de9859533c186f787357

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.NaN` over `NaN`", carried over from commit f73a5e711f8fb763fe39de9859533c186f787357 (pull request 2 of vitatAkhil/mathjs). The message names no functions; the diff names `createInvmod`, in `src/function/arithmetic/invmod.js`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-8'
```

## Executed evidence

public: 124 tests; direct: 19 tests. Base: 2 runs, passed. Head: 143 tests, passed.
Changed lines: 2 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/arithmetic/invmod.js:58 | NaN → undefined | noticed |
| base src/function/arithmetic/invmod.js:61 | NaN → undefined | noticed |
| head src/function/arithmetic/invmod.js:58 | Number.NaN → undefined | noticed |
| head src/function/arithmetic/invmod.js:61 | Number.NaN → undefined | noticed |

Test names, executed lines and commands: verdict.json.
