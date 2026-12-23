# kept

Original: [Atharva2026/mathjs pull request 7](https://github.com/Atharva2026/mathjs/pull/7) · account: Atharva2026 · commit: 96cc280c2d3314dc02aa6fa702b04e0ab4d4696c

## What the change claims

The change claims to resolve the Sonar issue `javascript:S7773` in `src/function/algebra/rationalize.js`. It names the functions `parseFloat` and `Number.parseFloat`, replacing the former with the latter, and `createRationalize` and `isInteger` also appear by name.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-17'
```

## Executed evidence

public: 112 tests; direct: 35 tests. Base: 2 runs, passed. Head: 147 tests, passed.
Changed lines: 3 on base, 3 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/algebra/rationalize.js:249 | node.args[1].type !== 'ConstantNode' \|\| !isInteger(parseFloat(node.args[1].value)) → true | noticed |
| base src/function/algebra/rationalize.js:249 | node.args[1].type !== 'ConstantNode' \|\| !isInteger(parseFloat(node.args[1].value)) → false | noticed |
| base src/function/algebra/rationalize.js:399 | parseFloat(node.args[1].value) → undefined | noticed |
| base src/function/algebra/rationalize.js:592 | parseFloat(node.value) → undefined | noticed |
| head src/function/algebra/rationalize.js:249 | node.args[1].type !== 'ConstantNode' \|\| !isInteger(Number.parseFloat(node.args[1].value)) → true | noticed |
| head src/function/algebra/rationalize.js:249 | node.args[1].type !== 'ConstantNode' \|\| !isInteger(Number.parseFloat(node.args[1].value)) → false | noticed |
| head src/function/algebra/rationalize.js:399 | Number.parseFloat(node.args[1].value) → undefined | noticed |
| head src/function/algebra/rationalize.js:592 | Number.parseFloat(node.value) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
