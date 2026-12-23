# kept

Original: [Atharva2026/mathjs pull request 22](https://github.com/Atharva2026/mathjs/pull/22) · account: Atharva2026 · commit: 20d28b7c17acab2264d73fe5b410b6b7b5ab8942

## What the change claims

The change claims to resolve the Sonar rule `javascript:S7773` in `src/plain/number/probability.js` by using `Number.NaN` in place of the global `NaN`. The functions it names are `gammaNumber` and `lgammaNumber`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-58'
```

## Executed evidence

public: 73 tests; direct: 26 tests. Base: 2 runs, passed. Head: 99 tests, passed.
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
