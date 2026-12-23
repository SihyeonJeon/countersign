# kept

Original: [vitatAkhil/mathjs pull request 25](https://github.com/vitatAkhil/mathjs/pull/25) · account: vitatAkhil · commit: 20c11f84a5b32429477a776de7ab067a64b8b85a

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.parseInt` over `parseInt`", by using `Number.parseInt(unicode, 16)` in place of `parseInt(unicode, 16)` inside `String.fromCharCode(...)` in `src/expression/parse.js`, where `createParse` is the enclosing factory export. It says it is carried over from commit 20c11f84a5b32429477a776de7ab067a64b8b85a, pull request 25 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-38'
```

## Executed evidence

public: 72 tests; direct: 4 tests. Base: 2 runs, passed. Head: 76 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/expression/parse.js:1567 | parseInt(unicode, 16) → undefined | noticed |
| head src/expression/parse.js:1567 | Number.parseInt(unicode, 16) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
