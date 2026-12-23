# kept

Original: [Atharva2026/mathjs pull request 1](https://github.com/Atharva2026/mathjs/pull/1) · account: Atharva2026 · commit: 87c8af466a4d85fbfa43b80e786c4a1753bfffa1

## What the change claims

The change claims to fix (resolve) the Sonar issue `javascript:S7773` in `src/constants.js`. It names `createNaN`, along with `recreateFactory` and `BigNumber`, and replaces `NaN` with `Number.NaN`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/drill/SihyeonJeon-mathjs-3'
```

## Executed evidence

public: 51 tests; direct: 11 tests. Base: 2 runs, passed. Head: 62 tests, passed.
Changed lines: 2 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/constants.js:27 | NaN → undefined | noticed |
| base src/constants.js:28 | NaN → undefined | noticed |
| head src/constants.js:27 | Number.NaN → undefined | noticed |
| head src/constants.js:28 | Number.NaN → undefined | noticed |

Test names, executed lines and commands: verdict.json.
