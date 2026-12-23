# kept

Original: [vitatAkhil/mathjs pull request 41](https://github.com/vitatAkhil/mathjs/pull/41) · account: vitatAkhil · commit: d58f027d8daf535c2a070e1000f70ac2b5cdf645

## What the change claims

The change claims to fix a SonarQube MAJOR code smell by simplifying a regular expression to reduce its runtime, which it says is super-linear due to backtracking. The function it names is `completer(text)` in `bin/cli.js`, and the message says it was carried over from commit d58f027d8daf535c2a070e1000f70ac2b5cdf645, pull request 41 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-60'
```

## Executed evidence

public: 0 tests; direct: 85 tests. Base: 2 runs, passed. Head: 85 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: public. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base bin/cli.js:107 | /[a-zA-Z_0-9]+$/ → undefined | noticed |
| head bin/cli.js:107 | /[a-zA-Z0-9_]+$/ → undefined | noticed |

Test names, executed lines and commands: verdict.json.
