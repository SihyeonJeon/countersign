# kept

Original: [vitatAkhil/mathjs pull request 60](https://github.com/vitatAkhil/mathjs/pull/60) · account: vitatAkhil · commit: e713d48c0c38d12c109a32f9d3e355d05acda043

## What the change claims

The change claims to fix a SonarQube MAJOR bug by correcting one of the identical sub-expressions on both sides of the `&&` operator, carried over from commit e713d48c0c38d12c109a32f9d3e355d05acda043, pull request 60 of vitatAkhil/mathjs. The functions it names are `createFunctionNode` (in `src/expression/node/FunctionNode.js`) and `isNode`, whose argument changes from `property[match[2]] && property[match[2]]` to `property[match[2]]`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-85'
```

## Executed evidence

public: 83 tests; direct: 5 tests. Base: 2 runs, passed. Head: 88 tests, passed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/expression/node/FunctionNode.js:75 | isNode(property[match[2]] && property[match[2]]) → true | noticed |
| base src/expression/node/FunctionNode.js:75 | isNode(property[match[2]] && property[match[2]]) → false | noticed |
| head src/expression/node/FunctionNode.js:75 | isNode(property[match[2]]) → true | noticed |
| head src/expression/node/FunctionNode.js:75 | isNode(property[match[2]]) → false | noticed |

Test names, executed lines and commands: verdict.json.
