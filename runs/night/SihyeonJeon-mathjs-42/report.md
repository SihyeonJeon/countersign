# kept

Original: [Atharva2026/mathjs pull request 16](https://github.com/Atharva2026/mathjs/pull/16) · account: Atharva2026 · commit: 0b4af905c4efe419a5e2c903dbea384b3c62f7d7

## What the change claims

The change claims to fix the Sonar rule `javascript:S7773` in `src/function/probability/lgamma.js`, by using `Number.NaN` in place of `NaN` in the `Complex` value returned there. The only function it names is `createLgamma`, which appears in the diff's context line; the commit message names the file but no function.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-42'
```

## Executed evidence

public: 62 tests; direct: 10 tests. Base: 2 runs, passed. Head: 72 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/probability/lgamma.js:76 | NaN → undefined | noticed |
| head src/function/probability/lgamma.js:76 | new Complex(Number.NaN, Number.NaN) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
