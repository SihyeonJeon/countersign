// Records what gamma does with a BigNumber, where the changed line chooses the
// number of digits to multiply with, and what the callers of gamma make of it,
// as seen through the public entry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const big = math.bignumber
const digits1 = math.create({ precision: 1 })
const digits2 = math.create({ precision: 2 })
const digits5 = math.create({ precision: 5 })
const digits20 = math.create({ precision: 20 })
const digits200 = math.create({ precision: 200 })
const digits500 = math.create({ precision: 500 })
const bigs = math.create({ number: 'BigNumber', relTol: 1e-3, absTol: 1e-6 })
const bigints = math.create({ number: 'bigint' })

// an instance whose precision is set after its BigNumber class was made; when
// that class refuses the precision, the configuration keeps it all the same
function configured (precision) {
  const instance = math.create()
  instance.bignumber(1)
  try {
    instance.config({ precision })
  } catch {}
  return instance
}

// For some inputs the multiplication never ends. All BigNumber classes share
// one times(), so counting its calls turns an endless loop into an error; the
// largest input here that does end needs half of the limit.
const LIMIT = 100000
const shared = Object.getPrototypeOf(math.BigNumber.prototype)

function outcome (call) {
  const times = shared.times
  let count = 0
  shared.times = function (y) {
    if (++count > LIMIT) throw new Error('still multiplying, stopped by the test')
    return times.call(this, y)
  }
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  } finally {
    shared.times = times
  }
}

// integers at the default 64 digits: 8 is the last from the table, then even
// and odd factorials, exact ones and rounded ones
const integers = [
  [() => math.gamma(big(8)), `5040`],
  [() => math.gamma(big(9)), `40320`],
  [() => math.gamma(big(10)), `362880`],
  [() => math.gamma(big(21)), `2432902008176640000`],
  [() => math.gamma(big(22)), `51090942171709440000`],
  [() => math.gamma(big(149)), `2.556323917872865588581178015776757943261545225324888777742656637e+258`],
  [() => math.gamma(big(150)), `3.808922637630569726985955243507369335459702385734084278836558389e+260`],
  [() => math.gamma(big(1001)), `4.023872600770937735437024339230039857193748642107146325437999104e+2567`],
  [() => math.gamma(big(`1e5`)), `2.824229407960347874293421578024535518477494926091224850578918087e+456568`]
]

// other precisions: with few digits the extra ones decide the rounding, and
// n - 1 is rounded too
const precisions = [
  [() => digits1.gamma(digits1.bignumber(9)), `40000`],
  [() => digits1.gamma(digits1.bignumber(10)), `400000`],
  [() => digits1.gamma(digits1.bignumber(16)), `2000000000000000000`],
  [() => digits1.gamma(digits1.bignumber(31)), `3e+32`],
  [() => digits2.gamma(digits2.bignumber(10)), `360000`],
  [() => digits2.gamma(digits2.bignumber(22)), `50000000000000000000`],
  [() => digits2.gamma(digits2.bignumber(151)), `5.7e+262`],
  [() => digits5.gamma(digits5.bignumber(16)), `1307700000000`],
  [() => digits5.gamma(digits5.bignumber(61)), `8.321e+81`],
  [() => digits20.gamma(digits20.bignumber(61)), `8.3209871127413901443e+81`],
  [() => digits200.gamma(digits200.bignumber(61)), `8.3209871127413901442763411832233643807541726063612459524492776964096e+81`]
]

// a BigNumber of another instance, with more or fewer digits
const otherInstance = [
  [() => digits5.gamma(big(31)), `2.6525e+32`],
  [() => math.gamma(digits5.bignumber(31)), `2.6525285981219105863630848e+32`]
]

// integers whose factorial takes forever, on both sides of the largest double;
// with one digit, 1.7e308 - 1 is rounded up past it
const huge = [
  [() => math.gamma(big(`1e16`)), `throws Error: still multiplying, stopped by the test`],
  [() => math.gamma(big(`1.7976931348623158e308`)), `throws Error: still multiplying, stopped by the test`],
  [() => math.gamma(big(`1.7976931348623159e308`)), `throws Error: still multiplying, stopped by the test`],
  [() => math.gamma(big(`1e400`)), `throws Error: still multiplying, stopped by the test`],
  [() => math.gamma(big(`1e9000000000000000`)), `throws Error: still multiplying, stopped by the test`],
  [() => digits1.gamma(digits1.bignumber(`1.7e308`)), `throws Error: still multiplying, stopped by the test`],
  [() => digits2.gamma(digits2.bignumber(`1.7e308`)), `throws Error: still multiplying, stopped by the test`],
  [() => digits500.gamma(digits500.bignumber(`1e400`)), `throws Error: still multiplying, stopped by the test`]
]

// BigNumbers that are answered before the changed line
const notPositiveIntegers = [
  [() => math.gamma(big(0)), `Infinity`],
  [() => math.gamma(big(-20)), `Infinity`],
  [() => math.gamma(big(`-1e400`)), `Infinity`],
  [() => math.gamma(big(Infinity)), `Infinity`],
  [() => math.gamma(big(-Infinity)), `NaN`],
  [() => math.gamma(big(NaN)), `Infinity`],
  [() => math.gamma(big(20.5)), `throws Error: Integer BigNumber expected`]
]

// precision changed after creation, to one that is accepted: 1e9 is the most
// digits a BigNumber can have, so there is no room for extra ones
const accepted = [
  [() => configured(5).gamma(big(31)), `2.6525e+32`],
  [() => configured(1e9).gamma(big(8)), `5040`],
  [() => configured(1e9).gamma(big(9)), `throws Error: [DecimalError] Invalid argument: precision: 1000000002`],
  [() => configured(1e9).gamma(big(`1e400`)), `throws Error: still multiplying, stopped by the test`],
  [() => configured(undefined).gamma(big(8)), `5040`],
  [() => configured(undefined).gamma(big(9)), `throws Error: [DecimalError] Invalid argument: precision: NaN`],
  [() => configured(undefined).gamma(big(`1e400`)), `throws Error: [DecimalError] Invalid argument: precision: NaN`]
]

// precision changed to one that is refused but stays in the configuration:
// the digits added for the size of n can make it valid again
const refused = [
  [() => configured(0).gamma(big(9)), `40000`],
  [() => configured(0).gamma(big(31)), `2.64e+32`],
  [() => configured(0).gamma(big(`1e400`)), `throws Error: [DecimalError] Invalid argument: precision: 0`],
  [() => configured(-2).gamma(big(9)), `throws Error: [DecimalError] Invalid argument: precision: 0`],
  [() => configured(-2).gamma(big(31)), `2e+32`],
  [() => configured(-2).gamma(big(`1e400`)), `throws Error: [DecimalError] Invalid argument: precision: -2`],
  [() => configured(2.5).gamma(big(9)), `throws Error: [DecimalError] Invalid argument: precision: 4.5`],
  [() => configured(2.5).gamma(big(`1e400`)), `throws Error: [DecimalError] Invalid argument: precision: 2.5`],
  [() => configured(`5`).gamma(big(9)), `throws Error: [DecimalError] Invalid argument: precision: 52`],
  [() => configured(`5`).gamma(big(`1e400`)), `throws Error: [DecimalError] Invalid argument: precision: 50`],
  [() => configured(null).gamma(big(31)), `2.64e+32`],
  [() => configured(null).gamma(big(`1e400`)), `throws Error: [DecimalError] Invalid argument: precision: 0`],
  [() => configured(Infinity).gamma(big(9)), `throws Error: [DecimalError] Invalid argument: precision: Infinity`],
  [() => configured(Infinity).gamma(big(`1e400`)), `throws Error: [DecimalError] Invalid argument: precision: Infinity`],
  [() => configured(NaN).gamma(big(9)), `throws Error: [DecimalError] Invalid argument: precision: NaN`]
]

// callers of gamma: factorial and what is built on it, and zeta
const callers = [
  [() => math.factorial(big(7)), `5040`],
  [() => math.factorial(big(8)), `40320`],
  [() => math.factorial(big(`1e400`)), `throws Error: still multiplying, stopped by the test`],
  [() => math.factorial(big(-20)), `throws Error: Value must be non-negative`],
  [() => math.factorial(big(20.5)), `throws Error: Integer BigNumber expected`],
  [() => math.factorial([big(8), [big(20)]]), `[ 40320, [ 2432902008176640000 ] ]`],
  [() => math.factorial(math.matrix([big(`1e400`)])), `throws Error: still multiplying, stopped by the test`],
  [() => math.map([big(9), big(21)], math.gamma), `[ 40320, 2432902008176640000 ]`],
  [() => math.permutations(big(20)), `2432902008176640000`],
  [() => math.permutations(big(`1e400`)), `throws Error: still multiplying, stopped by the test`],
  [() => math.stirlingS2(big(20), big(18)), `15675`],
  [() => bigs.zeta(big(-9)), `-0.007729854062328425322366555090551367516758043017876043118520095584`],
  [() => bigs.zeta(big(`-1e400`)), `throws Error: still multiplying, stopped by the test`]
]

// expressions: the number option decides whether a literal is a BigNumber
const expressions = [
  [() => bigs.evaluate(`20!`), `2432902008176640000`],
  [() => bigs.evaluate(`gamma(1e400)`), `throws Error: still multiplying, stopped by the test`],
  [() => bigints.evaluate(`20!`), `2432902008176640000`],
  [() => math.evaluate(`gamma(1e400)`), `Infinity`]
]

// other types do not become a BigNumber and stay away from the changed line
const otherTypes = [
  [() => math.gamma(21), `2432902008176640000`],
  [() => math.gamma(21n), `2432902008176640000`],
  [() => math.gamma(2n ** 60n), `throws TypeError: Cannot implicitly convert bigint to number: value exceeds the max safe integer value (value: 1152921504606846976)`],
  [() => math.gamma(`10`), `362880`],
  [() => math.gamma(true), `1`],
  [() => math.gamma(math.complex(10, 0)), `362880`],
  [() => math.gamma(math.fraction(10)), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => math.gamma([big(20)]), `throws TypeError: Function 'gamma' doesn't apply to matrices. To call it elementwise on a matrix 'M', try 'map(M, gamma)'.`]
]

const rows = [
  ...integers, ...precisions, ...otherInstance, ...huge, ...notPositiveIntegers,
  ...accepted, ...refused, ...callers, ...expressions, ...otherTypes
]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
