# cannot tell

test/countersign/pr-55-direct.test.mjs: direct file must import a changed module

Original: [vitatAkhil/mathjs pull request 38](https://github.com/vitatAkhil/mathjs/pull/38) · account: vitatAkhil · commit: 21c123a3490dec7d1d0fe382011c00b1604dfe04

## What the change claims

The change claims to fix a MINOR SonarQube CODE_SMELL, "Prefer `Number.parseInt` over `parseInt`", in `tools/matrixmarket.js`, and says it was carried over from commit 21c123a3490dec7d1d0fe382011c00b1604dfe04, pull request 38 of vitatAkhil/mathjs. The functions it names are `parseInt` and `Number.parseInt`, with `_importFromStream` named as the function containing the changed lines.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-55'
```

## Executed evidence

public: 0 tests; direct: 0 tests. Base: 0 runs. Head: not run.
Changed lines: 7 on base, 7 on head.
Omitted levels: public. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |

Test names, executed lines and commands: verdict.json.
