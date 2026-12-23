# Night shift of 23 December 2026

Run night, 08:18 to 14:51 UTC, 6 h 33 min

## The night in a paragraph

The queue had 94 pull requests. 43 were merged. 18 changed behaviour, and 16 of them need a person, because the change shows through the public entry. For 4 the crew could not tell. Of the others, 23 are out of scope, 6 are not finished. The crew was not stopped.

Every change that kept its behaviour was merged.

In [#80](https://github.com/SihyeonJeon/mathjs/pull/80) ([vitatAkhil/mathjs#57](https://github.com/vitatAkhil/mathjs/pull/57) by [vitatAkhil](https://github.com/vitatAkhil)), ``math.map([7, 8], Function(`a`, `...rest`, `return rest.length`))`` gave `[ 0, 0 ]` before and gives `[ 2, 2 ]` with the change. 30 of its 39 differing results are of this kind.

In [#37](https://github.com/SihyeonJeon/mathjs/pull/37) ([vitatAkhil/mathjs#21](https://github.com/vitatAkhil/mathjs/pull/21) by [vitatAkhil](https://github.com/vitatAkhil)), ``evaluate(`i | 3`)`` gave `NaN` before and throws `TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)` with the change. 26 of its 71 differing results are of this kind.

## Needs a person: behaviour changed where users can see it

One line for each of the 16, the ones that show with ordinary inputs first. Below, the first 13 have a full entry and the other 3 a short one.

| Pull request | Input | Before | After |
| --- | --- | --- | --- |
| [#80](https://github.com/SihyeonJeon/mathjs/pull/80) nighttrace(sonar-AaKYT-sg6lLNtZW8rvCW): Fix SonarQube CODE\_SMELL (MAJOR): Simplify this regular expression to reduce its runtime, as it has… | ``math.map([7, 8], Function(`a`, `...rest`, `return rest.length`))`` | `[ 0, 0 ]` | `[ 2, 2 ]` |
| [#37](https://github.com/SihyeonJeon/mathjs/pull/37) nighttrace(sonar-AaKYT-q26lLNtZW8rvBy): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.isNaN\` over \`isNaN\`. | ``evaluate(`i \| 3`)`` | `NaN` | `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)` |
| [#35](https://github.com/SihyeonJeon/mathjs/pull/35) fix(sonar): resolve javascript:S7773 in src/function/arithmetic/sqrt.js | ``number(`abc`)`` | `NaN` | `Complex { re: 0, im: NaN }` |
| [#34](https://github.com/SihyeonJeon/mathjs/pull/34) nighttrace(sonar-AaKYT-qz6lLNtZW8rvBw): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.isNaN\` over \`isNaN\`. | ``and(unit(`cm`), 3)`` | `NaN` | `throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)` |
| [#65](https://github.com/SihyeonJeon/mathjs/pull/65) nighttrace(sonar-AaKYT-oq6lLNtZW8rvBY): Fix SonarQube CODE\_SMELL (MAJOR): Simplify this regular expression to reduce its runtime, as it has… | ``math.map([1], [2], Function(`...args`, `return args`))`` | `[ [ 1, 2 ] ]` | `[ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ]` |
| [#81](https://github.com/SihyeonJeon/mathjs/pull/81) fix(sonar): resolve javascript:S7773 in src/utils/number.js | `math.format(complexOf(2n, 3n))` | `throws TypeError: Cannot convert a BigInt value to a number` | `'2 + 3i'` |
| [#11](https://github.com/SihyeonJeon/mathjs/pull/11) fix(sonar): resolve javascript:S7773 in src/expression/transform/bitOr.transform.js | ``math.evaluate(`bigint(5) \| bigint(2)`)`` | `throws TypeError: Cannot convert a BigInt value to a number` | `7n` |
| [#71](https://github.com/SihyeonJeon/mathjs/pull/71) nighttrace(sonar-AaKYT-nk6lLNtZW8rvBR): Fix SonarQube CODE\_SMELL (MAJOR): Use \`Math.trunc\` instead of \`\| 0\`. | ``math.gamma(big(`1e400`))`` | `throws Error: still multiplying, stopped by the test` | `throws Error: [DecimalError] Invalid argument: precision: Infinity` |
| [#31](https://github.com/SihyeonJeon/mathjs/pull/31) nighttrace(sonar-AaKYT-sk6lLNtZW8rvCd): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.isNaN\` over \`isNaN\`. | ``math.equal(withRe(`abc`), withRe(`abc`))`` | `false` | `true` |
| [#57](https://github.com/SihyeonJeon/mathjs/pull/57) fix(sonar): resolve javascript:S7773 in src/plain/number/arithmetic.js | ``math.nthRoot.signatures.number(`16`)`` | `4` | `'16'` |
| [#66](https://github.com/SihyeonJeon/mathjs/pull/66) nighttrace(sonar-AaKYT-sk6lLNtZW8rvCZ): Fix SonarQube CODE\_SMELL (MAJOR): Simplify this regular expression to reduce its runtime, as it has… | ``formatRe(`.5`)`` | `throws SyntaxError: Invalid number .5` | `'5e-1'` |
| [#18](https://github.com/SihyeonJeon/mathjs/pull/18) fix(sonar): resolve javascript:S7773 in src/function/algebra/simplifyConstant.js | `constant(math.chain(2n))` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix …` |
| [#24](https://github.com/SihyeonJeon/mathjs/pull/24) fix(sonar): resolve javascript:S3403 in src/function/arithmetic/mod.js | `mod(dense([6, 0]), dense([-3, -3]))` | `DenseMatrix { _data: [ -3, -3 ], _size: [ 2 ], _datatype: 'bigint' }` | `DenseMatrix { _data: [ 0, 0 ], _size: [ 2 ], _datatype: 'bigint' }` |
| [#67](https://github.com/SihyeonJeon/mathjs/pull/67) nighttrace(sonar-AaKYT-n86lLNtZW8rvBU): Fix SonarQube CODE\_SMELL (MAJOR): Use \`Math.trunc\` instead of \`\| 0\`. | `math.matrixFromColumns([1], new Array(2 ** 31))` | `throws TypeError: The vectors had different length: 1 ≠ -2147483648` | `throws TypeError: The vectors had different length: 1 ≠ 2147483648` |
| [#68](https://github.com/SihyeonJeon/mathjs/pull/68) nighttrace(sonar-AaKYT-pC6lLNtZW8rvBd): Fix SonarQube CODE\_SMELL (MAJOR): Use \`Math.trunc\` instead of \`\| 0\`. | `math.matrixFromRows([1], new Array(2 ** 31))` | `throws TypeError: The vectors had different length: 1 ≠ -2147483648` | `throws TypeError: The vectors had different length: 1 ≠ 2147483648` |
| [#40](https://github.com/SihyeonJeon/mathjs/pull/40) nighttrace(sonar-AaKYT-pR6lLNtZW8rvBf): Fix SonarQube CODE\_SMELL (MINOR): Do not use an object literal as default for parameter \`options\`. | ``signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), false).toString()`` | `'2 * 1 * x ^ (2 - 1)'` | `'2 * x'` |

### [#80](https://github.com/SihyeonJeon/mathjs/pull/80) nighttrace(sonar-AaKYT-sg6lLNtZW8rvCW): Fix SonarQube CODE\_SMELL (MAJOR): Simplify this regular expression to reduce its runtime, as it has…: 39 of 102 results differ

Original: [vitatAkhil/mathjs#57](https://github.com/vitatAkhil/mathjs/pull/57) by [vitatAkhil](https://github.com/vitatAkhil)

The change claims to fix a major SonarQube code smell by simplifying a regular expression to reduce its runtime, because the existing one has super-linear performance due to backtracking.

| Input | Before | After | Results | Through the public entry |
| --- | --- | --- | --- | --- |
| ``math.map([7, 8], Function(`a`, `...rest`, `return rest.length`))``, ``math.map([7, 8], Function(`a, index = 5`, `return [Math.max(...[a]), index]`))`` | `[ 0, 0 ]`, `[ [ 7, [ 0 ] ], [ 8, [ 1 ] ] ]` | `[ 2, 2 ]`, `[ [ 7, 5 ], [ 8, 5 ] ]` | 30 | 30 |
| `math.map([7, 8], (\na,\n...[index]\n) => index[0])` | `throws TypeError: Cannot read properties of undefined (reading '0')` | `[ 0, 1 ]` | 1 | 1 |
| `math.map([7, 8], (\na,\n...rest\n) => [Number(a), Math.max(...rest[0])])` | `throws TypeError: rest[0] is not iterable (cannot read property undefined)` | `[ [ 7, 0 ], [ 8, 1 ] ]` | 1 | 1 |

2 smaller kinds hold the other 7 results. 32 of the 39 differences show through the public entry. [verdict.json](SihyeonJeon-mathjs-80/verdict.json) lists every one.

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-80'
```

### [#37](https://github.com/SihyeonJeon/mathjs/pull/37) nighttrace(sonar-AaKYT-q26lLNtZW8rvBy): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.isNaN\` over \`isNaN\`.: 71 of 144 results differ

Original: [vitatAkhil/mathjs#21](https://github.com/vitatAkhil/mathjs/pull/21) by [vitatAkhil](https://github.com/vitatAkhil)

The change claims to fix a minor SonarQube code smell, "Prefer `Number.isNaN` over `isNaN`", by using `Number.isNaN` instead of `isNaN` for the `condition1` check in `createBitOrTransform` (`src/expression/transform/bitOr.transform.js`).

| Input | Before | After | Results | Through the public entry |
| --- | --- | --- | --- | --- |
| ``evaluate(`i \| 3`)``, ``evaluate(`cm \| 3`)`` | `NaN` | `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)` | 26 | 26 |
| ``evaluate(`"abc" \| 3`)``, ``evaluate(`"abc" \| "x"`)`` | `NaN` | `throws Error: Cannot convert "abc" to a number` | 10 | 10 |
| ``evaluate(`bigint(5) \| bigint(3)`)``, ``evaluate(`a \| b`, { a: 5n, b: 3n })`` | `throws TypeError: Cannot convert a BigInt value to a number` | `7n` | 10 | 10 |

18 smaller kinds hold the other 25 results. All 71 show through the public entry. [verdict.json](SihyeonJeon-mathjs-37/verdict.json) lists every one.

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-37'
```

### [#35](https://github.com/SihyeonJeon/mathjs/pull/35) fix(sonar): resolve javascript:S7773 in src/function/arithmetic/sqrt.js: 26 of 139 results differ

Original: [Atharva2026/mathjs#13](https://github.com/Atharva2026/mathjs/pull/13) by [Atharva2026](https://github.com/Atharva2026)

The change claims to resolve the Sonar issue `javascript:S7773` in `src/function/arithmetic/sqrt.js`.

| Input | Before | After | Results | Through the public entry |
| --- | --- | --- | --- | --- |
| ``number(`abc`)``, ``number(`2i`)`` | `NaN` | `Complex { re: 0, im: NaN }` | 21 | 21 |
| ``math.map([4, NaN, `abc`], math.sqrt.signatures.number)`` | `[ 2, NaN, NaN ]` | `[ 2, NaN, Complex { re: 0, im: NaN } ]` | 1 | 1 |
| ``sqrt({}).number(`abc`)``, `sqrt({}).number(undefined)` | `NaN` | `{ rootOf: [ 'abc', 0 ] }`, `{ rootOf: [ undefined, 0 ] }` | 2 | 0 |

1 smaller kind holds the other 2 results. 22 of the 26 differences show through the public entry. [verdict.json](SihyeonJeon-mathjs-35/verdict.json) lists every one.

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-35'
```

### [#34](https://github.com/SihyeonJeon/mathjs/pull/34) nighttrace(sonar-AaKYT-qz6lLNtZW8rvBw): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.isNaN\` over \`isNaN\`.: 70 of 139 results differ

Original: [vitatAkhil/mathjs#20](https://github.com/vitatAkhil/mathjs/pull/20) by [vitatAkhil](https://github.com/vitatAkhil)

The change claims to fix a minor SonarQube code smell, "Prefer `Number.isNaN` over `isNaN`", by using `Number.isNaN` in place of `isNaN` on `condition1` in `createBitAndTransform`.

| Input | Before | After | Results | Through the public entry |
| --- | --- | --- | --- | --- |
| ``and(unit(`cm`), 3)``, `and(/5/, 3)` | `NaN` | `throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)` | 20 | 20 |
| ``and(`ab`, 3)``, ``and(`ab`, [1, 2])`` | `NaN` | `throws Error: Cannot convert "ab" to a number` | 11 | 11 |
| `and(5n, 3n)`, `and(0n, 3n)` | `throws TypeError: Cannot convert a BigInt value to a number` | `1n`, `0n` | 5 | 5 |

18 smaller kinds hold the other 34 results. At least 63 of the 70 differences show through the public entry. [verdict.json](SihyeonJeon-mathjs-34/verdict.json) lists every one.

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-34'
```

### [#65](https://github.com/SihyeonJeon/mathjs/pull/65) nighttrace(sonar-AaKYT-oq6lLNtZW8rvBY): Fix SonarQube CODE\_SMELL (MAJOR): Simplify this regular expression to reduce its runtime, as it has…: 18 of 92 results differ

Original: [vitatAkhil/mathjs#44](https://github.com/vitatAkhil/mathjs/pull/44) by [vitatAkhil](https://github.com/vitatAkhil)

The change claims to fix a major SonarQube code smell by simplifying a regular expression that has super-linear runtime due to backtracking, replacing it with what its comment calls "a more efficient regex that avoids backtracking issues".

| Input | Before | After | Results | Through the public entry |
| --- | --- | --- | --- | --- |
| ``math.map([1], [2], Function(`...args`, `return args`))``, `math.map([1], [2], (...[a, b, i = Number(5)]) => [a, b, i])` | `[ [ 1, 2 ] ]`, `[ [ 1, 2, [ 0 ] ] ]` | `[ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ]`, `[ [ 1, 2, 5 ] ]` | 18 | 18 |

All 18 show through the public entry. [verdict.json](SihyeonJeon-mathjs-65/verdict.json) lists every one.

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-65'
```

### [#81](https://github.com/SihyeonJeon/mathjs/pull/81) fix(sonar): resolve javascript:S7773 in src/utils/number.js: 26 of 149 results differ

Original: [Atharva2026/mathjs#31](https://github.com/Atharva2026/mathjs/pull/31) by [Atharva2026](https://github.com/Atharva2026)

The change claims to resolve the Sonar rule `javascript:S7773` in `src/utils/number.js`, replacing global `isNaN`, `parseFloat` and `parseInt` calls with their `Number.*` equivalents, in some places wrapping the `isNaN` argument in `Number(...)`.

| Input | Before | After | Results | Through the public entry |
| --- | --- | --- | --- | --- |
| `math.format(complexOf(2n, 3n))`, `math.format(complexOf(2, 0n))` | `throws TypeError: Cannot convert a BigInt value to a number` | `'2 + 3i'`, `'2 + 0i'` | 16 | 4 |
| `math.equal(complexOf(1n, 2n), complexOf(1n, 2n))`, `math.equal(complexOf(1n, 2n), complexOf(1n, 3n))` | `throws TypeError: Cannot convert a BigInt value to a number` | `true`, `false` | 7 | 4 |
| ``toFixed(Symbol(`s`))``, ``toEngineering(Symbol(`s`))`` | `throws TypeError: Cannot convert a Symbol value to a number` | `'Symbol(s)'` | 3 | 0 |

8 of the 26 differences show through the public entry. [verdict.json](SihyeonJeon-mathjs-81/verdict.json) lists every one.

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-81'
```

### [#11](https://github.com/SihyeonJeon/mathjs/pull/11) fix(sonar): resolve javascript:S7773 in src/expression/transform/bitOr.transform.js: 35 of 114 results differ

Original: [Atharva2026/mathjs#5](https://github.com/Atharva2026/mathjs/pull/5) by [Atharva2026](https://github.com/Atharva2026)

The change claims to resolve the Sonar rule `javascript:S7773` in `src/expression/transform/bitOr.transform.js`.

| Input | Before | After | Results | Through the public entry |
| --- | --- | --- | --- | --- |
| ``math.evaluate(`bigint(5) \| bigint(2)`)``, ``math.evaluate(`x \| true`, { x: 5n })`` | `throws TypeError: Cannot convert a BigInt value to a number` | `7n`, `5n` | 13 | 13 |
| ``math.evaluate(`x \| 2i`, { x: 5n })``, ``math.evaluate(`x \| null`, { x: 5n })`` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws TypeError: Unexpected type of argument in function bitOr (expected: bigint or string or boolean or number or BigNumber or Fraction or Array or DenseMatr…` | 5 | 5 |
| ``math.evaluate(`x \| missing`, { x: 5n })``, ``math.evaluate(`x \| missing`, { x: -1n })`` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws Error: Undefined symbol missing` | 2 | 2 |

10 smaller kinds hold the other 15 results. At least 33 of the 35 differences show through the public entry. [verdict.json](SihyeonJeon-mathjs-11/verdict.json) lists every one.

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-11'
```

### [#71](https://github.com/SihyeonJeon/mathjs/pull/71) nighttrace(sonar-AaKYT-nk6lLNtZW8rvBR): Fix SonarQube CODE\_SMELL (MAJOR): Use \`Math.trunc\` instead of \`\| 0\`.: 16 of 95 results differ

Original: [vitatAkhil/mathjs#48](https://github.com/vitatAkhil/mathjs/pull/48) by [vitatAkhil](https://github.com/vitatAkhil)

The change claims to fix a SonarQube MAJOR code smell by using `Math.trunc` instead of `| 0`, applied to the `precision` calculation in `createGamma` (`src/function/probability/gamma.js`).

| Input | Before | After | Results | Through the public entry |
| --- | --- | --- | --- | --- |
| ``math.gamma(big(`1e400`))``, ``math.gamma(big(`1e9000000000000000`))`` | `throws Error: still multiplying, stopped by the test` | `throws Error: [DecimalError] Invalid argument: precision: Infinity` | 11 | 11 |
| ``configured(0).gamma(big(`1e400`))``, ``configured(null).gamma(big(`1e400`))`` | `throws Error: [DecimalError] Invalid argument: precision: 0` | `throws Error: [DecimalError] Invalid argument: precision: Infinity` | 2 | 2 |
| ``configured(-2).gamma(big(`1e400`))`` | `throws Error: [DecimalError] Invalid argument: precision: -2` | `throws Error: [DecimalError] Invalid argument: precision: Infinity` | 1 | 1 |

2 smaller kinds hold the other 2 results. All 16 show through the public entry. [verdict.json](SihyeonJeon-mathjs-71/verdict.json) lists every one.

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-71'
```

### [#31](https://github.com/SihyeonJeon/mathjs/pull/31) nighttrace(sonar-AaKYT-sk6lLNtZW8rvCd): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.isNaN\` over \`isNaN\`.: 27 of 148 results differ

Original: [vitatAkhil/mathjs#17](https://github.com/vitatAkhil/mathjs/pull/17) by [vitatAkhil](https://github.com/vitatAkhil)

The change claims to fix a minor SonarQube code smell, "Prefer `Number.isNaN` over `isNaN`", by replacing `isNaN` with `Number.isNaN` in `src/utils/number.js`, and says it is carried over from commit 836806beb22bcf0a04ed8543d5f32f8ce65920ca, pull request 17 of vitatAkhil/mathjs.

| Input | Before | After | Results | Through the public entry |
| --- | --- | --- | --- | --- |
| ``math.equal(withRe(`abc`), withRe(`abc`))``, ``math.deepEqual([withRe(`abc`)], [withRe(`abc`)])`` | `false` | `true` | 7 | 5 |
| `math.equal(assignRe(5n), assignRe(5n))`, `math.equal(assignRe(5n), withRe(5))` | `throws TypeError: Cannot convert a BigInt value to a number` | `true`, `false` | 5 | 4 |
| `math.equal(assignRe(Symbol.iterator), assignRe(Symbol.iterator))` | `throws TypeError: Cannot convert a Symbol value to a number` | `true` | 1 | 1 |

4 smaller kinds hold the other 14 results. 10 of the 27 differences show through the public entry. [verdict.json](SihyeonJeon-mathjs-31/verdict.json) lists every one.

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-31'
```

### [#57](https://github.com/SihyeonJeon/mathjs/pull/57) fix(sonar): resolve javascript:S7773 in src/plain/number/arithmetic.js: 24 of 150 results differ

Original: [Atharva2026/mathjs#21](https://github.com/Atharva2026/mathjs/pull/21) by [Atharva2026](https://github.com/Atharva2026)

The change claims to resolve the Sonar issue `javascript:S7773` in `src/plain/number/arithmetic.js`.

| Input | Before | After | Results | Through the public entry |
| --- | --- | --- | --- | --- |
| ``math.nthRoot.signatures.number(`16`)``, ``nthRootNumber(`0`)`` | `4`, `0` | `'16'`, `'0'` | 7 | 1 |
| ``math.nthRoot.signatures[`number,number`](`4`, -2)``, ``nthRootNumber(`0`, -2)`` | `0.5`, `Infinity` | `0` | 6 | 1 |
| `math.nthRoot.signatures.number(16n)`, `nthRootNumber(0n)` | `throws TypeError: Cannot convert a BigInt value to a number` | `16n`, `0n` | 3 | 1 |

6 smaller kinds hold the other 8 results. 3 of the 24 differences show through the public entry. [verdict.json](SihyeonJeon-mathjs-57/verdict.json) lists every one.

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-57'
```

### [#66](https://github.com/SihyeonJeon/mathjs/pull/66) nighttrace(sonar-AaKYT-sk6lLNtZW8rvCZ): Fix SonarQube CODE\_SMELL (MAJOR): Simplify this regular expression to reduce its runtime, as it has…: 33 of 118 results differ

Original: [vitatAkhil/mathjs#45](https://github.com/vitatAkhil/mathjs/pull/45) by [vitatAkhil](https://github.com/vitatAkhil)

The change claims to fix a MAJOR SonarQube code smell by simplifying a regular expression to reduce its runtime, because the expression has super-linear performance due to backtracking.

| Input | Before | After | Results | Through the public entry |
| --- | --- | --- | --- | --- |
| ``formatRe(`.5`)``, ``formatRe(`.0`)`` | `throws SyntaxError: Invalid number .5`, `throws SyntaxError: Invalid number .0` | `'5e-1'`, `'0e-1'` | 7 | 7 |
| ``formatRe(`5.`)``, ``formatRe(`0.`)`` | `'5e+0'`, `'0e+0'` | `throws SyntaxError: Invalid number 5.`, `throws SyntaxError: Invalid number 0.` | 6 | 6 |
| ``roundWith(`1.e-12`, `2.4999999999999`)``, ``roundWith(`1.e-12`, `2.4499999999999`, 1)`` | `'3'`, `'2.5'` | `throws SyntaxError: Invalid number 1.e-12` | 2 | 2 |

11 smaller kinds hold the other 18 results. 20 of the 33 differences show through the public entry. [verdict.json](SihyeonJeon-mathjs-66/verdict.json) lists every one.

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-66'
```

### [#18](https://github.com/SihyeonJeon/mathjs/pull/18) fix(sonar): resolve javascript:S7773 in src/function/algebra/simplifyConstant.js: 4 of 139 results differ

Original: [Atharva2026/mathjs#8](https://github.com/Atharva2026/mathjs/pull/8) by [Atharva2026](https://github.com/Atharva2026)

The change claims to resolve the Sonar issue `javascript:S7773` in `src/function/algebra/simplifyConstant.js`.

| Input | Before | After | Results | Through the public entry |
| --- | --- | --- | --- | --- |
| `constant(math.chain(2n))`, `constant(Object(2n))` | `throws TypeError: Cannot convert a BigInt value to a number` | `throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix …` | 4 | 4 |

All 4 show through the public entry. [verdict.json](SihyeonJeon-mathjs-18/verdict.json) lists every one.

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-18'
```

### [#24](https://github.com/SihyeonJeon/mathjs/pull/24) fix(sonar): resolve javascript:S3403 in src/function/arithmetic/mod.js: 4 of 116 results differ

Original: [Atharva2026/mathjs#10](https://github.com/Atharva2026/mathjs/pull/10) by [Atharva2026](https://github.com/Atharva2026)

The change claims to fix the Sonar issue `javascript:S3403` in `src/function/arithmetic/mod.js`.

| Input | Before | After | Results | Through the public entry |
| --- | --- | --- | --- | --- |
| `mod(dense([6, 0]), dense([-3, -3]))`, `mod(dense([-6]), dense([-3]))` | `DenseMatrix { _data: [ -3, -3 ], _size: [ 2 ], _datatype: 'bigint' }`, `DenseMatrix { _data: [ -3 ], _size: [ 1 ], _datatype: 'bigint' }` | `DenseMatrix { _data: [ 0, 0 ], _size: [ 2 ], _datatype: 'bigint' }`, `DenseMatrix { _data: [ -0 ], _size: [ 1 ], _datatype: 'bigint' }` | 4 | 4 |

All 4 show through the public entry. [verdict.json](SihyeonJeon-mathjs-24/verdict.json) lists every one.

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-24'
```

### [#67](https://github.com/SihyeonJeon/mathjs/pull/67) nighttrace(sonar-AaKYT-n86lLNtZW8rvBU): Fix SonarQube CODE\_SMELL (MAJOR): Use \`Math.trunc\` instead of \`\| 0\`.: 18 of 55 results differ

Original: [vitatAkhil/mathjs#46](https://github.com/vitatAkhil/mathjs/pull/46) by [vitatAkhil](https://github.com/vitatAkhil)

`math.matrixFromColumns([1], new Array(2 ** 31))` threw `TypeError: The vectors had different length: 1 ≠ -2147483648` before and throws `TypeError: The vectors had different length: 1 ≠ 2147483648` with the change. 11 other kinds of difference are in [verdict.json](SihyeonJeon-mathjs-67/verdict.json). Reproduce: `node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-67'`

### [#68](https://github.com/SihyeonJeon/mathjs/pull/68) nighttrace(sonar-AaKYT-pC6lLNtZW8rvBd): Fix SonarQube CODE\_SMELL (MAJOR): Use \`Math.trunc\` instead of \`\| 0\`.: 23 of 64 results differ

Original: [vitatAkhil/mathjs#47](https://github.com/vitatAkhil/mathjs/pull/47) by [vitatAkhil](https://github.com/vitatAkhil)

`math.matrixFromRows([1], new Array(2 ** 31))` threw `TypeError: The vectors had different length: 1 ≠ -2147483648` before and throws `TypeError: The vectors had different length: 1 ≠ 2147483648` with the change. 14 other kinds of difference are in [verdict.json](SihyeonJeon-mathjs-68/verdict.json). Reproduce: `node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-68'`

### [#40](https://github.com/SihyeonJeon/mathjs/pull/40) nighttrace(sonar-AaKYT-pR6lLNtZW8rvBf): Fix SonarQube CODE\_SMELL (MINOR): Do not use an object literal as default for parameter \`options\`.: 11 of 77 results differ

Original: [vitatAkhil/mathjs#27](https://github.com/vitatAkhil/mathjs/pull/27) by [vitatAkhil](https://github.com/vitatAkhil)

``signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), false).toString()`` gave `'2 * 1 * x ^ (2 - 1)'` before and gives `'2 * x'` with the change. 1 other kind of difference is in [verdict.json](SihyeonJeon-mathjs-40/verdict.json). Reproduce: `node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-40'`

## Changed on direct calls only

Users of the public entry did not see a difference with the inputs that were tested. Code that calls the changed module directly does.

### [#83](https://github.com/SihyeonJeon/mathjs/pull/83) nighttrace(sonar-AaKYT-2Z6lLNtZW8rvJS): Fix SonarQube CODE\_SMELL (MAJOR): Simplify this regular expression to reduce its runtime, as it has…: 23 of 74 results differ

Original: [vitatAkhil/mathjs#58](https://github.com/vitatAkhil/mathjs/pull/58) by [vitatAkhil](https://github.com/vitatAkhil)

``authors(`    Co-authored-by:  <b@b.c>`)`` gave `[]` before and gives `[ ' <b@b.c>' ]` with the change. Reproduce: `node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-83'` No test went through the public entry here, so nothing is known about its users.

### [#87](https://github.com/SihyeonJeon/mathjs/pull/87) fix(sonar): resolve javascript:S7773 in tools/approx.js: 22 of 72 results differ

Original: [Atharva2026/mathjs#33](https://github.com/Atharva2026/mathjs/pull/33) by [Atharva2026](https://github.com/Atharva2026)

`approxEqual(new Number(NaN), 3)` threw `AssertionError: Expected values to be strictly equal:` before and throws `AssertionError: NaN ~= 3 (epsilon: 0.0001)` with the change. 2 other kinds of difference are in [verdict.json](SihyeonJeon-mathjs-87/verdict.json). Reproduce: `node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-87'` No test went through the public entry here, so nothing is known about its users.

## Couldn't tell

Another reason: 4 pull requests.

### [#55](https://github.com/SihyeonJeon/mathjs/pull/55) nighttrace(sonar-AaKYT-2v6lLNtZW8rvJk): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseInt\` over \`parseInt\`.: no verdict

Original: [vitatAkhil/mathjs#38](https://github.com/vitatAkhil/mathjs/pull/38) by [vitatAkhil](https://github.com/vitatAkhil)

test/countersign/pr-55-direct.test.mjs: direct file must import a changed module.

### [#84](https://github.com/SihyeonJeon/mathjs/pull/84) nighttrace(sonar-AaKYT-2v6lLNtZW8rvJa): Fix SonarQube CODE\_SMELL (MAJOR): Simplify this regular expression to reduce its runtime, as it has…: no verdict

Original: [vitatAkhil/mathjs#59](https://github.com/vitatAkhil/mathjs/pull/59) by [vitatAkhil](https://github.com/vitatAkhil)

test/countersign/pr-84-direct.test.mjs: direct file must import a changed module.

### [#88](https://github.com/SihyeonJeon/mathjs/pull/88) fix(sonar): resolve javascript:S7773 in tools/matrixmarket.js: no verdict

Original: [Atharva2026/mathjs#34](https://github.com/Atharva2026/mathjs/pull/34) by [Atharva2026](https://github.com/Atharva2026)

test/countersign/pr-88-direct.test.mjs: direct file must import a changed module.

### [#91](https://github.com/SihyeonJeon/mathjs/pull/91) nighttrace(sonar-AaKYT-2d6lLNtZW8rvJZ): Fix SonarQube BUG (CRITICAL): Provide a compare function that depends on "String.localeCompare", to…: no verdict

Original: [vitatAkhil/mathjs#65](https://github.com/vitatAkhil/mathjs/pull/65) by [vitatAkhil](https://github.com/vitatAkhil)

test/countersign/pr-91-direct.test.mjs: direct file must import a changed module.

## Merged

Before a merge the same tests gave the same results on the old and the new code, every changed line ran, the tests noticed a planted fault on each of them, and SonarQube's gate was OK for exactly the commit that was merged. This covers the tested inputs, not every input.

| Pull request | Original | Tests added | Gate | Merge commit |
| --- | --- | --- | --- | --- |
| [#5](https://github.com/SihyeonJeon/mathjs/pull/5) fix(sonar): resolve javascript:S7773 in src/core/function/typed.js | [Atharva2026/mathjs#2](https://github.com/Atharva2026/mathjs/pull/2) by [Atharva2026](https://github.com/Atharva2026) | 125 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=5) on [08c8214](https://github.com/SihyeonJeon/mathjs/commit/08c8214c967c010d66982ca7261f1db64ddae938) | [b32a9ad](https://github.com/SihyeonJeon/mathjs/commit/b32a9adf5665c2e41f08f7e0eb1f56fab1172ce9) |
| [#6](https://github.com/SihyeonJeon/mathjs/pull/6) fix(sonar): resolve javascript:S7773 in src/expression/parse.js | [Atharva2026/mathjs#3](https://github.com/Atharva2026/mathjs/pull/3) by [Atharva2026](https://github.com/Atharva2026) | 88, none on direct calls | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=6) on [7c7b061](https://github.com/SihyeonJeon/mathjs/commit/7c7b061e47f686663982dc1a0fc20818cd8cd741) | [0fa7a58](https://github.com/SihyeonJeon/mathjs/commit/0fa7a588a23880c44337facbc7029beeddbbadbd) |
| [#8](https://github.com/SihyeonJeon/mathjs/pull/8) nighttrace(sonar-AaKYT-mc6lLNtZW8rvBL): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#2](https://github.com/vitatAkhil/mathjs/pull/2) by [vitatAkhil](https://github.com/vitatAkhil) | 143 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=8) on [12fd5d2](https://github.com/SihyeonJeon/mathjs/commit/12fd5d2aca0e7e33e33bc04bb324af9b24e8859c) | [c078f77](https://github.com/SihyeonJeon/mathjs/commit/c078f77f9bf7c8f85769e119391ad7c2ace50632) |
| [#12](https://github.com/SihyeonJeon/mathjs/pull/12) fix(sonar): resolve javascript:S7773 in src/expression/transform/print.transform.js | [Atharva2026/mathjs#6](https://github.com/Atharva2026/mathjs/pull/6) by [Atharva2026](https://github.com/Atharva2026) | 98 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=12) on [ab3dbbb](https://github.com/SihyeonJeon/mathjs/commit/ab3dbbb17a2b8e7ded81213b69cfd3895ec82d39) | [e53f9cb](https://github.com/SihyeonJeon/mathjs/commit/e53f9cb934965c1f5e56736c6c2ab57ab09a662c) |
| [#14](https://github.com/SihyeonJeon/mathjs/pull/14) nighttrace(sonar-AaKYT-sv6lLNtZW8rvCq): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.isNaN\` over \`isNaN\`. | [vitatAkhil/mathjs#6](https://github.com/vitatAkhil/mathjs/pull/6) by [vitatAkhil](https://github.com/vitatAkhil) | 59, none on direct calls | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=14) on [dd336ba](https://github.com/SihyeonJeon/mathjs/commit/dd336ba4e1b69c3146f7da89ee4e9b6c952a471e) | [6dee4f4](https://github.com/SihyeonJeon/mathjs/commit/6dee4f4c04065f77178b522b662210802583f9ec) |
| [#17](https://github.com/SihyeonJeon/mathjs/pull/17) fix(sonar): resolve javascript:S7773 in src/function/algebra/rationalize.js | [Atharva2026/mathjs#7](https://github.com/Atharva2026/mathjs/pull/7) by [Atharva2026](https://github.com/Atharva2026) | 147 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=17) on [0ea53a3](https://github.com/SihyeonJeon/mathjs/commit/0ea53a38fe5affa213d0c5a646e30f1c818e8a05) | [7312b58](https://github.com/SihyeonJeon/mathjs/commit/7312b581f72976f0042ada1ef9b7aea1e36fd1c8) |
| [#22](https://github.com/SihyeonJeon/mathjs/pull/22) nighttrace(sonar-AaKYT-sq6lLNtZW8rvCn): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#12](https://github.com/vitatAkhil/mathjs/pull/12) by [vitatAkhil](https://github.com/vitatAkhil) | 108 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=22) on [a242c1f](https://github.com/SihyeonJeon/mathjs/commit/a242c1f9e290cb94b5456ee847e7c03fa857a4e4) | [d020b22](https://github.com/SihyeonJeon/mathjs/commit/d020b2247e2246372d484a4ea55de03daf67da47) |
| [#23](https://github.com/SihyeonJeon/mathjs/pull/23) fix(sonar): resolve javascript:S7773 in src/function/arithmetic/invmod.js | [Atharva2026/mathjs#9](https://github.com/Atharva2026/mathjs/pull/9) by [Atharva2026](https://github.com/Atharva2026) | 138 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=23) on [02dad31](https://github.com/SihyeonJeon/mathjs/commit/02dad317f9388c213b5b59b99942fc8f2e138643) | [6de1712](https://github.com/SihyeonJeon/mathjs/commit/6de17122d77b4f9c94fa677765b9a1dd4e2467c7) |
| [#28](https://github.com/SihyeonJeon/mathjs/pull/28) nighttrace(sonar-AaKYT-sV6lLNtZW8rvCJ): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.isNaN\` over \`isNaN\`. | [vitatAkhil/mathjs#16](https://github.com/vitatAkhil/mathjs/pull/16) by [vitatAkhil](https://github.com/vitatAkhil) | 93 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=28) on [0ceceaf](https://github.com/SihyeonJeon/mathjs/commit/0ceceaff2d1476b62754d16c9dc9924a5b230ebb) | [464e1e4](https://github.com/SihyeonJeon/mathjs/commit/464e1e43c0de35a1649bfa11f4d49ebb4b096158) |
| [#29](https://github.com/SihyeonJeon/mathjs/pull/29) fix(sonar): resolve javascript:S7773 in src/function/arithmetic/norm.js | [Atharva2026/mathjs#11](https://github.com/Atharva2026/mathjs/pull/11) by [Atharva2026](https://github.com/Atharva2026) | 103, none on direct calls | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=29) on [b3ae9f6](https://github.com/SihyeonJeon/mathjs/commit/b3ae9f662566d83444d3f6522690f6bc4833b534) | [5edfe89](https://github.com/SihyeonJeon/mathjs/commit/5edfe89980cfeb8caad98ef44e633502f4b2eab9) |
| [#30](https://github.com/SihyeonJeon/mathjs/pull/30) fix(sonar): resolve javascript:S7773 in src/function/arithmetic/pow.js | [Atharva2026/mathjs#12](https://github.com/Atharva2026/mathjs/pull/12) by [Atharva2026](https://github.com/Atharva2026) | 113 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=30) on [c153911](https://github.com/SihyeonJeon/mathjs/commit/c153911ecfc1c4fdda74e0d0cd27ffeb05a815ca) | [655a6c2](https://github.com/SihyeonJeon/mathjs/commit/655a6c2e1a8eb69186f72159ffb1513aa0c6fa5a) |
| [#33](https://github.com/SihyeonJeon/mathjs/pull/33) nighttrace(sonar-AaKYT-sf6lLNtZW8rvCV): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#19](https://github.com/vitatAkhil/mathjs/pull/19) by [vitatAkhil](https://github.com/vitatAkhil) | 118 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=33) on [f35924e](https://github.com/SihyeonJeon/mathjs/commit/f35924ed9f123e02cdf73329868610896866a8c6) | [71df056](https://github.com/SihyeonJeon/mathjs/commit/71df056c0bf7e93e27dbe20759536b49865cd124) |
| [#36](https://github.com/SihyeonJeon/mathjs/pull/36) fix(sonar): resolve javascript:S7773 in src/function/matrix/range.js | [Atharva2026/mathjs#14](https://github.com/Atharva2026/mathjs/pull/14) by [Atharva2026](https://github.com/Atharva2026) | 117 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=36) on [9abb3fc](https://github.com/SihyeonJeon/mathjs/commit/9abb3fc09cfb927269ebf89f553abdbde21ed861) | [834acb2](https://github.com/SihyeonJeon/mathjs/commit/834acb28c6151c9358ee56b463610cb04defe4d8) |
| [#38](https://github.com/SihyeonJeon/mathjs/pull/38) nighttrace(sonar-AaKYT-rI6lLNtZW8rvB5): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseInt\` over \`parseInt\`. | [vitatAkhil/mathjs#25](https://github.com/vitatAkhil/mathjs/pull/25) by [vitatAkhil](https://github.com/vitatAkhil) | 76 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=38) on [c21f980](https://github.com/SihyeonJeon/mathjs/commit/c21f980b1e4967d8729f7bc6e2dd5b0f06c29103) | [105de6a](https://github.com/SihyeonJeon/mathjs/commit/105de6a4efdeddddf45a87181789edcf8cf411ad) |
| [#39](https://github.com/SihyeonJeon/mathjs/pull/39) nighttrace(sonar-AaKYT-qH6lLNtZW8rvBq): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#26](https://github.com/vitatAkhil/mathjs/pull/26) by [vitatAkhil](https://github.com/vitatAkhil) | 90 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=39) on [86efeed](https://github.com/SihyeonJeon/mathjs/commit/86efeede4f3831e1ee271350e373ec62dbff5aba) | [7b818b5](https://github.com/SihyeonJeon/mathjs/commit/7b818b5f50e3f21da7abaa5f9d649a00284e3b28) |
| [#41](https://github.com/SihyeonJeon/mathjs/pull/41) fix(sonar): resolve javascript:S7773 in src/function/probability/gamma.js | [Atharva2026/mathjs#15](https://github.com/Atharva2026/mathjs/pull/15) by [Atharva2026](https://github.com/Atharva2026) | 56 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=41) on [d49f1b9](https://github.com/SihyeonJeon/mathjs/commit/d49f1b9da24d634ed6a17ae041f8e73a0761a98a) | [14f40e4](https://github.com/SihyeonJeon/mathjs/commit/14f40e4cc7666616e18ec75dd65288f45a14230e) |
| [#42](https://github.com/SihyeonJeon/mathjs/pull/42) fix(sonar): resolve javascript:S7773 in src/function/probability/lgamma.js | [Atharva2026/mathjs#16](https://github.com/Atharva2026/mathjs/pull/16) by [Atharva2026](https://github.com/Atharva2026) | 72 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=42) on [1d7873e](https://github.com/SihyeonJeon/mathjs/commit/1d7873e7d80788d71259762032bc80f500a7c3f2) | [ef0e0e4](https://github.com/SihyeonJeon/mathjs/commit/ef0e0e4bda9cdcc967b2042032634f74ec9e29ff) |
| [#43](https://github.com/SihyeonJeon/mathjs/pull/43) nighttrace(sonar-AaKYT-rh6lLNtZW8rvCD): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseInt\` over \`parseInt\`. | [vitatAkhil/mathjs#28](https://github.com/vitatAkhil/mathjs/pull/28) by [vitatAkhil](https://github.com/vitatAkhil) | 117 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=43) on [6211f01](https://github.com/SihyeonJeon/mathjs/commit/6211f0134998d266c476c748c59aed629ec5efa5) | [43d86fc](https://github.com/SihyeonJeon/mathjs/commit/43d86fca2d1b10b3f530b74a90660186321619c5) |
| [#44](https://github.com/SihyeonJeon/mathjs/pull/44) nighttrace(sonar-AaKYT-rY6lLNtZW8rvB8): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseFloat\` over \`parseFloat\`. | [vitatAkhil/mathjs#29](https://github.com/vitatAkhil/mathjs/pull/29) by [vitatAkhil](https://github.com/vitatAkhil) | 67 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=44) on [a4879b4](https://github.com/SihyeonJeon/mathjs/commit/a4879b4838a9d24fb17b9ccec8ed90e7d9d5ab6f) | [e251079](https://github.com/SihyeonJeon/mathjs/commit/e25107989a4d59306f04dcd2dcd5188f7765ad9d) |
| [#45](https://github.com/SihyeonJeon/mathjs/pull/45) nighttrace(sonar-AaKYT-nk6lLNtZW8rvBQ): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#31](https://github.com/vitatAkhil/mathjs/pull/31) by [vitatAkhil](https://github.com/vitatAkhil) | 69 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=45) on [02560cc](https://github.com/SihyeonJeon/mathjs/commit/02560ccc3ee985cc011333ac443ac71e36d03433) | [b56273a](https://github.com/SihyeonJeon/mathjs/commit/b56273abe3a37875902af94500abbb45d18b1175) |
| [#46](https://github.com/SihyeonJeon/mathjs/pull/46) fix(sonar): resolve javascript:S7773 in src/function/special/erf.js | [Atharva2026/mathjs#17](https://github.com/Atharva2026/mathjs/pull/17) by [Atharva2026](https://github.com/Atharva2026) | 114 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=46) on [a58bce2](https://github.com/SihyeonJeon/mathjs/commit/a58bce2e2784b6dfe27f430f3afbad73e572282b) | [094bd7e](https://github.com/SihyeonJeon/mathjs/commit/094bd7e12152a1483ab9f2f7cc6311873ae9e67c) |
| [#47](https://github.com/SihyeonJeon/mathjs/pull/47) fix(sonar): resolve javascript:S7773 in src/function/special/zeta.js | [Atharva2026/mathjs#18](https://github.com/Atharva2026/mathjs/pull/18) by [Atharva2026](https://github.com/Atharva2026) | 109 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=47) on [5ed1e53](https://github.com/SihyeonJeon/mathjs/commit/5ed1e538832210492c143ac4b74b666579026867) | [69b9cfc](https://github.com/SihyeonJeon/mathjs/commit/69b9cfc3073797f1361b64957e802f486904a4e5) |
| [#48](https://github.com/SihyeonJeon/mathjs/pull/48) nighttrace(sonar-AaKYT-rX6lLNtZW8rvB6): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseFloat\` over \`parseFloat\`. | [vitatAkhil/mathjs#32](https://github.com/vitatAkhil/mathjs/pull/32) by [vitatAkhil](https://github.com/vitatAkhil) | 108 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=48) on [8a3d39c](https://github.com/SihyeonJeon/mathjs/commit/8a3d39c0ae0b0bba47183bdfdf1f96217bc32748) | [c483f6d](https://github.com/SihyeonJeon/mathjs/commit/c483f6d78238f3634fd863a111c6878bc50b9bc2) |
| [#49](https://github.com/SihyeonJeon/mathjs/pull/49) nighttrace(sonar-AaKYT-pU6lLNtZW8rvBg): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseFloat\` over \`parseFloat\`. | [vitatAkhil/mathjs#33](https://github.com/vitatAkhil/mathjs/pull/33) by [vitatAkhil](https://github.com/vitatAkhil) | 132 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=49) on [8a3bf0c](https://github.com/SihyeonJeon/mathjs/commit/8a3bf0cdaa5dc4f1c6767f0560e575f4d586a038) | [c618c03](https://github.com/SihyeonJeon/mathjs/commit/c618c03fa5967cc0150b6374d455361ee9c1b6f1) |
| [#50](https://github.com/SihyeonJeon/mathjs/pull/50) nighttrace(sonar-AaKYT-sc6lLNtZW8rvCM): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#34](https://github.com/vitatAkhil/mathjs/pull/34) by [vitatAkhil](https://github.com/vitatAkhil) | 121 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=50) on [c90f888](https://github.com/SihyeonJeon/mathjs/commit/c90f8887622afe1996b4b48fdadc3a2a95901a5d) | [378d1a5](https://github.com/SihyeonJeon/mathjs/commit/378d1a538deeb602b5b1c95827cd298bc7c140a0) |
| [#51](https://github.com/SihyeonJeon/mathjs/pull/51) fix(sonar): resolve javascript:S7773 in src/function/utils/hasNumericValue.js | [Atharva2026/mathjs#19](https://github.com/Atharva2026/mathjs/pull/19) by [Atharva2026](https://github.com/Atharva2026) | 94 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=51) on [f9da62c](https://github.com/SihyeonJeon/mathjs/commit/f9da62c8379a6ddd270cedf4accb35893e484594) | [94232ff](https://github.com/SihyeonJeon/mathjs/commit/94232ff1bef93375fe3257531882e1e32e2f2bcb) |
| [#52](https://github.com/SihyeonJeon/mathjs/pull/52) fix(sonar): resolve javascript:S7773 in src/json/replacer.js | [Atharva2026/mathjs#20](https://github.com/Atharva2026/mathjs/pull/20) by [Atharva2026](https://github.com/Atharva2026) | 90, none on direct calls | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=52) on [7c4d286](https://github.com/SihyeonJeon/mathjs/commit/7c4d2868483c2fde6ca132ccc4afe65b992dbeb1) | [012b989](https://github.com/SihyeonJeon/mathjs/commit/012b9891bae03af81819f324e55a486961785ee7) |
| [#53](https://github.com/SihyeonJeon/mathjs/pull/53) nighttrace(sonar-AaKYT-qG6lLNtZW8rvBo): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseInt\` over \`parseInt\`. | [vitatAkhil/mathjs#36](https://github.com/vitatAkhil/mathjs/pull/36) by [vitatAkhil](https://github.com/vitatAkhil) | 119 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=53) on [507f8c1](https://github.com/SihyeonJeon/mathjs/commit/507f8c10fbcff3f9da222235a22119b2bbedf43e) | [2182cff](https://github.com/SihyeonJeon/mathjs/commit/2182cff40afa5bf18b0848b60485b57a6206379f) |
| [#54](https://github.com/SihyeonJeon/mathjs/pull/54) nighttrace(sonar-AaKYT-sk6lLNtZW8rvCa): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseFloat\` over \`parseFloat\`. | [vitatAkhil/mathjs#37](https://github.com/vitatAkhil/mathjs/pull/37) by [vitatAkhil](https://github.com/vitatAkhil) | 139 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=54) on [c479617](https://github.com/SihyeonJeon/mathjs/commit/c479617432385843edf9d89301ff482fc3ae21b6) | [18c8fb1](https://github.com/SihyeonJeon/mathjs/commit/18c8fb15187392bbfa3eec6e4a8f799c9bb8273c) |
| [#56](https://github.com/SihyeonJeon/mathjs/pull/56) nighttrace(sonar-AaKYT-sc6lLNtZW8rvCO): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseInt\` over \`parseInt\`. | [vitatAkhil/mathjs#39](https://github.com/vitatAkhil/mathjs/pull/39) by [vitatAkhil](https://github.com/vitatAkhil) | 108 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=56) on [50cf6ce](https://github.com/SihyeonJeon/mathjs/commit/50cf6ce291d092e909dcf5a362dee79e30f1e982) | [b7a4cb9](https://github.com/SihyeonJeon/mathjs/commit/b7a4cb94712c92b7297a7e34a5ae88d3081283a6) |
| [#58](https://github.com/SihyeonJeon/mathjs/pull/58) fix(sonar): resolve javascript:S7773 in src/plain/number/probability.js | [Atharva2026/mathjs#22](https://github.com/Atharva2026/mathjs/pull/22) by [Atharva2026](https://github.com/Atharva2026) | 99 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=58) on [eec9546](https://github.com/SihyeonJeon/mathjs/commit/eec9546395fcc2a8a6e171cfc1bee979748a7295) | [5ad6cd8](https://github.com/SihyeonJeon/mathjs/commit/5ad6cd8a02324b402006de7c362ddea6b6fe5814) |
| [#59](https://github.com/SihyeonJeon/mathjs/pull/59) nighttrace(sonar-AaKYT-nd6lLNtZW8rvBP): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#40](https://github.com/vitatAkhil/mathjs/pull/40) by [vitatAkhil](https://github.com/vitatAkhil) | 121 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=59) on [b394751](https://github.com/SihyeonJeon/mathjs/commit/b3947519144c269327b3e265c19a129e8d9125fb) | [a91199b](https://github.com/SihyeonJeon/mathjs/commit/a91199b601a5048d0050b9d635ad6f5658a03f2e) |
| [#60](https://github.com/SihyeonJeon/mathjs/pull/60) nighttrace(sonar-AaKYT-216lLNtZW8rvJo): Fix SonarQube CODE\_SMELL (MAJOR): Simplify this regular expression to reduce its runtime, as it has… | [vitatAkhil/mathjs#41](https://github.com/vitatAkhil/mathjs/pull/41) by [vitatAkhil](https://github.com/vitatAkhil) | 85, none through the public entry | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=60) on [3c40ca5](https://github.com/SihyeonJeon/mathjs/commit/3c40ca5c4651e948685780f450de53696c97c7be) | [2b97778](https://github.com/SihyeonJeon/mathjs/commit/2b97778a43c0c48ec89c843b74b42be53717d4c4) |
| [#63](https://github.com/SihyeonJeon/mathjs/pull/63) fix(sonar): resolve javascript:S7773 in src/type/boolean.js | [Atharva2026/mathjs#23](https://github.com/Atharva2026/mathjs/pull/23) by [Atharva2026](https://github.com/Atharva2026) | 105 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=63) on [26756e0](https://github.com/SihyeonJeon/mathjs/commit/26756e06c632ab60cf95614524d953e1a63ab408) | [ce8e5bc](https://github.com/SihyeonJeon/mathjs/commit/ce8e5bcbfea9979fcda5a2067e92e73ac3d13ecf) |
| [#64](https://github.com/SihyeonJeon/mathjs/pull/64) fix(sonar): resolve javascript:S7773 in src/type/fraction/function/fraction.js | [Atharva2026/mathjs#24](https://github.com/Atharva2026/mathjs/pull/24) by [Atharva2026](https://github.com/Atharva2026) | 120 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=64) on [67f4b7a](https://github.com/SihyeonJeon/mathjs/commit/67f4b7ace688fdd56d03fafd96e2abb3d026dcf9) | [86c9e2b](https://github.com/SihyeonJeon/mathjs/commit/86c9e2bc41c5ed43f1a6e21f99e59ba256086a1d) |
| [#69](https://github.com/SihyeonJeon/mathjs/pull/69) fix(sonar): resolve javascript:S7773 in src/type/number.js | [Atharva2026/mathjs#26](https://github.com/Atharva2026/mathjs/pull/26) by [Atharva2026](https://github.com/Atharva2026) | 123, none on direct calls | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=69) on [8515967](https://github.com/SihyeonJeon/mathjs/commit/85159676dafb24e7a7310dbf5879f06af1fd6438) | [3e9c2ed](https://github.com/SihyeonJeon/mathjs/commit/3e9c2ed26851edc7f1cc3ebc7ab2886ea05425f0) |
| [#70](https://github.com/SihyeonJeon/mathjs/pull/70) fix(sonar): resolve javascript:S7773 in src/type/unit/physicalConstants.js | [Atharva2026/mathjs#27](https://github.com/Atharva2026/mathjs/pull/27) by [Atharva2026](https://github.com/Atharva2026) | 65 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=70) on [3376b41](https://github.com/SihyeonJeon/mathjs/commit/3376b4160f1db1adfc503c822f586591cc226a6b) | [f6e2e87](https://github.com/SihyeonJeon/mathjs/commit/f6e2e8745801685a345edc0becc9c67aeca7f868) |
| [#72](https://github.com/SihyeonJeon/mathjs/pull/72) nighttrace(sonar-AaKYT-pw6lLNtZW8rvBm): Fix SonarQube BUG (MAJOR): Do not pass function \`isBigNumber\` directly to \`.some(…)\`. | [vitatAkhil/mathjs#49](https://github.com/vitatAkhil/mathjs/pull/49) by [vitatAkhil](https://github.com/vitatAkhil) | 116 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=72) on [f9c9665](https://github.com/SihyeonJeon/mathjs/commit/f9c96659bbc6f231d28fbc086858bd3d9e7d1b0b) | [7c20152](https://github.com/SihyeonJeon/mathjs/commit/7c2015278698d2565b42a37692a47f063e5a0213) |
| [#74](https://github.com/SihyeonJeon/mathjs/pull/74) nighttrace(sonar-AaKYT-nn6lLNtZW8rvBS): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#52](https://github.com/vitatAkhil/mathjs/pull/52) by [vitatAkhil](https://github.com/vitatAkhil) | 58 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=74) on [4fb61fb](https://github.com/SihyeonJeon/mathjs/commit/4fb61fbf926d1e04e79b6a36e1f94deb2e6e2c64) | [d13b3c9](https://github.com/SihyeonJeon/mathjs/commit/d13b3c9988857a829db567535e86e1df0db8fc64) |
| [#75](https://github.com/SihyeonJeon/mathjs/pull/75) fix(sonar): resolve javascript:S7773 in src/type/unit/Unit.js | [Atharva2026/mathjs#28](https://github.com/Atharva2026/mathjs/pull/28) by [Atharva2026](https://github.com/Atharva2026) | 111 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=75) on [96de2c7](https://github.com/SihyeonJeon/mathjs/commit/96de2c722b9e7b9f088188ca324a5d9d60220a13) | [e01c4aa](https://github.com/SihyeonJeon/mathjs/commit/e01c4aa46ef311123644b83b218e4da9a618676e) |
| [#76](https://github.com/SihyeonJeon/mathjs/pull/76) fix(sonar): resolve javascript:S7773 in src/utils/bignumber/bitwise.js | [Atharva2026/mathjs#30](https://github.com/Atharva2026/mathjs/pull/30) by [Atharva2026](https://github.com/Atharva2026) | 128 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=76) on [f351490](https://github.com/SihyeonJeon/mathjs/commit/f35149011ae10d10b4043e80ecafb3865f9e7459) | [8f2c8ef](https://github.com/SihyeonJeon/mathjs/commit/8f2c8efc9f6ebdb313afcd1bdaecd9b30293823f) |
| [#85](https://github.com/SihyeonJeon/mathjs/pull/85) nighttrace(sonar-AaKYT-q\_6lLNtZW8rvB4): Fix SonarQube BUG (MAJOR): Correct one of the identical sub-expressions on both sides of operator "… | [vitatAkhil/mathjs#60](https://github.com/vitatAkhil/mathjs/pull/60) by [vitatAkhil](https://github.com/vitatAkhil) | 88 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=85) on [51c82af](https://github.com/SihyeonJeon/mathjs/commit/51c82afdfc8f2ef0dfa16f893b11b957d200a1f7) | [b54b0d6](https://github.com/SihyeonJeon/mathjs/commit/b54b0d6d95e6f9f27f24fa1a66f03b93d979efc0) |
| [#92](https://github.com/SihyeonJeon/mathjs/pull/92) nighttrace(sonar-AaKYT-pr6lLNtZW8rvBl): Fix SonarQube BUG (CRITICAL): This function expects 1 argument, but 2 were provided. | [vitatAkhil/mathjs#66](https://github.com/vitatAkhil/mathjs/pull/66) by [vitatAkhil](https://github.com/vitatAkhil) | 123 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=92) on [4f59937](https://github.com/SihyeonJeon/mathjs/commit/4f59937cbcbc4e0e8e0f34bde8241714f6cb153a) | [d25fd9c](https://github.com/SihyeonJeon/mathjs/commit/d25fd9c34ebd125c46bcbc7bea9bd9d7a2b871be) |

For 43 of them the target branch had moved. There the merged result was tested too, with the tests of the pull requests merged before.

## What went wrong tonight

### [#60](https://github.com/SihyeonJeon/mathjs/pull/60): the crew's tests were sent back twice

12:29:13 to 12:31:21, 2 min 9 s. This cost the most time.

At 12:29:13, after checking the test files: test/countersign/pr-60-direct.test.mjs: direct file must import a changed module.

At 12:29:50, after checking the test files: test/countersign/pr-60-direct.test.mjs: direct file must import a changed module.

The next tests were good enough for a verdict: kept.

### [#34](https://github.com/SihyeonJeon/mathjs/pull/34): waited 1 min for a service that did not answer

09:51:02 to 09:52:02, 1 min

Tirion cannot work: tirion: session sess\_a6e8256fc69774e0. The crew tried again once.

### [#55](https://github.com/SihyeonJeon/mathjs/pull/55): the crew's tests were sent back twice

11:48:22 to 11:49:41, 1 min 20 s

At 11:48:22, after checking the test files: test/countersign/pr-55-direct.test.mjs: direct file must import a changed module.

At 11:48:58, after checking the test files: test/countersign/pr-55-direct.test.mjs: direct file must import a changed module.

They were still not good enough after the last attempt, so the crew could not tell.

### [#60](https://github.com/SihyeonJeon/mathjs/pull/60): waited 1 min for a service that did not answer

12:27:53 to 12:28:53, 1 min

Tirion cannot work: tirion: session sess\_2e275dcd7f8a2325. The crew tried again once.

### [#69](https://github.com/SihyeonJeon/mathjs/pull/69): waited 1 min for a service that did not answer

13:05:49 to 13:06:49, 1 min

Tirion cannot work: tirion: session sess\_4aff54a194725102. The crew tried again once.

### [#76](https://github.com/SihyeonJeon/mathjs/pull/76): waited 1 min for a service that did not answer

13:47:37 to 13:48:37, 1 min

Tirion cannot work: tirion: session sess\_2786e68b621e4c33. The crew tried again once.

### [#83](https://github.com/SihyeonJeon/mathjs/pull/83): the crew's tests were sent back twice

14:15:46 to 14:17:22, 1 min 36 s

At 14:15:46, after checking the test files: test/countersign/pr-83-direct.test.mjs: direct file must import a changed module.

At 14:16:30, after checking the test files: test/countersign/pr-83-direct.test.mjs: direct file must import a changed module.

The next tests were good enough for a verdict: changed.

### [#84](https://github.com/SihyeonJeon/mathjs/pull/84): the crew's tests were sent back twice

14:21:23 to 14:22:37, 1 min 14 s

At 14:21:23, after checking the test files: test/countersign/pr-84-direct.test.mjs: direct file must import a changed module.

At 14:22:01, after checking the test files: test/countersign/pr-84-direct.test.mjs: direct file must import a changed module.

They were still not good enough after the last attempt, so the crew could not tell.

### [#88](https://github.com/SihyeonJeon/mathjs/pull/88): the crew's tests were sent back twice

14:36:05 to 14:37:30, 1 min 26 s

At 14:36:05, after checking the test files: test/countersign/pr-88-direct.test.mjs: direct file must import a changed module.

At 14:36:51, after checking the test files: test/countersign/pr-88-direct.test.mjs: direct file must import a changed module.

They were still not good enough after the last attempt, so the crew could not tell.

### [#91](https://github.com/SihyeonJeon/mathjs/pull/91): the crew's tests were sent back twice

14:40:48 to 14:42:27, 1 min 40 s

At 14:40:48, after checking the test files: test/countersign/pr-91-direct.test.mjs: direct file must import a changed module.

At 14:41:58, after checking the test files: test/countersign/pr-91-direct.test.mjs: direct file must import a changed module.

They were still not good enough after the last attempt, so the crew could not tell.

### [#92](https://github.com/SihyeonJeon/mathjs/pull/92): waited 1 min for a service that did not answer

14:46:56 to 14:47:56, 1 min

Tirion cannot work: tirion: session sess\_a7bf919918e607bc. The crew tried again once.

## Every pull request in the queue

| Pull request | Original | Result |
| --- | --- | --- |
| [#5](https://github.com/SihyeonJeon/mathjs/pull/5) fix(sonar): resolve javascript:S7773 in src/core/function/typed.js | [Atharva2026/mathjs#2](https://github.com/Atharva2026/mathjs/pull/2) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#6](https://github.com/SihyeonJeon/mathjs/pull/6) fix(sonar): resolve javascript:S7773 in src/expression/parse.js | [Atharva2026/mathjs#3](https://github.com/Atharva2026/mathjs/pull/3) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#7](https://github.com/SihyeonJeon/mathjs/pull/7) nighttrace(pkg-webpack): Update webpack from 5.105.0 to 5.114.1 | [vitatAkhil/mathjs#1](https://github.com/vitatAkhil/mathjs/pull/1) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#8](https://github.com/SihyeonJeon/mathjs/pull/8) nighttrace(sonar-AaKYT-mc6lLNtZW8rvBL): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#2](https://github.com/vitatAkhil/mathjs/pull/2) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#9](https://github.com/SihyeonJeon/mathjs/pull/9) nighttrace(pkg--babel-plugin-transform-object-assign): Update babel/plugin-transform-object-assign from 7.27.1 to 7.29.7 | [vitatAkhil/mathjs#3](https://github.com/vitatAkhil/mathjs/pull/3) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#10](https://github.com/SihyeonJeon/mathjs/pull/10) nighttrace(pkg--typescript-eslint-parser): Update typescript-eslint/parser from 8.73.0 to 8.76.0 | [vitatAkhil/mathjs#4](https://github.com/vitatAkhil/mathjs/pull/4) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#11](https://github.com/SihyeonJeon/mathjs/pull/11) fix(sonar): resolve javascript:S7773 in src/expression/transform/bitOr.transform.js | [Atharva2026/mathjs#5](https://github.com/Atharva2026/mathjs/pull/5) by [Atharva2026](https://github.com/Atharva2026) | changed, seen through the public entry |
| [#12](https://github.com/SihyeonJeon/mathjs/pull/12) fix(sonar): resolve javascript:S7773 in src/expression/transform/print.transform.js | [Atharva2026/mathjs#6](https://github.com/Atharva2026/mathjs/pull/6) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#13](https://github.com/SihyeonJeon/mathjs/pull/13) nighttrace(pkg-babel-loader): Update babel-loader from 10.0.0 to 10.1.1 | [vitatAkhil/mathjs#5](https://github.com/vitatAkhil/mathjs/pull/5) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#14](https://github.com/SihyeonJeon/mathjs/pull/14) nighttrace(sonar-AaKYT-sv6lLNtZW8rvCq): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.isNaN\` over \`isNaN\`. | [vitatAkhil/mathjs#6](https://github.com/vitatAkhil/mathjs/pull/6) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#15](https://github.com/SihyeonJeon/mathjs/pull/15) nighttrace(pkg-es-check): Update es-check from 9.9.0 to 9.9.2 | [vitatAkhil/mathjs#7](https://github.com/vitatAkhil/mathjs/pull/7) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#16](https://github.com/SihyeonJeon/mathjs/pull/16) nighttrace(pkg-eslint-config-prettier): Update eslint-config-prettier from 10.1.8 to 10.2.0 | [vitatAkhil/mathjs#8](https://github.com/vitatAkhil/mathjs/pull/8) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#17](https://github.com/SihyeonJeon/mathjs/pull/17) fix(sonar): resolve javascript:S7773 in src/function/algebra/rationalize.js | [Atharva2026/mathjs#7](https://github.com/Atharva2026/mathjs/pull/7) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#18](https://github.com/SihyeonJeon/mathjs/pull/18) fix(sonar): resolve javascript:S7773 in src/function/algebra/simplifyConstant.js | [Atharva2026/mathjs#8](https://github.com/Atharva2026/mathjs/pull/8) by [Atharva2026](https://github.com/Atharva2026) | changed, seen through the public entry |
| [#19](https://github.com/SihyeonJeon/mathjs/pull/19) nighttrace(pkg-expect-type): Update expect-type from 1.3.0 to 1.4.0 | [vitatAkhil/mathjs#9](https://github.com/vitatAkhil/mathjs/pull/9) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#20](https://github.com/SihyeonJeon/mathjs/pull/20) nighttrace(pkg-fraction-js): Update fraction.js from 5.2.1 to 5.3.4 | [vitatAkhil/mathjs#10](https://github.com/vitatAkhil/mathjs/pull/10) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#21](https://github.com/SihyeonJeon/mathjs/pull/21) nighttrace(pkg-gulp-babel): Update gulp-babel from 8.0.0 to 8.1.0 | [vitatAkhil/mathjs#11](https://github.com/vitatAkhil/mathjs/pull/11) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#22](https://github.com/SihyeonJeon/mathjs/pull/22) nighttrace(sonar-AaKYT-sq6lLNtZW8rvCn): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#12](https://github.com/vitatAkhil/mathjs/pull/12) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#23](https://github.com/SihyeonJeon/mathjs/pull/23) fix(sonar): resolve javascript:S7773 in src/function/arithmetic/invmod.js | [Atharva2026/mathjs#9](https://github.com/Atharva2026/mathjs/pull/9) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#24](https://github.com/SihyeonJeon/mathjs/pull/24) fix(sonar): resolve javascript:S3403 in src/function/arithmetic/mod.js | [Atharva2026/mathjs#10](https://github.com/Atharva2026/mathjs/pull/10) by [Atharva2026](https://github.com/Atharva2026) | changed, seen through the public entry |
| [#25](https://github.com/SihyeonJeon/mathjs/pull/25) nighttrace(pkg-karma-spec-reporter): Update karma-spec-reporter from 0.0.36 to 0.0.37 | [vitatAkhil/mathjs#13](https://github.com/vitatAkhil/mathjs/pull/13) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#26](https://github.com/SihyeonJeon/mathjs/pull/26) nighttrace(pkg-ndarray): Update ndarray from 1.0.19 to 1.1.1 | [vitatAkhil/mathjs#14](https://github.com/vitatAkhil/mathjs/pull/14) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#27](https://github.com/SihyeonJeon/mathjs/pull/27) nighttrace(pkg-prettier): Update prettier from 3.10.1 to 3.10.3 | [vitatAkhil/mathjs#15](https://github.com/vitatAkhil/mathjs/pull/15) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#28](https://github.com/SihyeonJeon/mathjs/pull/28) nighttrace(sonar-AaKYT-sV6lLNtZW8rvCJ): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.isNaN\` over \`isNaN\`. | [vitatAkhil/mathjs#16](https://github.com/vitatAkhil/mathjs/pull/16) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#29](https://github.com/SihyeonJeon/mathjs/pull/29) fix(sonar): resolve javascript:S7773 in src/function/arithmetic/norm.js | [Atharva2026/mathjs#11](https://github.com/Atharva2026/mathjs/pull/11) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#30](https://github.com/SihyeonJeon/mathjs/pull/30) fix(sonar): resolve javascript:S7773 in src/function/arithmetic/pow.js | [Atharva2026/mathjs#12](https://github.com/Atharva2026/mathjs/pull/12) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#31](https://github.com/SihyeonJeon/mathjs/pull/31) nighttrace(sonar-AaKYT-sk6lLNtZW8rvCd): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.isNaN\` over \`isNaN\`. | [vitatAkhil/mathjs#17](https://github.com/vitatAkhil/mathjs/pull/17) by [vitatAkhil](https://github.com/vitatAkhil) | changed, seen through the public entry |
| [#32](https://github.com/SihyeonJeon/mathjs/pull/32) nighttrace(sonar-AaKYT-0O6lLNtZW8rvIo): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#18](https://github.com/vitatAkhil/mathjs/pull/18) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#33](https://github.com/SihyeonJeon/mathjs/pull/33) nighttrace(sonar-AaKYT-sf6lLNtZW8rvCV): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#19](https://github.com/vitatAkhil/mathjs/pull/19) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#34](https://github.com/SihyeonJeon/mathjs/pull/34) nighttrace(sonar-AaKYT-qz6lLNtZW8rvBw): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.isNaN\` over \`isNaN\`. | [vitatAkhil/mathjs#20](https://github.com/vitatAkhil/mathjs/pull/20) by [vitatAkhil](https://github.com/vitatAkhil) | changed, seen through the public entry |
| [#35](https://github.com/SihyeonJeon/mathjs/pull/35) fix(sonar): resolve javascript:S7773 in src/function/arithmetic/sqrt.js | [Atharva2026/mathjs#13](https://github.com/Atharva2026/mathjs/pull/13) by [Atharva2026](https://github.com/Atharva2026) | changed, seen through the public entry |
| [#36](https://github.com/SihyeonJeon/mathjs/pull/36) fix(sonar): resolve javascript:S7773 in src/function/matrix/range.js | [Atharva2026/mathjs#14](https://github.com/Atharva2026/mathjs/pull/14) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#37](https://github.com/SihyeonJeon/mathjs/pull/37) nighttrace(sonar-AaKYT-q26lLNtZW8rvBy): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.isNaN\` over \`isNaN\`. | [vitatAkhil/mathjs#21](https://github.com/vitatAkhil/mathjs/pull/21) by [vitatAkhil](https://github.com/vitatAkhil) | changed, seen through the public entry |
| [#38](https://github.com/SihyeonJeon/mathjs/pull/38) nighttrace(sonar-AaKYT-rI6lLNtZW8rvB5): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseInt\` over \`parseInt\`. | [vitatAkhil/mathjs#25](https://github.com/vitatAkhil/mathjs/pull/25) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#39](https://github.com/SihyeonJeon/mathjs/pull/39) nighttrace(sonar-AaKYT-qH6lLNtZW8rvBq): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#26](https://github.com/vitatAkhil/mathjs/pull/26) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#40](https://github.com/SihyeonJeon/mathjs/pull/40) nighttrace(sonar-AaKYT-pR6lLNtZW8rvBf): Fix SonarQube CODE\_SMELL (MINOR): Do not use an object literal as default for parameter \`options\`. | [vitatAkhil/mathjs#27](https://github.com/vitatAkhil/mathjs/pull/27) by [vitatAkhil](https://github.com/vitatAkhil) | changed, seen through the public entry |
| [#41](https://github.com/SihyeonJeon/mathjs/pull/41) fix(sonar): resolve javascript:S7773 in src/function/probability/gamma.js | [Atharva2026/mathjs#15](https://github.com/Atharva2026/mathjs/pull/15) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#42](https://github.com/SihyeonJeon/mathjs/pull/42) fix(sonar): resolve javascript:S7773 in src/function/probability/lgamma.js | [Atharva2026/mathjs#16](https://github.com/Atharva2026/mathjs/pull/16) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#43](https://github.com/SihyeonJeon/mathjs/pull/43) nighttrace(sonar-AaKYT-rh6lLNtZW8rvCD): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseInt\` over \`parseInt\`. | [vitatAkhil/mathjs#28](https://github.com/vitatAkhil/mathjs/pull/28) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#44](https://github.com/SihyeonJeon/mathjs/pull/44) nighttrace(sonar-AaKYT-rY6lLNtZW8rvB8): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseFloat\` over \`parseFloat\`. | [vitatAkhil/mathjs#29](https://github.com/vitatAkhil/mathjs/pull/29) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#45](https://github.com/SihyeonJeon/mathjs/pull/45) nighttrace(sonar-AaKYT-nk6lLNtZW8rvBQ): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#31](https://github.com/vitatAkhil/mathjs/pull/31) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#46](https://github.com/SihyeonJeon/mathjs/pull/46) fix(sonar): resolve javascript:S7773 in src/function/special/erf.js | [Atharva2026/mathjs#17](https://github.com/Atharva2026/mathjs/pull/17) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#47](https://github.com/SihyeonJeon/mathjs/pull/47) fix(sonar): resolve javascript:S7773 in src/function/special/zeta.js | [Atharva2026/mathjs#18](https://github.com/Atharva2026/mathjs/pull/18) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#48](https://github.com/SihyeonJeon/mathjs/pull/48) nighttrace(sonar-AaKYT-rX6lLNtZW8rvB6): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseFloat\` over \`parseFloat\`. | [vitatAkhil/mathjs#32](https://github.com/vitatAkhil/mathjs/pull/32) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#49](https://github.com/SihyeonJeon/mathjs/pull/49) nighttrace(sonar-AaKYT-pU6lLNtZW8rvBg): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseFloat\` over \`parseFloat\`. | [vitatAkhil/mathjs#33](https://github.com/vitatAkhil/mathjs/pull/33) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#50](https://github.com/SihyeonJeon/mathjs/pull/50) nighttrace(sonar-AaKYT-sc6lLNtZW8rvCM): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#34](https://github.com/vitatAkhil/mathjs/pull/34) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#51](https://github.com/SihyeonJeon/mathjs/pull/51) fix(sonar): resolve javascript:S7773 in src/function/utils/hasNumericValue.js | [Atharva2026/mathjs#19](https://github.com/Atharva2026/mathjs/pull/19) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#52](https://github.com/SihyeonJeon/mathjs/pull/52) fix(sonar): resolve javascript:S7773 in src/json/replacer.js | [Atharva2026/mathjs#20](https://github.com/Atharva2026/mathjs/pull/20) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#53](https://github.com/SihyeonJeon/mathjs/pull/53) nighttrace(sonar-AaKYT-qG6lLNtZW8rvBo): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseInt\` over \`parseInt\`. | [vitatAkhil/mathjs#36](https://github.com/vitatAkhil/mathjs/pull/36) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#54](https://github.com/SihyeonJeon/mathjs/pull/54) nighttrace(sonar-AaKYT-sk6lLNtZW8rvCa): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseFloat\` over \`parseFloat\`. | [vitatAkhil/mathjs#37](https://github.com/vitatAkhil/mathjs/pull/37) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#55](https://github.com/SihyeonJeon/mathjs/pull/55) nighttrace(sonar-AaKYT-2v6lLNtZW8rvJk): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseInt\` over \`parseInt\`. | [vitatAkhil/mathjs#38](https://github.com/vitatAkhil/mathjs/pull/38) by [vitatAkhil](https://github.com/vitatAkhil) | cannot tell |
| [#56](https://github.com/SihyeonJeon/mathjs/pull/56) nighttrace(sonar-AaKYT-sc6lLNtZW8rvCO): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.parseInt\` over \`parseInt\`. | [vitatAkhil/mathjs#39](https://github.com/vitatAkhil/mathjs/pull/39) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#57](https://github.com/SihyeonJeon/mathjs/pull/57) fix(sonar): resolve javascript:S7773 in src/plain/number/arithmetic.js | [Atharva2026/mathjs#21](https://github.com/Atharva2026/mathjs/pull/21) by [Atharva2026](https://github.com/Atharva2026) | changed, seen through the public entry |
| [#58](https://github.com/SihyeonJeon/mathjs/pull/58) fix(sonar): resolve javascript:S7773 in src/plain/number/probability.js | [Atharva2026/mathjs#22](https://github.com/Atharva2026/mathjs/pull/22) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#59](https://github.com/SihyeonJeon/mathjs/pull/59) nighttrace(sonar-AaKYT-nd6lLNtZW8rvBP): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#40](https://github.com/vitatAkhil/mathjs/pull/40) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#60](https://github.com/SihyeonJeon/mathjs/pull/60) nighttrace(sonar-AaKYT-216lLNtZW8rvJo): Fix SonarQube CODE\_SMELL (MAJOR): Simplify this regular expression to reduce its runtime, as it has… | [vitatAkhil/mathjs#41](https://github.com/vitatAkhil/mathjs/pull/41) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#61](https://github.com/SihyeonJeon/mathjs/pull/61) nighttrace(sonar-AaKYT-zp6lLNtZW8rvIe): Fix SonarQube CODE\_SMELL (MAJOR): Simplify this regular expression to reduce its runtime, as it has… | [vitatAkhil/mathjs#42](https://github.com/vitatAkhil/mathjs/pull/42) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#62](https://github.com/SihyeonJeon/mathjs/pull/62) nighttrace(pkg-sinon): Update sinon from 21.0.1 to 22.1.0 | [vitatAkhil/mathjs#43](https://github.com/vitatAkhil/mathjs/pull/43) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#63](https://github.com/SihyeonJeon/mathjs/pull/63) fix(sonar): resolve javascript:S7773 in src/type/boolean.js | [Atharva2026/mathjs#23](https://github.com/Atharva2026/mathjs/pull/23) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#64](https://github.com/SihyeonJeon/mathjs/pull/64) fix(sonar): resolve javascript:S7773 in src/type/fraction/function/fraction.js | [Atharva2026/mathjs#24](https://github.com/Atharva2026/mathjs/pull/24) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#65](https://github.com/SihyeonJeon/mathjs/pull/65) nighttrace(sonar-AaKYT-oq6lLNtZW8rvBY): Fix SonarQube CODE\_SMELL (MAJOR): Simplify this regular expression to reduce its runtime, as it has… | [vitatAkhil/mathjs#44](https://github.com/vitatAkhil/mathjs/pull/44) by [vitatAkhil](https://github.com/vitatAkhil) | changed, seen through the public entry |
| [#66](https://github.com/SihyeonJeon/mathjs/pull/66) nighttrace(sonar-AaKYT-sk6lLNtZW8rvCZ): Fix SonarQube CODE\_SMELL (MAJOR): Simplify this regular expression to reduce its runtime, as it has… | [vitatAkhil/mathjs#45](https://github.com/vitatAkhil/mathjs/pull/45) by [vitatAkhil](https://github.com/vitatAkhil) | changed, seen through the public entry |
| [#67](https://github.com/SihyeonJeon/mathjs/pull/67) nighttrace(sonar-AaKYT-n86lLNtZW8rvBU): Fix SonarQube CODE\_SMELL (MAJOR): Use \`Math.trunc\` instead of \`\| 0\`. | [vitatAkhil/mathjs#46](https://github.com/vitatAkhil/mathjs/pull/46) by [vitatAkhil](https://github.com/vitatAkhil) | changed, seen through the public entry |
| [#68](https://github.com/SihyeonJeon/mathjs/pull/68) nighttrace(sonar-AaKYT-pC6lLNtZW8rvBd): Fix SonarQube CODE\_SMELL (MAJOR): Use \`Math.trunc\` instead of \`\| 0\`. | [vitatAkhil/mathjs#47](https://github.com/vitatAkhil/mathjs/pull/47) by [vitatAkhil](https://github.com/vitatAkhil) | changed, seen through the public entry |
| [#69](https://github.com/SihyeonJeon/mathjs/pull/69) fix(sonar): resolve javascript:S7773 in src/type/number.js | [Atharva2026/mathjs#26](https://github.com/Atharva2026/mathjs/pull/26) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#70](https://github.com/SihyeonJeon/mathjs/pull/70) fix(sonar): resolve javascript:S7773 in src/type/unit/physicalConstants.js | [Atharva2026/mathjs#27](https://github.com/Atharva2026/mathjs/pull/27) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#71](https://github.com/SihyeonJeon/mathjs/pull/71) nighttrace(sonar-AaKYT-nk6lLNtZW8rvBR): Fix SonarQube CODE\_SMELL (MAJOR): Use \`Math.trunc\` instead of \`\| 0\`. | [vitatAkhil/mathjs#48](https://github.com/vitatAkhil/mathjs/pull/48) by [vitatAkhil](https://github.com/vitatAkhil) | changed, seen through the public entry |
| [#72](https://github.com/SihyeonJeon/mathjs/pull/72) nighttrace(sonar-AaKYT-pw6lLNtZW8rvBm): Fix SonarQube BUG (MAJOR): Do not pass function \`isBigNumber\` directly to \`.some(…)\`. | [vitatAkhil/mathjs#49](https://github.com/vitatAkhil/mathjs/pull/49) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#73](https://github.com/SihyeonJeon/mathjs/pull/73) nighttrace(sonar-AaKYT-1p6lLNtZW8rvJF): Fix SonarQube BUG (MAJOR): This number literal will lose precision at runtime. | [vitatAkhil/mathjs#50](https://github.com/vitatAkhil/mathjs/pull/50) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#74](https://github.com/SihyeonJeon/mathjs/pull/74) nighttrace(sonar-AaKYT-nn6lLNtZW8rvBS): Fix SonarQube CODE\_SMELL (MINOR): Prefer \`Number.NaN\` over \`NaN\`. | [vitatAkhil/mathjs#52](https://github.com/vitatAkhil/mathjs/pull/52) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#75](https://github.com/SihyeonJeon/mathjs/pull/75) fix(sonar): resolve javascript:S7773 in src/type/unit/Unit.js | [Atharva2026/mathjs#28](https://github.com/Atharva2026/mathjs/pull/28) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#76](https://github.com/SihyeonJeon/mathjs/pull/76) fix(sonar): resolve javascript:S7773 in src/utils/bignumber/bitwise.js | [Atharva2026/mathjs#30](https://github.com/Atharva2026/mathjs/pull/30) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#77](https://github.com/SihyeonJeon/mathjs/pull/77) nighttrace(pkg-glob): Update glob from 14.0.6 to 14.0.9 | [vitatAkhil/mathjs#53](https://github.com/vitatAkhil/mathjs/pull/53) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#78](https://github.com/SihyeonJeon/mathjs/pull/78) nighttrace(pkg--babel-plugin-transform-runtime): Update babel/plugin-transform-runtime from 7.29.0 to 7.29.20 | [vitatAkhil/mathjs#55](https://github.com/vitatAkhil/mathjs/pull/55) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#79](https://github.com/SihyeonJeon/mathjs/pull/79) nighttrace(pkg--babel-register): Update babel/register from 7.28.6 to 7.29.17 | [vitatAkhil/mathjs#56](https://github.com/vitatAkhil/mathjs/pull/56) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#80](https://github.com/SihyeonJeon/mathjs/pull/80) nighttrace(sonar-AaKYT-sg6lLNtZW8rvCW): Fix SonarQube CODE\_SMELL (MAJOR): Simplify this regular expression to reduce its runtime, as it has… | [vitatAkhil/mathjs#57](https://github.com/vitatAkhil/mathjs/pull/57) by [vitatAkhil](https://github.com/vitatAkhil) | changed, seen through the public entry |
| [#81](https://github.com/SihyeonJeon/mathjs/pull/81) fix(sonar): resolve javascript:S7773 in src/utils/number.js | [Atharva2026/mathjs#31](https://github.com/Atharva2026/mathjs/pull/31) by [Atharva2026](https://github.com/Atharva2026) | changed, seen through the public entry |
| [#82](https://github.com/SihyeonJeon/mathjs/pull/82) fix(sonar): resolve typescript:S7773 in test/typescript-tests/testTypes.ts | [Atharva2026/mathjs#32](https://github.com/Atharva2026/mathjs/pull/32) by [Atharva2026](https://github.com/Atharva2026) | out of scope: no included source changes (non-source or excluded files only) |
| [#83](https://github.com/SihyeonJeon/mathjs/pull/83) nighttrace(sonar-AaKYT-2Z6lLNtZW8rvJS): Fix SonarQube CODE\_SMELL (MAJOR): Simplify this regular expression to reduce its runtime, as it has… | [vitatAkhil/mathjs#58](https://github.com/vitatAkhil/mathjs/pull/58) by [vitatAkhil](https://github.com/vitatAkhil) | changed, on direct calls only |
| [#84](https://github.com/SihyeonJeon/mathjs/pull/84) nighttrace(sonar-AaKYT-2v6lLNtZW8rvJa): Fix SonarQube CODE\_SMELL (MAJOR): Simplify this regular expression to reduce its runtime, as it has… | [vitatAkhil/mathjs#59](https://github.com/vitatAkhil/mathjs/pull/59) by [vitatAkhil](https://github.com/vitatAkhil) | cannot tell |
| [#85](https://github.com/SihyeonJeon/mathjs/pull/85) nighttrace(sonar-AaKYT-q\_6lLNtZW8rvB4): Fix SonarQube BUG (MAJOR): Correct one of the identical sub-expressions on both sides of operator "… | [vitatAkhil/mathjs#60](https://github.com/vitatAkhil/mathjs/pull/60) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#86](https://github.com/SihyeonJeon/mathjs/pull/86) nighttrace(sonar-AaKYT-zi6lLNtZW8rvIZ): Fix SonarQube BUG (MAJOR): Add "lang" and/or "xml:lang" attributes to the "&lt;html&gt;" or "&lt;body&gt;" elem… | [vitatAkhil/mathjs#61](https://github.com/vitatAkhil/mathjs/pull/61) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#87](https://github.com/SihyeonJeon/mathjs/pull/87) fix(sonar): resolve javascript:S7773 in tools/approx.js | [Atharva2026/mathjs#33](https://github.com/Atharva2026/mathjs/pull/33) by [Atharva2026](https://github.com/Atharva2026) | changed, on direct calls only |
| [#88](https://github.com/SihyeonJeon/mathjs/pull/88) fix(sonar): resolve javascript:S7773 in tools/matrixmarket.js | [Atharva2026/mathjs#34](https://github.com/Atharva2026/mathjs/pull/34) by [Atharva2026](https://github.com/Atharva2026) | cannot tell |
| [#89](https://github.com/SihyeonJeon/mathjs/pull/89) nighttrace(sonar-AaKYT-1l6lLNtZW8rvJE): Fix SonarQube VULNERABILITY (MINOR): This framework implicitly discloses version information by def… | [vitatAkhil/mathjs#62](https://github.com/vitatAkhil/mathjs/pull/62) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#90](https://github.com/SihyeonJeon/mathjs/pull/90) nighttrace(pkg-eslint-plugin-n): Update eslint-plugin-n from 16.6.2 to 17.24.0 | [vitatAkhil/mathjs#63](https://github.com/vitatAkhil/mathjs/pull/63) by [vitatAkhil](https://github.com/vitatAkhil) | out of scope: no included source changes (non-source or excluded files only) |
| [#91](https://github.com/SihyeonJeon/mathjs/pull/91) nighttrace(sonar-AaKYT-2d6lLNtZW8rvJZ): Fix SonarQube BUG (CRITICAL): Provide a compare function that depends on "String.localeCompare", to… | [vitatAkhil/mathjs#65](https://github.com/vitatAkhil/mathjs/pull/65) by [vitatAkhil](https://github.com/vitatAkhil) | cannot tell |
| [#92](https://github.com/SihyeonJeon/mathjs/pull/92) nighttrace(sonar-AaKYT-pr6lLNtZW8rvBl): Fix SonarQube BUG (CRITICAL): This function expects 1 argument, but 2 were provided. | [vitatAkhil/mathjs#66](https://github.com/vitatAkhil/mathjs/pull/66) by [vitatAkhil](https://github.com/vitatAkhil) | kept, merged |
| [#93](https://github.com/SihyeonJeon/mathjs/pull/93) nighttrace(sonar-AaKYT-os6lLNtZW8rvBZ): Fix SonarQube BUG (CRITICAL): This function expects 1 argument, but 2 were provided. | [vitatAkhil/mathjs#67](https://github.com/vitatAkhil/mathjs/pull/67) by [vitatAkhil](https://github.com/vitatAkhil) | not finished: last seen crew, 14:51:46 |
| [#94](https://github.com/SihyeonJeon/mathjs/pull/94) nighttrace(pkg--babel-runtime): Update babel/runtime from 7.28.6 to 8.1.8 | [vitatAkhil/mathjs#68](https://github.com/vitatAkhil/mathjs/pull/68) by [vitatAkhil](https://github.com/vitatAkhil) | not finished: last seen crew, 14:51:46 |
| [#95](https://github.com/SihyeonJeon/mathjs/pull/95) nighttrace(sonar-AaKYT-sd6lLNtZW8rvCU): Fix SonarQube BUG (CRITICAL): Provide a compare function that depends on "String.localeCompare", to… | [vitatAkhil/mathjs#69](https://github.com/vitatAkhil/mathjs/pull/69) by [vitatAkhil](https://github.com/vitatAkhil) | not finished: last seen crew, 14:51:46 |
| [#96](https://github.com/SihyeonJeon/mathjs/pull/96) nighttrace(sonar-AaKYT-2x6lLNtZW8rvJm): Fix SonarQube BUG (CRITICAL): Provide a compare function that depends on "String.localeCompare", to… | [vitatAkhil/mathjs#70](https://github.com/vitatAkhil/mathjs/pull/70) by [vitatAkhil](https://github.com/vitatAkhil) | not finished: last seen crew, 14:51:46 |
| [#97](https://github.com/SihyeonJeon/mathjs/pull/97) nighttrace(sonar-AaKYT-zh6lLNtZW8rvIY): Fix SonarQube CODE\_SMELL (BLOCKER): Add some tests to this file or delete it. | [vitatAkhil/mathjs#71](https://github.com/vitatAkhil/mathjs/pull/71) by [vitatAkhil](https://github.com/vitatAkhil) | not finished: last seen crew, 14:51:46 |
| [#98](https://github.com/SihyeonJeon/mathjs/pull/98) nighttrace(sonar-AaKYT-0V6lLNtZW8rvIz): Fix SonarQube VULNERABILITY (CRITICAL): Verify the origin of the received message. | [vitatAkhil/mathjs#72](https://github.com/vitatAkhil/mathjs/pull/72) by [vitatAkhil](https://github.com/vitatAkhil) | not finished: last seen crew, 14:51:46 |

## What it cost

| What | How much |
| --- | --- |
| Time | 6 h 33 min |
| Time per finished pull request | median 5 min 2 s, longest 16 min 38 s ([#76](https://github.com/SihyeonJeon/mathjs/pull/76)) |
| Tirion calls | 147 |
| Tokens in | 26,095,187 |
| Tokens cached | 21,458,791 |
| Tokens out | 923,957 |
| Model | `claude-opus-5-6` |
| Peak memory | 4,801 MB, the largest command with its children |
