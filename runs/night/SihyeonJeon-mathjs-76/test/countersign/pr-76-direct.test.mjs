/* eslint quotes: "off" -- recorded texts are template literals */
// What src/utils/bignumber/bitwise.js does today where the public functions do not reach or show it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import Decimal from 'decimal.js'
import {
  bitAndBigNumber, bitOrBigNumber, bitwise, bitXor, leftShiftBigNumber, rightArithShiftBigNumber
} from '../../src/utils/bignumber/bitwise.js'

const Big = Decimal.clone({ precision: 64 })
const Short = Decimal.clone({ precision: 5 })
const big = value => new Big(value)
const short = value => new Short(value)
const and = (a, b) => a & b
const or = (a, b) => a | b

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// NaN is made by the class of the first operand, whatever the second one is
const nanClass = [
  [() => bitAndBigNumber(short(NaN), big(1)).constructor.precision, `5`],
  [() => bitOrBigNumber(big(1), short(NaN)).constructor.precision, `64`],
  [() => bitXor(short(1), big(NaN)).constructor.precision, `5`],
  [() => leftShiftBigNumber(short(1), big(-1)).constructor.precision, `5`],
  [() => leftShiftBigNumber(short(Infinity), big(Infinity)).constructor.precision, `5`],
  [() => rightArithShiftBigNumber(short(1), big(NaN)).constructor.precision, `5`],
  [() => rightArithShiftBigNumber(short(Infinity), big(Infinity)).constructor.precision, `5`]
]

// NaN is a new object, not the operand
const nanIdentity = [
  [() => [big(NaN)].map(x => bitAndBigNumber(x, x) === x), `[ false ]`],
  [() => [big(NaN)].map(x => leftShiftBigNumber(x, big(0)) === x), `[ false ]`]
]

// operands that typed-function would have converted or refused
const otherTypes = [
  [() => bitAndBigNumber(big(NaN), 1), `throws TypeError: y.isFinite is not a function`],
  [() => bitOrBigNumber(NaN, big(1)), `throws TypeError: x.isFinite is not a function`],
  [() => bitXor(big(NaN)), `throws TypeError: Cannot read properties of undefined (reading 'isFinite')`],
  [() => leftShiftBigNumber(null, big(1)), `throws TypeError: Cannot read properties of null (reading 'isFinite')`]
]

// bitwise() itself has no check for integers: a decimal point is read as a digit
const decimalPoint = [
  [() => bitwise(big(12.5), big(15), and), `0`],
  [() => bitwise(big(15), big(12.5), or), `1200000015`],
  [() => bitwise(big(1234567.5), big(1234567890), or), `123456618219218`],
  [() => bitwise(big(-12.5), big(15), and), `throws Error: Integer expected in function bitNot`]
]

// below 10 the decimal point is dropped, so 1.5 is read as 15000000 and 0.5 as 5000000
const droppedPoint = [
  [() => bitwise(big(1.5), big(255), and), `192`],
  [() => bitwise(big(0.5), big(255), and), `64`]
]

// bitwise() with values that the callers answer themselves
const noShortcut = [
  [() => bitwise(big(0), big(0), and), `0`],
  [() => bitwise(big(-1), big(6), and), `6`],
  [() => bitwise(big(-1), big(-1), or), `-1`],
  [() => bitwise(big(NaN), big(1), and), `throws TypeError: Cannot read properties of null (reading '0')`],
  [() => bitwise(big(1), big(Infinity), or), `throws TypeError: Cannot read properties of null (reading '0')`]
]

const rows = [...nanClass, ...nanIdentity, ...otherTypes, ...decimalPoint, ...droppedPoint, ...noShortcut]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
