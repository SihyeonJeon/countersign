# changed

Original: [vitatAkhil/mathjs pull request 48](https://github.com/vitatAkhil/mathjs/pull/48) · account: vitatAkhil · commit: 66508900bc24d802c167c2864d452208ab9775c3

## What differs: 16 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 11 | `` math.gamma(big(`1e400`)) ``<br>`` math.gamma(big(`1e9000000000000000`)) `` | `throws Error: still multiplying, stopped by the test` | `throws Error: [DecimalError] Invalid argument: precision: Infinity` | 11 |
| 2 | `` configured(0).gamma(big(`1e400`)) ``<br>`` configured(null).gamma(big(`1e400`)) `` | `throws Error: [DecimalError] Invalid argument: precision: 0` | `throws Error: [DecimalError] Invalid argument: precision: Infinity` | 2 |
| 1 | `` configured(-2).gamma(big(`1e400`)) `` | `throws Error: [DecimalError] Invalid argument: precision: -2` | `throws Error: [DecimalError] Invalid argument: precision: Infinity` | 1 |
| 1 | `` configured(2.5).gamma(big(`1e400`)) `` | `throws Error: [DecimalError] Invalid argument: precision: 2.5` | `throws Error: [DecimalError] Invalid argument: precision: Infinity` | 1 |
| 1 | `` configured(`5`).gamma(big(`1e400`)) `` | `throws Error: [DecimalError] Invalid argument: precision: 50` | `throws Error: [DecimalError] Invalid argument: precision: 5Infinity` | 1 |

## What the change claims

The change claims to fix a SonarQube MAJOR code smell by using `Math.trunc` instead of `| 0`, applied to the `precision` calculation in `createGamma` (`src/function/probability/gamma.js`). It names the functions `Math.trunc`, `Math.log`, `n.toNumber`, `createGamma` and `factory`, and says it is carried over from commit 66508900bc24d802c167c2864d452208ab9775c3, pull request 48 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | `` math.gamma(big(`1.7976931348623159e308`)) `` | throws Error: still multiplying, stopped by the test | throws Error: [DecimalError] Invalid argument: precision: Infinity |
| public | `` math.gamma(big(`1e400`)) `` | throws Error: still multiplying, stopped by the test | throws Error: [DecimalError] Invalid argument: precision: Infinity |
| public | `` math.gamma(big(`1e9000000000000000`)) `` | throws Error: still multiplying, stopped by the test | throws Error: [DecimalError] Invalid argument: precision: Infinity |
| public | `` digits1.gamma(digits1.bignumber(`1.7e308`)) `` | throws Error: still multiplying, stopped by the test | throws Error: [DecimalError] Invalid argument: precision: Infinity |
| public | `` digits500.gamma(digits500.bignumber(`1e400`)) `` | throws Error: still multiplying, stopped by the test | throws Error: [DecimalError] Invalid argument: precision: Infinity |
| public | `` configured(1e9).gamma(big(`1e400`)) `` | throws Error: still multiplying, stopped by the test | throws Error: [DecimalError] Invalid argument: precision: Infinity |
| public | `` configured(0).gamma(big(`1e400`)) `` | throws Error: [DecimalError] Invalid argument: precision: 0 | throws Error: [DecimalError] Invalid argument: precision: Infinity |
| public | `` configured(-2).gamma(big(`1e400`)) `` | throws Error: [DecimalError] Invalid argument: precision: -2 | throws Error: [DecimalError] Invalid argument: precision: Infinity |
| public | `` configured(2.5).gamma(big(`1e400`)) `` | throws Error: [DecimalError] Invalid argument: precision: 2.5 | throws Error: [DecimalError] Invalid argument: precision: Infinity |
| public | `` configured(`5`).gamma(big(`1e400`)) `` | throws Error: [DecimalError] Invalid argument: precision: 50 | throws Error: [DecimalError] Invalid argument: precision: 5Infinity |
| public | `` configured(null).gamma(big(`1e400`)) `` | throws Error: [DecimalError] Invalid argument: precision: 0 | throws Error: [DecimalError] Invalid argument: precision: Infinity |
| public | `` math.factorial(big(`1e400`)) `` | throws Error: still multiplying, stopped by the test | throws Error: [DecimalError] Invalid argument: precision: Infinity |
| public | `` math.factorial(math.matrix([big(`1e400`)])) `` | throws Error: still multiplying, stopped by the test | throws Error: [DecimalError] Invalid argument: precision: Infinity |
| public | `` math.permutations(big(`1e400`)) `` | throws Error: still multiplying, stopped by the test | throws Error: [DecimalError] Invalid argument: precision: Infinity |
| public | `` bigs.zeta(big(`-1e400`)) `` | throws Error: still multiplying, stopped by the test | throws Error: [DecimalError] Invalid argument: precision: Infinity |
| public | `` bigs.evaluate(`gamma(1e400)`) `` | throws Error: still multiplying, stopped by the test | throws Error: [DecimalError] Invalid argument: precision: Infinity |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-71'
```

## Executed evidence

public: 84 tests; direct: 11 tests. Base: 2 runs, passed. Head: 95 tests, differed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/probability/gamma.js:103 | Math.log(n.toNumber()) \| 0 → undefined | noticed |

Test names, executed lines and commands: verdict.json.
