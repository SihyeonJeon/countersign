/* eslint quotes: "off" -- recorded texts are template literals */
// What the bitwise functions do with BigNumbers today, through the public entry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const big = math.bignumber

// a BigNumber prints like a number; the rows with toJSON() show the type
function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// NaN on either side of and, or, xor
const nanOperand = [
  [() => math.bitAnd(big(NaN), big(1)).toJSON(), `{ mathjs: 'BigNumber', value: 'NaN' }`],
  [() => math.bitAnd(big(5), big(NaN)), `NaN`],
  [() => math.bitOr(big(NaN), big(1)).toJSON(), `{ mathjs: 'BigNumber', value: 'NaN' }`],
  [() => math.bitOr(big(5), big(NaN)), `NaN`],
  [() => math.bitXor(big(NaN), big(1)).toJSON(), `{ mathjs: 'BigNumber', value: 'NaN' }`],
  [() => math.bitXor(big(5), big(NaN)), `NaN`],
  [() => math.bitXor(big(NaN), big(NaN)), `NaN`]
]

// NaN wins from the values that have a shortcut of their own
const nanBeforeShortcut = [
  [() => math.bitAnd(big(0), big(NaN)), `NaN`],
  [() => math.bitAnd(big(NaN), big(-1)), `NaN`],
  [() => math.bitOr(big(NaN), big(-1)), `NaN`],
  [() => math.bitOr(big(NaN), big(Infinity)), `NaN`],
  [() => math.bitXor(big(NaN), big(0)), `NaN`],
  [() => math.bitXor(big(-Infinity), big(NaN)), `NaN`]
]

// a fraction is refused before NaN is looked at
const fractions = [
  [() => math.bitAnd(big(1.5), big(NaN)), `throws Error: Integers expected in function bitAnd`],
  [() => math.bitOr(big(NaN), big(1.5)), `throws Error: Integers expected in function bitOr`],
  [() => math.bitXor(big(NaN), big(-0.5)), `throws Error: Integers expected in function bitXor`],
  [() => math.leftShift(big(1), big(-1.5)), `throws Error: Integers expected in function leftShift`],
  [() => math.rightArithShift(big(1.5), big(-1)), `throws Error: Integers expected in function rightArithShift`]
]

// left shift: NaN, a negative count, zeros and infinities
const leftShifts = [
  [() => math.leftShift(big(NaN), big(2)).toJSON(), `{ mathjs: 'BigNumber', value: 'NaN' }`],
  [() => math.leftShift(big(2), big(NaN)), `NaN`],
  [() => math.leftShift(big(2), big(-1)).toJSON(), `{ mathjs: 'BigNumber', value: 'NaN' }`],
  [() => math.leftShift(big(2), big(-Infinity)), `NaN`],
  [() => math.leftShift(big(0), big(-1)), `NaN`],
  [() => math.leftShift(big(NaN), big(0)), `NaN`],
  [() => math.leftShift(big(3), big(-0)), `3`],
  [() => math.leftShift(big(0), big(Infinity)), `0`],
  [() => math.leftShift(big(Infinity), big(0)), `Infinity`],
  [() => math.leftShift(big(Infinity), big(Infinity)).toJSON(), `{ mathjs: 'BigNumber', value: 'NaN' }`],
  [() => math.leftShift(big(-Infinity), big(Infinity)), `NaN`],
  [() => math.leftShift(big(-Infinity), big(3)), `-Infinity`],
  [() => math.leftShift(big(-3), big(Infinity)), `-Infinity`],
  [() => math.leftShift(big(3), big(54)), `54043195528445952`],
  [() => math.leftShift(big(3), big(55)), `108086391056891904`]
]

// right shift: the same kinds; only a positive infinity by infinity is NaN
const rightShifts = [
  [() => math.rightArithShift(big(NaN), big(2)).toJSON(), `{ mathjs: 'BigNumber', value: 'NaN' }`],
  [() => math.rightArithShift(big(2), big(NaN)), `NaN`],
  [() => math.rightArithShift(big(2), big(-1)).toJSON(), `{ mathjs: 'BigNumber', value: 'NaN' }`],
  [() => math.rightArithShift(big(2), big(-Infinity)), `NaN`],
  [() => math.rightArithShift(big(0), big(-1)), `NaN`],
  [() => math.rightArithShift(big(3), big(-0)), `3`],
  [() => math.rightArithShift(big(0), big(Infinity)), `0`],
  [() => math.rightArithShift(big(Infinity), big(0)), `Infinity`],
  [() => math.rightArithShift(big(Infinity), big(Infinity)).toJSON(), `{ mathjs: 'BigNumber', value: 'NaN' }`],
  [() => math.rightArithShift(big(-Infinity), big(Infinity)), `-1`],
  [() => math.rightArithShift(big(5), big(Infinity)), `0`],
  [() => math.rightArithShift(big(-5), big(Infinity)), `-1`],
  [() => math.rightArithShift(big(Infinity), big(3)), `Infinity`],
  [() => math.rightArithShift(big(-5), big(1)), `-3`],
  [() => math.rightArithShift(big(-5), big(55)), `-1`]
]

// integers whose decimal digits are read one by one: every digit, signs, zeros, lengths
const digits = [
  [() => math.bitAnd(big(9), big(6)), `0`],
  [() => math.bitXor(big(5), big(4)).toJSON(), `{ mathjs: 'BigNumber', value: '1' }`],
  [() => math.bitAnd(big(1234567890), big(9876543210)), `1217397442`],
  [() => math.bitOr(big(1234567890), big(9876543210)), `9893713658`],
  [() => math.bitXor(big(1234567890), big(9876543210)), `8676316216`],
  [() => math.bitAnd(big(-10), big(-7)), `-16`],
  [() => math.bitOr(big(-10), big(7)), `-9`],
  [() => math.bitXor(big(10), big(-7)), `-13`],
  [() => math.bitAnd(big(-9999999), big(10000000)), `128`],
  [() => math.bitAnd(big(10000001), big(20000003)), `1049601`],
  [() => math.bitAnd(big(`1e30`), big(`1e20`)), `4775025240675713024`],
  [() => math.bitAnd(big(`0b1100`), big(`0xa`)), `8`],
  [() => math.bitAnd(big(2).pow(100).plus(1), big(3)), `1`],
  [() => math.bitXor(big(2).pow(200).plus(1), big(`1e25`)), `1.606938044258990275541962092341162612522202993782792835301377e+60`]
]

// shortcuts that answer without reading digits
const shortcuts = [
  [() => math.bitAnd(big(Infinity), big(-Infinity)), `0`],
  [() => math.bitAnd(big(1), big(Infinity)), `1`],
  [() => math.bitOr(big(Infinity), big(-5)), `-1`],
  [() => math.bitXor(big(Infinity), big(-Infinity)), `-1`],
  [() => math.bitXor(big(-3), big(-3)), `0`],
  [() => math.bitXor(big(-1), big(6)), `-7`]
]

// one BigNumber with another type that is converted to BigNumber
const converted = [
  [() => math.bitAnd(big(5), NaN), `NaN`],
  [() => math.bitOr(NaN, big(5)), `NaN`],
  [() => math.bitXor(big(NaN), 3n), `NaN`],
  [() => math.bitAnd(big(5), 3n), `1`],
  [() => math.bitOr(big(NaN), true), `NaN`],
  [() => math.bitXor(big(6), true), `7`],
  [() => math.bitAnd(big(5), `NaN`), `NaN`],
  [() => math.bitAnd(big(5), `3`), `1`],
  [() => math.leftShift(1, big(-1)), `NaN`],
  [() => math.leftShift(big(1), `-1`), `NaN`],
  [() => math.rightArithShift(Infinity, big(Infinity)), `NaN`],
  [() => math.rightArithShift(big(5), -1n), `NaN`]
]

// one BigNumber with something that cannot be converted
const refused = [
  [() => math.bitAnd(big(NaN), `abc`), `throws Error: Cannot convert "abc" to BigNumber`],
  [() => math.bitAnd(big(NaN), 1 / 3), `throws TypeError: Cannot implicitly convert a number with >15 significant digits to BigNumber (value: 0.3333333333333333). Use function bignumber(x) to convert to BigNumber.`],
  [() => math.bitOr(big(NaN), math.fraction(1, 2)), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => math.bitXor(big(NaN), null), `throws TypeError: Unexpected type of argument in function bitXor (expected: BigNumber or number or bigint or Fraction or string or boolean or Array or DenseMatrix or SparseMatrix or Matrix, actual: identifier | null, index: 1)`],
  [() => math.leftShift(big(NaN)), `throws TypeError: Too few arguments in function leftShift (expected: BigNumber or Array or DenseMatrix or SparseMatrix or number or bigint or Fraction or string or boolean or Matrix, index: 1)`],
  [() => math.rightArithShift(big(NaN), 1, 2), `throws TypeError: Too many arguments in function rightArithShift (expected: 2, actual: 3)`]
]

// arrays and matrices, element by element
const collections = [
  [() => math.bitAnd([big(NaN), big(6)], big(3)), `[ NaN, 2 ]`],
  [() => math.bitAnd([[big(NaN)], [big(6)]], [big(3), big(5)]), `[ [ NaN, NaN ], [ 2, 4 ] ]`],
  [() => math.bitOr(math.matrix([big(NaN), big(6)]), [big(3), big(NaN)]), `DenseMatrix { _data: [ NaN, NaN ], _size: [ 2 ], _datatype: undefined }`],
  [() => math.bitAnd(math.sparse([[big(NaN), big(0)], [big(6), big(5)]]), big(3)).toArray(), `[ [ NaN, 0 ], [ 2, 1 ] ]`],
  [() => math.bitXor(math.sparse([[big(NaN), big(0)], [big(6), big(5)]]), big(3)).toArray(), `[ [ NaN, 3 ], [ 5, 6 ] ]`],
  [() => math.leftShift(math.sparse([[big(1), big(0)]]), big(-1)).toArray(), `[ [ NaN, 0 ] ]`],
  [() => math.leftShift(big(1), [big(NaN), big(-1), big(2)]), `[ NaN, NaN, 4 ]`],
  [() => math.leftShift(big(0), [big(NaN), big(-1)]), `[ 0, 0 ]`],
  [() => math.leftShift([big(NaN), big(6)], big(0)), `[ NaN, 6 ]`],
  [() => math.rightArithShift([big(Infinity), big(-6), big(0)], big(Infinity)), `[ NaN, -1, 0 ]`],
  [() => math.rightArithShift(big(Infinity), math.matrix([big(1), big(Infinity)])).toArray(), `[ Infinity, NaN ]`]
]

// the expression parser, a chain, and an instance that computes with 5 digits
const parsed = [
  [() => math.evaluate(`bignumber(NaN) & 1`), `NaN`],
  [() => math.evaluate(`x | y`, { x: big(12), y: big(NaN) }), `NaN`],
  [() => math.evaluate(`bignumber(12) ^| 10`), `6`],
  [() => math.evaluate(`bignumber(1) << -1`), `NaN`],
  [() => math.evaluate(`bignumber(Infinity) >> Infinity`), `NaN`],
  [() => math.chain(big(NaN)).bitOr(1).done(), `NaN`],
  [() => math.create({ number: `BigNumber`, precision: 5 }).evaluate(`[NaN & 1, 123456789 | 2, 123456 << 3]`).toArray(), `[ NaN, 123456791, 987650 ]`]
]

const rows = [
  ...nanOperand, ...nanBeforeShortcut, ...fractions, ...leftShifts, ...rightShifts, ...digits,
  ...shortcuts, ...converted, ...refused, ...collections, ...parsed
]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
