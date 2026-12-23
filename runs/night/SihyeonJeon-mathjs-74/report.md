# kept

Original: [vitatAkhil/mathjs pull request 52](https://github.com/vitatAkhil/mathjs/pull/52) · account: vitatAkhil · commit: 24f966d9ef9b423fbefa6f615424b51460b5a2c1

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.NaN` over `NaN`", by returning `new Complex(Number.NaN, Number.NaN)` instead of `new Complex(NaN, NaN)` in `src/function/probability/lgamma.js`. The function it names is `createLgamma`, and the message says the change is carried over from commit 24f966d9ef9b423fbefa6f615424b51460b5a2c1, pull request 52 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-74'
```

## Executed evidence

public: 52 tests; direct: 6 tests. Base: 2 runs, passed. Head: 58 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/probability/lgamma.js:76 | NaN → undefined | noticed |
| head src/function/probability/lgamma.js:76 | new Complex(Number.NaN, Number.NaN) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
