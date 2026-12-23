# changed

Original: [vitatAkhil/mathjs pull request 44](https://github.com/vitatAkhil/mathjs/pull/44) · account: vitatAkhil · commit: c8ef6ce1025ac4c7bccd0672ebb4e624a72d03b6

## What differs: 18 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 18 | `` math.map([1], [2], Function(`...args`, `return args`)) ``<br>`math.map([1], [2], (...[a, b, i = Number(5)]) => [a, b, i])` | `[ [ 1, 2 ] ]`<br>`[ [ 1, 2, [ 0 ] ] ]` | `[ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ]`<br>`[ [ 1, 2, 5 ] ]` | 18 |

## What the change claims

The change claims to fix a major SonarQube code smell by simplifying a regular expression that has super-linear runtime due to backtracking, replacing it with what its comment calls "a more efficient regex that avoids backtracking issues". The only function it names is `createMap`, in `src/function/matrix/map.js`, where the regex is used to get `paramsStr` from `callbackStr`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | math.map([1], [2], (...[a, b, i = Number(5)]) => [a, b, i]) | [ [ 1, 2, [ 0 ] ] ] | [ [ 1, 2, 5 ] ] |
| public | math.map([1], [2], (...[a, b, i = (5)]) => [a, b, i]) | [ [ 1, 2, [ 0 ] ] ] | [ [ 1, 2, 5 ] ] |
| public | math.map([1], [2], (a = [...[5]], b = Number(5), i = 9) => [a, b, i]) | [ [ 1, 2, [ 0 ] ] ] | [ [ 1, 2, 9 ] ] |
| public | math.map([1], [2], (a, b = [...Array(2)], i = 9) => [a, b, i]) | [ [ 1, 2, [ 0 ] ] ] | [ [ 1, 2, 9 ] ] |
| public | math.map([1], [2], ({ ...a }, b = Number(5), i = 9) => [a, b, i]) | [ [ {}, 2, [ 0 ] ] ] | [ [ {}, 2, 9 ] ] |
| public | `` math.map([1], [2], (a, b, i = `...()`) => i) `` | [ [ 0 ] ] | [ '...()' ] |
| public | math.map([1], [2], (...args /* all (five) */) => args) | [ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ] | [ [ 1, 2 ] ] |
| public | math.map([1], [2], ( ⏎ ...args ⏎ ) => args) | [ [ 1, 2 ] ] | [ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ] |
| public | math.map([1], [2], (a, ⏎ ...rest) => rest) | [ [ 2 ] ] | [ [ 2, [ 0 ], [ 1 ], [ 2 ] ] ] |
| public | math.map([1], [2], ( ⏎ a, ⏎ b, ⏎ i, ⏎ ...rest ⏎ ) => [i, rest]) | [ [ [ 0 ], [] ] ] | [ [ [ 0 ], [ [Array], [Array] ] ] ] |
| public | math.map([1], [2], ( ⏎ ...args ⏎ ) => Array.from(args)) | [ [ 1, 2 ] ] | [ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ] |
| public | math.map([1], [2], ( ⏎ a, ⏎ b, ⏎ i = 9 ⏎ ) => Array.of(...[a, b, i])) | [ [ 1, 2, [ 0 ] ] ] | [ [ 1, 2, 9 ] ] |
| public | `` math.map([1], [2], Function(`...args`, `return args`)) `` | [ [ 1, 2 ] ] | [ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ] |
| public | `` math.map([1], [2], Function(`return (\r...args) => args`)()) `` | [ [ 1, 2 ] ] | [ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ] |
| public | `` math.map([1], [2], Function(`return (\u2028...args) => args`)()) `` | [ [ 1, 2 ] ] | [ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ] |
| public | math.map(math.matrix([1]), [2], (a, b, i = [...Array(2)]) => i).toArray() | [ [ 0 ] ] | [ [ undefined, undefined ] ] |
| public | math.map(math.sparse([[1]]), math.sparse([[2]]), (a, b = [...Array(2)]) => a + b).toJSON().values | [ 3 ] | [] |
| public | `` math.evaluate(`map([1], [2], f)`, { f: (...[a, b, i = Number(5)]) => i }).toArray() `` | [ [ 0 ] ] | [ 5 ] |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-65'
```

## Executed evidence

public: 92 tests; direct: 0 tests. Base: 2 runs, passed. Head: 92 tests, differed.
Changed lines: 1 on base, 2 on head. Every required line reached on each completed passing side.
Omitted levels: direct. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/matrix/map.js:223 | callbackStr.match(/\(.*?\)/) → undefined | noticed |

Test names, executed lines and commands: verdict.json.
