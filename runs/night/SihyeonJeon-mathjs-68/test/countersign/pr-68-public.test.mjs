// Records what matrixFromRows does through the public entry, mainly the error
// for rows of different length and the two lengths written in its message.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

function outcome (call) {
  try {
    return inspect(call(), { depth: null, breakLength: Infinity, compact: true })
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// arrays of different length: flat, row vector [[a, b]] and column vector [[a], [b]]
const arrays = [
  [() => math.matrixFromRows([1, 2, 3], [4, 5]), `throws TypeError: The vectors had different length: 3 ≠ 2`],
  [() => math.matrixFromRows([1], [2, 3]), `throws TypeError: The vectors had different length: 1 ≠ 2`],
  [() => math.matrixFromRows([1, 2], [3, 4], [5]), `throws TypeError: The vectors had different length: 2 ≠ 1`],
  [() => math.matrixFromRows([[1, 2, 3]], [4, 5]), `throws TypeError: The vectors had different length: 3 ≠ 2`],
  [() => math.matrixFromRows([1, 2], [[3], [4], [5]]), `throws TypeError: The vectors had different length: 2 ≠ 3`],
  [() => math.matrixFromRows([[1], [2]], [[3, 4, 5]]), `throws TypeError: The vectors had different length: 2 ≠ 3`],
  [() => math.matrixFromRows([`a`, `b`], [`c`]), `throws TypeError: The vectors had different length: 2 ≠ 1`]
]

// a row without elements
const empty = [
  [() => math.matrixFromRows([], [1]), `throws TypeError: The vectors had different length: 0 ≠ 1`],
  [() => math.matrixFromRows([1], []), `throws TypeError: The vectors had different length: 1 ≠ 0`],
  [() => math.matrixFromRows([1, 2], [[]]), `throws TypeError: The vectors had different length: 2 ≠ 0`],
  [() => math.matrixFromRows(math.matrix([]), math.matrix([1])), `throws TypeError: The vectors had different length: 0 ≠ 1`],
  [() => math.matrixFromRows([], [[]]), `[ [], [] ]`]
]

// lengths around 2 ** 31 and up to the longest array there can be; these arrays
// have no elements, and come second because the first row is copied
const long = [
  [() => math.matrixFromRows([1], new Array(2 ** 31 - 1)), `throws TypeError: The vectors had different length: 1 ≠ 2147483647`],
  [() => math.matrixFromRows([1], new Array(2 ** 31)), `throws TypeError: The vectors had different length: 1 ≠ -2147483648`],
  [() => math.matrixFromRows([1], new Array(2 ** 31 + 1)), `throws TypeError: The vectors had different length: 1 ≠ -2147483647`],
  [() => math.matrixFromRows([1], new Array(2 ** 32 - 1)), `throws TypeError: The vectors had different length: 1 ≠ -1`],
  [() => math.matrixFromRows([], new Array(3e9)), `throws TypeError: The vectors had different length: 0 ≠ -1294967296`],
  [() => math.matrixFromRows([1, 2], [new Array(2 ** 31)]), `throws TypeError: The vectors had different length: 2 ≠ -2147483648`],
  [() => math.matrixFromRows([1, 2], Object.assign(new Array(2 ** 31), [[5]])), `throws TypeError: The vectors had different length: 2 ≠ -2147483648`],
  [() => math.matrixFromRows(math.matrix([1]), new Array(2 ** 31)), `throws TypeError: The vectors had different length: 1 ≠ -2147483648`]
]

// matrices, dense and sparse, alone and together with arrays
const matrices = [
  [() => math.matrixFromRows(math.matrix([1, 2]), math.matrix([3])), `throws TypeError: The vectors had different length: 2 ≠ 1`],
  [() => math.matrixFromRows(math.matrix([[1], [2]]), math.matrix([[3, 4, 5]])), `throws TypeError: The vectors had different length: 2 ≠ 3`],
  [() => math.matrixFromRows(math.sparse([1, 2]), math.sparse([1, 2, 3])), `throws TypeError: The vectors had different length: 2 ≠ 3`],
  [() => math.matrixFromRows(math.sparse([[0, 0, 0]]), math.matrix([1])), `throws TypeError: The vectors had different length: 3 ≠ 1`],
  [() => math.matrixFromRows([1], math.matrix([1, 2])), `throws TypeError: The vectors had different length: 1 ≠ 2`],
  [() => math.matrixFromRows(math.range(0, 4), [1]), `throws TypeError: The vectors had different length: 4 ≠ 1`]
]

// through the expression parser
const parsed = [
  [() => math.evaluate(`matrixFromRows([1, 2, 3], [4, 5])`), `throws TypeError: The vectors had different length: 3 ≠ 2`],
  [() => math.evaluate(`matrixFromRows([1; 2], 1:3)`), `throws TypeError: The vectors had different length: 2 ≠ 3`],
  [() => math.evaluate(`matrixFromRows(a, b)`, { a: [1], b: new Array(2 ** 31) }), `throws TypeError: The vectors had different length: 1 ≠ -2147483648`]
]

// rows of equal length: no error
const equal = [
  [() => math.matrixFromRows([1, 2]), `[ [ 1, 2 ] ]`],
  [() => math.matrixFromRows([1, 2], [[3, 4]], [[5], [6]]), `[ [ 1, 2 ], [ 3, 4 ], [ 5, 6 ] ]`],
  [() => math.matrixFromRows([1, 2], math.matrix([3, 4])), `[ [ 1, 2 ], [ 3, 4 ] ]`],
  [() => math.matrixFromRows(math.matrix([1, 2]), math.sparse([3, 4])).toString(), `'[[1, 2], [3, 4]]'`],
  // only the first element of a column is looked at for its width
  [() => math.matrixFromRows([1, 2], [[3], [4, 5]]), `[ [ 1, 2 ], [ 3, 4, 5 ] ]`]
]

// arguments refused before or instead of the comparison of lengths
const refused = [
  [() => math.matrixFromRows(), `throws TypeError: Too few arguments in function matrixFromRows (expected: Array or Matrix, index: 0)`],
  [() => math.matrixFromRows(...[1, 2]), `throws TypeError: Unexpected type of argument in function matrixFromRows (expected: Array or Matrix, actual: number, index: 0)`],
  [() => math.matrixFromRows([1], [[1, 2], [3, 4]]), `throws TypeError: At least one of the arguments is not a vector.`],
  [() => math.matrixFromRows([1], [[], []]), `throws TypeError: At least one of the arguments is not a vector.`],
  [() => math.matrixFromRows([1], [[[1, 2]]]), `throws TypeError: Only one- or two-dimensional vectors are supported.`],
  // the first row that is wrong decides which error it is
  [() => math.matrixFromRows([1], [1, 2], [[1, 2], [3, 4]]), `throws TypeError: The vectors had different length: 1 ≠ 2`]
]

for (const [call, expected] of [...arrays, ...empty, ...long, ...matrices, ...parsed, ...equal, ...refused]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
