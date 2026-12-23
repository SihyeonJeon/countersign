// Records what createMod() does with bigint input when it is given a bare
// typed-function, without the type conversions that the public entry adds.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import typedFunction from 'typed-function'
import { createMod } from '../../src/function/arithmetic/mod.js'

function outcome (call) {
  try {
    return inspect(call(), { breakLength: Infinity })
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// mod() from a new instance that knows numbers and bigints; it has no matrices,
// BigNumbers or Fractions, so nothing is ever recognized as one of those
function mod (...args) {
  const typed = typedFunction.create()
  typed.clear()
  typed.addTypes([
    { name: 'number', test: (x) => typeof x === 'number' },
    { name: 'bigint', test: (x) => typeof x === 'bigint' },
    ...['Complex', 'BigNumber', 'Fraction', 'Unit', 'Array', 'Matrix', 'DenseMatrix', 'SparseMatrix']
      .map((name) => ({ name, test: () => false }))
  ])
  const unused = () => { throw new Error('not available in this instance') }
  return createMod({
    typed,
    config: { relTol: 1e-12, absTol: 1e-15 },
    round: Math.round,
    matrix: unused,
    isZero: unused,
    zeros: unused,
    DenseMatrix: unused
  })(...args)
}

// bigints and integer numbers need no conversions to reach the calculation
const withoutConversions = [
  [() => mod(5n, 3n), `2n`],
  [() => mod(-5n, 3n), `1n`],
  [() => mod(5n, -3n), `-1n`],
  [() => mod(-5n, -3n), `-2n`],
  [() => mod(6n, -3n), `0n`],
  [() => mod(5n, 0n), `5n`],
  [() => mod(-5, 3n), `1n`],
  [() => mod(5n, -3), `-1n`]
]

// a boolean or a string is refused, where the public entry converts it
const refused = [
  [() => mod(true, -3n), `throws TypeError: Unexpected type of argument in function mod (expected: Array or DenseMatrix or SparseMatrix, actual: bigint, index: 1)`],
  [() => mod(5n, `-3`), `throws TypeError: Unexpected type of argument in function mod (expected: number or bigint or Array or DenseMatrix or SparseMatrix, actual: any, index: 1)`]
]

for (const [call, expected] of [...withoutConversions, ...refused]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
