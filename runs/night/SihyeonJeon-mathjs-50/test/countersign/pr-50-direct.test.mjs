// Records what the public entry does not show of the NaN results: which
// constructor makes them, what it is given, and what happens to operands that
// the typed functions never pass on.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import Decimal from 'decimal.js'
import {
  bitAndBigNumber, bitOrBigNumber, bitXor, leftShiftBigNumber, rightArithShiftBigNumber
} from '../../src/utils/bignumber/bitwise.js'

const Other = Decimal.clone({ precision: 5 })
const nan = new Decimal(NaN)

// the least a BigNumber needs to reach the changed lines; it keeps the value
// its constructor was given
class Given {
  constructor (value) { this.value = value }
  isFinite () { return Number.isFinite(this.value) }
  isInteger () { return Number.isInteger(this.value) }
  isNaN () { return Number.isNaN(this.value) }
  isNegative () { return this.value < 0 }
  isZero () { return this.value === 0 }
}
const given = value => new Given(value)

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// each changed line gives the constructor the number NaN
const constructed = [
  [() => bitAndBigNumber(given(NaN), given(5)), `Given { value: NaN }`],
  [() => bitOrBigNumber(given(5), given(NaN)), `Given { value: NaN }`],
  [() => bitXor(given(NaN), given(5)), `Given { value: NaN }`],
  [() => leftShiftBigNumber(given(5), given(-1)), `Given { value: NaN }`],
  [() => leftShiftBigNumber(given(Infinity), given(Infinity)), `Given { value: NaN }`],
  [() => rightArithShiftBigNumber(given(5), given(-1)), `Given { value: NaN }`],
  [() => rightArithShiftBigNumber(given(Infinity), given(Infinity)), `Given { value: NaN }`]
]

// the constructor is that of the first operand, also when the second is the NaN
const constructors = [
  [() => bitAndBigNumber(new Other(5), nan).constructor === Other, `true`],
  [() => bitOrBigNumber(new Other(5), nan).constructor === Other, `true`],
  [() => bitXor(new Other(5), nan).constructor === Other, `true`],
  [() => leftShiftBigNumber(new Other(5), nan).constructor === Other, `true`],
  [() => leftShiftBigNumber(new Other(Infinity), new Decimal(Infinity)).constructor === Other, `true`],
  [() => rightArithShiftBigNumber(new Other(5), nan).constructor === Other, `true`],
  [() => rightArithShiftBigNumber(new Other(Infinity), new Decimal(Infinity)).constructor === Other, `true`]
]

// the result is a new object, not the NaN that was passed in
const identity = [
  [() => bitAndBigNumber(nan, nan) === nan, `false`],
  [() => bitOrBigNumber(nan, nan) === nan, `false`],
  [() => bitXor(nan, nan) === nan, `false`],
  [() => leftShiftBigNumber(nan, new Decimal(0)) === nan, `false`],
  [() => rightArithShiftBigNumber(nan, new Decimal(0)) === nan, `false`]
]

// plain values are not converted here
const plain = [
  [() => bitAndBigNumber(NaN, nan), `throws TypeError: x.isFinite is not a function`],
  [() => bitOrBigNumber(nan, NaN), `throws TypeError: y.isFinite is not a function`],
  [() => leftShiftBigNumber(nan, undefined), `throws TypeError: Cannot read properties of undefined (reading 'isFinite')`]
]

for (const [call, expected] of [...constructed, ...constructors, ...identity, ...plain]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
