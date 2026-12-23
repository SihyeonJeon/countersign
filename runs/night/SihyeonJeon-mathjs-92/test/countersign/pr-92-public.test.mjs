// Records what cumsum(array, dim), the 'Array, number | BigNumber' signature in
// src/function/statistics/cumsum.js, does when reached through the default instance.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

// all levels on one line; a BigNumber prints like a number
function outcome (call) {
  try {
    return inspect(call(), { depth: null, breakLength: Infinity, compact: true })
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// math.cumsum is created on first use, so look it up inside the test
const cumsum = (...args) => math.cumsum(...args)

// every dimension of arrays with one to four dimensions
const dimensions = [
  [() => cumsum([1, 2, 3], 0), `[ 1, 3, 6 ]`],
  [() => cumsum([[1, 2, 3], [4, 5, 6]], 0), `[ [ 1, 2, 3 ], [ 5, 7, 9 ] ]`],
  [() => cumsum([[1, 2, 3], [4, 5, 6]], 1), `[ [ 1, 3, 6 ], [ 4, 9, 15 ] ]`],
  [() => cumsum([[[1, 2], [3, 4]], [[5, 6], [7, 8]]], 0), `[ [ [ 1, 2 ], [ 6, 8 ] ], [ [ 3, 4 ], [ 10, 12 ] ] ]`],
  [() => cumsum([[[1, 2], [3, 4]], [[5, 6], [7, 8]]], 1), `[ [ [ 1, 2 ], [ 4, 6 ] ], [ [ 5, 6 ], [ 12, 14 ] ] ]`],
  [() => cumsum([[[1, 2], [3, 4]], [[5, 6], [7, 8]]], 2), `[ [ [ 1, 3 ], [ 3, 7 ] ], [ [ 5, 11 ], [ 7, 15 ] ] ]`],
  [() => cumsum([[[[1, 2]], [[3, 4]]]], 1), `[ [ [ [ 1, 2 ], [ 4, 6 ] ] ] ]`]
]

// number dimensions that are out of range, not an integer or not finite
const oddDimensions = [
  [() => cumsum([1, 2, 3], 1), `throws IndexError: Index out of range (1 > 0)`],
  [() => cumsum([[1, 2], [3, 4]], 2), `throws IndexError: Index out of range (2 > 1)`],
  [() => cumsum([[1, 2], [3, 4]], -1), `throws IndexError: Index out of range (-1 < 0)`],
  [() => cumsum([[1, 2], [3, 4]], -0), `[ [ 1, 2 ], [ 4, 6 ] ]`],
  [() => cumsum([[1, 2], [3, 4]], 0.5), `[ [ 1, 3 ], [ 3, 7 ] ]`],
  [() => cumsum([[1, 2], [3, 4]], 1.5), `throws TypeError: Cannot read properties of undefined (reading '0')`],
  [() => cumsum([[1, 2], [3, 4]], -0.5), `throws IndexError: Index out of range (-0.5 < 0)`],
  [() => cumsum([[1, 2], [3, 4]], NaN), `[ [ [], [] ], [ [], [] ] ]`],
  [() => cumsum([[1, 2], [3, 4]], Infinity), `throws IndexError: Index out of range (Infinity > 1)`],
  [() => cumsum([[1, 2], [3, 4]], -Infinity), `throws IndexError: Index out of range (-Infinity < 0)`]
]

// BigNumber dimensions
const bigNumberDimensions = [
  [() => cumsum([[1, 2], [3, 4]], math.bignumber(0)), `[ [ 1, 2 ], [ 4, 6 ] ]`],
  [() => cumsum([[1, 2], [3, 4]], math.bignumber(1)), `[ [ 1, 3 ], [ 3, 7 ] ]`],
  [() => cumsum([[[1, 2], [3, 4]]], math.bignumber(2)), `[ [ [ 1, 3 ], [ 3, 7 ] ] ]`],
  [() => cumsum([[1, 2], [3, 4]], math.bignumber(2)), `throws IndexError: Index out of range (2 > 1)`],
  [() => cumsum([[1, 2], [3, 4]], math.bignumber(-1)), `throws IndexError: Index out of range (-1 < 0)`],
  [() => cumsum([[1, 2], [3, 4]], math.bignumber(0.5)), `[ [ 1, 3 ], [ 3, 7 ] ]`],
  [() => cumsum([[1, 2], [3, 4]], math.bignumber(NaN)), `[ [ [], [] ], [ [], [] ] ]`]
]

// dimensions that typed-function converts to a number first, or fails to convert
const convertedDimensions = [
  [() => cumsum([[1, 2], [3, 4]], `1`), `[ [ 1, 3 ], [ 3, 7 ] ]`],
  [() => cumsum([[1, 2], [3, 4]], ``), `[ [ 1, 2 ], [ 4, 6 ] ]`],
  [() => cumsum([[1, 2], [3, 4]], `2`), `throws IndexError: Index out of range (2 > 1)`],
  [() => cumsum([[1, 2], [3, 4]], `x`), `throws Error: Cannot convert "x" to a number`],
  [() => cumsum([[1, 2], [3, 4]], false), `[ [ 1, 2 ], [ 4, 6 ] ]`],
  [() => cumsum([[1, 2], [3, 4]], true), `[ [ 1, 3 ], [ 3, 7 ] ]`],
  [() => cumsum([[1, 2], [3, 4]], 1n), `[ [ 1, 3 ], [ 3, 7 ] ]`],
  [() => cumsum([[1, 2], [3, 4]], 2n), `throws IndexError: Index out of range (2 > 1)`],
  [() => cumsum([[1, 2], [3, 4]], 9007199254740993n), `throws TypeError: Cannot implicitly convert bigint to number: value exceeds the max safe integer value (value: 9007199254740993)`],
  [() => cumsum([[1, 2], [3, 4]], math.fraction(1)), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`]
]

// second arguments that are no dimension, and other argument lists: these take another signature
const otherSignatures = [
  [() => cumsum([[1, 2], [3, 4]], math.complex(1, 0)), `throws TypeError: All values expected to be scalar in function cumsum`],
  [() => cumsum([[1, 2], [3, 4]], null), `throws TypeError: All values expected to be scalar in function cumsum`],
  [() => cumsum([[1, 2], [3, 4]], undefined), `throws TypeError: All values expected to be scalar in function cumsum`],
  [() => cumsum([[1, 2], [3, 4]], [1]), `throws TypeError: All values expected to be scalar in function cumsum`],
  [() => cumsum([[1, 2], [3, 4]], 1, 1), `throws TypeError: All values expected to be scalar in function cumsum`],
  [() => cumsum(1, [[1, 2], [3, 4]]), `throws TypeError: All values expected to be scalar in function cumsum`]
]

// empty arrays and arrays of one element
const smallArrays = [
  [() => cumsum([], 0), `throws TypeError: Cannot read properties of undefined (reading '0')`],
  [() => cumsum([], 1), `throws IndexError: Index out of range (1 > 0)`],
  [() => cumsum([], -1), `throws IndexError: Index out of range (-1 < 0)`],
  [() => cumsum([[]], 0), `[ [] ]`],
  [() => cumsum([[]], 1), `throws TypeError: Cannot read properties of undefined (reading '0')`],
  [() => cumsum([[[]]], 0), `[ [ [] ] ]`],
  [() => cumsum([[[]]], 1), `[ [ [] ] ]`],
  [() => cumsum([5], 0), `[ 5 ]`],
  [() => cumsum([[5]], 1), `[ [ 5 ] ]`]
]

// rows of different lengths, scalars next to rows, and a hole
const irregularArrays = [
  [() => cumsum([[1, 2, 3], [4]], 0), `[ [ 1, 2, 3 ], [ 5, 6, 7 ] ]`],
  [() => cumsum([[1], [2, 3]], 0), `[ [ 1 ], [ 3, 4 ] ]`],
  [() => cumsum([[1, 2, 3], [4]], 1), `[ [ 1, 3, 6 ], [ 4 ] ]`],
  [() => cumsum([[1, 2], []], 1), `throws TypeError: Cannot read properties of undefined (reading '0')`],
  [() => cumsum([[], [1, 2]], 0), `throws RangeError: Dimension mismatch. Matrix A (0) must match Matrix B (2)`],
  [() => cumsum([1, [2, 3]], 0), `[ 1, [ 3, 4 ] ]`],
  [() => cumsum([1, [2, 3]], 1), `throws IndexError: Index out of range (1 > 0)`],
  [() => cumsum([[1, 2], 3], 0), `[ [ 1, 2 ], [ 4, 5 ] ]`],
  [() => cumsum([[1, 2], 3], 1), `throws TypeError: Cannot read properties of undefined (reading '0')`],
  [() => cumsum([[1, [2, 3]]], 1), `[ [ 1, [ 3, 4 ] ] ]`],
  [() => cumsum([1, , 3], 0), `throws TypeError: Cannot calculate cumsum, unexpected type of argument (type: identifier,undefined)`] // eslint-disable-line no-sparse-arrays
]

// arrays that hold matrices, which do not count as a dimension
const nestedMatrices = [
  [() => cumsum([math.matrix([1, 2]), math.matrix([3, 4])], 0), `[ DenseMatrix { _data: [ 1, 2 ], _size: [ 2 ], _datatype: undefined }, DenseMatrix { _data: [ 4, 6 ], _size: [ 2 ], _datatype: undefined } ]`],
  [() => cumsum([math.matrix([1, 2]), math.matrix([3, 4])], 1), `throws IndexError: Index out of range (1 > 0)`],
  [() => cumsum([math.matrix([1, 2]), math.matrix([3, 4, 5])], 0), `throws Error: shape mismatch: mismatch is found in arg with shape (2) not possible to broadcast dimension 1 with size 2 to size 3`]
]

// each type of element, alone and mixed
const elementTypes = [
  [() => cumsum([[0.1, 0.2]], 1), `[ [ 0.1, 0.30000000000000004 ] ]`],
  [() => cumsum([[-0, -0]], 1), `[ [ -0, -0 ] ]`],
  [() => cumsum([[1, NaN, 2]], 1), `[ [ 1, NaN, NaN ] ]`],
  [() => cumsum([[Infinity, -Infinity]], 1), `[ [ Infinity, NaN ] ]`],
  [() => cumsum([[math.bignumber(`0.1`), math.bignumber(`0.2`)]], 1), `[ [ 0.1, 0.3 ] ]`],
  [() => math.typeOf(cumsum([[math.bignumber(1), 2]], 1)[0][1]), `'BigNumber'`],
  [() => cumsum([[1n, 2n], [3n, 4n]], 0), `[ [ 1n, 2n ], [ 4n, 6n ] ]`],
  [() => cumsum([[1n, 2n], [3n, 4n]], 1), `[ [ 1n, 3n ], [ 3n, 7n ] ]`],
  [() => cumsum([[1n, 2]], 1), `[ [ 1n, 3 ] ]`],
  [() => cumsum([[math.fraction(1, 2), math.fraction(1, 3)]], 1), `[ [ Fraction { s: 1n, n: 1n, d: 2n }, Fraction { s: 1n, n: 5n, d: 6n } ] ]`],
  [() => cumsum([[math.complex(1, 2), 3]], 1), `[ [ Complex { re: 1, im: 2 }, Complex { re: 4, im: 2 } ] ]`],
  [() => math.format(cumsum([[math.unit(`1 m`), math.unit(`20 cm`)]], 1)), `'[[1 m, 1.2 m]]'`],
  [() => cumsum([[`1`, `2`], [`3`, `4`]], 0), `[ [ 1, 2 ], [ 4, 6 ] ]`],
  [() => cumsum([`12`, `3`], 0), `[ 12, 15 ]`],
  [() => cumsum([[true, false, true]], 1), `[ [ 1, 1, 2 ] ]`]
]

// elements that cannot be added to each other
const incompatibleElements = [
  [() => cumsum([[math.bignumber(1), 1 / 3]], 1), `throws TypeError: Cannot implicitly convert a number with >15 significant digits to BigNumber (value: 0.3333333333333333). Use function bignumber(x) to convert to BigNumber.`],
  [() => cumsum([[math.bignumber(1), math.fraction(1, 2)]], 1), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => cumsum([[math.unit(`1 m`), math.unit(`1 s`)]], 1), `throws Error: Units do not match`],
  [() => cumsum([[math.unit(`1 m`), 2]], 1), `throws TypeError: Cannot calculate cumsum, unexpected type of argument (type: number)`]
]

// elements that are no numeric value: first or later, and in the place of a row
const invalidElements = [
  [() => cumsum([[1, `x`]], 1), `throws Error: Cannot convert "x" to a number`],
  [() => cumsum([[`x`, 1]], 1), `throws SyntaxError: String "x" is not a valid number`],
  [() => cumsum([[1, null]], 1), `throws TypeError: Cannot calculate cumsum, unexpected type of argument (type: identifier,null)`],
  [() => cumsum([[null, 1]], 0), `throws TypeError: Cannot calculate cumsum, unexpected type of argument (type: identifier,null)`],
  [() => cumsum([null, 1], 0), `throws TypeError: Cannot read properties of null (reading '0')`],
  [() => cumsum([1, null], 0), `throws TypeError: Cannot calculate cumsum, unexpected type of argument (type: identifier,null)`],
  [() => cumsum([null, 1], 1), `throws IndexError: Index out of range (1 > 0)`],
  [() => cumsum([[1, new Date(0)]], 1), `throws TypeError: Cannot calculate cumsum, unexpected type of argument (type: Date)`],
  [() => cumsum([[1, {}]], 1), `throws TypeError: Cannot calculate cumsum, unexpected type of argument (type: Object)`],
  [() => cumsum([[1, 2], null], 0), `throws TypeError: Cannot calculate cumsum, unexpected type of argument (type: identifier,null)`],
  [() => cumsum([[1, 2], null], 1), `throws TypeError: Cannot read properties of null (reading '0')`]
]

// the array that was passed in, afterwards
const inputArray = [
  [() => { const a = [[1, 2], [3, 4]]; cumsum(a, 0); return a }, `[ [ 1, 2 ], [ 3, 4 ] ]`]
]

// the signature taken from the typed function, also without its dimension, and a chain
const otherRoutes = [
  [() => math.cumsum.signatures[`Array,number`]([[1, 2], [3, 4]], 1), `[ [ 1, 3 ], [ 3, 7 ] ]`],
  [() => math.cumsum.signatures[`Array,BigNumber`]([[1, 2], [3, 4]], math.bignumber(1)), `[ [ 1, 3 ], [ 3, 7 ] ]`],
  [() => math.cumsum.signatures[`Array,number`]([[1, 2], [3, 4]]), `[ [ [], [] ], [ [], [] ] ]`],
  [() => math.typed.find(math.cumsum, `Array,string`)([[1, 2], [3, 4]], `1`), `[ [ 1, 3 ], [ 3, 7 ] ]`],
  [() => math.chain([[1, 2], [3, 4]]).cumsum(1).done(), `[ [ 1, 3 ], [ 3, 7 ] ]`]
]

// the expression parser, where a number or BigNumber dimension counts from one
const expressions = [
  [() => math.evaluate(`cumsum(a, 1)`, { a: [[1, 2], [3, 4]] }), `[ [ 1, 2 ], [ 4, 6 ] ]`],
  [() => math.evaluate(`cumsum(a, 2)`, { a: [[1, 2], [3, 4]] }), `[ [ 1, 3 ], [ 3, 7 ] ]`],
  [() => math.evaluate(`cumsum(a, 0)`, { a: [[1, 2], [3, 4]] }), `throws IndexError: Index out of range (0 < 1)`],
  [() => math.evaluate(`cumsum(a, 3)`, { a: [[1, 2], [3, 4]] }), `throws IndexError: Index out of range (3 > 2)`],
  [() => math.evaluate(`cumsum(a, bignumber(2))`, { a: [[1, 2], [3, 4]] }), `[ [ 1, 3 ], [ 3, 7 ] ]`],
  [() => math.evaluate(`cumsum(a, bignumber(3))`, { a: [[1, 2], [3, 4]] }), `throws IndexError: Index out of range (21 > 2)`],
  [() => math.evaluate(`cumsum(a, "1")`, { a: [[1, 2], [3, 4]] }), `[ [ 1, 3 ], [ 3, 7 ] ]`],
  [() => math.evaluate(`cumsum(a, true)`, { a: [[1, 2], [3, 4]] }), `[ [ 1, 3 ], [ 3, 7 ] ]`],
  [() => math.evaluate(`cumsum(a, 2)`, { a: [[1, null]] }), `throws TypeError: Cannot calculate cumsum, unexpected type of argument (type: identifier,null)`],
  [() => math.create({ matrix: `Array` }).evaluate(`cumsum([1, 2; 3, 4], 2)`), `[ [ 1, 3 ], [ 3, 7 ] ]`]
]

const rows = [
  ...dimensions, ...oddDimensions, ...bigNumberDimensions, ...convertedDimensions, ...otherSignatures,
  ...smallArrays, ...irregularArrays, ...nestedMatrices, ...elementTypes, ...incompatibleElements,
  ...invalidElements, ...inputArray, ...otherRoutes, ...expressions
]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
