# kept

Original: [Atharva2026/mathjs pull request 30](https://github.com/Atharva2026/mathjs/pull/30) · account: Atharva2026 · commit: fa6ae9043d37205ad11373bcf3ea6a9acec2e18d

## What the change claims

The change claims to fix (resolve) the Sonar rule `javascript:S7773` in `src/utils/bignumber/bitwise.js`, replacing the global `NaN` and `parseInt` with `Number.NaN` and `Number.parseInt`. The commit message names no functions; the diff names `bitAndBigNumber`, `bitOrBigNumber`, `decCoefficientToBinaryString`, `bitXor`, `leftShiftBigNumber` and `rightArithShiftBigNumber`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-76'
```

## Executed evidence

public: 104 tests; direct: 24 tests. Base: 2 runs, passed. Head: 128 tests, passed.
Changed lines: 8 on base, 8 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/utils/bignumber/bitwise.js:29 | NaN → undefined, false, (0) | noticed |
| base src/utils/bignumber/bitwise.js:117 | NaN → undefined, false, (0) | noticed |
| base src/utils/bignumber/bitwise.js:257 | parseInt(str.charAt(i++)) → undefined, (str.charAt(i++)) | noticed |
| base src/utils/bignumber/bitwise.js:299 | NaN → undefined, false, (0) | noticed |
| base src/utils/bignumber/bitwise.js:356 | NaN → undefined, false, (0) | noticed |
| base src/utils/bignumber/bitwise.js:362 | NaN → undefined, false, (0) | noticed |
| base src/utils/bignumber/bitwise.js:398 | NaN → undefined, false, (0) | noticed |
| base src/utils/bignumber/bitwise.js:408 | NaN → undefined, false, (0) | noticed |
| head src/utils/bignumber/bitwise.js:29 | Number.NaN → undefined, false, (0) | noticed |
| head src/utils/bignumber/bitwise.js:117 | Number.NaN → undefined, false, (0) | noticed |
| head src/utils/bignumber/bitwise.js:257 | Number.parseInt(str.charAt(i++)) → undefined, (str.charAt(i++)) | noticed |
| head src/utils/bignumber/bitwise.js:299 | Number.NaN → undefined, false, (0) | noticed |
| head src/utils/bignumber/bitwise.js:356 | Number.NaN → undefined, false, (0) | noticed |
| head src/utils/bignumber/bitwise.js:362 | Number.NaN → undefined, false, (0) | noticed |
| head src/utils/bignumber/bitwise.js:398 | Number.NaN → undefined, false, (0) | noticed |
| head src/utils/bignumber/bitwise.js:408 | Number.NaN → undefined, false, (0) | noticed |

Test names, executed lines and commands: verdict.json.
