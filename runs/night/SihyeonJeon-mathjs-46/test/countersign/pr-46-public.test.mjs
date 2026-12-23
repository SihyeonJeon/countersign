// Records what erf() returns or throws today, through the package's public entry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const { erf } = math

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// 0.46875 < |x| <= 4 (first changed line): the edges of the interval, and values
// on, just below and between the multiples of 1/16 that x is cut down to
const middle = [
  [() => erf(0.4687500000000001), `0.49261347321793814`],
  [() => erf(0.49), `0.5116682611885233`],
  [() => erf(0.4999999999999999), `0.5204998778130465`],
  [() => erf(0.5), `0.5204998778130465`],
  [() => erf(0.625), `0.6232408821884179`],
  [() => erf(0.9999999999999999), `0.8427007929497148`],
  [() => erf(1), `0.8427007929497148`],
  [() => erf(1.03), `0.8547842114541484`],
  [() => erf(1.0625), `0.8670582694349527`],
  [() => erf(Math.PI), `0.9999911238536323`],
  [() => erf(3.9999999999999996), `0.9999999845827421`],
  [() => erf(4), `0.9999999845827421`],
  [() => erf(-0.4687500000000001), `-0.49261347321793814`],
  [() => erf(-1.03), `-0.8547842114541484`],
  [() => erf(-4), `-0.9999999845827421`]
]

// 4 < |x| < 2^53 (second changed line): the same edges, the point where the result
// rounds to 1, and values large enough for the exponentials to underflow
const large = [
  [() => erf(4.000000000000001), `0.9999999845827421`],
  [() => erf(4.03), `0.9999999879685986`],
  [() => erf(4.0625), `0.9999999908210709`],
  [() => erf(5), `0.9999999999984626`],
  [() => erf(5.3), `0.9999999999999338`],
  [() => erf(5.9), `0.9999999999999999`],
  [() => erf(5.95), `1`],
  [() => erf(6.25), `1`],
  [() => erf(1000.03), `1`],
  [() => erf(1e15 + 0.3), `1`],
  [() => erf(9007199254740991), `1`],
  [() => erf(-4.000000000000001), `-0.9999999845827421`],
  [() => erf(-5.3), `-0.9999999999999338`],
  [() => erf(-9007199254740991), `-1`]
]

// NaN fails every comparison and so ends up at the second changed line
const notANumber = [
  [() => erf(NaN), `NaN`]
]

// numbers just outside both intervals, which return before the changed lines
const outside = [
  [() => erf(0), `0`],
  [() => erf(-0), `-0`],
  [() => erf(5e-324), `5e-324`],
  [() => erf(0.46875), `0.4926134732179379`],
  [() => erf(-0.46875), `-0.4926134732179379`],
  [() => erf(9007199254740992), `1`],
  [() => erf(1e21), `1`],
  [() => erf(Infinity), `1`],
  [() => erf(-Infinity), `-1`]
]

// booleans and bigints, converted to a number first
const converted = [
  [() => erf(true), `0.8427007929497148`],
  [() => erf(false), `0`],
  [() => erf(2n), `0.9953222650189527`],
  [() => erf(-5n), `-0.9999999999984626`],
  [() => erf(9007199254740991n), `1`],
  [() => erf(9007199254740992n), `throws TypeError: Cannot implicitly convert bigint to number: value exceeds the max safe integer value (value: 9007199254740992)`],
  [() => erf(-9007199254740992n), `throws TypeError: Cannot implicitly convert bigint to number: value is below the min safe integer value (value: -9007199254740992)`]
]

// strings, converted to a number first
const strings = [
  [() => erf(`2`), `0.9953222650189527`],
  [() => erf(`-5.3`), `-0.9999999999999338`],
  [() => erf(` 2\n`), `0.9953222650189527`],
  [() => erf(`2e0`), `0.9953222650189527`],
  [() => erf(`0x2`), `0.9953222650189527`],
  [() => erf(``), `0`],
  [() => erf(`Infinity`), `1`],
  [() => erf(`NaN`), `throws Error: Cannot convert "NaN" to a number`],
  [() => erf(`2px`), `throws Error: Cannot convert "2px" to a number`]
]

// arrays and matrices, evaluated element by element
const collections = [
  [() => erf([]), `[]`],
  [() => erf([0.2, 1, 5, NaN]), `[ 0.22270258921047847, 0.8427007929497148, 0.9999999999984626, NaN ]`],
  [() => erf([[1, -2], [4.5, [3]]]), `[
  [ 0.8427007929497148, -0.9953222650189527 ],
  [ 0.9999999998033839, [ 0.9999779095030014 ] ]
]`],
  [() => erf([true, `2`, 3n]), `[ 0.8427007929497148, 0.9953222650189527, 0.9999779095030014 ]`],
  [() => erf([1, `two`]), `throws Error: Cannot convert "two" to a number`],
  [() => erf([1, null]), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: identifier | null, index: 0)`],
  [() => erf(math.matrix([1, 5])), `DenseMatrix {
  _data: [ 0.8427007929497148, 0.9999999999984626 ],
  _size: [ 2 ],
  _datatype: undefined
}`],
  [() => erf(math.sparse([[1, 0], [0, 5]])).toArray(), `[ [ 0.8427007929497148, 0 ], [ 0, 0.9999999999984626 ] ]`],
  [() => erf(math.range(0, 6, 2)).toArray(), `[ 0, 0.9953222650189527, 0.9999999845827421 ]`],
  [() => erf(new Float64Array([1, 5])), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: any, index: 0)`]
]

// values and argument counts that erf() refuses
const refused = [
  [() => erf(), `throws TypeError: Too few arguments in function name (expected: number or Array or Matrix or bigint or string or boolean, index: 0)`],
  [() => erf(1, 3), `throws TypeError: Too many arguments in function name (expected: 1, actual: 2)`],
  [() => erf(null), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: identifier | null, index: 0)`],
  [() => erf(undefined), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: identifier | undefined, index: 0)`],
  [() => erf({}), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: Object, index: 0)`],
  [() => erf(new Number(2)), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: any, index: 0)`], // eslint-disable-line no-new-wrappers
  [() => erf(Symbol(`2`)), `throws TypeError: Cannot convert a Symbol value to a string`],
  [() => erf(math.bignumber(2)), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: BigNumber, index: 0)`],
  [() => erf(math.fraction(5, 2)), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: Fraction, index: 0)`],
  [() => erf(math.complex(2, 0)), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: Complex, index: 0)`],
  [() => erf(math.unit(2, `cm`)), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: Unit, index: 0)`]
]

// other parts of the library that call erf()
const callers = [
  [() => math.evaluate(`erf(2.5)`), `0.999593047982555`],
  [() => math.evaluate(`erf(-x)`, { x: 5 }), `-0.9999999999984626`],
  [() => math.evaluate(`erf([1, 5])`).toArray(), `[ 0.8427007929497148, 0.9999999999984626 ]`],
  [() => math.evaluate(`erf(sqrt(-4))`), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: Complex, index: 0)`],
  [() => math.simplify(`erf(2) + x`).toString(), `'x + 0.9953222650189527'`],
  [() => math.chain(5).erf().done(), `0.9999999999984626`],
  [() => math.map([1, 5], erf), `[ 0.8427007929497148, 0.9999999999984626 ]`]
]

// the number implementation, which typed-function exposes without its type checks:
// Math.abs() turns the argument into a number before it gets to the changed lines
const unchecked = [
  [() => erf.signatures.number(`2`), `0.9953222650189527`],
  [() => erf.signatures.number(` -5.3 `), `-0.9999999999999338`],
  [() => erf.signatures.number(`2px`), `NaN`],
  [() => erf.signatures.number(``), `0`],
  [() => erf.signatures.number(), `NaN`],
  [() => erf.signatures.number(null), `0`],
  [() => erf.signatures.number(true), `0.8427007929497148`],
  [() => erf.signatures.number(2n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => erf.signatures.number(Symbol(`2`)), `throws TypeError: Cannot convert a Symbol value to a number`],
  [() => erf.signatures.number([]), `0`],
  [() => erf.signatures.number([`-5`]), `-0.9999999999984626`],
  [() => erf.signatures.number([1, 2]), `NaN`],
  [() => erf.signatures.number({}), `NaN`],
  [() => erf.signatures.number({ valueOf: () => 2 }), `0.9953222650189527`],
  [() => erf.signatures.number({ toString: () => `5.3` }), `0.9999999999999338`],
  [() => erf.signatures.number(Object.create(null)), `throws TypeError: Cannot convert object to primitive value`],
  [() => erf.signatures.number(new Date(2)), `0.9953222650189527`],
  [() => erf.signatures.number(math.bignumber(`5.3`)), `0.9999999999999338`],
  [() => erf.signatures.number(math.fraction(5, 2)), `0.999593047982555`],
  [() => erf.signatures.number(math.complex(2, 3)), `NaN`]
]

const rows = [
  ...middle, ...large, ...notANumber, ...outside, ...converted, ...strings,
  ...collections, ...refused, ...callers, ...unchecked
]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
