// Records what the NaN checks in src/utils/number.js do with values that a math instance
// does not pass on. Its format function answers for NaN, Infinity and everything that
// isNaN() takes for NaN or refuses, before it calls toEngineering, toFixed, toExponential
// or toPrecision, and rounding only calls toFixed with numbers.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { nearlyEqual, toEngineering, toExponential, toFixed, toPrecision } from '../../src/utils/number.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// calls compare with the same object on both sides
const withItself = (value, compare) => compare(value, value)

// numbers that are not finite
const notFinite = [
  [() => toEngineering(NaN), `'NaN'`],
  [() => toEngineering(-Infinity, 3), `'-Infinity'`],
  [() => toExponential(NaN, 3), `'NaN'`],
  [() => toExponential(Infinity), `'Infinity'`],
  [() => toPrecision(NaN), `'NaN'`],
  [() => toPrecision(-Infinity, 3), `'-Infinity'`]
]

// values that isNaN() takes for NaN and Number.isNaN() does not
const convertedToNaN = [
  [() => toEngineering(undefined), `'undefined'`],
  [() => toEngineering(`abc`), `'abc'`],
  [() => toFixed(undefined, 2), `'undefined'`],
  [() => toFixed({}), `'[object Object]'`],
  [() => toExponential(undefined), `'undefined'`],
  [() => toExponential(`abc`, 3), `'abc'`],
  [() => toExponential({}), `'[object Object]'`],
  [() => toExponential([1, 2]), `'1,2'`],
  [() => toPrecision(undefined), `'undefined'`],
  [() => toPrecision(`abc`, 3), `'abc'`]
]

// bigints, with and without a precision, and one too large for a number
const bigints = [
  [() => toEngineering(5n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => toFixed(5n, 2), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => toExponential(5n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => toExponential(-1250n, 2), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => toExponential(0n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => toExponential(10n ** 309n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => toPrecision(5n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => toPrecision(1234567n, 3), `throws TypeError: Cannot convert a BigInt value to a number`]
]

// other values that can not be converted to a number
const notConvertible = [
  [() => toEngineering(Symbol(`x`)), `throws TypeError: Cannot convert a Symbol value to a number`],
  [() => toFixed(Symbol(`x`)), `throws TypeError: Cannot convert a Symbol value to a number`],
  [() => toExponential(Symbol(`x`)), `throws TypeError: Cannot convert a Symbol value to a number`],
  [() => toPrecision(Symbol(`x`)), `throws TypeError: Cannot convert a Symbol value to a number`],
  [() => toEngineering(Object.create(null)), `throws TypeError: Cannot convert object to primitive value`],
  [() => toFixed({ valueOf () { throw new RangeError(`no value`) } }), `throws RangeError: no value`],
  [() => toExponential({ valueOf () { throw new RangeError(`no value`) } }), `throws RangeError: no value`],
  [() => toPrecision({ valueOf: () => 5n }), `throws TypeError: Cannot convert a BigInt value to a number`]
]

// nearlyEqual with values that a Complex number can not show: two bigints that differ,
// the same object twice, and a second value that is not looked at
const compared = [
  [() => nearlyEqual(5n, 6n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => nearlyEqual(undefined, null), `false`],
  [() => nearlyEqual(undefined, 5n), `false`],
  [() => nearlyEqual(`abc`, Symbol(`x`)), `false`],
  [() => withItself({}, nearlyEqual), `false`],
  [() => withItself(Object.create(null), nearlyEqual), `throws TypeError: Cannot convert object to primitive value`],
  [() => nearlyEqual(), `false`]
]

// the tolerances are checked before the values
const tolerances = [
  [() => nearlyEqual(NaN, NaN, 0), `throws Error: Relative tolerance must be greater than 0`],
  [() => nearlyEqual(5n, 5n, 1e-8, -1), `throws Error: Absolute tolerance must be at least 0`]
]

for (const [call, expected] of [
  ...notFinite,
  ...convertedToNaN,
  ...bigints,
  ...notConvertible,
  ...compared,
  ...tolerances
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
