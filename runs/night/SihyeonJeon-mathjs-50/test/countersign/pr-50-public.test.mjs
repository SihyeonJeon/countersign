// Records when the bitwise functions answer NaN for BigNumbers, and what they
// answer right next to those cases, as seen through the public entry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const big = math.bignumber
const nan = big(NaN)
const bigs = math.create({ number: 'BigNumber' })

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// and, or, xor: NaN on either side wins, also over the operands that otherwise
// decide the result (0, -1, Infinity, the same object)
const logical = [
  [() => math.bitAnd(nan, big(5)), `NaN`],
  [() => math.bitAnd(big(0), nan), `NaN`],
  [() => math.bitAnd(nan, big(-1)), `NaN`],
  [() => math.bitAnd(big(-Infinity), nan), `NaN`],
  [() => math.bitAnd(nan, nan), `NaN`],
  [() => math.bitOr(nan, big(0)), `NaN`],
  [() => math.bitOr(big(-1), nan), `NaN`],
  [() => math.bitOr(nan, big(Infinity)), `NaN`],
  [() => math.bitOr(big(5), nan), `NaN`],
  [() => math.bitOr(nan, nan), `NaN`],
  [() => math.bitXor(big(0), nan), `NaN`],
  [() => math.bitXor(nan, big(-1)), `NaN`],
  [() => math.bitXor(big(Infinity), nan), `NaN`],
  [() => math.bitXor(nan, big(5)), `NaN`],
  [() => math.bitXor(nan, nan), `NaN`]
]

// and, or, xor: the same operands without NaN do not reach the changed lines
const logicalNotNaN = [
  [() => math.bitAnd(big(0), big(5)), `0`],
  [() => math.bitAnd(big(12), big(10)), `8`],
  [() => math.bitAnd(big(Infinity), big(-Infinity)), `0`],
  [() => math.bitOr(big(-1), big(5)), `-1`],
  [() => math.bitOr(big(12), big(10)), `14`],
  [() => math.bitOr(big(Infinity), big(-Infinity)), `-1`],
  [() => math.bitXor(big(5), big(5)), `0`],
  [() => math.bitXor(big(12), big(10)), `6`],
  [() => math.bitXor(big(Infinity), big(-Infinity)), `-1`]
]

// left shift: NaN on either side, and any shift below zero
const leftNaN = [
  [() => math.leftShift(nan, big(2)), `NaN`],
  [() => math.leftShift(nan, big(0)), `NaN`],
  [() => math.leftShift(big(0), nan), `NaN`],
  [() => math.leftShift(big(Infinity), nan), `NaN`],
  [() => math.leftShift(big(5), big(-1)), `NaN`],
  [() => math.leftShift(big(0), big(-1)), `NaN`],
  [() => math.leftShift(big(5), big(-Infinity)), `NaN`]
]

// left shift: two infinities have a NaN of their own; one infinity or a shift
// by zero, negative zero included, has not
const leftInfinite = [
  [() => math.leftShift(big(Infinity), big(Infinity)), `NaN`],
  [() => math.leftShift(big(-Infinity), big(Infinity)), `NaN`],
  [() => math.leftShift(big(Infinity), big(-Infinity)), `NaN`],
  [() => math.leftShift(big(-Infinity), big(2)), `-Infinity`],
  [() => math.leftShift(big(-5), big(Infinity)), `-Infinity`],
  [() => math.leftShift(big(0), big(Infinity)), `0`],
  [() => math.leftShift(big(Infinity), big(0)), `Infinity`],
  [() => math.leftShift(big(5), big(-0)), `5`],
  [() => math.leftShift(big(5), big(1)), `10`]
]

// right shift: NaN on either side, and any shift below zero
const rightNaN = [
  [() => math.rightArithShift(nan, big(2)), `NaN`],
  [() => math.rightArithShift(nan, big(0)), `NaN`],
  [() => math.rightArithShift(nan, big(Infinity)), `NaN`],
  [() => math.rightArithShift(big(0), nan), `NaN`],
  [() => math.rightArithShift(big(-Infinity), nan), `NaN`],
  [() => math.rightArithShift(big(5), big(-1)), `NaN`],
  [() => math.rightArithShift(big(0), big(-1)), `NaN`],
  [() => math.rightArithShift(big(Infinity), big(-Infinity)), `NaN`]
]

// right shift: only Infinity >> Infinity has a NaN of its own
const rightInfinite = [
  [() => math.rightArithShift(big(Infinity), big(Infinity)), `NaN`],
  [() => math.rightArithShift(big(-Infinity), big(Infinity)), `-1`],
  [() => math.rightArithShift(big(5), big(Infinity)), `0`],
  [() => math.rightArithShift(big(-5), big(Infinity)), `-1`],
  [() => math.rightArithShift(big(0), big(Infinity)), `0`],
  [() => math.rightArithShift(big(Infinity), big(2)), `Infinity`],
  [() => math.rightArithShift(big(5), big(-0)), `5`],
  [() => math.rightArithShift(big(-5), big(1)), `-3`]
]

// fractions are refused before NaN or a negative shift is looked at
const fractions = [
  [() => math.bitAnd(nan, big(1.5)), `throws Error: Integers expected in function bitAnd`],
  [() => math.bitOr(big(1.5), nan), `throws Error: Integers expected in function bitOr`],
  [() => math.bitXor(nan, big(1.5)), `throws Error: Integers expected in function bitXor`],
  [() => math.leftShift(big(5), big(-0.5)), `throws Error: Integers expected in function leftShift`],
  [() => math.rightArithShift(big(1.5), big(-1)), `throws Error: Integers expected in function rightArithShift`]
]

// a NaN from each changed line is a BigNumber, not a number; both are printed
// as NaN above
const types = [
  [() => math.bitAnd(nan, big(5)).toJSON(), `{ mathjs: 'BigNumber', value: 'NaN' }`],
  [() => math.bitOr(nan, big(5)).toJSON(), `{ mathjs: 'BigNumber', value: 'NaN' }`],
  [() => math.bitXor(nan, big(5)).toJSON(), `{ mathjs: 'BigNumber', value: 'NaN' }`],
  [() => math.leftShift(big(5), big(-1)).toJSON(), `{ mathjs: 'BigNumber', value: 'NaN' }`],
  [() => math.leftShift(big(Infinity), big(Infinity)).toJSON(), `{ mathjs: 'BigNumber', value: 'NaN' }`],
  [() => math.rightArithShift(big(5), big(-1)).toJSON(), `{ mathjs: 'BigNumber', value: 'NaN' }`],
  [() => math.rightArithShift(big(Infinity), big(Infinity)).toJSON(), `{ mathjs: 'BigNumber', value: 'NaN' }`]
]

// other types beside a BigNumber are converted to one, or refused
const converted = [
  [() => math.bitAnd(big(5), NaN), `NaN`],
  [() => math.bitOr(`NaN`, big(5)), `NaN`],
  [() => math.bitXor(true, nan), `NaN`],
  [() => math.bitAnd(nan, 2n), `NaN`],
  [() => math.leftShift(5, big(-1)), `NaN`],
  [() => math.leftShift(big(Infinity), Infinity), `NaN`],
  [() => math.rightArithShift(big(5), `-1`), `NaN`],
  [() => math.rightArithShift(Infinity, big(Infinity)), `NaN`],
  [() => math.bitAnd(nan, 1 / 3), `throws TypeError: Cannot implicitly convert a number with >15 significant digits to BigNumber (value: 0.3333333333333333). Use function bignumber(x) to convert to BigNumber.`],
  [() => math.bitAnd(nan, math.fraction(1, 2)), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`]
]

// arrays and matrices, element by element; a sparse matrix can skip its zeros,
// and a shift by zero or of zero is answered without looking at the elements
const matrices = [
  [() => math.bitAnd([nan, big(5)], big(3)), `[ NaN, 1 ]`],
  [() => math.bitOr(math.matrix([big(0), big(5)]), nan).valueOf(), `[ NaN, NaN ]`],
  [() => math.bitXor([nan, big(5)], [big(5), big(6)]), `[ NaN, 3 ]`],
  [() => math.leftShift([big(5), nan], big(-1)), `[ NaN, NaN ]`],
  [() => math.leftShift(big(Infinity), [big(-1), big(0), big(Infinity)]), `[ NaN, Infinity, NaN ]`],
  [() => math.leftShift(big(0), [big(-1), nan]), `[ 0, 0 ]`],
  [() => math.rightArithShift([big(5), big(Infinity)], big(Infinity)), `[ 0, NaN ]`],
  [() => math.rightArithShift(big(8), math.matrix([big(-1), big(2)])).valueOf(), `[ NaN, 2 ]`],
  [() => math.bitAnd(math.sparse([[big(5), big(0)]]), nan).valueOf(), `[ [ NaN, 0 ] ]`],
  [() => math.bitOr(math.sparse([[big(5), big(0)]]), nan).valueOf(), `[ [ NaN, NaN ] ]`],
  [() => math.bitXor(math.sparse([[big(5), big(0)]]), nan).valueOf(), `[ [ NaN, NaN ] ]`],
  [() => math.leftShift(math.sparse([[big(5), big(0)]]), big(-1)).valueOf(), `[ [ NaN, 0 ] ]`],
  [() => math.rightArithShift(math.sparse([[big(5), big(0)]]), big(-1)).valueOf(), `[ [ NaN, 0 ] ]`]
]

// expressions, where numbers are BigNumbers by configuration (the constants NaN
// and Infinity stay plain numbers until they meet one), and a chain
const expressions = [
  [() => bigs.evaluate(`5 & NaN`), `NaN`],
  [() => bigs.evaluate(`5 | NaN`), `NaN`],
  [() => bigs.evaluate(`NaN ^| 5`), `NaN`],
  [() => bigs.evaluate(`5 << -1`), `NaN`],
  [() => bigs.evaluate(`bignumber(Infinity) << Infinity`), `NaN`],
  [() => bigs.evaluate(`5 >> -1`), `NaN`],
  [() => bigs.evaluate(`bignumber(Infinity) >> Infinity`), `NaN`],
  [() => math.chain(big(5)).leftShift(-1).bitOr(1).done(), `NaN`]
]

for (const [call, expected] of [
  ...logical, ...logicalNotNaN, ...leftNaN, ...leftInfinite, ...rightNaN,
  ...rightInfinite, ...fractions, ...types, ...converted, ...matrices, ...expressions
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
