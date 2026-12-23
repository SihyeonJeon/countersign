# kept

Original: [Atharva2026/mathjs pull request 3](https://github.com/Atharva2026/mathjs/pull/3) · account: Atharva2026 · commit: f541b739eafc0ca3e146f6087c8d3f9acddaab16

## What the change claims

The change claims to fix the Sonar rule `javascript:S7773` in `src/expression/parse.js`. It names `parseInt`, replaced by `Number.parseInt` in the call `String.fromCharCode(Number.parseInt(unicode, 16))`, with `createParse` as the enclosing export.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-6'
```

## Executed evidence

public: 88 tests; direct: 0 tests. Base: 2 runs, passed. Head: 88 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: direct. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/expression/parse.js:1567 | parseInt(unicode, 16) → undefined | noticed |
| head src/expression/parse.js:1567 | Number.parseInt(unicode, 16) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
