# kept

Original: [Atharva2026/mathjs pull request 26](https://github.com/Atharva2026/mathjs/pull/26) · account: Atharva2026 · commit: 919277af4a0670763b3830b13a3e17bbae9142be

## What the change claims

The change claims to resolve the Sonar issue `javascript:S7773` in `src/type/number.js` by replacing the global `parseInt`, `isNaN`, `NaN` and `parseFloat` with `Number.parseInt`, `Number.isNaN`, `Number.NaN` and `Number.parseFloat`. It names the functions `makeNumberFromNonDecimalParts` and `createNumber`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-69'
```

## Executed evidence

public: 123 tests; direct: 0 tests. Base: 2 runs, passed. Head: 123 tests, passed.
Changed lines: 6 on base, 6 on head. Every required line reached on each completed passing side.
Omitted levels: direct. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/type/number.js:30 | parseInt(parts.integerPart, parts.radix) → undefined, (parts.integerPart) | noticed |
| base src/type/number.js:33 | parseInt(parts.fractionalPart[i], parts.radix) → undefined, (parts.fractionalPart[i]) | noticed |
| base src/type/number.js:37 | isNaN(result) → true | left out: only throws |
| base src/type/number.js:37 | isNaN(result) → false | noticed |
| base src/type/number.js:79 | NaN → undefined | noticed |
| base src/type/number.js:93 | isNaN(num) → true | noticed |
| base src/type/number.js:93 | isNaN(num) → false | noticed |
| base src/type/number.js:146 | parseFloat(json.value) → undefined | noticed |
| head src/type/number.js:30 | Number.parseInt(parts.integerPart, parts.radix) → undefined, (parts.integerPart) | noticed |
| head src/type/number.js:33 | Number.parseInt(parts.fractionalPart[i], parts.radix) → undefined, (parts.fractionalPart[i]) | noticed |
| head src/type/number.js:37 | Number.isNaN(result) → true | left out: only throws |
| head src/type/number.js:37 | Number.isNaN(result) → false | noticed |
| head src/type/number.js:79 | Number.NaN → undefined | noticed |
| head src/type/number.js:93 | Number.isNaN(num) → true | noticed |
| head src/type/number.js:93 | Number.isNaN(num) → false | noticed |
| head src/type/number.js:146 | Number.parseFloat(json.value) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
