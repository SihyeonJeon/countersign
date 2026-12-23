# kept

Original: [Atharva2026/mathjs pull request 6](https://github.com/Atharva2026/mathjs/pull/6) · account: Atharva2026 · commit: ba0c49d301c919a232a6e1a284eedeca5be1e9f2

## What the change claims

The change claims to fix (resolve) the Sonar issue `javascript:S7773` in `src/expression/transform/print.transform.js`. The functions it names are `createPrintTransform`, `factory`, `isNaN`, `parseInt`, `Number.isNaN`, `Number` and `Number.parseInt`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-12'
```

## Executed evidence

public: 93 tests; direct: 5 tests. Base: 2 runs, passed. Head: 98 tests, passed.
Changed lines: 2 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/expression/transform/print.transform.js:19 | !isNaN(part) && part.length > 0 → true | noticed |
| base src/expression/transform/print.transform.js:19 | !isNaN(part) && part.length > 0 → false | noticed |
| base src/expression/transform/print.transform.js:20 | parseInt(part) → undefined | noticed |
| head src/expression/transform/print.transform.js:19 | !Number.isNaN(Number(part)) && part.length > 0 → true | noticed |
| head src/expression/transform/print.transform.js:19 | !Number.isNaN(Number(part)) && part.length > 0 → false | noticed |
| head src/expression/transform/print.transform.js:20 | Number.parseInt(part) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
