# kept

Original: [Atharva2026/mathjs pull request 15](https://github.com/Atharva2026/mathjs/pull/15) · account: Atharva2026 · commit: 4281f3953afa363048bed140f94a7fad2479fbd9

## What the change claims

The change claims to resolve the Sonar rule `javascript:S7773` in `src/function/probability/gamma.js` by using `Number.NaN` in place of `NaN` in the `BigNumber` returned when `n.isNegative()` is true. The only project function it names is `createGamma`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-41'
```

## Executed evidence

public: 53 tests; direct: 3 tests. Base: 2 runs, passed. Head: 56 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/probability/gamma.js:86 | NaN → undefined | noticed |
| head src/function/probability/gamma.js:86 | Number.NaN → undefined | noticed |

Test names, executed lines and commands: verdict.json.
