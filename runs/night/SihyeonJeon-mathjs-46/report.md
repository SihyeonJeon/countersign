# kept

Original: [Atharva2026/mathjs pull request 17](https://github.com/Atharva2026/mathjs/pull/17) · account: Atharva2026 · commit: 0703b34fbd87ea0a44f3ecdb65ed2b5da8726b04

## What the change claims

The change claims to fix (resolve) the Sonar issue `javascript:S7773` in `src/function/special/erf.js`, replacing `parseInt` with `Number.parseInt` in the two `ysq` computations. The functions it names are `createErf`, `parseInt` and `Number.parseInt`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-46'
```

## Executed evidence

public: 103 tests; direct: 11 tests. Base: 2 runs, passed. Head: 114 tests, passed.
Changed lines: 2 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/special/erf.js:99 | parseInt(y * 16) → undefined | noticed |
| base src/function/special/erf.js:125 | parseInt(y * 16) → undefined | noticed |
| head src/function/special/erf.js:99 | Number.parseInt(y * 16) → undefined | noticed |
| head src/function/special/erf.js:125 | Number.parseInt(y * 16) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
