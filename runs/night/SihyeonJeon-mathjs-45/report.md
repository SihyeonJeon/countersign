# kept

Original: [vitatAkhil/mathjs pull request 31](https://github.com/vitatAkhil/mathjs/pull/31) · account: vitatAkhil · commit: 0df2ee8d237cf6376b8fab08844db4f12621ab1f

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.NaN` over `NaN`", by using `Number.NaN` in place of `NaN` in the value returned for negative `n` in `src/function/probability/gamma.js`. The diff names `createGamma`, and the message says the change is carried over from commit 0df2ee8d237cf6376b8fab08844db4f12621ab1f, pull request 31 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-45'
```

## Executed evidence

public: 61 tests; direct: 8 tests. Base: 2 runs, passed. Head: 69 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/probability/gamma.js:86 | NaN → undefined | noticed |
| head src/function/probability/gamma.js:86 | Number.NaN → undefined | noticed |

Test names, executed lines and commands: verdict.json.
