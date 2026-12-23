# changed

Original: [vitatAkhil/mathjs pull request 45](https://github.com/vitatAkhil/mathjs/pull/45) · account: vitatAkhil · commit: d61a0b00b6e4c046aa4803f5cff8541b7187f0c0

## What differs: 33 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 7 | `` formatRe(`.5`) ``<br>`` formatRe(`.0`) `` | `throws SyntaxError: Invalid number .5`<br>`throws SyntaxError: Invalid number .0` | `'5e-1'`<br>`'0e-1'` | 7 |
| 6 | `` formatRe(`5.`) ``<br>`` formatRe(`0.`) `` | `'5e+0'`<br>`'0e+0'` | `throws SyntaxError: Invalid number 5.`<br>`throws SyntaxError: Invalid number 0.` | 6 |
| 2 | `` roundWith(`1.e-12`, `2.4999999999999`) ``<br>`` roundWith(`1.e-12`, `2.4499999999999`, 1) `` | `'3'`<br>`'2.5'` | `throws SyntaxError: Invalid number 1.e-12` | 2 |
| 2 | `` roundWith(`.1e-11`, `2.4999999999999`) ``<br>`` roundWith(`.1e-11`, `2.4499999999999`, 1) `` | `throws SyntaxError: Invalid number .1e-11` | `'3'`<br>`'2.5'` | 2 |
| 1 | `` formatRe(`-50.`) `` | `'-5e+1'` | `throws SyntaxError: Invalid number -50.` | 1 |
| 1 | `` formatRe(`5.e3`) `` | `'5e+3'` | `throws SyntaxError: Invalid number 5.e3` | 1 |
| 1 | `` formatRe(`-.05`) `` | `throws SyntaxError: Invalid number -.05` | `'-5e-2'` | 1 |
| 4 | `` splitNumber(`.5`) ``<br>`` splitNumber(`.00`) `` | `throws SyntaxError: Invalid number .5`<br>`throws SyntaxError: Invalid number .00` | `{ sign: '', coefficients: [ 5 ], exponent: -1 }`<br>`{ sign: '', coefficients: [ 0 ], exponent: -2 }` | 0 |
| 3 | `` splitNumber(`5.`) ``<br>`` splitNumber([`5.`]) `` | `{ sign: '', coefficients: [ 5 ], exponent: 0 }` | `throws SyntaxError: Invalid number 5.` | 0 |
| 2 | `` splitNumber(`-120.`) ``<br>`` splitNumber(`-0.`) `` | `{ sign: '-', coefficients: [ 1, 2 ], exponent: 2 }`<br>`{ sign: '-', coefficients: [ 0 ], exponent: 0 }` | `throws SyntaxError: Invalid number -120.`<br>`throws SyntaxError: Invalid number -0.` | 0 |
| 1 | `` splitNumber(`5.E-3`) `` | `{ sign: '', coefficients: [ 5 ], exponent: -3 }` | `throws SyntaxError: Invalid number 5.E-3` | 0 |
| 1 | `` splitNumber(`5.e400`) `` | `{ sign: '', coefficients: [ 5 ], exponent: 400 }` | `throws SyntaxError: Invalid number 5.e400` | 0 |

2 smaller groups hold the other 2 results.

## What the change claims

The change claims to fix a MAJOR SonarQube code smell by simplifying a regular expression to reduce its runtime, because the expression has super-linear performance due to backtracking. It names one function, `splitNumber` in `src/utils/number.js`, and says it is carried over from commit d61a0b00b6e4c046aa4803f5cff8541b7187f0c0, pull request 45 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | `` formatRe(`5.`) `` | '5e+0' | throws SyntaxError: Invalid number 5. |
| public | `` formatRe(`-50.`) `` | '-5e+1' | throws SyntaxError: Invalid number -50. |
| public | `` formatRe(`0.`) `` | '0e+0' | throws SyntaxError: Invalid number 0. |
| public | `` formatRe(`5.e3`) `` | '5e+3' | throws SyntaxError: Invalid number 5.e3 |
| public | `` formatRe(`5.`, 3) `` | '5.00e+0' | throws SyntaxError: Invalid number 5. |
| public | `` formatRe(`.5`) `` | throws SyntaxError: Invalid number .5 | '5e-1' |
| public | `` formatRe(`-.05`) `` | throws SyntaxError: Invalid number -.05 | '-5e-2' |
| public | `` formatRe(`.0`) `` | throws SyntaxError: Invalid number .0 | '0e-1' |
| public | `` formatRe(`.5e3`) `` | throws SyntaxError: Invalid number .5e3 | '5e+2' |
| public | `` formatRe(`.5`, 3) `` | throws SyntaxError: Invalid number .5 | '5.00e-1' |
| public | `` math.format(math.complex({ re: 0, im: `5.` }), exponential) `` | '5e+0i' | throws SyntaxError: Invalid number 5. |
| public | `` math.format(math.complex({ re: 0, im: `.5` }), exponential) `` | throws SyntaxError: Invalid number .5 | '5e-1i' |
| public | ``` math.format(math.reviver(``, { mathjs: `Complex`, re: `5.`, im: 2 }), exponential) ``` | '5e+0 + 2e+0i' | throws SyntaxError: Invalid number 5. |
| public | ``` math.format(math.reviver(``, { mathjs: `Complex`, re: `.5`, im: 2 }), exponential) ``` | throws SyntaxError: Invalid number .5 | '5e-1 + 2e+0i' |
| public | `` roundWith(`1.e-12`, `2.4999999999999`) `` | '3' | throws SyntaxError: Invalid number 1.e-12 |
| public | `` roundWith(`1.e-12`, `2.4499999999999`, 1) `` | '2.5' | throws SyntaxError: Invalid number 1.e-12 |
| public | `` roundWith(`1.`, `2.5`) `` | '3' | throws SyntaxError: Invalid number 1. |
| public | `` roundWith(`.1e-11`, `2.4999999999999`) `` | throws SyntaxError: Invalid number .1e-11 | '3' |
| public | `` roundWith(`.1e-11`, `2.4499999999999`, 1) `` | throws SyntaxError: Invalid number .1e-11 | '2.5' |
| public | `` roundWith(`.01`, `2.5`) `` | throws SyntaxError: Invalid number .01 | '3' |
| direct | `` splitNumber(`5.`) `` | { sign: '', coefficients: [ 5 ], exponent: 0 } | throws SyntaxError: Invalid number 5. |
| direct | `` splitNumber(`-120.`) `` | { sign: '-', coefficients: [ 1, 2 ], exponent: 2 } | throws SyntaxError: Invalid number -120. |
| direct | `` splitNumber(`00.`) `` | { sign: '', coefficients: [ 0 ], exponent: 0 } | throws SyntaxError: Invalid number 00. |
| direct | `` splitNumber(`-0.`) `` | { sign: '-', coefficients: [ 0 ], exponent: 0 } | throws SyntaxError: Invalid number -0. |
| direct | `` splitNumber(`5.E-3`) `` | { sign: '', coefficients: [ 5 ], exponent: -3 } | throws SyntaxError: Invalid number 5.E-3 |
| direct | `` splitNumber(`5.e400`) `` | { sign: '', coefficients: [ 5 ], exponent: 400 } | throws SyntaxError: Invalid number 5.e400 |
| direct | `` splitNumber(`.5`) `` | throws SyntaxError: Invalid number .5 | { sign: '', coefficients: [ 5 ], exponent: -1 } |
| direct | `` splitNumber(`-.050`) `` | throws SyntaxError: Invalid number -.050 | { sign: '-', coefficients: [ 5 ], exponent: -2 } |
| direct | `` splitNumber(`.00`) `` | throws SyntaxError: Invalid number .00 | { sign: '', coefficients: [ 0 ], exponent: -2 } |
| direct | `` splitNumber(`.5E-3`) `` | throws SyntaxError: Invalid number .5E-3 | { sign: '', coefficients: [ 5 ], exponent: -4 } |
| direct | `` splitNumber(`.5e400`) `` | throws SyntaxError: Invalid number .5e400 | { sign: '', coefficients: [ 5 ], exponent: 399 } |
| direct | `` splitNumber([`5.`]) `` | { sign: '', coefficients: [ 5 ], exponent: 0 } | throws SyntaxError: Invalid number 5. |
| direct | `` splitNumber([`.5`]) `` | throws SyntaxError: Invalid number .5 | { sign: '', coefficients: [ 5 ], exponent: -1 } |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-66'
```

## Executed evidence

public: 74 tests; direct: 44 tests. Base: 2 runs, passed. Head: 118 tests, differed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/utils/number.js:360 | /^(-?)(\d+\.?\d*)(e([+-]?\d+))?$/ → undefined | noticed |

Test names, executed lines and commands: verdict.json.
