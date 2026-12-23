# kept

Original: [vitatAkhil/mathjs pull request 6](https://github.com/vitatAkhil/mathjs/pull/6) · account: vitatAkhil · commit: 66e9ee86e70f3bf1a9e65287584c1dc0e993fbd2

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.isNaN` over `isNaN`", and says it is carried over from commit 66e9ee86e70f3bf1a9e65287584c1dc0e993fbd2, pull request 6 of vitatAkhil/mathjs. The functions it names are `Number.isNaN` and `isNaN` in the message, and `createReplacer`, `factory` and `Number.isFinite` in the diff.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-14'
```

## Executed evidence

public: 59 tests; direct: 0 tests. Base: 2 runs, passed. Head: 59 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: direct. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/json/replacer.js:21 | typeof value === 'number' && (!Number.isFinite(value) \|\| isNaN(value)) → true | noticed |
| base src/json/replacer.js:21 | typeof value === 'number' && (!Number.isFinite(value) \|\| isNaN(value)) → false | noticed |
| head src/json/replacer.js:21 | typeof value === 'number' && (!Number.isFinite(value) \|\| Number.isNaN(value)) → true | noticed |
| head src/json/replacer.js:21 | typeof value === 'number' && (!Number.isFinite(value) \|\| Number.isNaN(value)) → false | noticed |

Test names, executed lines and commands: verdict.json.
