// Records what bitAnd, bitOr and bitXor give for BigNumbers, whose decimal
// digits are parsed one by one at the changed line, through the public entry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const lowPrecision = math.create({ precision: 4 })
const bignumbers = math.create({ number: 'BigNumber' })

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// small positive integers: together they hold every digit 0-9, and either
// operand can be the longer one
const small = [
  [() => math.bitAnd(math.bignumber(12), math.bignumber(10)), `8`],
  [() => math.bitOr(math.bignumber(12), math.bignumber(10)), `14`],
  [() => math.bitXor(math.bignumber(12), math.bignumber(10)), `6`],
  [() => math.bitAnd(math.bignumber(9), math.bignumber(6)), `0`],
  [() => math.bitXor(math.bignumber(987), math.bignumber(6543210)), `6542513`],
  [() => math.bitOr(math.bignumber(1), math.bignumber(1024)), `1025`],
  [() => math.bitOr(math.bignumber(1024), math.bignumber(1)), `1025`]
]

// negative integers: the digits of the complement are parsed
const negative = [
  [() => math.bitAnd(math.bignumber(-12), math.bignumber(10)), `0`],
  [() => math.bitAnd(math.bignumber(12), math.bignumber(-10)), `4`],
  [() => math.bitAnd(math.bignumber(-12), math.bignumber(-10)), `-12`],
  [() => math.bitOr(math.bignumber(-12), math.bignumber(10)), `-2`],
  [() => math.bitOr(math.bignumber(12), math.bignumber(-10)), `-2`],
  [() => math.bitOr(math.bignumber(-12), math.bignumber(-10)), `-10`],
  [() => math.bitXor(math.bignumber(-12), math.bignumber(10)), `-2`],
  [() => math.bitXor(math.bignumber(12), math.bignumber(-10)), `-6`],
  [() => math.bitXor(math.bignumber(-12), math.bignumber(-10)), `2`],
  [() => math.bitAnd(math.bignumber(-2), math.bignumber(1000)), `1000`]
]

// around the 7 digits that a BigNumber keeps per word: a second word, zeros
// padded inside a word, and trailing zeros that are not stored
const words = [
  [() => math.bitXor(math.bignumber(9999999), math.bignumber(1)), `9999998`],
  [() => math.bitXor(math.bignumber(10000000), math.bignumber(1)), `10000001`],
  [() => math.bitXor(math.bignumber(10000001), math.bignumber(2)), `10000003`],
  [() => math.bitXor(math.bignumber(30000000000005), math.bignumber(2)), `30000000000007`],
  [() => math.bitXor(math.bignumber(1200000000), math.bignumber(1)), `1200000001`],
  [() => math.bitXor(math.bignumber(-10000000), math.bignumber(1)), `-9999999`],
  [() => math.bitXor(math.bignumber(-10000001), math.bignumber(1)), `-10000002`]
]

// beyond 32 bits, beyond the safe integers and beyond the 64 digit precision
const large = [
  [() => math.bitAnd(math.bignumber(4294967296), math.bignumber(4294967297)), `4294967296`],
  [() => math.bitOr(math.bignumber(`9007199254740993`), math.bignumber(2)), `9007199254740995`],
  [() => math.bitAnd(math.bignumber(`18446744073709551615`), math.bignumber(`12297829382473034410`)), `12297829382473034410`],
  [() => math.bitXor(math.bignumber(`1e31`), math.bignumber(`1e32`)), `9.2546795970570634164077993132032e+31`],
  [() => math.bitAnd(math.bignumber(`-1e31`), math.bignumber(`-1e32`)), `-1.01273397985285317082036849082368e+32`],
  [() => math.bitAnd(math.bignumber(`2.1877409333271352879E+75`), math.bignumber(`-3.220131224058161211554E+42`)), `2.187740933327135287899999999999996863578490213829130431270426161710498840576e+75`],
  [() => math.bitOr(math.bignumber(`1e80`), math.bignumber(1)), `1.00000000000000000000000000000000000000000000000000000000000000000000000000000001e+80`],
  [() => math.bitAnd(math.bignumber(`1e400`), math.bignumber(`1267650600228229401496703205375`)), `0`],
  [() => math.bitOr(math.bignumber(`0xff00`), math.bignumber(`0b1010`)), `65290`],
  [() => math.bitOr(math.bignumber(2).pow(100), math.bignumber(7)), `1.267650600228229401496703205383e+30`]
]

// a configured precision below the number of digits; it is in force again
// after the call
const precision = [
  [() => lowPrecision.bitOr(lowPrecision.bignumber(`123456789`), lowPrecision.bignumber(1024)), `123456789`],
  [() => lowPrecision.bitAnd(lowPrecision.bignumber(`-123456789`), lowPrecision.bignumber(`987654321`)), `948183201`],
  [() => [lowPrecision.bitOr(lowPrecision.bignumber(5), lowPrecision.bignumber(2)), lowPrecision.bignumber(1).div(3)], `[ 7, 0.3333 ]`],
  [() => math.bitXor(lowPrecision.bignumber(`123456789`), math.bignumber(5)), `123456784`]
]

// one BigNumber with another type that is converted to BigNumber
const converted = [
  [() => math.bitAnd(math.bignumber(12), 10), `8`],
  [() => math.bitOr(12, math.bignumber(10)), `14`],
  [() => math.bitXor(math.bignumber(12), -10), `-6`],
  [() => math.bitXor(math.bignumber(12), 10n), `6`],
  [() => math.bitXor(2n ** 70n, math.bignumber(1)), `1.180591620717411303425e+21`],
  [() => math.bitOr(math.bignumber(2), true), `3`],
  [() => math.bitXor(true, math.bignumber(12)), `13`],
  [() => math.bitXor(math.bignumber(12), `10`), `6`],
  [() => math.bitOr(`0x10`, math.bignumber(1)), `17`],
  [() => math.bitXor(JSON.parse(`{"mathjs":"BigNumber","value":"12"}`, math.reviver), 10), `6`]
]

// one BigNumber with a value that is refused before its digits are parsed
const refused = [
  [() => math.bitXor(math.bignumber(12), ` 10\n`), `throws Error: Cannot convert " 10\n" to BigNumber`],
  [() => math.bitXor(math.bignumber(12), ``), `throws Error: Cannot convert "" to BigNumber`],
  [() => math.bitXor(math.bignumber(12), `x`), `throws Error: Cannot convert "x" to BigNumber`],
  [() => math.bitXor(math.bignumber(12), `1.5`), `throws Error: Integers expected in function bitXor`],
  [() => math.bitXor(math.bignumber(12), 2 ** 60), `throws TypeError: Cannot implicitly convert a number with >15 significant digits to BigNumber (value: 1152921504606847000). Use function bignumber(x) to convert to BigNumber.`],
  [() => math.bitXor(math.bignumber(12), math.fraction(10)), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => math.bitXor(math.bignumber(12), math.complex(10, 0)), `throws TypeError: Unexpected type of argument in function bitXor (expected: BigNumber or number or bigint or Fraction or string or boolean or Array or DenseMatrix or SparseMatrix or Matrix, actual: Complex, index: 1)`],
  [() => math.bitAnd(math.bignumber(12.5), math.bignumber(10)), `throws Error: Integers expected in function bitAnd`],
  [() => math.bitOr(math.bignumber(12), math.bignumber(0.5)), `throws Error: Integers expected in function bitOr`]
]

// BigNumbers that are answered without parsing digits
const shortcuts = [
  [() => math.bitAnd(math.bignumber(0), math.bignumber(10)), `0`],
  [() => math.bitOr(math.bignumber(-0), math.bignumber(5)), `5`],
  [() => math.bitOr(math.bignumber(12), math.bignumber(-1)), `-1`],
  [() => math.bitXor(math.bignumber(12), math.bignumber(-1)), `-13`],
  [() => math.bitXor(math.bignumber(12), math.bignumber(12)), `0`],
  [() => math.bitOr(math.bignumber(NaN), math.bignumber(10)), `NaN`],
  [() => math.bitAnd(math.bignumber(Infinity), math.bignumber(10)), `10`],
  [() => math.bitXor(math.bignumber(-Infinity), math.bignumber(10)), `-Infinity`]
]

// arrays and matrices, element by element
const collections = [
  [() => math.bitAnd([math.bignumber(12), math.bignumber(-7)], math.bignumber(10)), `[ 8, 8 ]`],
  [() => math.bitOr(math.bignumber(12), [[1, 2], [3, 4]]), `[ [ 13, 14 ], [ 15, 12 ] ]`],
  [() => math.bitXor([math.bignumber(12), 5], [math.bignumber(10), 3]), `[ 6, 6 ]`],
  [() => math.bitXor(math.matrix([math.bignumber(12)]), math.bignumber(10)).toArray(), `[ 6 ]`],
  [() => math.bitAnd(math.sparse([[math.bignumber(12), 0], [0, math.bignumber(7)]]), math.bignumber(10)).toArray(), `[ [ 8, 0 ], [ 0, 2 ] ]`],
  [() => math.bitOr(math.sparse([[math.bignumber(12), 0]]), math.bignumber(3)).toArray(), `[ [ 15, 3 ] ]`],
  [() => math.bitXor([math.bignumber(12), math.bignumber(1.5)], math.bignumber(10)), `throws Error: Integers expected in function bitXor`]
]

// the operators and functions of the expression parser, and chains
const expressions = [
  [() => math.evaluate(`bignumber(12) & bignumber(10)`), `8`],
  [() => math.evaluate(`bignumber(12) | 3`), `15`],
  [() => math.evaluate(`bignumber(12) ^| -10`), `-6`],
  [() => math.evaluate(`bitAnd(x, y)`, { x: math.bignumber(12), y: math.bignumber(10) }), `8`],
  [() => bignumbers.evaluate(`12 | 3`), `15`],
  [() => bignumbers.evaluate(`~12 & 100`), `96`],
  [() => bignumbers.evaluate(`2^100 ^| 1`), `1.267650600228229401496703205377e+30`],
  [() => bignumbers.evaluate(`12.5 | 3`), `throws Error: Integers expected in function bitOr`],
  [() => math.chain(math.bignumber(12)).bitAnd(10).done(), `8`]
]

for (const [call, expected] of [...small, ...negative, ...words, ...large, ...precision, ...converted, ...refused, ...shortcuts, ...collections, ...expressions]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
