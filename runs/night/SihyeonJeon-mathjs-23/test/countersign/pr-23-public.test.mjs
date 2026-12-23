/* eslint-disable quotes -- recorded texts are template literals on purpose */
// What math.invmod does today, called through the public entry.
import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const { invmod, bignumber, fraction, typeOf, evaluate } = math

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// run a call under other settings, and put the old settings back
function withConfig (options, call) {
  const before = math.config()
  math.config(options)
  try {
    return call()
  } finally {
    math.config(Object.fromEntries(Object.keys(options).map(key => [key, before[key]])))
  }
}

// numbers, modulus zero or so small that it counts as zero
const numberZeroModulus = [
  [() => invmod(3, 0), `NaN`],
  [() => invmod(3, -0), `NaN`],
  [() => invmod(0, 0), `NaN`],
  [() => invmod(3, 1e-16), `NaN`],
  [() => invmod(3, 1e-12), `throws Error: Arguments of invmod must be integers, not 3 and 1e-12`]
]

// numbers, with and without a common divisor
const numbers = [
  [() => invmod(3, 7), `5`],
  [() => invmod(1, 7), `1`],
  [() => invmod(15151, 15122), `10429`],
  [() => invmod(-2, 7), `3`],
  [() => invmod(3, -11), `-7`],
  [() => invmod(6, 9), `NaN`],
  [() => invmod(-6, 9), `NaN`],
  [() => invmod(6, -9), `NaN`],
  [() => invmod(14, 7), `NaN`],
  [() => invmod(0, 7), `NaN`],
  [() => invmod(-0, 7), `NaN`],
  // modulus one: everything is congruent to zero
  [() => invmod(0, 1), `0`],
  [() => invmod(5, 1), `0`],
  [() => invmod(5, -1), `0`],
  // at and beyond the largest safe integer
  [() => invmod(9007199254740991, 9007199254740881), `5649970441610189`],
  [() => invmod(1e300, 7), `NaN`]
]

// numbers that are not integers, or only nearly
const notIntegers = [
  [() => invmod(0.5, 0), `throws Error: Arguments of invmod must be integers, not 0.5 and 0`],
  [() => invmod(3, 7.5), `throws Error: Arguments of invmod must be integers, not 3 and 7.5`],
  [() => invmod(3.0000000000001, 0), `NaN`],
  [() => invmod(3.0000000000001, 7), `throws Error: Parameters in function xgcd must be integer numbers`],
  [() => invmod(3, 7.0000000000001), `throws Error: Parameters in function xgcd must be integer numbers`],
  [() => invmod(NaN, 0), `throws Error: Arguments of invmod must be integers, not NaN and 0`],
  [() => invmod(3, NaN), `throws Error: Arguments of invmod must be integers, not 3 and NaN`],
  [() => invmod(Infinity, 7), `throws Error: Arguments of invmod must be integers, not Infinity and 7`],
  [() => invmod(3, -Infinity), `throws Error: Arguments of invmod must be integers, not 3 and -Infinity`]
]

// bigints: these skip the integer check
const bigints = [
  [() => invmod(3n, 0n), `NaN`],
  [() => invmod(0n, 0n), `NaN`],
  [() => invmod(3n, 7n), `5n`],
  [() => invmod(6n, -17n), `-14n`],
  [() => invmod(0n, 1n), `0n`],
  [() => invmod(0n, 7n), `NaN`],
  [() => invmod(6n, 9n), `NaN`],
  [() => invmod(-6n, 9n), `NaN`],
  [() => invmod(6n, -9n), `NaN`],
  [() => invmod(3n, 10n ** 40n), `6666666666666666666666666666666666666667n`],
  [() => invmod(2n, 10n ** 40n), `NaN`]
]

// BigNumbers
const bigNumbers = [
  [() => invmod(bignumber(3), bignumber(0)), `NaN`],
  [() => invmod(bignumber(3), bignumber(-0)), `NaN`],
  [() => invmod(bignumber(3), bignumber(`1e-16`)), `NaN`],
  [() => invmod(bignumber(3), bignumber(7)), `5`],
  [() => invmod(bignumber(3), bignumber(-11)), `-7`],
  [() => invmod(bignumber(0), bignumber(1)), `0`],
  [() => invmod(bignumber(0), bignumber(7)), `NaN`],
  [() => invmod(bignumber(6), bignumber(9)), `NaN`],
  [() => invmod(bignumber(-6), bignumber(9)), `NaN`],
  [() => invmod(bignumber(3), bignumber(`1e40`)), `6.666666666666666666666666666666666666667e+39`],
  // more digits than the configured precision
  [() => invmod(bignumber(`1e80`), bignumber(7)), `NaN`],
  [() => invmod(bignumber(0.5), bignumber(0)), `throws Error: Arguments of invmod must be integers, not 0.5 and 0`],
  [() => invmod(bignumber(`3.0000000000001`), bignumber(7)), `throws Error: Parameters in function xgcd must be integer numbers`],
  [() => invmod(bignumber(NaN), bignumber(7)), `throws Error: Arguments of invmod must be integers, not NaN and 7`],
  [() => invmod(bignumber(3), bignumber(Infinity)), `throws Error: Arguments of invmod must be integers, not 3 and Infinity`]
]

// two different numeric types
const mixed = [
  [() => invmod(3, 0n), `NaN`],
  [() => invmod(3n, 0), `NaN`],
  [() => invmod(3n, 1e-16), `NaN`],
  [() => invmod(6, 9n), `NaN`],
  [() => invmod(6n, 9), `NaN`],
  [() => invmod(5, 37n), `15n`],
  [() => invmod(12n, 37), `34n`],
  [() => invmod(0.5, 0n), `throws Error: Arguments of invmod must be integers, not 0.5 and 0`],
  [() => invmod(3n, 0.5), `throws Error: Arguments of invmod must be integers, not 3 and 0.5`],
  [() => invmod(7, 2n ** 60n + 1n), `494109216260077276n`],
  [() => invmod(bignumber(3), 0), `NaN`],
  [() => invmod(3, bignumber(0)), `NaN`],
  [() => invmod(bignumber(3), 0n), `NaN`],
  [() => invmod(3n, bignumber(0)), `NaN`],
  [() => invmod(bignumber(6), 9), `NaN`],
  [() => invmod(6, bignumber(9)), `NaN`],
  [() => invmod(bignumber(6), 9n), `NaN`],
  [() => invmod(6n, bignumber(9)), `NaN`],
  // a number with too many digits for a BigNumber fails only after the zero check
  [() => invmod(1234567890123456800, bignumber(0)), `NaN`],
  [() => invmod(1234567890123456800, bignumber(7)), `throws TypeError: Cannot implicitly convert a number with >15 significant digits to BigNumber (value: 1234567890123456800). Use function bignumber(x) to convert to BigNumber.`]
]

// the type of the result, which the printed text does not show for BigNumbers
const resultTypes = [
  [() => typeOf(invmod(bignumber(3), bignumber(0))), `'number'`],
  [() => typeOf(invmod(bignumber(6), bignumber(9))), `'number'`],
  [() => typeOf(invmod(bignumber(3), bignumber(7))), `'BigNumber'`],
  [() => typeOf(invmod(6, bignumber(9))), `'number'`],
  [() => typeOf(invmod(3, bignumber(7))), `'BigNumber'`],
  [() => typeOf(invmod(bignumber(3), 7n)), `'BigNumber'`],
  [() => typeOf(invmod(3n, 0n)), `'number'`],
  [() => typeOf(invmod(6n, 9n)), `'number'`]
]

// strings and booleans are converted to numbers first
const converted = [
  [() => invmod(`3`, `0`), `NaN`],
  [() => invmod(3, ``), `NaN`],
  [() => invmod(`6`, 9), `NaN`],
  [() => invmod(`7`, `15`), `13`],
  [() => invmod(`6`, 9n), `NaN`],
  [() => invmod(`3`, bignumber(0)), `NaN`],
  [() => invmod(`0.5`, 0), `throws Error: Arguments of invmod must be integers, not 0.5 and 0`],
  [() => invmod(`x`, 0), `throws Error: Cannot convert "x" to a number`],
  [() => invmod(`3n`, 0n), `throws Error: Cannot convert "3n" to a number`],
  [() => invmod(3, false), `NaN`],
  [() => invmod(false, 7), `NaN`],
  [() => invmod(true, 7), `1`],
  [() => invmod(3, true), `0`]
]

// arguments that are refused before the changed lines
const refused = [
  [() => invmod(fraction(3), fraction(0)), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => invmod(3, null), `throws TypeError: Unexpected type of argument in function invmod (expected: number or BigNumber or bigint or Fraction or string or boolean, actual: identifier | null, index: 1)`],
  [() => invmod(3, undefined), `throws TypeError: Unexpected type of argument in function invmod (expected: number or BigNumber or bigint or Fraction or string or boolean, actual: identifier | undefined, index: 1)`],
  [() => invmod(3, math.complex(0, 0)), `throws TypeError: Unexpected type of argument in function invmod (expected: number or BigNumber or bigint or Fraction or string or boolean, actual: Complex, index: 1)`],
  [() => invmod([3], 0), `throws TypeError: Unexpected type of argument in function invmod (expected: number or BigNumber or bigint or Fraction or string or boolean, actual: Array, index: 0)`],
  [() => invmod(3), `throws TypeError: Too few arguments in function invmod (expected: number or BigNumber or bigint or Fraction or string or boolean, index: 1)`],
  [() => invmod(3, 0, 1), `throws TypeError: Too many arguments in function invmod (expected: 2, actual: 3)`]
]

// other ways to call it: expressions, chains, map, simplify, one signature
const otherCallers = [
  [() => evaluate(`invmod(3, 0)`), `NaN`],
  [() => evaluate(`invmod(6, 9)`), `NaN`],
  [() => evaluate(`invmod(3, 7)`), `5`],
  [() => evaluate(`invmod(a, b)`, { a: 3n, b: 0n }), `NaN`],
  [() => math.chain(3).invmod(0).done(), `NaN`],
  [() => math.chain(6).invmod(9).done(), `NaN`],
  [() => math.map([3, 6, 5], [0, 9, 7], invmod), `[ NaN, NaN, 3 ]`],
  [() => math.simplify(`invmod(3, 0)`).toString(), `'NaN'`],
  [() => math.simplify(`invmod(6, 9)`).toString(), `'NaN'`],
  // the bigint signature has no integer check, also when it is given numbers
  [() => invmod.signatures[`bigint,bigint`](1.5, 0), `NaN`],
  [() => invmod.signatures[`bigint,bigint`](1.5, 7), `throws Error: Parameters in function xgcd must be integer numbers`]
]

// settings that change the number type, the shape of the xgcd result or the comparison
const settings = [
  [() => withConfig({ matrix: `Array` }, () => invmod(6, 9)), `NaN`],
  [() => withConfig({ matrix: `Array` }, () => invmod(3, 7)), `5`],
  [() => withConfig({ matrix: `Array` }, () => invmod(6n, 9n)), `NaN`],
  [() => withConfig({ matrix: `Array` }, () => invmod(bignumber(6), bignumber(9))), `NaN`],
  [() => withConfig({ predictable: true }, () => typeOf(invmod(bignumber(6), bignumber(9)))), `'number'`],
  [() => withConfig({ number: `BigNumber` }, () => typeOf(evaluate(`invmod(3, 0)`))), `'number'`],
  [() => withConfig({ number: `BigNumber` }, () => typeOf(evaluate(`invmod(3, 7)`))), `'BigNumber'`],
  [() => withConfig({ number: `bigint` }, () => evaluate(`invmod(6, 9)`)), `NaN`],
  [() => withConfig({ number: `bigint` }, () => evaluate(`invmod(3, 7)`)), `5n`],
  // a wide tolerance: a small modulus counts as zero, a divisor of two counts as one
  [() => withConfig({ absTol: 1e-3 }, () => invmod(3, 0.0005)), `NaN`],
  [() => withConfig({ relTol: 0.6 }, () => invmod(4, 6)), `5`],
  [() => withConfig({ relTol: 0.6 }, () => invmod(4n, 6n)), `5n`]
]

for (const [call, expected] of [
  ...numberZeroModulus, ...numbers, ...notIntegers, ...bigints, ...bigNumbers, ...mixed,
  ...resultTypes, ...converted, ...refused, ...otherCallers, ...settings
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
