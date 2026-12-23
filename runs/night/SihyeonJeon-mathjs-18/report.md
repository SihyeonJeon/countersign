# changed

Original: [Atharva2026/mathjs pull request 8](https://github.com/Atharva2026/mathjs/pull/8) · account: Atharva2026 · commit: 075f9515ecf8b65c045d3ad89dabd1b78a6bfb0e

## What differs: 4 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 4 | `constant(math.chain(2n))`<br>`constant(Object(2n))` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: Chain, index: 0)`<br>`throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: any, index: 0)` | 4 |

## What the change claims

The change claims to resolve the Sonar issue `javascript:S7773` in `src/function/algebra/simplifyConstant.js`. It names `createSimplifyConstant`, replacing `parseFloat(s)` with `Number.parseFloat(s)` and `isNaN(node.value)` with `Number.isNaN(Number(node.value))`, the latter guarding a call to `_toNumber`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | constant(Object(2n)) | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: any, index: 0) |
| public | constant(math.chain(2n)) | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: Chain, index: 0) |
| public | constant({ valueOf: () => 4n }) | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: Object, index: 0) |
| public | constant({ [Symbol.toPrimitive]: () => 4n }) | throws TypeError: Cannot convert a BigInt value to a number | throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: Object, index: 0) |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-18'
```

## Executed evidence

public: 131 tests; direct: 8 tests. Base: 2 runs, passed. Head: 139 tests, differed.
Changed lines: 2 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/algebra/simplifyConstant.js:178 | parseFloat(s) → undefined, (s) | noticed |
| base src/function/algebra/simplifyConstant.js:365 | !isNaN(node.value) → true | noticed |
| base src/function/algebra/simplifyConstant.js:365 | !isNaN(node.value) → false | noticed |

Test names, executed lines and commands: verdict.json.
