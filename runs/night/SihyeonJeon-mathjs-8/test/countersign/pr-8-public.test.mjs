import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

// The changed lines are the two places where invmod answers NaN: a modulus
// that is zero, and arguments that have a common divisor.
const { invmod, bignumber, fraction, complex, evaluate, typeOf } = math

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// modulus zero: every numeric type, and every type of the first argument.
// A BigNumber prints like a number, the types are recorded further below.
const zeroModulus = [
  [() => invmod(1, 0), `NaN`],
  [() => invmod(5, -0), `NaN`],
  [() => invmod(0, 0), `NaN`],
  [() => invmod(1n, 0n), `NaN`],
  [() => invmod(0n, 0n), `NaN`],
  [() => invmod(bignumber(3), bignumber(0)), `NaN`],
  [() => invmod(bignumber(3), bignumber(`-0`)), `NaN`],
  [() => invmod(3, 0n), `NaN`],
  [() => invmod(3n, 0), `NaN`],
  [() => invmod(3, bignumber(0)), `NaN`],
  [() => invmod(bignumber(3), 0), `NaN`],
  [() => invmod(3n, bignumber(0)), `NaN`],
  [() => invmod(bignumber(3), 0n), `NaN`]
]

// modulus that is not zero, but zero or not within the tolerance
const nearZeroModulus = [
  [() => invmod(3, 1e-16), `NaN`],
  [() => invmod(3, -1e-16), `NaN`],
  [() => invmod(3, 1e-15), `NaN`],
  [() => invmod(3, 1.1e-15), `throws Error: Arguments of invmod must be integers, not 3 and 1.1e-15`],
  [() => invmod(3n, 1e-16), `NaN`],
  [() => invmod(bignumber(3), bignumber(`1e-16`)), `NaN`],
  [() => invmod(bignumber(3), bignumber(`1e-14`)), `throws Error: Arguments of invmod must be integers, not 3 and 1e-14`]
]

// common divisor other than 1: every pair of types
const commonDivisor = [
  [() => invmod(8, 12), `NaN`],
  [() => invmod(7, 7), `NaN`],
  [() => invmod(0, 5), `NaN`],
  [() => invmod(-8, 12), `NaN`],
  [() => invmod(8, -12), `NaN`],
  [() => invmod(8n, 12n), `NaN`],
  [() => invmod(0n, 5n), `NaN`],
  [() => invmod(8n, -12n), `NaN`],
  [() => invmod(bignumber(8), bignumber(12)), `NaN`],
  [() => invmod(bignumber(0), bignumber(5)), `NaN`],
  [() => invmod(bignumber(8), bignumber(-12)), `NaN`],
  [() => invmod(8, 12n), `NaN`],
  [() => invmod(8n, 12), `NaN`],
  [() => invmod(8, bignumber(12)), `NaN`],
  [() => invmod(bignumber(8), 12), `NaN`],
  [() => invmod(8n, bignumber(12)), `NaN`],
  [() => invmod(bignumber(8), 12n), `NaN`]
]

// common divisor 1: both checks are passed and there is an inverse
const inverse = [
  [() => invmod(7, 13), `2`],
  [() => invmod(-2, 7), `3`],
  [() => invmod(3, -11), `-7`],
  [() => invmod(5n, 13n), `8n`],
  [() => invmod(5n, -13n), `-5n`],
  [() => invmod(bignumber(13), bignumber(25)), `2`],
  [() => invmod(bignumber(3), bignumber(-11)), `-7`],
  [() => invmod(5, 37n), `15n`],
  [() => invmod(12n, 37), `34n`],
  [() => invmod(4, bignumber(15)), `4`],
  [() => invmod(bignumber(44), 7), `4`],
  [() => invmod(10n, bignumber(37)), `26`],
  [() => invmod(bignumber(2), 37n), `19`]
]

// modulus 1 or -1: the first argument is reduced to 0, the divisor is still 1
const unitModulus = [
  [() => invmod(5, 1), `0`],
  [() => invmod(5, -1), `0`],
  [() => invmod(5n, 1n), `0n`],
  [() => invmod(5n, -1n), `0n`],
  [() => invmod(bignumber(5), bignumber(1)), `0`],
  [() => invmod(bignumber(5), bignumber(-1)), `0`]
]

// integers beyond what a number or 64 digits can hold
const large = [
  [() => invmod(2, 2 ** 53), `NaN`],
  [() => invmod(3, 1e20), `NaN`],
  [() => invmod(1e300, 7), `NaN`],
  [() => invmod(3n, 10n ** 40n), `6666666666666666666666666666666666666667n`],
  [() => invmod(2n ** 64n, 3), `1n`],
  [() => invmod(3, 2n ** 64n), `12297829382473034411n`],
  [() => invmod(bignumber(3), bignumber(`1e40`)), `6.666666666666666666666666666666666666667e+39`],
  [() => invmod(bignumber(2), bignumber(`1e40`)), `NaN`],
  [() => invmod(bignumber(`1e70`), bignumber(7)), `NaN`],
  [() => invmod(2 ** 53, bignumber(7)), `throws TypeError: Cannot implicitly convert a number with >15 significant digits to BigNumber (value: 9007199254740992). Use function bignumber(x) to convert to BigNumber.`]
]

// the type of the answer: NaN is a number, also for bigint and BigNumber
const types = [
  [() => typeOf(invmod(bignumber(3), bignumber(0))), `'number'`],
  [() => typeOf(invmod(bignumber(8), bignumber(12))), `'number'`],
  [() => typeOf(invmod(bignumber(3), bignumber(11))), `'BigNumber'`],
  [() => typeOf(invmod(3n, 0n)), `'number'`],
  [() => typeOf(invmod(8n, 12n)), `'number'`],
  [() => typeOf(invmod(8, bignumber(12))), `'number'`]
]

// not an integer, or an integer only within the tolerance. The arguments are
// checked before the modulus is compared with zero.
const notInteger = [
  [() => invmod(2.3, 0), `throws Error: Arguments of invmod must be integers, not 2.3 and 0`],
  [() => invmod(2, 4.1), `throws Error: Arguments of invmod must be integers, not 2 and 4.1`],
  [() => invmod(NaN, 0), `throws Error: Arguments of invmod must be integers, not NaN and 0`],
  [() => invmod(3, NaN), `throws Error: Arguments of invmod must be integers, not 3 and NaN`],
  [() => invmod(Infinity, 0), `throws Error: Arguments of invmod must be integers, not Infinity and 0`],
  [() => invmod(3, Infinity), `throws Error: Arguments of invmod must be integers, not 3 and Infinity`],
  [() => invmod(bignumber(2.5), 0n), `throws Error: Arguments of invmod must be integers, not 2.5 and 0`],
  [() => invmod(bignumber(3), bignumber(NaN)), `throws Error: Arguments of invmod must be integers, not 3 and NaN`],
  [() => invmod(1 + 1e-14, 0), `NaN`],
  [() => invmod(1 + 1e-14, 6), `throws Error: Parameters in function xgcd must be integer numbers`],
  [() => invmod(5, 6 + 1e-13), `throws Error: Parameters in function xgcd must be integer numbers`],
  [() => invmod(1 + 1e-14, 6n), `throws Error: xgcd: first argument 1.00000000000001 not an integer`],
  [() => invmod(5n, 6 + 1e-13), `throws Error: Parameters in function xgcd must be integer numbers`],
  [() => invmod(bignumber(`1.00000000000001`), bignumber(6)), `throws Error: Parameters in function xgcd must be integer numbers`]
]

// strings and booleans are converted
const converted = [
  [() => invmod(`7`, `15`), `13`],
  [() => invmod(`3`, `0`), `NaN`],
  [() => invmod(`3`, ``), `NaN`],
  [() => invmod(3n, `0`), `NaN`],
  [() => invmod(bignumber(3), `-0`), `NaN`],
  [() => invmod(`8`, 12n), `NaN`],
  [() => invmod(`a`, 0), `throws Error: Cannot convert "a" to a number`],
  [() => invmod(3, `0n`), `throws Error: Cannot convert "0n" to a number`],
  [() => invmod(true, false), `NaN`],
  [() => invmod(false, 5), `NaN`],
  [() => invmod(false, true), `0`]
]

// types and numbers of arguments that are refused
const refused = [
  [() => invmod(fraction(3), 0), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => invmod(3, fraction(0)), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => invmod(complex(3, 0), 0), `throws TypeError: Unexpected type of argument in function invmod (expected: number or BigNumber or bigint or Fraction or string or boolean, actual: Complex, index: 0)`],
  [() => invmod(3, complex(0, 0)), `throws TypeError: Unexpected type of argument in function invmod (expected: number or BigNumber or bigint or Fraction or string or boolean, actual: Complex, index: 1)`],
  [() => invmod(3, null), `throws TypeError: Unexpected type of argument in function invmod (expected: number or BigNumber or bigint or Fraction or string or boolean, actual: identifier | null, index: 1)`],
  [() => invmod([3, 8], 12), `throws TypeError: Unexpected type of argument in function invmod (expected: number or BigNumber or bigint or Fraction or string or boolean, actual: Array, index: 0)`],
  [() => invmod(3), `throws TypeError: Too few arguments in function invmod (expected: number or BigNumber or bigint or Fraction or string or boolean, index: 1)`],
  [() => invmod(3, 0, 1), `throws TypeError: Too many arguments in function invmod (expected: 2, actual: 3)`]
]

// through the expression parser, a chain and map, where NaN is used further
const callers = [
  [() => evaluate(`invmod(3, 0)`), `NaN`],
  [() => evaluate(`invmod(8, 12) + 1`), `NaN`],
  [() => evaluate(`invmod(bignumber(8), bignumber(12)) * bignumber(2)`), `NaN`],
  [() => evaluate(`isNaN(invmod(a, m))`, { a: 8n, m: 12n }), `true`],
  [() => evaluate(`map([3, 8, 0], f(a) = invmod(a, 12))`), `DenseMatrix {
  _data: [ NaN, NaN, NaN ],
  _size: [ 3 ],
  _datatype: undefined
}`],
  [() => math.chain(3).invmod(0).done(), `NaN`],
  [() => math.map([5, 8], [0, 12], invmod), `[ NaN, NaN ]`]
]

// other settings: the literals of the parser, plain arrays, and tolerances
// that make another modulus zero or another divisor 1
const settings = [
  [() => math.create({ number: `BigNumber` }).evaluate(`[invmod(3, 0), invmod(8, 12), invmod(5, 12)]`).toArray(), `[ NaN, NaN, 5 ]`],
  [() => math.create({ number: `bigint` }).evaluate(`[invmod(3, 0), invmod(8, 12), invmod(5, 12)]`).toArray(), `[ NaN, NaN, 5n ]`],
  [() => math.create({ matrix: `Array` }).invmod(8, 12), `NaN`],
  [() => math.create({ matrix: `Array` }).invmod(5n, 12n), `5n`],
  [() => math.create({ predictable: true }).invmod(8n, 12n), `NaN`],
  [() => math.create({ absTol: 1 }).invmod(5, 1), `NaN`],
  [() => math.create({ absTol: 1 }).invmod(5n, 1n), `0n`],
  [() => math.create({ absTol: 1e-17 }).invmod(3, 1e-16), `throws Error: Arguments of invmod must be integers, not 3 and 1e-16`],
  [() => math.create({ relTol: 0.5 }).invmod(2, 4), `1`],
  [() => math.create({ relTol: 0.5 }).invmod(2n, 4n), `1n`],
  [() => math.create({ relTol: 0.5 }).invmod(bignumber(2), bignumber(4)), `1`],
  [() => math.create({ relTol: 0.5 }).invmod(3, 6), `NaN`]
]

for (const [call, expected] of [
  ...zeroModulus, ...nearZeroModulus, ...commonDivisor, ...inverse,
  ...unitModulus, ...large, ...types, ...notInteger, ...converted,
  ...refused, ...callers, ...settings
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
