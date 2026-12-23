# kept

Original: [vitatAkhil/mathjs pull request 39](https://github.com/vitatAkhil/mathjs/pull/39) · account: vitatAkhil · commit: cf67424f06c492aac963c377983019feb1cd8590

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.parseInt` over `parseInt`", by replacing `parseInt` with `Number.parseInt` in the function `decCoefficientToBinaryString` in `src/utils/bignumber/bitwise.js`. The message says it is carried over from commit cf67424f06c492aac963c377983019feb1cd8590, pull request 39 of vitatAkhil/mathjs.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-56'
```

## Executed evidence

public: 81 tests; direct: 27 tests. Base: 2 runs, passed. Head: 108 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/utils/bignumber/bitwise.js:257 | parseInt(str.charAt(i++)) → undefined, (str.charAt(i++)) | noticed |
| head src/utils/bignumber/bitwise.js:257 | Number.parseInt(str.charAt(i++)) → undefined, (str.charAt(i++)) | noticed |

Test names, executed lines and commands: verdict.json.
