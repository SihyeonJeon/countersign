# changed

Original: [vitatAkhil/mathjs pull request 27](https://github.com/vitatAkhil/mathjs/pull/27) · account: vitatAkhil · commit: cd07c26e04fed34b9718e2cc7f84432e0e4f418e

## What differs: 11 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 7 | `` derive(`Node,SymbolNode`, false) ``<br>`` signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), false).toString() `` | `'2 * 1 * x ^ (2 - 1)'` | `'simplify(2 * 1 * x ^ (2 - 1))'`<br>`'2 * x'` | 6 |
| 4 | `` derive(`Node,SymbolNode`, null) ``<br>`` signature(`Node,SymbolNode`)(parse(`x^2`), parse(`x`), null).toString() `` | `throws TypeError: Cannot read properties of null (reading 'simplify')` | `'simplify(2 * 1 * x ^ (2 - 1))'`<br>`'2 * x'` | 3 |

## What the change claims

The change claims to fix a minor SonarQube code smell, "Do not use an object literal as default for parameter `options`", and says it is carried over from commit cd07c26e04fed34b9718e2cc7f84432e0e4f418e, pull request 27 of vitatAkhil/mathjs. It names the function `plainDerivative`, inside `createDerivative`, where the `{ simplify: true }` default for `options` is now assigned in the function body instead of the parameter list.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | `` signature(`Node,SymbolNode`)(parse(`x^2`), parse(`x`), null).toString() `` | throws TypeError: Cannot read properties of null (reading 'simplify') | '2 * x' |
| public | `` signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), null).toString() `` | throws TypeError: Cannot read properties of null (reading 'simplify') | '2 * x' |
| public | `` signature(`Node,string,Object`)(parse(`x^2`), `x`, null).toString() `` | throws TypeError: Cannot read properties of null (reading 'simplify') | '2 * x' |
| public | `` signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), false).toString() `` | '2 * 1 * x ^ (2 - 1)' | '2 * x' |
| public | `` signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), 0).toString() `` | '2 * 1 * x ^ (2 - 1)' | '2 * x' |
| public | `` signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), NaN).toString() `` | '2 * 1 * x ^ (2 - 1)' | '2 * x' |
| public | `` signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), 0n).toString() `` | '2 * 1 * x ^ (2 - 1)' | '2 * x' |
| public | ``` signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), ``).toString() ``` | '2 * 1 * x ^ (2 - 1)' | '2 * x' |
| public | `` signature(`Node,string,Object`)(parse(`x^2`), `x`, false).toString() `` | '2 * 1 * x ^ (2 - 1)' | '2 * x' |
| direct | `` derive(`Node,SymbolNode`, null) `` | throws TypeError: Cannot read properties of null (reading 'simplify') | 'simplify(2 * 1 * x ^ (2 - 1))' |
| direct | `` derive(`Node,SymbolNode`, false) `` | '2 * 1 * x ^ (2 - 1)' | 'simplify(2 * 1 * x ^ (2 - 1))' |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-40'
```

## Executed evidence

public: 69 tests; direct: 8 tests. Base: 2 runs, passed. Head: 77 tests, differed.
Changed lines: 1 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/algebra/derivative.js:80 | { simplify: true } → undefined, false | noticed |
| head src/function/algebra/derivative.js:80 | — | changed code has no supported expression or removable statement |

Test names, executed lines and commands: verdict.json.
