# kept

Original: [vitatAkhil/mathjs pull request 16](https://github.com/vitatAkhil/mathjs/pull/16) · account: vitatAkhil · commit: f73d1508f38419038ce39a5177c3201082273da2

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.isNaN` over `isNaN`", by replacing `isNaN(x)` with `Number.isNaN(x)` in a check inside `createFraction` in `src/type/fraction/function/fraction.js`. The functions it names are `Number.isNaN`, `isNaN`, `Number.isFinite` and `createFraction`, and the message says it was carried over from commit f73d1508f38419038ce39a5177c3201082273da2, pull request 16 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-28'
```

## Executed evidence

public: 85 tests; direct: 8 tests. Base: 2 runs, passed. Head: 93 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/type/fraction/function/fraction.js:55 | !Number.isFinite(x) \|\| isNaN(x) → true | noticed |
| base src/type/fraction/function/fraction.js:55 | !Number.isFinite(x) \|\| isNaN(x) → false | noticed |
| head src/type/fraction/function/fraction.js:55 | !Number.isFinite(x) \|\| Number.isNaN(x) → true | noticed |
| head src/type/fraction/function/fraction.js:55 | !Number.isFinite(x) \|\| Number.isNaN(x) → false | noticed |

Test names, executed lines and commands: verdict.json.
