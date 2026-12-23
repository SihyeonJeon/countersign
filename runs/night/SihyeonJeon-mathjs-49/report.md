# kept

Original: [vitatAkhil/mathjs pull request 33](https://github.com/vitatAkhil/mathjs/pull/33) · account: vitatAkhil · commit: 29633724619cc5a5ac4780564f27688dfc500001

## What the change claims

The change claims to fix a minor SonarQube code smell, "Prefer `Number.parseFloat` over `parseFloat`", in `src/function/algebra/rationalize.js`, carried over from commit 29633724619cc5a5ac4780564f27688dfc500001, pull request 33 of vitatAkhil/mathjs. The functions it names are `parseFloat` and `Number.parseFloat`, along with `createRationalize`, `factory` and `isInteger` in the diff.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-49'
```

## Executed evidence

public: 77 tests; direct: 55 tests. Base: 2 runs, passed. Head: 132 tests, passed.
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
