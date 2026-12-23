# changed

Original: [Atharva2026/mathjs pull request 10](https://github.com/Atharva2026/mathjs/pull/10) · account: Atharva2026 · commit: 5766b38cf231dddafe8c462249017eea5b07a370

## What differs: 4 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 4 | `mod(dense([6, 0]), dense([-3, -3]))`<br>`mod(dense([-6]), dense([-3]))` | `DenseMatrix { _data: [ -3, -3 ], _size: [ 2 ], _datatype: 'bigint' }`<br>`DenseMatrix { _data: [ -3 ], _size: [ 1 ], _datatype: 'bigint' }` | `DenseMatrix { _data: [ 0, 0 ], _size: [ 2 ], _datatype: 'bigint' }`<br>`DenseMatrix { _data: [ -0 ], _size: [ 1 ], _datatype: 'bigint' }` | 4 |

## What the change claims

The change claims to fix the Sonar issue `javascript:S3403` in `src/function/arithmetic/mod.js`. The only function it names is `createMod`, where the condition for returning `m + y` instead of `m` is now written as explicit opposite-sign comparisons of `m` and `y`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| public | mod(dense([6, 0]), dense([-3, -3])) | DenseMatrix { _data: [ -3, -3 ], _size: [ 2 ], _datatype: 'bigint' } | DenseMatrix { _data: [ 0, 0 ], _size: [ 2 ], _datatype: 'bigint' } |
| public | mod(dense([-6]), dense([-3])) | DenseMatrix { _data: [ -3 ], _size: [ 1 ], _datatype: 'bigint' } | DenseMatrix { _data: [ -0 ], _size: [ 1 ], _datatype: 'bigint' } |
| public | `` mod(dense([`-5`, `6`, `6`]), dense([`3`, `-3`, `3`])) `` | DenseMatrix { _data: [ '-23', '0-3', 0 ], _size: [ 3 ], _datatype: 'bigint' } | DenseMatrix { _data: [ '-23', 0, 0 ], _size: [ 3 ], _datatype: 'bigint' } |
| public | mod(dense([bignumber(5), bignumber(6)]), dense([bignumber(-3), bignumber(-3)])) | DenseMatrix { _data: [ '2-3', '0-3' ], _size: [ 2 ], _datatype: 'bigint' } | DenseMatrix { _data: [ '2-3', 0 ], _size: [ 2 ], _datatype: 'bigint' } |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-24'
```

## Executed evidence

public: 106 tests; direct: 10 tests. Base: 2 runs, passed. Head: 116 tests, differed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: none. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base src/function/arithmetic/mod.js:132 | m !== 0n && (m < 0n) !== (y < 0n) → true | noticed |
| base src/function/arithmetic/mod.js:132 | m !== 0n && (m < 0n) !== (y < 0n) → false | noticed |

Test names, executed lines and commands: verdict.json.
