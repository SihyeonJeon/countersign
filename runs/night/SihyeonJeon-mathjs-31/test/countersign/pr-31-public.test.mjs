// Records what a math instance does with the values that reach the NaN checks of
// toEngineering, toFixed, toExponential, toPrecision and nearlyEqual (src/utils/number.js).
// Numbers get there directly. Other types get there as a part of a Complex number: its
// constructor keeps re and im as they are, and format and equal hand them on unconverted.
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

// a Complex number with this real part, and 1 as imaginary part
const withRe = (re) => new math.Complex({ re, im: 1 })

// the same for a value that the constructor of Complex refuses, but an assignment does not
const assignRe = (re) => Object.assign(math.complex(0, 1), { re })

// a Range of which the start is replaced
const assignStart = (start) => Object.assign(new math.Range(0, 5), { start })

// numbers in each notation, with the edges of the finite numbers
const formattedNumbers = [
  [() => math.format(12345.678, { notation: `engineering` }), `'12.345678e+3'`],
  [() => math.format(-0, { notation: `engineering` }), `'0e+0'`],
  [() => math.format(Number.MAX_VALUE, { notation: `engineering`, precision: 3 }), `'180e+306'`],
  [() => math.format(-2.5, { notation: `fixed`, precision: 2 }), `'-2.50'`],
  [() => math.format(0, { notation: `fixed` }), `'0'`],
  [() => math.format(1e21, { notation: `fixed` }), `'1000000000000000000000'`],
  [() => math.format(0.00123, { notation: `exponential` }), `'1.23e-3'`],
  [() => math.format(0, { notation: `exponential`, precision: 3 }), `'0.00e+0'`],
  [() => math.format(Number.MIN_VALUE, { notation: `exponential` }), `'5e-324'`],
  [() => math.format(1 / 3, 3), `'0.333'`],
  [() => math.format(-0), `'0'`],
  [() => math.format(Number.MAX_VALUE), `'1.7976931348623157e+308'`],
  [() => math.string(123456), `'1.23456e+5'`]
]

// a Complex number with a part that is not finite
const formattedNotFinite = [
  [() => math.format(withRe(NaN), { notation: `fixed` }), `'NaN + i'`],
  [() => math.format(withRe(Infinity), { notation: `exponential` }), `'Infinity + i'`],
  [() => math.format(withRe(-Infinity), { notation: `engineering` }), `'-Infinity + i'`]
]

// a Complex number with a part that is not a number
const formattedOtherTypes = [
  [() => math.format(withRe(undefined)), `'NaN + i'`],
  [() => math.format(withRe(`abc`), { notation: `fixed` }), `'NaN + i'`],
  [() => math.format(withRe({}), { notation: `exponential` }), `'NaN + i'`],
  [() => math.format(withRe(null)), `'null + i'`],
  [() => math.format(withRe(null), { notation: `exponential` }), `throws SyntaxError: Invalid number null`],
  [() => math.format(withRe(true), { notation: `engineering` }), `'true + i'`],
  [() => math.format(withRe(true), { notation: `exponential` }), `throws SyntaxError: Invalid number true`],
  [() => math.format(withRe(`2.50`)), `'2.5 + i'`],
  [() => math.format(withRe(`2.50`), { notation: `fixed`, precision: 3 }), `'2.50 + i'`],
  [() => math.format(withRe(`2.50`), { notation: `engineering` }), `'2.50 + i'`],
  [() => math.format(withRe(`2.50`), { notation: `exponential` }), `'2.5e+0 + i'`],
  [() => math.format(withRe(``), { notation: `exponential` }), `throws SyntaxError: Invalid number `],
  [() => math.format(withRe(`0x10`), { notation: `exponential` }), `throws SyntaxError: Invalid number 0x10`],
  [() => math.format(withRe(`1e400`), { notation: `exponential` }), `'1e400 + i'`],
  [() => math.format(withRe(`Infinity`), { notation: `exponential` }), `'Infinity + i'`],
  [() => math.format(withRe(math.bignumber(2.5)), { notation: `fixed` }), `'2.5 + i'`],
  [() => math.format(withRe(math.bignumber(2.5)), { notation: `exponential` }), `'2.5e+0 + i'`],
  [() => math.format(withRe(math.fraction(1, 4)), { notation: `exponential` }), `'2.5e-1 + i'`],
  [() => math.format(assignRe(5n)), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.format(assignRe(5n), { notation: `exponential` }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.format(assignRe(Symbol(`x`))), `throws TypeError: Cannot convert a Symbol value to a number`]
]

// a Range formats its start in the same way
const ranges = [
  [() => new math.Range(0.5, Infinity).toString(), `'0.5:Infinity'`],
  [() => assignStart(undefined).toString(), `'NaN:5'`],
  [() => assignStart(`2`).toString(), `'2:5'`],
  [() => assignStart(5n).toString(), `throws TypeError: Cannot convert a BigInt value to a number`],
  // the step is compared with zero before it is checked for NaN
  [() => new math.Range(0, 5, 0), `throws Error: Step must not be zero`],
  [() => new math.Range(0, 5, NaN), `throws TypeError: Parameter step must be numeric, not "NaN"`],
  [() => new math.Range(0, 5, `abc`), `throws TypeError: Parameter step must be numeric, not "abc"`],
  [() => new math.Range(0, 5, 2n), `Range { start: 0, end: 5, step: 2 }`]
]

// rounding calls toFixed, and nearlyEqual on the result
const rounding = [
  [() => math.round(2.5), `3`],
  [() => math.round(-2.345, 2), `-2.35`],
  [() => math.round(NaN), `NaN`],
  [() => math.round(NaN, 2), `NaN`],
  [() => math.round(Infinity), `Infinity`],
  [() => math.round(-Infinity, 15), `-Infinity`],
  [() => math.round(`2.7`), `3`],
  [() => math.round(`abc`), `throws Error: Cannot convert "abc" to a number`],
  [() => math.round(true), `1`],
  [() => math.round(null), `throws TypeError: Unexpected type of argument in function round (expected: number or Complex or BigNumber or bigint or Fraction or Array or Matrix or Unit or DenseMatrix or SparseMatrix or string or boolean, actual: identifier | null, index: 0)`],
  [() => math.floor(NaN), `NaN`],
  [() => math.floor(2.9999999999999996), `3`],
  [() => math.ceil(-Infinity), `-Infinity`],
  [() => math.ceil(NaN, 2), `NaN`]
]

// comparing numbers: near each other, NaN on each side, and infinite
const comparedNumbers = [
  [() => math.equal(0.1 + 0.2, 0.3), `true`],
  [() => math.equal(1, 1.1), `false`],
  [() => math.equal(0, -0), `true`],
  [() => math.equal(NaN, NaN), `false`],
  [() => math.equal(NaN, 1), `false`],
  [() => math.equal(1, NaN), `false`],
  [() => math.equal(Infinity, Infinity), `true`],
  [() => math.equal(Infinity, -Infinity), `false`],
  [() => math.equal(Infinity, NaN), `false`],
  [() => math.unequal(NaN, NaN), `true`],
  [() => math.larger(NaN, 1), `false`],
  [() => math.largerEq(NaN, NaN), `false`],
  [() => math.smaller(1, NaN), `false`],
  [() => math.smallerEq(Infinity, Infinity), `true`],
  [() => math.compare(NaN, NaN), `-1`],
  [() => math.compare(Infinity, 1), `1`],
  [() => math.isPositive(NaN), `false`],
  [() => math.isNegative(-Infinity), `true`],
  [() => math.deepEqual([1, NaN], [1, NaN]), `false`],
  [() => math.equal(math.unit(NaN, `cm`), math.unit(NaN, `cm`)), `false`]
]

// arguments that are converted before they are compared, or refused
const comparedConverted = [
  [() => math.equal(`2`, 2), `true`],
  [() => math.equal(`NaN`, 2), `throws Error: Cannot convert "NaN" to a number`],
  [() => math.equal(true, 1), `true`],
  [() => math.equal(2n, 2), `true`],
  [() => math.equal(2n, NaN), `false`],
  [() => math.larger(undefined, 1), `throws TypeError: Unexpected type of argument in function larger (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`]
]

// Complex numbers with the same value as real part, which is not always a number
const comparedParts = [
  [() => math.equal(withRe(2), withRe(2)), `true`],
  [() => math.equal(withRe(NaN), withRe(NaN)), `false`],
  [() => math.equal(withRe(Infinity), withRe(Infinity)), `true`],
  [() => math.equal(withRe(undefined), withRe(undefined)), `false`],
  [() => math.equal(withRe(null), withRe(null)), `true`],
  [() => math.equal(withRe(true), withRe(true)), `true`],
  [() => math.equal(withRe(`2`), withRe(`2`)), `true`],
  [() => math.equal(withRe(`abc`), withRe(`abc`)), `false`],
  [() => math.equal(withRe({}), withRe({})), `false`],
  [() => math.equal(assignRe(5n), assignRe(5n)), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.equal(assignRe(Symbol.iterator), assignRe(Symbol.iterator)), `throws TypeError: Cannot convert a Symbol value to a number`],
  [() => math.equal(withRe(math.bignumber(2)), withRe(math.bignumber(2))), `false`],
  [() => math.unequal(withRe(undefined), withRe(undefined)), `true`],
  [() => math.deepEqual([withRe(`abc`)], [withRe(`abc`)]), `false`],
  // only the imaginary part is missing
  [() => math.equal(new math.Complex({ re: 1, im: undefined }), new math.Complex({ re: 1, im: undefined })), `false`]
]

// Complex numbers with another value as real part
const comparedMixedParts = [
  [() => math.equal(withRe(undefined), withRe(1)), `false`],
  [() => math.equal(withRe(`2`), withRe(2)), `false`],
  [() => math.equal(withRe(null), withRe(0)), `false`],
  [() => math.equal(assignRe(5n), withRe(5)), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.equal(withRe(5), assignRe(5n)), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.equal(withRe(NaN), assignRe(5n)), `false`],
  [() => math.equal(assignRe(5n), withRe(NaN)), `throws TypeError: Cannot convert a BigInt value to a number`]
]

for (const [call, expected] of [
  ...formattedNumbers,
  ...formattedNotFinite,
  ...formattedOtherTypes,
  ...ranges,
  ...rounding,
  ...comparedNumbers,
  ...comparedConverted,
  ...comparedParts,
  ...comparedMixedParts
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
