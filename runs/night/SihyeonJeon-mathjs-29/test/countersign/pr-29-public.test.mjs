// Records what norm(x, p) does with p for a vector x: which p gives a p-norm,
// which gives Infinity, and which is an unsupported parameter value.
import assert from 'node:assert/strict'
import test from 'node:test'
import { inspect } from 'node:util'

import math from '../../src/defaultInstance.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// p is an ordinary number: positive, fractional, negative, left out
const numbers = [
  [() => math.norm([3, 4], 1), `7`],
  [() => math.norm([3, 4], 2), `5`],
  [() => math.norm([3, 4], 3), `4.497941445275415`],
  [() => math.norm([3, 4], 0.5), `13.928203230275509`],
  [() => math.norm([3, 4], -1), `1.7142857142857144`],
  [() => math.norm([3, 4], -2.5), `2.5596500624757756`],
  [() => math.norm([3, 4]), `5`]
]

// p is zero, nearly zero, or so large that the powers overflow or underflow
const edges = [
  [() => math.norm([3, 4], 0), `Infinity`],
  [() => math.norm([3, 4], -0), `Infinity`],
  [() => math.norm([1], 1e-13), `1`],
  [() => math.norm([1], Number.MIN_VALUE), `Infinity`],
  [() => math.norm([3, 4], 1000), `Infinity`],
  [() => math.norm([3, 4], -1000), `Infinity`],
  [() => math.norm([3, 4], Number.MAX_VALUE), `Infinity`],
  [() => math.norm([0.5, 0.25], Number.MAX_VALUE), `0`]
]

// p is NaN, for each kind of vector, and NaN that comes out of a calculation
const nan = [
  [() => math.norm([3, 4], NaN), `throws Error: Unsupported parameter value`],
  [() => math.norm([], NaN), `throws Error: Unsupported parameter value`],
  [() => math.norm([NaN], NaN), `throws Error: Unsupported parameter value`],
  [() => math.norm([math.bignumber(3)], NaN), `throws Error: Unsupported parameter value`],
  [() => math.norm(math.matrix([3, 4]), NaN), `throws Error: Unsupported parameter value`],
  [() => math.norm([3, 4], math.norm([NaN], 1)), `throws Error: Unsupported parameter value`]
]

// p is infinite or a string: only three names are known, numeric strings are not converted
const names = [
  [() => math.norm([3, 4], Infinity), `4`],
  [() => math.norm([3, 4], -Infinity), `3`],
  [() => math.norm([3, 4], `inf`), `4`],
  [() => math.norm([3, 4], `-inf`), `3`],
  [() => math.norm([3, 4], `fro`), `5`],
  [() => math.norm([3, 4], `2`), `throws Error: Unsupported parameter value`],
  [() => math.norm([3, 4], `NaN`), `throws Error: Unsupported parameter value`],
  [() => math.norm([3, 4], ``), `throws Error: Unsupported parameter value`]
]

// p is a BigNumber: accepted by the signature, but not supported for a vector
const bigNumbers = [
  [() => math.norm([3, 4], math.bignumber(2)), `throws Error: Unsupported parameter value`],
  [() => math.norm([3, 4], math.bignumber(0)), `throws Error: Unsupported parameter value`],
  [() => math.norm([3, 4], math.bignumber(NaN)), `throws Error: Unsupported parameter value`],
  [() => math.norm([3, 4], math.bignumber(Infinity)), `throws Error: Unsupported parameter value`]
]

// p is a type that is converted before it gets to norm
const converted = [
  [() => math.norm([3, 4], true), `7`],
  [() => math.norm([3, 4], false), `Infinity`],
  [() => math.norm([3, 4], 2n), `5`],
  [() => math.norm([3, 4], 0n), `Infinity`],
  [() => math.norm([3, 4], math.fraction(1, 2)), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`]
]

// p is a type that is refused before it gets to norm
const refused = [
  [() => math.norm([3, 4], undefined), `throws TypeError: Unexpected type of argument in function norm (expected: number or BigNumber or string or bigint or Fraction or boolean, actual: identifier | undefined, index: 1)`],
  [() => math.norm([3, 4], null), `throws TypeError: Unexpected type of argument in function norm (expected: number or BigNumber or string or bigint or Fraction or boolean, actual: identifier | null, index: 1)`],
  [() => math.norm([3, 4], new Number(2)), `throws TypeError: Unexpected type of argument in function norm (expected: number or BigNumber or string or bigint or Fraction or boolean, actual: any, index: 1)`], // eslint-disable-line no-new-wrappers
  [() => math.norm([3, 4], [2]), `throws TypeError: Unexpected type of argument in function norm (expected: number or BigNumber or string or bigint or Fraction or boolean, actual: Array, index: 1)`],
  [() => math.norm([3, 4], math.complex(2, 0)), `throws TypeError: Unexpected type of argument in function norm (expected: number or BigNumber or string or bigint or Fraction or boolean, actual: Complex, index: 1)`]
]

// one signature taken from the function: p arrives without conversion or type check
const unchecked = [
  [() => math.norm.signatures[`Array,number`]([3, 4], 2), `5`],
  [() => math.norm.signatures[`Array,number`]([3, 4], NaN), `throws Error: Unsupported parameter value`],
  [() => math.norm.signatures[`Array,number`]([3, 4], undefined), `throws Error: Unsupported parameter value`],
  [() => math.norm.signatures[`Array,number`]([3, 4], null), `throws Error: Unsupported parameter value`],
  [() => math.norm.signatures[`Array,number`]([3, 4], true), `throws Error: Unsupported parameter value`],
  [() => math.norm.signatures[`Array,number`]([3, 4], 2n), `throws Error: Unsupported parameter value`],
  [() => math.norm.signatures[`Array,number`]([3, 4], Symbol(`p`)), `throws Error: Unsupported parameter value`],
  [() => math.norm.signatures[`Array,number`]([3, 4], new Number(2)), `throws Error: Unsupported parameter value`], // eslint-disable-line no-new-wrappers
  [() => math.norm.signatures[`Array,number`]([3, 4], [2]), `throws Error: Unsupported parameter value`],
  [() => math.norm.signatures[`Array,number`]([3, 4], { valueOf () { throw new Error(`valueOf was called`) } }), `throws Error: Unsupported parameter value`],
  [() => math.norm.signatures[`Array,number`]([3, 4], math.fraction(2)), `throws Error: Unsupported parameter value`]
]

// vectors of plain numbers: empty, zeros, negative, not finite
const vectors = [
  [() => math.norm([], 2), `0`],
  [() => math.norm([], 0), `Infinity`],
  [() => math.norm([], -1), `Infinity`],
  [() => math.norm([0, 0], 2), `0`],
  [() => math.norm([0, 3], -1), `0`],
  [() => math.norm([-3, 4], 3), `4.497941445275415`],
  [() => math.norm([NaN, 4], 1), `NaN`],
  [() => math.norm([NaN, 4], 2), `Complex { re: NaN, im: NaN }`],
  [() => math.norm([NaN, 4], 0), `Infinity`],
  [() => math.norm([Infinity, 4], 2), `Infinity`],
  [() => math.norm([Infinity, 4], -1), `4`],
  [() => math.norm([1e200, 1e200], 2), `Infinity`]
]

// vectors that hold other types; with p = 0 the elements are not looked at
const elements = [
  [() => math.norm([true, false], 2), `1`],
  [() => math.norm([`3`, `4`], 2), `5`],
  [() => math.norm([`a`], 2), `throws Error: Cannot convert "a" to a number`],
  [() => math.norm([`a`], 0), `Infinity`],
  [() => math.norm([`a`], NaN), `throws Error: Unsupported parameter value`],
  [() => math.norm([null], 2), `throws TypeError: Unexpected type of argument in function abs (expected: number or Complex or BigNumber or bigint or Fraction or Unit or Array or Matrix or string or boolean, actual: identifier | null, index: 0)`],
  [() => math.norm([3n, 4n], 2), `5`],
  [() => math.norm([3n, 4n], -1), `1.7142857142857144`],
  [() => math.norm([math.bignumber(3), math.bignumber(4)], 2), `5`],
  [() => math.norm([math.bignumber(3), math.bignumber(4)], 3), `throws TypeError: Cannot implicitly convert a number with >15 significant digits to BigNumber (value: 0.3333333333333333). Use function bignumber(x) to convert to BigNumber.`],
  [() => math.norm([math.fraction(3), math.fraction(4)], 2), `Fraction { s: 1n, n: 5n, d: 1n }`],
  [() => math.norm([math.fraction(1, 2)], 0.5), `0.5000000000000001`],
  [() => math.norm([math.complex(3, 4), 5], 1), `10`],
  [() => math.norm([math.unit(3, `cm`)], 1), `throws TypeError: Unexpected type of argument in function addScalar (expected: Unit, actual: number, index: 1)`],
  [() => math.norm([math.unit(3, `cm`)], 0), `Infinity`]
]

// other shapes and containers: only one dimension uses the vector norm
const shapes = [
  [() => math.norm(math.matrix([3, 4]), 3), `4.497941445275415`],
  [() => math.norm(math.matrix([3, 4]), 0), `Infinity`],
  [() => math.norm(math.range(1, 4), 2), `3.7416573867739413`],
  [() => math.norm([[3, 4], [0, 1]], 3), `throws Error: Unsupported parameter value 3`],
  [() => math.norm([[3, 4], [0, 1]], NaN), `throws Error: Unsupported parameter value NaN`],
  [() => math.norm(math.sparse([[3], [4]]), NaN), `throws Error: Unsupported parameter value NaN`],
  [() => math.norm([[]], NaN), `throws RangeError: Invalid matrix dimensions`],
  [() => math.norm([[[3, 4]]], NaN), `undefined`],
  [() => math.norm(-3, NaN), `throws TypeError: Too many arguments in function norm (expected: 1, actual: 2)`]
]

// through the expression parser, a chain and other configurations
const expressions = [
  [() => math.evaluate(`norm([3, 4], 3)`), `4.497941445275415`],
  [() => math.evaluate(`norm([3, 4], 0)`), `Infinity`],
  [() => math.evaluate(`norm([3, 4], 0/0)`), `throws Error: Unsupported parameter value`],
  [() => math.evaluate(`norm([3, 4], p)`, { p: NaN }), `throws Error: Unsupported parameter value`],
  [() => math.chain([3, 4]).norm(3).done(), `4.497941445275415`],
  [() => math.chain([3, 4]).norm(NaN).done(), `throws Error: Unsupported parameter value`],
  [() => math.create({ number: `BigNumber` }).evaluate(`norm([3, 4], 2)`), `throws Error: Unsupported parameter value`],
  [() => math.create({ number: `BigNumber` }).evaluate(`norm([3, 4])`), `5`],
  [() => math.create({ number: `bigint` }).evaluate(`norm([3, 4], 2)`), `5`],
  [() => math.create({ absTol: 0.1, relTol: 0.1 }).norm([3, 4], 0.05), `Infinity`]
]

// rotationMatrix takes the norm of its axis, with p left out
const callers = [
  [() => math.rotationMatrix(0, [0, 0, 2]), `[ [ 1, 0, 0 ], [ 0, 1, 0 ], [ 0, 0, 1 ] ]`],
  [() => math.rotationMatrix(0, [0, 0, 0]), `throws RangeError: Rotation around zero vector`],
  [() => math.rotationMatrix(0, [NaN, 0, 1]), `[ [ NaN, NaN, NaN ], [ NaN, NaN, NaN ], [ NaN, NaN, NaN ] ]`]
]

for (const [call, expected] of [
  ...numbers, ...edges, ...nan, ...names, ...bigNumbers, ...converted, ...refused,
  ...unchecked, ...vectors, ...elements, ...shapes, ...expressions, ...callers
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
