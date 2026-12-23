// Records what createMatrixFromRows does with given dependencies, where the
// public entry cannot show it: a very long first row, which the real flatten
// would copy element by element, and a size function that does not return
// ordinary array lengths.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'
import { createMatrixFromRows } from '../../src/function/matrix/matrixFromRows.js'

const { typed, matrix, size, bignumber } = math

// the real size, but rows are not copied
const uncopied = (...rows) =>
  createMatrixFromRows({ typed, matrix, size, flatten: row => row.length })(...rows)

// each row is [length], and that is the length that size reports for it
const sized = (...lengths) =>
  createMatrixFromRows({ typed, matrix, size: row => row, flatten: row => row[0] })(...lengths.map(n => [n]))

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// a long first row
const longFirst = [
  [() => uncopied(new Array(2 ** 31 - 1), [1]), `throws TypeError: The vectors had different length: 2147483647 ≠ 1`],
  [() => uncopied(new Array(2 ** 31), [1]), `throws TypeError: The vectors had different length: -2147483648 ≠ 1`],
  [() => uncopied(new Array(2 ** 32 - 1), []), `throws TypeError: The vectors had different length: -1 ≠ 0`],
  [() => uncopied([new Array(2 ** 31)], [1]), `throws TypeError: The vectors had different length: -2147483648 ≠ 1`],
  [() => uncopied(new Array(2 ** 31), new Array(2 ** 32 - 1)), `throws TypeError: The vectors had different length: -2147483648 ≠ -1`],
  [() => uncopied(new Array(2 ** 31), new Array(2 ** 31)), `[ 2147483648, 2147483648 ]`]
]

// numbers that are no array length
const numbers = [
  [() => sized(2.7, 3), `throws TypeError: The vectors had different length: 2 ≠ 3`],
  [() => sized(2, 2.7), `throws TypeError: The vectors had different length: 2 ≠ 2`],
  [() => sized(-2.7, -0.5), `throws TypeError: The vectors had different length: -2 ≠ 0`],
  [() => sized(1, 2 ** 32), `throws TypeError: The vectors had different length: 1 ≠ 0`],
  [() => sized(1, 2 ** 32 + 1), `throws TypeError: The vectors had different length: 1 ≠ 1`],
  [() => sized(-(2 ** 31) - 1, 1), `throws TypeError: The vectors had different length: 2147483647 ≠ 1`],
  [() => sized(1, 1e21), `throws TypeError: The vectors had different length: 1 ≠ -559939584`],
  [() => sized(Infinity, -Infinity), `throws TypeError: The vectors had different length: 0 ≠ 0`],
  // NaN differs from itself, so one row is enough
  [() => sized(NaN), `throws TypeError: The vectors had different length: 0 ≠ 0`]
]

// lengths of another type
const otherTypes = [
  [() => sized(1, undefined), `throws TypeError: The vectors had different length: 1 ≠ 0`],
  [() => sized(null, 1), `throws TypeError: The vectors had different length: 0 ≠ 1`],
  [() => sized(3, `3`), `throws TypeError: The vectors had different length: 3 ≠ 3`],
  [() => sized(3, `x`), `throws TypeError: The vectors had different length: 3 ≠ 0`],
  [() => sized(true, 2), `throws TypeError: The vectors had different length: 1 ≠ 2`],
  [() => sized(2n, 3n), `throws TypeError: Cannot mix BigInt and other types, use explicit conversions`],
  [() => sized(2, 2n), `throws TypeError: Cannot mix BigInt and other types, use explicit conversions`],
  [() => sized(bignumber(2.5), 1), `throws TypeError: The vectors had different length: 2 ≠ 1`],
  [() => sized(1, {}), `throws TypeError: The vectors had different length: 1 ≠ 0`]
]

for (const [call, expected] of [...longFirst, ...numbers, ...otherTypes]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
