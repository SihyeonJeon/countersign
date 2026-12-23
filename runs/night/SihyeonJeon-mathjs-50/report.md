# kept

Original: [vitatAkhil/mathjs pull request 34](https://github.com/vitatAkhil/mathjs/pull/34) · account: vitatAkhil · commit: 57300c80bf7be4872214ab3bffdef157d746fcb2

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.NaN` over `NaN`", by using `Number.NaN` in place of `NaN` in `src/utils/bignumber/bitwise.js`, and says it is carried over from commit 57300c80bf7be4872214ab3bffdef157d746fcb2, pull request 34 of vitatAkhil/mathjs. The functions it names are `bitAndBigNumber`, `bitOrBigNumber`, `bitXor`, `leftShiftBigNumber` and `rightArithShiftBigNumber`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-50'
```

## Executed evidence

public: 99 tests; direct: 22 tests. Base: 2 runs, passed. Head: 121 tests, passed.
Changed lines: 7 on base, 7 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/utils/bignumber/bitwise.js:29 | NaN → undefined | noticed |
| base src/utils/bignumber/bitwise.js:117 | NaN → undefined | noticed |
| base src/utils/bignumber/bitwise.js:299 | NaN → undefined | noticed |
| base src/utils/bignumber/bitwise.js:356 | NaN → undefined | noticed |
| base src/utils/bignumber/bitwise.js:362 | NaN → undefined | noticed |
| base src/utils/bignumber/bitwise.js:398 | NaN → undefined | noticed |
| base src/utils/bignumber/bitwise.js:408 | NaN → undefined | noticed |
| head src/utils/bignumber/bitwise.js:29 | Number.NaN → undefined | noticed |
| head src/utils/bignumber/bitwise.js:117 | Number.NaN → undefined | noticed |
| head src/utils/bignumber/bitwise.js:299 | Number.NaN → undefined | noticed |
| head src/utils/bignumber/bitwise.js:356 | Number.NaN → undefined | noticed |
| head src/utils/bignumber/bitwise.js:362 | Number.NaN → undefined | noticed |
| head src/utils/bignumber/bitwise.js:398 | Number.NaN → undefined | noticed |
| head src/utils/bignumber/bitwise.js:408 | Number.NaN → undefined | noticed |

Test names, executed lines and commands: verdict.json.
