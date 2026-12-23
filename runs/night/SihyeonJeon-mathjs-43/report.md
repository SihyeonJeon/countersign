# kept

Original: [vitatAkhil/mathjs pull request 28](https://github.com/vitatAkhil/mathjs/pull/28) · account: vitatAkhil · commit: be139e921ef11be926cf118c33a6d7a298144f9f

## What the change claims

The change claims to fix a MINOR SonarQube code smell, "Prefer `Number.parseInt` over `parseInt`", by using `Number.parseInt` in place of `parseInt` in `makeNumberFromNonDecimalParts` in `src/type/number.js`. It says it is carried over from commit be139e921ef11be926cf118c33a6d7a298144f9f, pull request 28 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-43'
```

## Executed evidence

public: 103 tests; direct: 14 tests. Base: 2 runs, passed. Head: 117 tests, passed.
Changed lines: 2 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/type/number.js:30 | parseInt(parts.integerPart, parts.radix) → undefined | noticed |
| base src/type/number.js:33 | parseInt(parts.fractionalPart[i], parts.radix) → undefined | noticed |
| head src/type/number.js:30 | Number.parseInt(parts.integerPart, parts.radix) → undefined | noticed |
| head src/type/number.js:33 | Number.parseInt(parts.fractionalPart[i], parts.radix) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
