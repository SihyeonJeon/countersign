# cannot tell

test/countersign/pr-91-direct.test.mjs: direct file must import a changed module

Original: [vitatAkhil/mathjs pull request 65](https://github.com/vitatAkhil/mathjs/pull/65) · account: vitatAkhil · commit: e40a52d9b3d03b4a32c316ed026bcfc7d4af54d2

## What the change claims

The change claims to fix a critical SonarQube bug by providing a compare function that depends on `String.localeCompare`, so that elements are reliably sorted alphabetically. It names the functions `collectDocs` and `iteratePath` in `tools/docgenerator.js`, and says it is carried over from commit e40a52d9b3d03b4a32c316ed026bcfc7d4af54d2, pull request 65 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-91'
```

## Executed evidence

public: 0 tests; direct: 0 tests. Base: 0 runs. Head: not run.
Changed lines: 0 on base, 2 on head.
Omitted levels: public. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |

Test names, executed lines and commands: verdict.json.
