# kept

Original: [Atharva2026/mathjs pull request 2](https://github.com/Atharva2026/mathjs/pull/2) · account: Atharva2026 · commit: de0e6d1476b822d441a0b752213673db7719801a

## What the change claims

The change claims to resolve the Sonar issue `javascript:S7773` in `src/core/function/typed.js`, as a fix. It names the functions `isNaN` and `Number.isNaN`, replacing the former with the latter in the check on `n`, within `createTyped`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-5'
```

## Executed evidence

public: 117 tests; direct: 8 tests. Base: 2 runs, passed. Head: 125 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/core/function/typed.js:287 | isNaN(n) → true | noticed |
| base src/core/function/typed.js:287 | isNaN(n) → false | noticed |
| head src/core/function/typed.js:287 | Number.isNaN(n) → true | noticed |
| head src/core/function/typed.js:287 | Number.isNaN(n) → false | noticed |

Test names, executed lines and commands: verdict.json.
