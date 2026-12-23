# changed

Original: [vitatAkhil/mathjs pull request 57](https://github.com/vitatAkhil/mathjs/pull/57) · account: vitatAkhil · commit: 2c8911cea0df162b30b55fc6c524e1d15ca5230a

## What differs: 39 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 30 | `` math.map([7, 8], Function(`a`, `...rest`, `return rest.length`)) ``<br>`` math.map([7, 8], Function(`a, index = 5`, `return [Math.max(...[a]), index]`)) `` | `[ 0, 0 ]`<br>`[ [ 7, [ 0 ] ], [ 8, [ 1 ] ] ]` | `[ 2, 2 ]`<br>`[ [ 7, 5 ], [ 8, 5 ] ]` | 30 |
| 1 | `math.map([7, 8], (\na,\n...[index]\n) => index[0])` | `throws TypeError: Cannot read properties of undefined (reading '0')` | `[ 0, 1 ]` | 1 |
| 1 | `math.map([7, 8], (\na,\n...rest\n) => [Number(a), Math.max(...rest[0])])` | `throws TypeError: rest[0] is not iterable (cannot read property undefined)` | `[ [ 7, 0 ], [ 8, 1 ] ]` | 1 |
| 6 | `` optimizeCallback((\na\n) => Math.max(...[a]), [7], `map`).isUnary ``<br>`` optimizeCallback(a => Math.max(\n...[a]\n), [7], `map`).isUnary `` | `false`<br>`true` | `true`<br>`false` | 0 |
| 1 | `` optimizeCallback((\na,\n...rest\n) => a, [7], `map`, false) `` | `{ isUnary: true, fn: [Function (anonymous)] }` | `{ isUnary: false, fn: [Function (anonymous)] }` | 0 |

## What the change claims

The change claims to fix a major SonarQube code smell by simplifying a regular expression to reduce its runtime, because the existing one has super-linear performance due to backtracking. The function it names is `_findIfCallbackIsUnary`, in `src/utils/optimizeCallback.js`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | math.map([7, 8], (\na,\n...rest\n) => rest) | [ [], [] ] | [ [ [ 0 ], [ 7, 8 ] ], [ [ 1 ], [ 7, 8 ] ] ] |
| public | math.map([7, 8], function (a,\n...rest) { return rest.length }) | [ 0, 0 ] | [ 2, 2 ] |
| public | math.map([7, 8], (a, ...rest\n) => rest.length) | [ 0, 0 ] | [ 2, 2 ] |
| public | math.map([7, 8], (\na, ...rest) => rest.length) | [ 0, 0 ] | [ 2, 2 ] |
| public | math.map([7, 8], {\npick (\na,\n...rest\n) { return rest.length }\n}.pick) | [ 0, 0 ] | [ 2, 2 ] |
| public | math.map([7, 8], (\na,\n...[index]\n) => index[0]) | throws TypeError: Cannot read properties of undefined (reading '0') | [ 0, 1 ] |
| public | math.map([7, 8], (\na,\nb = 5,\n...rest\n) => [b, rest.length]) | [ [ 5, 0 ], [ 5, 0 ] ] | [ [ [ 0 ], 1 ], [ [ 1 ], 1 ] ] |
| public | math.map([7, 8], (\na,\n...rest\n) => String(rest.length)) | [ '0', '0' ] | [ '2', '2' ] |
| public | math.map([7, 8], (\na,\n...rest\n) => [Number(a), Math.max(...rest[0])]) | throws TypeError: rest[0] is not iterable (cannot read property undefined) | [ [ 7, 0 ], [ 8, 1 ] ] |
| public | `` math.map([7, 8], (\na,\nindex = `none`\n) => [Math.max(...[a]), index]) `` | [ [ 7, [ 0 ] ], [ 8, [ 1 ] ] ] | [ [ 7, 'none' ], [ 8, 'none' ] ] |
| public | `` math.map([7, 8], (\na,\nindex = [...`no`]\n) => index) `` | [ [ 'n', 'o' ], [ 'n', 'o' ] ] | [ [ 0 ], [ 1 ] ] |
| public | `` math.map([7, 8], (\na, // and so on...\nindex = `none`\n) => index) `` | [ 'none', 'none' ] | [ [ 0 ], [ 1 ] ] |
| public | `` math.map([7, 8], (\n{ ...a },\nindex = `none`\n) => index) `` | [ 'none', 'none' ] | [ [ 0 ], [ 1 ] ] |
| public | `` math.map([7, 8], function /* (\n...x) */ (a, index = `none`) { return index }) `` | [ 'none', 'none' ] | [ [ 0 ], [ 1 ] ] |
| public | `` math.map([7, 8], Function(`a`, `...rest`, `return rest.length`)) `` | [ 0, 0 ] | [ 2, 2 ] |
| public | `` math.map([7, 8], Function(`a, index = 5`, `return [Math.max(...[a]), index]`)) `` | [ [ 7, [ 0 ] ], [ 8, [ 1 ] ] ] | [ [ 7, 5 ], [ 8, 5 ] ] |
| public | `` math.map([7, 8], Function(`return (a,\r...rest) => rest.length`)()) `` | [ 0, 0 ] | [ 2, 2 ] |
| public | `` math.map([7, 8], Function(`return (a,\r\n...rest) => rest.length`)()) `` | [ 0, 0 ] | [ 2, 2 ] |
| public | `` math.map([7, 8], Function(`return (a,\u2028...rest) => rest.length`)()) `` | [ 0, 0 ] | [ 2, 2 ] |
| public | `` math.map([7, 8], Function(`return (a,\u2029...rest) => rest.length`)()) `` | [ 0, 0 ] | [ 2, 2 ] |
| public | `` math.map([7, 8], Object.defineProperty((\n...all\n) => all.length, `length`, { value: 1 })) `` | [ 1, 1 ] | [ 3, 3 ] |
| public | math.map([[7, 8], [9]], (\na,\n...rest\n) => rest[0]) | [ [ undefined, undefined ], [ undefined ] ] | [ [ [ 0, 0 ], [ 0, 1 ] ], [ [ 1, 0 ] ] ] |
| public | math.map(math.matrix([7, 8]), (\na,\n...rest\n) => rest.length).toArray() | [ 0, 0 ] | [ 2, 2 ] |
| public | math.matrix([[7, 8]]).map((\na,\n...rest\n) => rest.length).toArray() | [ [ 0, 0 ] ] | [ [ 2, 2 ] ] |
| public | {\nconst seen = []\nmath.forEach([7, 8], (\na,\n...rest\n) => { seen.push([a, rest.length]) })\nreturn seen\n} | [ [ 7, 0 ], [ 8, 0 ] ] | [ [ 7, 2 ], [ 8, 2 ] ] |
| public | {\nconst seen = []\nmath.forEach(math.matrix([[7, 8]]), (\na,\n...rest\n) => { seen.push([a, rest.length]) })\nreturn seen\n} | [ [ 7, 0 ], [ 8, 0 ] ] | [ [ 7, 2 ], [ 8, 2 ] ] |
| public | math.filter([7, 8], (\na,\n...rest\n) => Array.isArray(rest[0])) | [] | [ 7, 8 ] |
| public | math.filter(math.matrix([7, 8]), (\na,\n...rest\n) => Array.isArray(rest[0])).toArray() | [] | [ 7, 8 ] |
| public | math.chain([7, 8]).map((\na,\n...rest\n) => rest.length).done() | [ 0, 0 ] | [ 2, 2 ] |
| public | `` math.evaluate(`map([7, 8], f)`, {\nf: (\na,\n...rest\n) => rest.length\n}).toArray() `` | [ 0, 0 ] | [ 2, 2 ] |
| public | `` math.evaluate(`filter([7, 8], f)`, {\nf: (\na,\n...rest\n) => Array.isArray(rest[0])\n}).toArray() `` | [] | [ 7, 8 ] |
| public | `` {\nconst own = math.create({})\nown.import({\nf: (\na,\n...rest\n) => rest.length\n})\nreturn own.evaluate(`map([7, 8], f)`).toArray()\n} `` | [ 0, 0 ] | [ 2, 2 ] |
| direct | `` optimizeCallback((\na\n) => Math.max(...[a]), [7], `map`).isUnary `` | false | true |
| direct | `` optimizeCallback(function (\na\n) { return Math.max(...[a]) }, [7], `map`).isUnary `` | false | true |
| direct | `` optimizeCallback(a => Math.max(\n...[a]\n), [7], `map`).isUnary `` | true | false |
| direct | `` optimizeCallback(({\nre,\n...others\n}) => re, [7], `map`).isUnary `` | true | false |
| direct | `` optimizeCallback(([\nfirst,\n...others\n]) => first, [7], `map`).isUnary `` | true | false |
| direct | `` optimizeCallback(class {\nconstructor (\na,\n...rest\n) { this.rest = rest }\n}, [7], `map`).isUnary `` | true | false |
| direct | `` optimizeCallback((\na,\n...rest\n) => a, [7], `map`, false) `` | { isUnary: true, fn: [Function (anonymous)] } | { isUnary: false, fn: [Function (anonymous)] } |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-80'
```

## Executed evidence

public: 77 tests; direct: 25 tests. Base: 2 runs, passed. Head: 102 tests, differed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/utils/optimizeCallback.js:111 | /\(.*?\)/ → undefined | noticed |

Test names, executed lines and commands: verdict.json.
