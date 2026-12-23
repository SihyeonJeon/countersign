# cannot tell

test/countersign/pr-84-direct.test.mjs: direct file must import a changed module

Original: [vitatAkhil/mathjs pull request 59](https://github.com/vitatAkhil/mathjs/pull/59) · account: vitatAkhil · commit: fdf8854336050baccd352783b0c1c179f0acf212

## What the change claims

The change claims to fix a SonarQube MAJOR code smell by simplifying a regular expression to reduce its runtime, which it says is super-linear because of backtracking; it also says it is carried over from commit fdf8854336050baccd352783b0c1c179f0acf212, pull request 59 of vitatAkhil/mathjs. The commit message names no functions; the only one named in the diff is `_importFromStream` in `tools/matrixmarket.js`, where `headerRegex` is defined.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-84'
```

## Executed evidence

public: 0 tests; direct: 0 tests. Base: 0 runs. Head: not run.
Changed lines: 1 on base, 1 on head.
Omitted levels: public. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |

Test names, executed lines and commands: verdict.json.
