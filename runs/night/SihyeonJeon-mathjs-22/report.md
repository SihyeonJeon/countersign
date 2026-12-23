# kept

Original: [vitatAkhil/mathjs pull request 12](https://github.com/vitatAkhil/mathjs/pull/12) · account: vitatAkhil · commit: 64ad00ebbb5b2d605798c96b9888920d786a4c44

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.NaN` over `NaN`", and says it is carried over from commit 64ad00ebbb5b2d605798c96b9888920d786a4c44, pull request 12 of vitatAkhil/mathjs. The functions it names are `gammaNumber` and `lgammaNumber`, in `src/plain/number/probability.js`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-22'
```

## Executed evidence

public: 79 tests; direct: 29 tests. Base: 2 runs, passed. Head: 108 tests, passed.
Changed lines: 2 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/plain/number/probability.js:11 | NaN → undefined | noticed |
| base src/plain/number/probability.js:92 | NaN → undefined | noticed |
| head src/plain/number/probability.js:11 | Number.NaN → undefined | noticed |
| head src/plain/number/probability.js:92 | Number.NaN → undefined | noticed |

Test names, executed lines and commands: verdict.json.
