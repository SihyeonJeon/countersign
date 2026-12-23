# kept

Original: [vitatAkhil/mathjs pull request 49](https://github.com/vitatAkhil/mathjs/pull/49) · account: vitatAkhil · commit: aeb95bf2e894df79fe9782142de8650026eeb139

## What the change claims

The change claims to fix a SonarQube MAJOR bug, "Do not pass function `isBigNumber` directly to `.some(…)`", by calling `isBigNumber` through an arrow function (`x => isBigNumber(x)`) in the `hasBigNumbers` check in `createSolveODE` (`src/function/numeric/solveODE.js`). It names the functions `isBigNumber` and `.some(…)`, and says it is carried over from commit aeb95bf2e894df79fe9782142de8650026eeb139, pull request 49 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-72'
```

## Executed evidence

public: 97 tests; direct: 19 tests. Base: 2 runs, passed. Head: 116 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/numeric/solveODE.js:128 | isBigNumber → undefined | noticed |
| head src/function/numeric/solveODE.js:128 | [t0, tf, ...y0, maxStep, minStep].some(x => isBigNumber(x)) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
