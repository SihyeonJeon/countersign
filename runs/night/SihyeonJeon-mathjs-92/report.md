# kept

Original: [vitatAkhil/mathjs pull request 66](https://github.com/vitatAkhil/mathjs/pull/66) · account: vitatAkhil · commit: 097a9b761efa49b6566871a3c648a6013da8364c

## What the change claims

The change claims to fix a critical SonarQube bug, "This function expects 1 argument, but 2 were provided," and says it is carried over from commit 097a9b761efa49b6566871a3c648a6013da8364c, pull request 66 of vitatAkhil/mathjs. It names `_ncumSumDim`, which the `'Array, number | BigNumber'` signature in `createCumSum` now calls through a `function (array, dim)` wrapper instead of referencing directly.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-92'
```

## Executed evidence

public: 109 tests; direct: 14 tests. Base: 2 runs, passed. Head: 123 tests, passed.
Changed lines: 1 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/statistics/cumsum.js:46 | _ncumSumDim → undefined | noticed |
| head src/function/statistics/cumsum.js:46 | {     // sum([a, b, c, d, ...])     Array: _cumsum,     Matrix: function (matrix) {       return matrix.create(_cumsu… → undefined | noticed |
| head src/function/statistics/cumsum.js:47 | _ncumSumDim(array, dim) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
