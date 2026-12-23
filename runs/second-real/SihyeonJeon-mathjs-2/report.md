# kept

Original: [Atharva2026/mathjs pull request 25](https://github.com/Atharva2026/mathjs/pull/25) · account: Atharva2026 · commit: 79990d94ad75d94865257f197a1f0660b7265f74

## What the change claims

The change claims to resolve the Sonar rule `javascript:S7773` in `src/type/matrix/Range.js`. It names the global functions `parseFloat` and `isNaN`, which are replaced with `Number.parseFloat` and `Number.isNaN`, within the `createRangeClass` factory.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| — | No differing observations recorded | — | — |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/second-real/SihyeonJeon-mathjs-2'
```

## Executed evidence

public: 144 tests; direct: 0 tests. Base: 2 runs, passed. Head: 144 tests, passed.
Changed lines: 6 on base, 6 on head. Every required line reached on each completed passing side.
Omitted levels: direct. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/type/matrix/Range.js:60 | parseFloat(start) → undefined | noticed |
| base src/type/matrix/Range.js:61 | parseFloat(end) → undefined | noticed |
| base src/type/matrix/Range.js:62 | parseFloat(step) → undefined | noticed |
| base src/type/matrix/Range.js:99 | parseFloat(arg) → undefined | noticed |
| base src/type/matrix/Range.js:103 | isNaN(num) → undefined, (num) | noticed |
| base src/type/matrix/Range.js:146 | isNaN(len) → true | noticed |
| base src/type/matrix/Range.js:146 | isNaN(len) → false | noticed |
| head src/type/matrix/Range.js:60 | Number.parseFloat(start) → undefined | noticed |
| head src/type/matrix/Range.js:61 | Number.parseFloat(end) → undefined | noticed |
| head src/type/matrix/Range.js:62 | Number.parseFloat(step) → undefined | noticed |
| head src/type/matrix/Range.js:99 | Number.parseFloat(arg) → undefined | noticed |
| head src/type/matrix/Range.js:103 | Number.isNaN(num) → undefined, (num) | noticed |
| head src/type/matrix/Range.js:146 | Number.isNaN(len) → true | noticed |
| head src/type/matrix/Range.js:146 | Number.isNaN(len) → false | noticed |

Test names, executed lines and commands: verdict.json.
