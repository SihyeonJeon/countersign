// Records what the exported bitwise() does with operands that bitAnd, bitOr and
// bitXor answer or refuse themselves, so that the public entry never lets them
// reach the changed line.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import Decimal from 'decimal.js'
import { bitAndBigNumber, bitwise } from '../../src/utils/bignumber/bitwise.js'

const and = (a, b) => a & b
const or = (a, b) => a | b
const xor = (a, b) => a ^ b

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// a fraction with two or more digits before the point: the point itself is
// parsed as a digit and gives NaN
const decimalPoint = [
  [() => bitwise(new Decimal(12.5), new Decimal(10), or), `1200000010`],
  [() => bitwise(new Decimal(10), new Decimal(12.5), or), `1200000010`],
  [() => bitwise(new Decimal(12.5), new Decimal(10), and), `0`],
  [() => bitwise(new Decimal(12.5), new Decimal(10), xor), `1200000010`],
  [() => bitwise(new Decimal(12345678.25), new Decimal(1), or), `1234567800000001`]
]

// a fraction with at most one digit before the point: its digits are parsed as
// if there were no point
const noDecimalPoint = [
  [() => bitwise(new Decimal(1.5), new Decimal(0), or), `15000000`],
  [() => bitwise(new Decimal(0.5), new Decimal(0), or), `5000000`],
  [() => bitwise(new Decimal(0.05), new Decimal(0), or), `500000`],
  [() => bitwise(new Decimal(1e-7), new Decimal(0), or), `1`]
]

// a negative fraction is refused by the complement, also after the digits of
// the first operand have been parsed
const negativeFraction = [
  [() => bitwise(new Decimal(-12.5), new Decimal(10), and), `throws Error: Integer expected in function bitNot`],
  [() => bitwise(new Decimal(10), new Decimal(-0.5), and), `throws Error: Integer expected in function bitNot`]
]

// integers that the callers answer without bitwise(): zero, -1, equal operands
const integers = [
  [() => bitwise(new Decimal(0), new Decimal(0), or), `0`],
  [() => bitwise(new Decimal(-0), new Decimal(5), or), `-1`],
  [() => bitwise(new Decimal(0), new Decimal(-5), xor), `-5`],
  [() => bitwise(new Decimal(-1), new Decimal(5), and), `5`],
  [() => bitwise(new Decimal(-1), new Decimal(-1), xor), `0`],
  [() => bitwise(new Decimal(12), new Decimal(12), and), `12`],
  [() => bitwise(new Decimal(12), new Decimal(12), xor), `0`]
]

// another function than and, or, xor, and none
const functions = [
  [() => bitwise(new Decimal(12), new Decimal(10), (a, b) => a & ~b), `4`],
  [() => bitwise(new Decimal(12), new Decimal(10), (a, b) => 1 ^ (a | b)), `-15`],
  [() => bitwise(new Decimal(12), new Decimal(10)), `throws TypeError: func is not a function`]
]

// operands without digits: not finite, or not a BigNumber
const noDigits = [
  [() => bitwise(new Decimal(NaN), new Decimal(5), or), `throws TypeError: Cannot read properties of null (reading '0')`],
  [() => bitwise(new Decimal(5), new Decimal(NaN), or), `throws TypeError: Cannot read properties of null (reading '0')`],
  [() => bitwise(new Decimal(5), new Decimal(-Infinity), or), `throws TypeError: Cannot read properties of null (reading '0')`],
  [() => bitwise(12, 10, or), `throws TypeError: Cannot read properties of undefined (reading '0')`],
  [() => bitwise(new Decimal(12), 10, or), `throws TypeError: Cannot read properties of undefined (reading '0')`],
  [() => bitAndBigNumber(new Decimal(12), 10), `throws TypeError: y.isFinite is not a function`]
]

for (const [call, expected] of [...decimalPoint, ...noDecimalPoint, ...negativeFraction, ...integers, ...functions, ...noDigits]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
