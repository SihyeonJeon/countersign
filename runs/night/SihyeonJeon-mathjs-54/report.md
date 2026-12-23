# kept

Original: [vitatAkhil/mathjs pull request 37](https://github.com/vitatAkhil/mathjs/pull/37) · account: vitatAkhil · commit: 168c39391b85ce1449ace4cd9607d912b85a8107

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.parseFloat` over `parseFloat`", by using `Number.parseFloat` in place of `parseFloat` for the exponent in `splitNumber` in `src/utils/number.js`. The message says it is carried over from commit 168c39391b85ce1449ace4cd9607d912b85a8107, pull request 37 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-54'
```

## Executed evidence

public: 97 tests; direct: 42 tests. Base: 2 runs, passed. Head: 139 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/utils/number.js:367 | parseFloat(match[4] \|\| '0') → undefined | noticed |
| head src/utils/number.js:367 | Number.parseFloat(match[4] \|\| '0') → undefined | noticed |

Test names, executed lines and commands: verdict.json.
