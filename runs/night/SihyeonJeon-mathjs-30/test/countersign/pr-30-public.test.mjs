// Records what pow does with a negative base and an infinite exponent, through
// the public entry. The changed line is only reached with predictable: true.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const real = math.create({ predictable: true })
const big = math.create({ predictable: true, number: 'BigNumber' })

function outcome (call) {
  try {
    return inspect(call())
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

// an instance whose configuration is changed after pow has been used
function reconfigured (before, after) {
  const instance = math.create(before)
  instance.pow(-2, Infinity)
  instance.config(after)
  return instance
}

// predictable: x < -1 to Infinity, and -1 < x < 0 to -Infinity
const changedLine = [
  [() => real.pow(-2, Infinity), `NaN`],
  [() => real.pow(-1.0000000000000002, Infinity), `NaN`],
  [() => real.pow(-Number.MAX_VALUE, Infinity), `NaN`],
  [() => real.pow(-Infinity, Infinity), `NaN`],
  [() => real.pow(-0.5, -Infinity), `NaN`],
  [() => real.pow(-0.9999999999999999, -Infinity), `NaN`],
  [() => real.pow(-5e-324, -Infinity), `NaN`]
]

// predictable: bases and exponents just outside those two ranges
const neighbours = [
  [() => real.pow(-1, Infinity), `NaN`],
  [() => real.pow(-1, -Infinity), `NaN`],
  [() => real.pow(-0.9999999999999999, Infinity), `0`],
  [() => real.pow(-2, -Infinity), `0`],
  [() => real.pow(-Infinity, -Infinity), `0`],
  [() => real.pow(-0, Infinity), `0`],
  [() => real.pow(-0, -Infinity), `Infinity`],
  [() => real.pow(0.5, -Infinity), `Infinity`],
  [() => real.pow(1, Infinity), `NaN`],
  [() => real.pow(2, Infinity), `Infinity`],
  [() => real.pow(NaN, Infinity), `NaN`],
  [() => real.pow(-2, NaN), `NaN`],
  [() => real.pow(-2, Number.MAX_VALUE), `Infinity`],
  [() => real.pow(-2, 1025), `-Infinity`],
  [() => real.pow(-2, 0.5), `NaN`],
  [() => real.pow(-8, 1 / 3), `-2`]
]

// predictable: strings, booleans and bigints, which are converted to numbers
const converted = [
  [() => real.pow(`-2`, Infinity), `NaN`],
  [() => real.pow(-2, `Infinity`), `NaN`],
  [() => real.pow(`-0.5`, `-Infinity`), `NaN`],
  [() => real.pow(``, -Infinity), `Infinity`],
  [() => real.pow(`x`, Infinity), `throws Error: Cannot convert "x" to a number`],
  [() => real.pow(true, Infinity), `NaN`],
  [() => real.pow(false, -Infinity), `Infinity`],
  [() => real.pow(-2n, Infinity), `NaN`],
  [() => real.pow(-1n, Infinity), `NaN`],
  [() => real.pow(-(10n ** 20n), Infinity), `throws TypeError: Cannot implicitly convert bigint to number: value is below the min safe integer value (value: -100000000000000000000)`]
]

// predictable: types with a pow of their own, and arguments that are refused
const otherTypes = [
  [() => real.pow(real.bignumber(-2), Infinity), `Infinity`],
  [() => real.pow(-2, real.bignumber(Infinity)), `Infinity`],
  [() => real.pow(real.bignumber(-0.5), -Infinity), `Infinity`],
  [() => real.pow(real.fraction(-2), Infinity), `throws RangeError: The number Infinity cannot be converted to a BigInt because it is not an integer`],
  [() => real.pow(-2, real.fraction(1, 2)), `throws Error: Result of pow is non-rational and cannot be expressed as a fraction`],
  [() => real.pow(real.complex(-2, 0), Infinity), `Complex { re: NaN, im: NaN }`],
  [() => real.pow([[-2]], Infinity), `throws TypeError: For A^b, b must be an integer (value is Infinity)`],
  [() => real.pow(real.matrix([[-2]]), Infinity), `throws TypeError: For A^b, b must be an integer (value is Infinity)`],
  [() => real.pow(null, Infinity), `throws TypeError: Unexpected type of argument in function pow (expected: number or Complex or BigNumber or bigint or Fraction or Unit or Array or Matrix or string or boolean, actual: identifier | null, index: 0)`],
  [() => real.pow(-2), `throws TypeError: Too few arguments in function pow (expected: number or bigint or string or boolean or BigNumber or Complex or Fraction, index: 1)`]
]

// predictable: a unit raises its value with the same function
const units = [
  [() => real.pow(real.unit(-2, 'm'), Infinity).value, `NaN`],
  [() => real.pow(real.unit(-2, 'm'), Infinity).toString(), `'NaN m^Infinity'`],
  [() => real.pow(real.unit(-50, 'cm'), -Infinity).value, `NaN`],
  [() => real.pow(real.unit(2, 'm'), Infinity).value, `Infinity`],
  [() => real.pow(real.unit('m'), Infinity).value, `null`]
]

// predictable: element by element, in arrays and in dense and sparse matrices
const elementwise = [
  [() => real.dotPow(-2, Infinity), `NaN`],
  [() => real.dotPow([-2, -1, -0.5, 0.5, 2], Infinity), `[ NaN, NaN, 0, 0, Infinity ]`],
  [() => real.dotPow([-2, -1, -0.5, 0.5, 2], -Infinity), `[ 0, NaN, NaN, Infinity, 0 ]`],
  [() => real.dotPow(-2, [Infinity, -Infinity, 2]), `[ NaN, 0, 4 ]`],
  [() => real.dotPow([[-2], [-0.5]], [[Infinity, -Infinity]]), `[ [ NaN, 0 ], [ 0, NaN ] ]`],
  [() => real.dotPow(['-2', true, -2n], Infinity), `[ NaN, NaN, NaN ]`],
  [() => real.dotPow(real.unit(-2, 'm'), Infinity).value, `NaN`],
  [() => real.dotPow(real.matrix([-2, 3]), Infinity).toArray(), `[ NaN, Infinity ]`],
  [() => real.dotPow(real.sparse([[-2, 0], [0, 3]]), Infinity).toArray(), `[ [ NaN, 0 ], [ 0, Infinity ] ]`],
  [() => real.dotPow(real.sparse([[-0.5, 0], [0, 3]]), -Infinity).toArray(), `[ [ NaN, Infinity ], [ Infinity, 0 ] ]`],
  [() => real.dotPow(real.sparse([[-2, 0]]), real.sparse([[Infinity, 0]])).toArray(), `[ [ NaN, 1 ] ]`],
  [() => real.dotPow(real.sparse([[-2, 0]]), [[Infinity, 2]]).toArray(), `[ [ NaN, 0 ] ]`],
  [() => real.map([-2, -0.5], [Infinity, -Infinity], real.pow), `[ NaN, NaN ]`]
]

// predictable: expressions, also where numbers are parsed as BigNumber
const expressions = [
  [() => real.evaluate(`(-2)^Infinity`), `NaN`],
  [() => real.evaluate(`-2^Infinity`), `-Infinity`],
  [() => real.evaluate(`(-0.5)^-Infinity`), `NaN`],
  [() => real.evaluate(`(-1/0)^(1/0)`), `NaN`],
  [() => real.evaluate(`pow(-2, Infinity)`), `NaN`],
  [() => real.evaluate(`[-2, 3] .^ Infinity`).toArray(), `[ NaN, Infinity ]`],
  [() => real.evaluate(`(-2 m)^Infinity`).value, `NaN`],
  [() => real.evaluate(`(-2)^Infinity == (-2)^Infinity`), `false`],
  [() => real.evaluate(`isNaN((-2)^Infinity)`), `true`],
  [() => big.evaluate(`(-2)^Infinity`), `Infinity`],
  [() => big.evaluate(`x^y`, { x: -2, y: Infinity }), `NaN`]
]

// predictable: algebra functions that work out constant powers
const algebra = [
  [() => real.simplify('(-2)^Infinity').toString(), `'NaN'`],
  [() => real.simplify('x^y', { x: -0.5, y: -Infinity }).toString(), `'NaN'`],
  [() => real.simplifyConstant('(-2)^Infinity').toString(), `'NaN'`],
  [() => real.simplifyCore('(-2)^Infinity').toString(), `'(-2) ^ Infinity'`],
  [() => real.rationalize('x^y', { x: -2, y: Infinity }).toString(), `'NaN'`],
  [() => real.derivative('x^Infinity', 'x').evaluate({ x: -2 }), `NaN`]
]

// predictable: what a caller can do with the result
const results = [
  [() => real.typeOf(real.pow(-2, Infinity)), `'number'`],
  [() => real.format(real.pow(-2, Infinity)), `'NaN'`],
  [() => real.add(real.pow(-2, Infinity), 1), `NaN`],
  [() => real.chain(-2).pow(Infinity).done(), `NaN`]
]

// the default configuration, and switching predictable on and off
const configurations = [
  [() => math.pow(-2, Infinity), `Complex { re: NaN, im: NaN }`],
  [() => math.pow(-0.5, -Infinity), `Complex { re: NaN, im: NaN }`],
  [() => math.pow(-0.5, Infinity), `0`],
  [() => math.pow(-2, -Infinity), `0`],
  [() => math.pow(2, Infinity), `Infinity`],
  [() => math.pow(math.unit(-2, 'm'), Infinity).value, `Complex { re: NaN, im: NaN }`],
  [() => math.dotPow([-2, -0.5], Infinity), `[ Complex { re: NaN, im: NaN }, 0 ]`],
  [() => reconfigured({}, { predictable: true }).pow(-2, Infinity), `NaN`],
  [() => reconfigured({ predictable: true }, { predictable: false }).pow(-2, Infinity), `Complex { re: NaN, im: NaN }`]
]

for (const [call, expected] of [
  ...changedLine, ...neighbours, ...converted, ...otherTypes, ...units,
  ...elementwise, ...expressions, ...algebra, ...results, ...configurations
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
