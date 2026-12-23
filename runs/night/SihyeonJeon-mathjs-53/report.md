# kept

Original: [vitatAkhil/mathjs pull request 36](https://github.com/vitatAkhil/mathjs/pull/36) · account: vitatAkhil · commit: 9cd41def2cda7401b434fb861a83b02bb24f6fe3

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.parseInt` over `parseInt`", by replacing `parseInt` with `Number.parseInt` in two `ysq` computations in `src/function/special/erf.js`, and says it is carried over from commit 9cd41def2cda7401b434fb861a83b02bb24f6fe3, pull request 36 of vitatAkhil/mathjs. The functions it names are `parseInt`, `Number.parseInt` and `createErf`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-53'
```

## Executed evidence

public: 97 tests; direct: 22 tests. Base: 2 runs, passed. Head: 119 tests, passed.
Changed lines: 2 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/special/erf.js:99 | parseInt(y * 16) → undefined | noticed |
| base src/function/special/erf.js:125 | parseInt(y * 16) → undefined | noticed |
| head src/function/special/erf.js:99 | Number.parseInt(y * 16) → undefined | noticed |
| head src/function/special/erf.js:125 | Number.parseInt(y * 16) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
