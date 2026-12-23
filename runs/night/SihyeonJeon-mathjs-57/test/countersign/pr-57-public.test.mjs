// Records what nthRoot and round do today, through the package's public entry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

// round first rounds to the precision of config.relTol; the old value is put back
function withRelTol (relTol, call) {
  const before = math.config().relTol
  math.config({ relTol })
  try {
    return call()
  } finally {
    math.config({ relTol: before })
  }
}

// nthRoot of finite numbers: no root, positive, negative and fractional roots, zero, the limits
const rootOfFinite = [
  [() => math.nthRoot(16), `4`],
  [() => math.nthRoot(64, 3), `3.9999999999999996`],
  [() => math.nthRoot(-8, 3), `-2`],
  [() => math.nthRoot(-8, -3), `-0.5`],
  [() => math.nthRoot(4, -2), `0.5`],
  [() => math.nthRoot(8, 1.5), `3.9999999999999996`],
  [() => math.nthRoot(16, Infinity), `1`],
  [() => math.nthRoot(16, NaN), `NaN`],
  [() => math.nthRoot(-8, 2), `throws Error: Root must be odd when a is negative.`],
  [() => math.nthRoot(16, 0), `throws Error: Root must be non-zero`],
  [() => math.nthRoot(-0), `0`],
  [() => math.nthRoot(0, -2), `Infinity`],
  [() => math.nthRoot(Number.MAX_VALUE), `1.3407807929942596e+154`],
  [() => math.nthRoot(Number.MIN_VALUE), `2.2227587494850775e-162`]
]

// nthRoot of numbers that are not finite
const rootOfNonFinite = [
  [() => math.nthRoot(Infinity), `Infinity`],
  [() => math.nthRoot(Infinity, -2), `0`],
  [() => math.nthRoot(Infinity, 0), `throws Error: Root must be non-zero`],
  [() => math.nthRoot(-Infinity), `throws Error: Root must be odd when a is negative.`],
  [() => math.nthRoot(-Infinity, 3), `-Infinity`],
  [() => math.nthRoot(-Infinity, -3), `0`],
  [() => math.nthRoot(NaN), `NaN`],
  [() => math.nthRoot(NaN, -2), `0`]
]

// nthRoot of values that are converted to a number first, or refused
const rootOfConverted = [
  [() => math.nthRoot(`16`), `4`],
  [() => math.nthRoot(`64`, `3`), `3.9999999999999996`],
  [() => math.nthRoot(`Infinity`), `Infinity`],
  [() => math.nthRoot(``), `0`],
  [() => math.nthRoot(`abc`), `throws Error: Cannot convert "abc" to a number`],
  [() => math.nthRoot(true), `1`],
  [() => math.nthRoot(false), `0`],
  [() => math.nthRoot(16n), `4`],
  [() => math.nthRoot(27n, 3), `3`],
  [() => math.nthRoot(2n ** 53n + 1n), `throws TypeError: Cannot implicitly convert bigint to number: value exceeds the max safe integer value (value: 9007199254740993)`],
  [() => math.nthRoot(null), `throws TypeError: Unexpected type of argument in function nthRoot (expected: number or Complex or BigNumber or Array or DenseMatrix or SparseMatrix or bigint or Fraction or string or boolean or Matrix, actual: identifier | null, index: 0)`]
]

// nthRoot per element of arrays and matrices, and from an expression
const rootOfCollections = [
  [() => math.nthRoot([4, Infinity, NaN, 0]), `[ 2, Infinity, NaN, 0 ]`],
  [() => math.nthRoot([`4`, true, 9n]), `[ 2, 1, 3 ]`],
  [() => math.nthRoot([4, Infinity], -2), `[ 0.5, 0 ]`],
  [() => math.nthRoot([8, -Infinity], [3, 3]), `[ 2, -Infinity ]`],
  [() => math.nthRoot(Infinity, [1, -1]), `[ Infinity, 0 ]`],
  [() => math.nthRoot([4, -Infinity]), `throws Error: Root must be odd when a is negative.`],
  [() => math.nthRoot(math.matrix([4, Infinity])).toArray(), `[ 2, Infinity ]`],
  [() => math.nthRoot(math.sparse([[4, 0], [0, Infinity]])).toArray(), `[ [ 2, 0 ], [ 0, Infinity ] ]`],
  [() => math.evaluate(`nthRoot(1/0, 3)`), `Infinity`]
]

// the implementation for numbers, taken from the public function: nothing is converted
const signatures = [
  [() => math.nthRoot.signatures.number(`16`), `4`],
  [() => math.nthRoot.signatures.number(16n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.nthRoot.signatures[`number,number`](`4`, -2), `0.5`]
]

// round to an integer: halves, signs, zero, almost a half, very large and small, not finite
const roundToInteger = [
  [() => math.round(3.22), `3`],
  [() => math.round(2.5), `3`],
  [() => math.round(-2.5), `-3`],
  [() => math.round(-0.4), `-0`],
  [() => math.round(-0), `0`],
  [() => math.round(2.4999999999999996), `3`],
  [() => math.round(Number.MAX_SAFE_INTEGER), `9007199254740991`],
  [() => math.round(1.5e300), `1.5e+300`],
  [() => math.round(5e-324), `0`],
  [() => math.round(Infinity), `Infinity`],
  [() => math.round(-Infinity), `-Infinity`],
  [() => math.round(NaN), `NaN`]
]

// round to decimals: below, at and above the 12 decimals of relTol, and counts that are refused
const roundToDecimals = [
  [() => math.round(1.005, 2), `1.01`],
  [() => math.round(-4.71, 1), `-4.7`],
  [() => math.round(9.996, 2), `10`],
  [() => math.round(123.456, 0), `123`],
  [() => math.round(1e-7, 7), `1e-7`],
  [() => math.round(1.5e22, 2), `1.5e+22`],
  [() => math.round(math.pi, 11), `3.14159265359`],
  [() => math.round(math.pi, 12), `3.14159265359`],
  [() => math.round(math.pi, 15), `3.141592653589793`],
  [() => math.round(Infinity, 2), `Infinity`],
  [() => math.round(NaN, 15), `NaN`],
  [() => math.round(math.pi, 16), `throws Error: Number of decimals in function round must be an integer from 0 to 15 inclusive`],
  [() => math.round(2.5, -1), `throws Error: Number of decimals in function round must be an integer from 0 to 15 inclusive`],
  [() => math.round(2.5, 1.5), `throws Error: Number of decimals in function round must be an integer from 0 to 15 inclusive`]
]

// round with values that are converted to a number first, or refused
const roundConverted = [
  [() => math.round(`3.7`), `4`],
  [() => math.round(`3.77`, `1`), `3.8`],
  [() => math.round(``), `0`],
  [() => math.round(`Infinity`), `Infinity`],
  [() => math.round(`abc`), `throws Error: Cannot convert "abc" to a number`],
  [() => math.round(true), `1`],
  [() => math.round(3.77, true), `3.8`],
  [() => math.round(3.77, 1n), `3.8`],
  [() => math.round(null), `throws TypeError: Unexpected type of argument in function round (expected: number or Complex or BigNumber or bigint or Fraction or Array or Matrix or Unit or DenseMatrix or SparseMatrix or string or boolean, actual: identifier | null, index: 0)`]
]

// round per element of arrays and matrices, of units, and from an expression
const roundCollections = [
  [() => math.round([3.2, -4.7, Infinity, NaN]), `[ 3, -5, Infinity, NaN ]`],
  [() => math.round([3.25, `1.55`, true, 7n], 1), `[ 3.3, 1.6, 1, 7n ]`],
  [() => math.round(math.pi, [0, 2, 15]), `[ 3, 3.14, 3.141592653589793 ]`],
  [() => math.round(math.sparse([[1.26, 0]]), 1).toArray(), `[ [ 1.3, 0 ] ]`],
  [() => math.round(math.unit(3.241, `cm`), 1, math.unit(`mm`)).toString(), `'32.4 mm'`],
  [() => math.evaluate(`round(2.345, 2)`), `2.35`]
]

// round with another relTol: coarser, the finest that works, and one that needs 16 decimals
const roundWithRelTol = [
  [() => withRelTol(1e-3, () => math.round(2.4996)), `3`],
  [() => withRelTol(1e-15, () => math.round(2.5)), `3`],
  [() => withRelTol(1e-16, () => math.round(2.5)), `throws Error: Number of decimals in function round must be an integer from 0 to 15 inclusive`]
]

// functions that call round themselves
const callersOfRound = [
  [() => math.ceil(3.0000000000000004), `3`],
  [() => math.floor(2.9999999999999996), `3`],
  [() => math.floor(3.28, 1), `3.2`],
  [() => math.ceil(-Infinity), `-Infinity`],
  [() => math.mod(-1, 3), `2`],
  [() => math.gcd(12, 18), `6`],
  [() => math.unit(2.5, `ft`).splitUnit([`ft`, `in`]).toString(), `'2 ft,5.999999999999999 in'`]
]

for (const [call, expected] of [
  ...rootOfFinite, ...rootOfNonFinite, ...rootOfConverted, ...rootOfCollections, ...signatures,
  ...roundToInteger, ...roundToDecimals, ...roundConverted, ...roundCollections,
  ...roundWithRelTol, ...callersOfRound
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
