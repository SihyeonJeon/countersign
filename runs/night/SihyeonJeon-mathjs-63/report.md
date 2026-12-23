# kept

Original: [Atharva2026/mathjs pull request 23](https://github.com/Atharva2026/mathjs/pull/23) · account: Atharva2026 · commit: b279ae329ab17d6717548949166765b73f8cb389

## What the change claims

The change claims to resolve the Sonar issue `javascript:S7773` in `src/type/boolean.js`. It names `isNaN`, which it replaces with `Number.isNaN` in the `x !== '' && !isNaN(num)` check, and `createBoolean`, the factory that contains the check.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-63'
```

## Executed evidence

public: 98 tests; direct: 7 tests. Base: 2 runs, passed. Head: 105 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/type/boolean.js:73 | x !== '' && !isNaN(num) → true | noticed |
| base src/type/boolean.js:73 | x !== '' && !isNaN(num) → false | noticed |
| head src/type/boolean.js:73 | x !== '' && !Number.isNaN(num) → true | noticed |
| head src/type/boolean.js:73 | x !== '' && !Number.isNaN(num) → false | noticed |

Test names, executed lines and commands: verdict.json.
