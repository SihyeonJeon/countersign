# kept

Original: [vitatAkhil/mathjs pull request 40](https://github.com/vitatAkhil/mathjs/pull/40) · account: vitatAkhil · commit: fcc08a7064261bbb1bdf6372e5b8851634941ecd

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.NaN` over `NaN`", by returning `Number.NaN` instead of `NaN` in `src/function/arithmetic/pow.js`; it says it is carried over from commit fcc08a7064261bbb1bdf6372e5b8851634941ecd, pull request 40 of vitatAkhil/mathjs. The commit message names no function, and the only one named in the diff is `createPow`, in the hunk header.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-59'
```

## Executed evidence

public: 112 tests; direct: 9 tests. Base: 2 runs, passed. Head: 121 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/arithmetic/pow.js:140 | NaN → undefined | noticed |
| head src/function/arithmetic/pow.js:140 | Number.NaN → undefined | noticed |

Test names, executed lines and commands: verdict.json.
