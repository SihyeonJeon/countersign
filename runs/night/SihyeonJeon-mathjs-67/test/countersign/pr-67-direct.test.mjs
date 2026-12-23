// Records how createMatrixFromColumns reports lengths that are not array lengths.
// The lengths come from its size dependency. The size function of mathjs itself only gives
// whole numbers from 0 to 2^32 - 1 here, so these rows need another size function.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'
import { createMatrixFromColumns } from '../../src/function/matrix/matrixFromColumns.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// calls matrixFromColumns with one column per given length: size answers [length]
function withLengths (...lengths) {
  const { typed, matrix, flatten } = math
  const size = column => column
  return createMatrixFromColumns({ typed, matrix, flatten, size })(...lengths.map(length => [length]))
}

// fractions and negative numbers
const fractions = [
  [() => withLengths(1.5, 2.5), `throws TypeError: The vectors had different length: 1 ≠ 2`],
  [() => withLengths(1.2, 1.7), `throws TypeError: The vectors had different length: 1 ≠ 1`],
  [() => withLengths(-1.5, -0.5), `throws TypeError: The vectors had different length: -1 ≠ 0`]
]

// numbers outside the 32-bit range, on either side
const large = [
  [() => withLengths(1, 2 ** 32), `throws TypeError: The vectors had different length: 1 ≠ 0`],
  [() => withLengths(1, 2 ** 32 + 1.5), `throws TypeError: The vectors had different length: 1 ≠ 1`],
  [() => withLengths(1, 1e21), `throws TypeError: The vectors had different length: 1 ≠ -559939584`],
  [() => withLengths(-(2 ** 31), 1), `throws TypeError: The vectors had different length: -2147483648 ≠ 1`],
  [() => withLengths(-(2 ** 31) - 1, 1), `throws TypeError: The vectors had different length: 2147483647 ≠ 1`]
]

// numbers that are not finite
const notFinite = [
  [() => withLengths(1, Infinity), `throws TypeError: The vectors had different length: 1 ≠ 0`],
  [() => withLengths(-Infinity, 1), `throws TypeError: The vectors had different length: 0 ≠ 1`],
  [() => withLengths(NaN), `throws TypeError: The vectors had different length: 0 ≠ 0`]
]

// lengths that are not numbers
const otherTypes = [
  [() => withLengths(1, undefined), `throws TypeError: The vectors had different length: 1 ≠ 0`],
  [() => withLengths(1, null), `throws TypeError: The vectors had different length: 1 ≠ 0`],
  [() => withLengths(2, `2`), `throws TypeError: The vectors had different length: 2 ≠ 2`],
  [() => withLengths(2, `x`), `throws TypeError: The vectors had different length: 2 ≠ 0`],
  [() => withLengths(2, 2n), `throws TypeError: Cannot mix BigInt and other types, use explicit conversions`],
  [() => withLengths(2n, 2), `throws TypeError: Cannot mix BigInt and other types, use explicit conversions`],
  [() => withLengths(2, math.bignumber(3)), `throws TypeError: The vectors had different length: 2 ≠ 3`]
]

for (const [call, expected] of [...fractions, ...large, ...notFinite, ...otherTypes]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
