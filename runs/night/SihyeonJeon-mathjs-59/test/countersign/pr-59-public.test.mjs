// Records what pow does with a negative base and an infinite exponent when the
// option predictable is on, and what its callers make of it, as seen through
// the public entry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const predictable = math.create({ predictable: true })
const raw = (...args) => predictable.pow.signatures['number,number'](...args)

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// base below -1 to Infinity, and base between -1 and 0 to -Infinity: these
// take the changed return
const changedReturn = [
  [() => predictable.pow(-2, Infinity), `NaN`],
  [() => predictable.pow(-Infinity, Infinity), `NaN`],
  [() => predictable.pow(-1.0000000000000002, Infinity), `NaN`],
  [() => predictable.pow(-0.5, -Infinity), `NaN`],
  [() => predictable.pow(-0.9999999999999999, -Infinity), `NaN`],
  [() => predictable.pow(-5e-324, -Infinity), `NaN`]
]

// the same exponents with a base on the other side of a bound
const otherBases = [
  [() => predictable.pow(-1, Infinity), `NaN`],
  [() => predictable.pow(-1, -Infinity), `NaN`],
  [() => predictable.pow(-0.5, Infinity), `0`],
  [() => predictable.pow(-2, -Infinity), `0`],
  [() => predictable.pow(-Infinity, -Infinity), `0`],
  [() => predictable.pow(-0, Infinity), `0`],
  [() => predictable.pow(-0, -Infinity), `Infinity`],
  [() => predictable.pow(0.5, -Infinity), `Infinity`],
  [() => predictable.pow(2, Infinity), `Infinity`],
  [() => predictable.pow(NaN, Infinity), `NaN`]
]

// a negative base with an exponent that is not infinite
const otherExponents = [
  [() => predictable.pow(-2, Number.MAX_VALUE), `Infinity`],
  [() => predictable.pow(-0.5, -Number.MAX_VALUE), `Infinity`],
  [() => predictable.pow(-2, 3), `-8`],
  [() => predictable.pow(-8, 1 / 3), `-2`],
  [() => predictable.pow(-8, 2 / 3), `3.9999999999999996`],
  [() => predictable.pow(-2, 1.5), `NaN`],
  [() => predictable.pow(-2, NaN), `NaN`]
]

// without predictable the changed return is skipped
const defaultConfig = [
  [() => math.pow(-2, Infinity), `Complex { re: NaN, im: NaN }`],
  [() => math.pow(-0.5, -Infinity), `Complex { re: NaN, im: NaN }`],
  [() => math.pow(-1, Infinity), `Complex { re: NaN, im: NaN }`],
  [() => math.pow(-0.5, Infinity), `0`],
  [() => math.pow(-2, -Infinity), `0`]
]

// the option is read at each call, and any truthy value turns it on
const configs = [
  [() => { const m = math.create({}); m.config({ predictable: true }); return m.pow(-2, Infinity) }, `NaN`],
  [() => { const m = math.create({ predictable: true }); m.config({ predictable: false }); return m.pow(-2, Infinity) }, `Complex { re: NaN, im: NaN }`],
  [() => math.create({ predictable: `false` }).pow(-2, Infinity), `NaN`],
  [() => math.create({ predictable: 0 }).pow(-2, Infinity), `Complex { re: NaN, im: NaN }`]
]

// strings, bigints and booleans that are converted to numbers first
const converted = [
  [() => predictable.pow(`-2`, Infinity), `NaN`],
  [() => predictable.pow(-2, `Infinity`), `NaN`],
  [() => predictable.pow(`-0.5`, `-Infinity`), `NaN`],
  [() => predictable.pow(` -2 `, Infinity), `NaN`],
  [() => predictable.pow(``, -Infinity), `Infinity`],
  [() => predictable.pow(-2, `text`), `throws Error: Cannot convert "text" to a number`],
  [() => predictable.pow(-2n, Infinity), `NaN`],
  [() => predictable.pow(-1n, Infinity), `NaN`],
  [() => predictable.pow(-(10n ** 17n), Infinity), `throws TypeError: Cannot implicitly convert bigint to number: value is below the min safe integer value (value: -100000000000000000)`],
  [() => predictable.pow(-2n, `Infinity`), `throws Error: Cannot convert "Infinity" to BigInt`],
  [() => predictable.pow(false, -Infinity), `Infinity`],
  [() => predictable.pow(-2, true), `-2`]
]

// types that hold the same values but have their own signature
const otherTypes = [
  [() => predictable.pow(predictable.bignumber(-2), Infinity), `Infinity`],
  [() => predictable.pow(-2, predictable.bignumber(Infinity)), `Infinity`],
  [() => predictable.pow(predictable.bignumber(-0.5), -Infinity), `Infinity`],
  [() => predictable.pow(predictable.complex(-2, 0), Infinity), `Complex { re: NaN, im: NaN }`],
  [() => predictable.pow(predictable.fraction(-2), Infinity), `throws RangeError: The number Infinity cannot be converted to a BigInt because it is not an integer`],
  [() => predictable.pow(predictable.fraction(-2), 0.5), `throws Error: Result of pow is non-rational and cannot be expressed as a fraction`],
  [() => predictable.pow([[-2]], Infinity), `throws TypeError: For A^b, b must be an integer (value is Infinity)`],
  [() => predictable.pow(predictable.matrix([[-2]]), Infinity), `throws TypeError: For A^b, b must be an integer (value is Infinity)`]
]

// arguments that no signature accepts
const refused = [
  [() => predictable.pow(null, Infinity), `throws TypeError: Unexpected type of argument in function pow (expected: number or Complex or BigNumber or bigint or Fraction or Unit or Array or Matrix or string or boolean, actual: identifier | null, index: 0)`],
  [() => predictable.pow(-2, undefined), `throws TypeError: Unexpected type of argument in function pow (expected: number or bigint or string or boolean or BigNumber or Complex or Fraction, actual: identifier | undefined, index: 1)`],
  [() => predictable.pow(-2), `throws TypeError: Too few arguments in function pow (expected: number or bigint or string or boolean or BigNumber or Complex or Fraction, index: 1)`],
  [() => predictable.pow(-2, Infinity, 1), `throws TypeError: Too many arguments in function pow (expected: 2, actual: 3)`]
]

// the number signature called without conversion: the base is compared after
// conversion to a number, the exponent has to be the number itself
const signature = [
  [() => raw(-2, Infinity), `NaN`],
  [() => raw(`-2`, Infinity), `NaN`],
  [() => raw(`-0.5`, -Infinity), `NaN`],
  [() => raw(-2n, Infinity), `NaN`],
  [() => raw([-2], Infinity), `NaN`],
  [() => raw({ valueOf: () => -2 }, Infinity), `NaN`],
  [() => raw(predictable.bignumber(-2), Infinity), `NaN`],
  [() => raw(predictable.fraction(-2), Infinity), `NaN`],
  [() => raw(-2, `Infinity`), `Infinity`],
  [() => raw(-0.5, [-Infinity]), `Infinity`],
  [() => raw(null, -Infinity), `Infinity`],
  [() => raw(undefined, Infinity), `NaN`],
  [() => raw(Symbol(`x`), Infinity), `throws TypeError: Cannot convert a Symbol value to a number`]
]

// units: the value is raised with pow, in the base unit
const units = [
  [() => predictable.pow(predictable.unit(-2, `m`), Infinity).toString(), `'NaN m^Infinity'`],
  [() => predictable.pow(predictable.unit(-2, `m`), Infinity).value, `NaN`],
  [() => predictable.pow(predictable.unit(-50, `cm`), -Infinity).value, `NaN`],
  [() => predictable.pow(predictable.unit(-50, `cm`), Infinity).value, `0`],
  [() => predictable.pow(predictable.unit(-2, `m`), predictable.bignumber(Infinity)).value, `Infinity`],
  [() => predictable.pow(predictable.unit(`m`), Infinity).value, `null`],
  [() => math.pow(math.unit(-2, `m`), Infinity).value, `Complex { re: NaN, im: NaN }`]
]

// dotPow, element by element: arrays, dense and sparse matrices, and the zeros
// that a sparse matrix does not store
const elementwise = [
  [() => predictable.dotPow([-2, -1, -0.5, 0, 2], Infinity), `[ NaN, NaN, 0, 0, Infinity ]`],
  [() => predictable.dotPow([-2, -1, -0.5, 0, 2], -Infinity), `[ 0, NaN, NaN, Infinity, 0 ]`],
  [() => predictable.dotPow(-2, [1, Infinity, -Infinity]), `[ -2, NaN, 0 ]`],
  [() => predictable.dotPow([[-2], [-0.5]], [Infinity, -Infinity]), `[ [ NaN, 0 ], [ 0, NaN ] ]`],
  [() => predictable.dotPow([`-2`, -2n, true], Infinity), `[ NaN, NaN, NaN ]`],
  [() => predictable.dotPow([predictable.bignumber(-2), predictable.complex(-2, 0)], Infinity), `[ Infinity, Complex { re: NaN, im: NaN } ]`],
  [() => predictable.dotPow([predictable.unit(-2, `m`)], Infinity).toString(), `'NaN m^Infinity'`],
  [() => predictable.dotPow(predictable.matrix([-2, -0.5]), predictable.matrix([Infinity, -Infinity])).toArray(), `[ NaN, NaN ]`],
  [() => predictable.dotPow(predictable.sparse([[-2, 0], [0, -0.5]]), Infinity).toArray(), `[ [ NaN, 0 ], [ 0, 0 ] ]`],
  [() => predictable.dotPow(predictable.sparse([[-2, 0], [0, -0.5]]), -Infinity).toArray(), `[ [ 0, Infinity ], [ Infinity, NaN ] ]`],
  [() => predictable.dotPow(-2, predictable.sparse([[Infinity, 0]])).toArray(), `[ [ NaN, 1 ] ]`],
  [() => predictable.dotPow(predictable.sparse([[-2, 0]]), predictable.sparse([[Infinity, 0]])).toArray(), `[ [ NaN, 1 ] ]`],
  [() => math.dotPow([-2, -0.5], Infinity), `[ Complex { re: NaN, im: NaN }, 0 ]`]
]

// the result passed on to other functions
const passedOn = [
  [() => predictable.typeOf(predictable.pow(-2, Infinity)), `'number'`],
  [() => predictable.isNaN(predictable.pow(-2, Infinity)), `true`],
  [() => predictable.format(predictable.pow(-2, Infinity)), `'NaN'`],
  [() => predictable.add(predictable.pow(-2, Infinity), 1), `NaN`],
  [() => predictable.chain(-2).pow(Infinity).done(), `NaN`],
  [() => predictable.map([-2, -0.5, 2], x => predictable.pow(x, Infinity)), `[ NaN, 0, Infinity ]`]
]

// expressions, also with literals read as another type
const expressions = [
  [() => predictable.evaluate(`(-2)^Infinity`), `NaN`],
  [() => predictable.evaluate(`-2^Infinity`), `-Infinity`],
  [() => predictable.evaluate(`(-0.5)^(-1/0)`), `NaN`],
  [() => predictable.evaluate(`x^y`, { x: -2, y: Infinity }), `NaN`],
  [() => predictable.evaluate(`[-2, -0.5].^Infinity`).toArray(), `[ NaN, 0 ]`],
  [() => predictable.evaluate(`(-2 m)^Infinity`).toString(), `'NaN m^Infinity'`],
  [() => predictable.evaluate(`(-2)^Infinity == NaN`), `false`],
  [() => math.evaluate(`(-2)^Infinity`), `Complex { re: NaN, im: NaN }`],
  [() => math.create({ predictable: true, number: `bigint` }).evaluate(`(-2)^Infinity`), `NaN`],
  [() => math.create({ predictable: true, number: `BigNumber` }).evaluate(`(-2)^Infinity`), `Infinity`],
  [() => math.create({ predictable: true, number: `Fraction` }).evaluate(`(-2)^Infinity`), `throws RangeError: The number Infinity cannot be converted to a BigInt because it is not an integer`]
]

// constant folding in the algebra functions
const algebra = [
  [() => predictable.simplify(`(-2)^Infinity`).toString(), `'NaN'`],
  [() => predictable.simplify(`(-0.5)^x`, { x: -Infinity }).toString(), `'NaN'`],
  [() => predictable.simplifyConstant(`(-2)^Infinity`).toString(), `'NaN'`],
  [() => predictable.simplifyCore(`(-2)^Infinity`).toString(), `'(-2) ^ Infinity'`],
  [() => predictable.rationalize(`(-2)^Infinity`).toString(), `'NaN'`],
  [() => math.simplify(`(-2)^Infinity`).toString(), `throws Error: Cannot convert Complex number to Node`]
]

for (const [call, expected] of [
  ...changedReturn, ...otherBases, ...otherExponents, ...defaultConfig, ...configs, ...converted, ...otherTypes,
  ...refused, ...signature, ...units, ...elementwise, ...passedOn, ...expressions, ...algebra
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
