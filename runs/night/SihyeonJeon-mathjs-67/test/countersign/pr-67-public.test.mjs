// Records what math.matrixFromColumns does when it compares the lengths of its columns,
// above all the text of the error for columns of different length.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// arrays of different length: which column is reported, and in which order
const arrays = [
  [() => math.matrixFromColumns([1, 2, 3], [4, 5]), `throws TypeError: The vectors had different length: 3 ≠ 2`],
  [() => math.matrixFromColumns([1], [2, 3]), `throws TypeError: The vectors had different length: 1 ≠ 2`],
  [() => math.matrixFromColumns([1, 2], [3, 4], [5]), `throws TypeError: The vectors had different length: 2 ≠ 1`],
  [() => math.matrixFromColumns([1, 2], [3], [4, 5, 6]), `throws TypeError: The vectors had different length: 2 ≠ 1`],
  [() => math.matrixFromColumns([`a`, `b`], [`c`]), `throws TypeError: The vectors had different length: 2 ≠ 1`]
]

// empty columns have length 0
const empty = [
  [() => math.matrixFromColumns([], [1]), `throws TypeError: The vectors had different length: 0 ≠ 1`],
  [() => math.matrixFromColumns([1, 2], []), `throws TypeError: The vectors had different length: 2 ≠ 0`],
  [() => math.matrixFromColumns([[]], [1]), `throws TypeError: The vectors had different length: 0 ≠ 1`],
  [() => math.matrixFromColumns([], [[]]), `[]`]
]

// two-dimensional vectors: a row counts its second size, a column its first
const twoDimensional = [
  [() => math.matrixFromColumns([[1, 2, 3]], [[4], [5]]), `throws TypeError: The vectors had different length: 3 ≠ 2`],
  [() => math.matrixFromColumns([[1], [2]], [[3, 4, 5]]), `throws TypeError: The vectors had different length: 2 ≠ 3`],
  [() => math.matrixFromColumns([[1]], [2, 3]), `throws TypeError: The vectors had different length: 1 ≠ 2`],
  [() => math.matrixFromColumns([[1], [2, 3]], [4, 5, 6]), `throws TypeError: The vectors had different length: 2 ≠ 3`]
]

// array lengths around 2^31 and up to the longest array (holes only, so they take no memory)
const longArrays = [
  [() => math.matrixFromColumns([1], new Array(2 ** 31 - 1)), `throws TypeError: The vectors had different length: 1 ≠ 2147483647`],
  [() => math.matrixFromColumns([1], new Array(2 ** 31)), `throws TypeError: The vectors had different length: 1 ≠ -2147483648`],
  [() => math.matrixFromColumns([1], new Array(2 ** 32 - 1)), `throws TypeError: The vectors had different length: 1 ≠ -1`],
  [() => math.matrixFromColumns([], new Array(2 ** 31)), `throws TypeError: The vectors had different length: 0 ≠ -2147483648`],
  [() => math.matrixFromColumns([1], [new Array(2 ** 31)]), `throws TypeError: The vectors had different length: 1 ≠ -2147483648`],
  [() => { const column = new Array(2 ** 31); column[0] = [1]; return math.matrixFromColumns([1], column) }, `throws TypeError: The vectors had different length: 1 ≠ -2147483648`],
  [() => math.matrixFromColumns(math.matrix([1]), new Array(2 ** 31)), `throws TypeError: The vectors had different length: 1 ≠ -2147483648`],
  [() => math.evaluate(`matrixFromColumns(a, b)`, { a: [1], b: new Array(2 ** 31) }), `throws TypeError: The vectors had different length: 1 ≠ -2147483648`]
]

// matrices, dense and sparse, and mixed with arrays
const matrices = [
  [() => math.matrixFromColumns(math.matrix([1, 2]), math.matrix([3])), `throws TypeError: The vectors had different length: 2 ≠ 1`],
  [() => math.matrixFromColumns(math.matrix([[1, 2]]), math.matrix([[3], [4], [5]])), `throws TypeError: The vectors had different length: 2 ≠ 3`],
  [() => math.matrixFromColumns(math.sparse([1, 2]), math.sparse([[3, 0, 4]])), `throws TypeError: The vectors had different length: 2 ≠ 3`],
  [() => math.matrixFromColumns(math.matrix([]), math.matrix([1])), `throws TypeError: The vectors had different length: 0 ≠ 1`],
  [() => math.matrixFromColumns([1, 2], math.matrix([3])), `throws TypeError: The vectors had different length: 2 ≠ 1`],
  [() => math.matrixFromColumns(math.sparse([1]), [2, 3]), `throws TypeError: The vectors had different length: 1 ≠ 2`]
]

// expressions
const expressions = [
  [() => math.evaluate(`matrixFromColumns([1, 2, 3], [4, 5])`), `throws TypeError: The vectors had different length: 3 ≠ 2`],
  [() => math.evaluate(`matrixFromColumns([1; 2], 1:3)`), `throws TypeError: The vectors had different length: 2 ≠ 3`]
]

// equal lengths: no error
const equalLengths = [
  [() => math.matrixFromColumns([1, 2]), `[ [ 1 ], [ 2 ] ]`],
  [() => math.matrixFromColumns([1, 2], [[3], [4]], [[5, 6]]), `[ [ 1, 3, 5 ], [ 2, 4, 6 ] ]`],
  [() => math.matrixFromColumns([1, 2], math.matrix([3, 4])), `[ [ 1, 3 ], [ 2, 4 ] ]`],
  [() => math.matrixFromColumns(math.matrix([1, 2]), math.sparse([3, 4])).toArray(), `[ [ 1, 3 ], [ 2, 4 ] ]`]
]

// columns that are rejected before their length is compared, and a length error that comes first
const notVectors = [
  [() => math.matrixFromColumns([1], [[1, 2], [3, 4]]), `throws TypeError: At least one of the arguments is not a vector.`],
  [() => math.matrixFromColumns([1], [[[1]]]), `throws TypeError: Only one- or two-dimensional vectors are supported.`],
  [() => math.matrixFromColumns([1], [2, 3], [[1, 2], [3, 4]]), `throws TypeError: The vectors had different length: 1 ≠ 2`],
  [() => math.matrixFromColumns([1], 2), `throws TypeError: Unexpected type of argument in function matrixFromColumns (expected: Array or Matrix, actual: number, index: 1)`]
]

for (const [call, expected] of [
  ...arrays, ...empty, ...twoDimensional, ...longArrays, ...matrices, ...expressions, ...equalLengths, ...notVectors
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
