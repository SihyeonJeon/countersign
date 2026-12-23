// Records what mod() does with bigint input, through the public entry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const {
  bignumber, chain, complex, create, evaluate, fraction, invmod, map, matrix, mod, simplify, sparse
} = math

function outcome (call) {
  try {
    return inspect(call(), { breakLength: Infinity })
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// matrices that are declared to hold bigints; the values are not checked against that
const dense = (data) => matrix(data, 'dense', 'bigint')
const sparseBigint = (data) => matrix(data, 'sparse', 'bigint')

// two bigints: every combination of signs, with and without a remainder
const bigints = [
  [() => mod(5n, 3n), `2n`],
  [() => mod(-5n, 3n), `1n`],
  [() => mod(5n, -3n), `-1n`],
  [() => mod(-5n, -3n), `-2n`],
  [() => mod(6n, 3n), `0n`],
  [() => mod(-6n, 3n), `0n`],
  [() => mod(6n, -3n), `0n`],
  [() => mod(-6n, -3n), `0n`]
]

// two bigints: a zero, a dividend smaller than the divisor, equal sizes, divisor one
const bigintEdges = [
  [() => mod(0n, 3n), `0n`],
  [() => mod(0n, -3n), `0n`],
  [() => mod(5n, 0n), `5n`],
  [() => mod(-5n, 0n), `-5n`],
  [() => mod(0n, 0n), `0n`],
  [() => mod(2n, 5n), `2n`],
  [() => mod(-1n, 3n), `2n`],
  [() => mod(1n, -3n), `-2n`],
  [() => mod(-2n, -5n), `-2n`],
  [() => mod(-5n, 5n), `0n`],
  [() => mod(5n, -5n), `0n`],
  [() => mod(-5n, 1n), `0n`],
  [() => mod(5n, -1n), `0n`]
]

// bigints that do not fit in a double or in 64 bits
const largeBigints = [
  [() => mod(-(2n ** 64n), 2n ** 64n - 1n), `18446744073709551614n`],
  [() => mod(2n ** 64n, 1n - 2n ** 64n), `-18446744073709551614n`],
  [() => mod(-1n, 10n ** 30n), `999999999999999999999999999999n`],
  [() => mod(-(10n ** 30n), 10n ** 15n), `0n`]
]

// a bigint and an integer number: the number is turned into a bigint
const integerNumbers = [
  [() => mod(5, 3n), `2n`],
  [() => mod(-5, 3n), `1n`],
  [() => mod(5n, -3), `-1n`],
  [() => mod(-5n, -3), `-2n`],
  [() => mod(6, -3n), `0n`],
  [() => mod(-6n, 3), `0n`],
  [() => mod(-0, -3n), `0n`],
  [() => mod(-5n, -0), `-5n`],
  [() => mod(-5, 0n), `-5n`],
  [() => mod(-1e300, 7n), `6n`],
  [() => mod(1n, -(2 ** 70)), `-1180591620717411303423n`]
]

// a bigint and a number that is not an integer: calculated with numbers
const otherNumbers = [
  [() => mod(-5.5, 3n), `0.5`],
  [() => mod(5n, -2.5), `0`],
  [() => mod(-5.5, 0n), `-5.5`],
  [() => mod(NaN, 3n), `NaN`],
  [() => mod(-5n, Infinity), `NaN`]
]

// a bigint and a boolean or a string
const booleansAndStrings = [
  [() => mod(true, -3n), `-2n`],
  [() => mod(false, -3n), `0n`],
  [() => mod(-5n, true), `0n`],
  [() => mod(-5n, false), `-5n`],
  [() => mod(`-5`, 3n), `1n`],
  [() => mod(5n, `-3`), `-1n`],
  [() => mod(-9007199254740993n, `2`), `1n`],
  [() => mod(`0x10`, -3n), `-2n`],
  [() => mod(``, -3n), `0n`],
  [() => mod(`-5.5`, 3n), `0.5`],
  [() => mod(5n, `abc`), `throws Error: Cannot convert "abc" to a number`]
]

// a bigint and another numeric type, and arguments that are refused
const otherTypes = [
  [() => mod(5n, bignumber(-3)), `-1`],
  [() => mod(fraction(-5, 2), 3n), `Fraction { s: 1n, n: 1n, d: 2n }`],
  [() => mod(5n, complex(3, 0)), `throws TypeError: Unexpected type of argument in function mod (expected: number or bigint or string or boolean or BigNumber or Fraction or Array or DenseMatrix or SparseMatrix or Matrix, actual: Complex, index: 1)`],
  [() => mod(5n, null), `throws TypeError: Unexpected type of argument in function mod (expected: number or bigint or string or boolean or BigNumber or Fraction or Array or DenseMatrix or SparseMatrix or Matrix, actual: identifier | null, index: 1)`],
  [() => mod(5n), `throws TypeError: Too few arguments in function mod (expected: number or bigint or string or boolean or BigNumber or Fraction or Array or DenseMatrix or SparseMatrix or Matrix, index: 1)`]
]

// arrays and dense matrices of bigints, element by element
const denseBigints = [
  [() => mod([5n, -5n, 6n, 0n], -3n), `[ -1n, -2n, 0n, 0n ]`],
  [() => mod(-5n, [3n, -3n, 5n, 0n]), `[ 1n, -2n, 0n, -5n ]`],
  [() => mod([[5n], [-5n]], [3n, -3n]), `[ [ 2n, -1n ], [ 1n, -2n ] ]`],
  [() => mod([5n, -5, true, `4`], -3n), `[ -1n, -2n, -2n, -2n ]`],
  [() => mod([], 3n), `[]`],
  [() => mod([5n, 6n], [3n, 4n, 5n]), `throws Error: shape mismatch: mismatch is found in arg with shape (2) not possible to broadcast dimension 1 with size 2 to size 3`],
  [() => mod(matrix([5n, 6n]), -3n), `DenseMatrix { _data: [ -1n, 0n ], _size: [ 2 ], _datatype: undefined }`],
  [() => mod(dense([5n, 6n, -5n]), dense([-3n, -3n, 3n])), `DenseMatrix { _data: [ -1n, 0n, 1n ], _size: [ 3 ], _datatype: 'bigint' }`],
  [() => mod(-5n, dense([3n, -5n])), `DenseMatrix { _data: [ 1n, 0n ], _size: [ 2 ], _datatype: 'bigint' }`],
  [() => mod(dense([5n, 6n]), -3), `throws Error: Cannot convert -3 to bigint`]
]

// sparse matrices of bigints, where a zero result is not stored
const sparseBigints = [
  [() => mod(sparse([[0n, 5n], [6n, -5n]]), -3n).toArray(), `[ [ 0, -1n ], [ 0, -2n ] ]`],
  [() => mod(sparseBigint([[0n, 5n], [6n, -5n]]), -3n).toArray(), `[ [ 0n, -1n ], [ 0n, -2n ] ]`],
  [() => mod(5n, sparse([[0n, -3n], [3n, -5n]])).toArray(), `[ [ 5n, -1n ], [ 2n, 0n ] ]`],
  [() => mod(sparse([[0n, 5n], [6n, 5n]]), sparse([[-3n, -3n], [-3n, 0n]])).toArray(), `[ [ 0, -1n ], [ 0, 5n ] ]`],
  [() => mod(sparseBigint([[0n, 5n], [6n, 5n]]), sparseBigint([[-3n, -3n], [-3n, 0n]])).toArray(), `[ [ 0n, -1n ], [ 0n, 5n ] ]`],
  [() => mod([[0n, 5n], [6n, 5n]], sparse([[-3n, -3n], [-3n, 0n]])).toArray(), `[ [ 0n, -1n ], [ 0n, 5n ] ]`],
  [() => mod(sparse([[0n, 5n], [6n, 5n]]), [[-3n, -3n], [-3n, -5n]]).toArray(), `[ [ 0, -1n ], [ 0, 0 ] ]`]
]

// dense matrices declared as bigint that hold other values: these reach the
// bigint calculation without being converted
const mislabelled = [
  [() => mod(dense([5, -5, 2, -2]), dense([3, -3, 5, -5])), `DenseMatrix { _data: [ 2, -2, 2, -2 ], _size: [ 4 ], _datatype: 'bigint' }`],
  [() => mod(dense([5, -5]), dense([-3, 3])), `DenseMatrix { _data: [ -1, 1 ], _size: [ 2 ], _datatype: 'bigint' }`],
  [() => mod(dense([6, 0]), dense([3, 3])), `DenseMatrix { _data: [ 0, 0 ], _size: [ 2 ], _datatype: 'bigint' }`],
  [() => mod(dense([6, 0]), dense([-3, -3])), `DenseMatrix { _data: [ -3, -3 ], _size: [ 2 ], _datatype: 'bigint' }`],
  [() => mod(dense([-6]), dense([3])), `DenseMatrix { _data: [ -0 ], _size: [ 1 ], _datatype: 'bigint' }`],
  [() => mod(dense([-6]), dense([-3])), `DenseMatrix { _data: [ -3 ], _size: [ 1 ], _datatype: 'bigint' }`],
  [() => mod(dense([5, 0]), dense([0, 0])), `DenseMatrix { _data: [ NaN, NaN ], _size: [ 2 ], _datatype: 'bigint' }`],
  [() => mod(dense([5.5, -5.5]), dense([-2.5, 2.5])), `DenseMatrix { _data: [ -2, 2 ], _size: [ 2 ], _datatype: 'bigint' }`],
  [() => mod(dense([NaN, 5, -5]), dense([-3, -Infinity, Infinity])), `DenseMatrix { _data: [ NaN, -Infinity, Infinity ], _size: [ 3 ], _datatype: 'bigint' }`],
  [() => mod(dense([`-5`, `6`, `6`]), dense([`3`, `-3`, `3`])), `DenseMatrix { _data: [ '-23', '0-3', 0 ], _size: [ 3 ], _datatype: 'bigint' }`],
  [() => mod(dense([bignumber(5), bignumber(6)]), dense([bignumber(-3), bignumber(-3)])), `DenseMatrix { _data: [ '2-3', '0-3' ], _size: [ 2 ], _datatype: 'bigint' }`],
  [() => mod(dense([true, false]), dense([true, true])), `DenseMatrix { _data: [ 0, 0 ], _size: [ 2 ], _datatype: 'bigint' }`],
  [() => mod(dense([6]), -3n), `throws TypeError: Cannot mix BigInt and other types, use explicit conversions`],
  // resize() fills up with the number 0
  [() => mod(dense([5n]).resize([2]), dense([-3n]).resize([2])), `DenseMatrix { _data: [ -1n, NaN ], _size: [ 2 ], _datatype: 'bigint' }`],
  // a sparse matrix does convert its values
  [() => mod(sparseBigint([[6, 5]]), sparseBigint([[-3, -3]])).toArray(), `[ [ 0n, -1n ] ]`]
]

// invmod() reduces its input and its result with mod()
const inverses = [
  [() => invmod(3n, 7n), `5n`],
  [() => invmod(3n, -7n), `-2n`],
  [() => invmod(-3n, 7n), `2n`],
  [() => invmod(-3n, -7n), `-5n`],
  [() => invmod(7n, -7n), `NaN`],
  [() => invmod(1n, -1n), `0n`],
  [() => invmod(2n, 4n), `NaN`],
  [() => invmod(3n, 0n), `NaN`],
  [() => invmod(3, -7n), `-2n`]
]

// the expression parser, and other functions that call mod()
const otherCallers = [
  [() => evaluate(`bigint(5) % bigint(-3)`), `-1n`],
  [() => evaluate(`a mod b`, { a: -5n, b: 3n }), `1n`],
  [() => evaluate(`mod([a, 6], b)`, { a: 5n, b: -3n }), `DenseMatrix { _data: [ -1n, 0n ], _size: [ 2 ], _datatype: undefined }`],
  [() => create({ number: `bigint` }).evaluate(`5 % -3`), `-1n`],
  [() => create({ number: `bigint` }).evaluate(`-6 % 3`), `0n`],
  [() => simplify(`a % b`, { a: 5n, b: -3n }).toString(), `'-1'`],
  [() => chain(-5n).mod(3n).done(), `1n`],
  [() => map([5n, 6n], [-3n, -3n], mod), `[ -1n, 0n ]`]
]

for (const [call, expected] of [
  ...bigints, ...bigintEdges, ...largeBigints, ...integerNumbers, ...otherNumbers,
  ...booleansAndStrings, ...otherTypes, ...denseBigints, ...sparseBigints, ...mislabelled,
  ...inverses, ...otherCallers
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
