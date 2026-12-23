# kept

Original: [vitatAkhil/mathjs pull request 26](https://github.com/vitatAkhil/mathjs/pull/26) · account: vitatAkhil · commit: 3ecd456a15be75cd8f52587f263b0939aac7ca50

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.NaN` over `NaN`", by using `Number.NaN` in place of `NaN` in `src/function/special/zeta.js`, and says it is carried over from commit 3ecd456a15be75cd8f52587f263b0939aac7ca50, pull request 26 of vitatAkhil/mathjs. The commit message names no functions; the diff names `createZeta`, along with `createValue`, `isNegative` and the `Complex` constructor in the affected lines.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-39'
```

## Executed evidence

public: 73 tests; direct: 17 tests. Base: 2 runs, passed. Head: 90 tests, passed.
Changed lines: 4 on base, 4 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/special/zeta.js:58 | NaN → undefined | noticed |
| base src/function/special/zeta.js:61 | NaN → undefined | noticed |
| base src/function/special/zeta.js:76 | NaN → undefined | noticed |
| base src/function/special/zeta.js:82 | NaN → undefined | noticed |
| head src/function/special/zeta.js:58 | Number.NaN → undefined | noticed |
| head src/function/special/zeta.js:61 | Number.NaN → undefined | noticed |
| head src/function/special/zeta.js:76 | new Complex(Number.NaN, Number.NaN) → undefined | noticed |
| head src/function/special/zeta.js:82 | new Complex(Number.NaN, Number.NaN) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
