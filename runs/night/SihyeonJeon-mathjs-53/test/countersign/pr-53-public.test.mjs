// Records what erf returns through the public entry, for the inputs that reach
// its two approximations above 0.46875 and for those that stop just before them.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// numbers above 0.46875 up to 4: the first changed line. A multiple of 1/16 is
// kept whole by the truncation, anything else is cut down to one
const middle = [
  [() => math.erf(0.46875000000000006), `0.4926134732179379`],
  [() => math.erf(0.47), `0.4937450508860821`],
  [() => math.erf(0.5), `0.5204998778130465`],
  [() => math.erf(0.9999999999999999), `0.8427007929497148`],
  [() => math.erf(1), `0.8427007929497148`],
  [() => math.erf(1.0000000000000002), `0.842700792949715`],
  [() => math.erf(1.0625), `0.8670582694349527`],
  [() => math.erf(1.1), `0.8802050695740817`],
  [() => math.erf(2.5), `0.999593047982555`],
  [() => math.erf(Math.PI), `0.9999911238536323`],
  [() => math.erf(3.9999999999999996), `0.9999999845827421`],
  [() => math.erf(4), `0.9999999845827421`],
  [() => math.erf(-0.5), `-0.5204998778130465`],
  [() => math.erf(-1.1), `-0.8802050695740817`],
  [() => math.erf(-4), `-0.9999999845827421`]
]

// numbers above 4 and below 2 ** 53: the second changed line. The result is
// rounded to 1 from about 5.9 on, and large y * 16 has no fraction left to cut
const large = [
  [() => math.erf(4.000000000000001), `0.9999999845827421`],
  [() => math.erf(4.0625), `0.9999999908210709`],
  [() => math.erf(4.1), `0.9999999932999724`],
  [() => math.erf(5), `0.9999999999984626`],
  [() => math.erf(5.8), `0.9999999999999998`],
  [() => math.erf(5.9), `0.9999999999999999`],
  [() => math.erf(6), `1`],
  [() => math.erf(27.3), `1`],
  [() => math.erf(1e10 + 0.3), `1`],
  [() => math.erf(2 ** 53 - 1), `1`],
  [() => math.erf(-4.000000000000001), `-0.9999999845827421`],
  [() => math.erf(-4.1), `-0.9999999932999724`],
  [() => math.erf(-5), `-0.9999999999984626`],
  [() => math.erf(-1e10), `-1`],
  [() => math.erf(1 - 2 ** 53), `-1`]
]

// numbers answered without the changed lines, at their edges, and NaN, which
// fails every comparison and so does reach the second one
const outside = [
  [() => math.erf(0), `0`],
  [() => math.erf(-0), `-0`],
  [() => math.erf(5e-324), `5e-324`],
  [() => math.erf(0.2), `0.22270258921047847`],
  [() => math.erf(0.46875), `0.4926134732179379`],
  [() => math.erf(-0.46875), `-0.4926134732179379`],
  [() => math.erf(2 ** 53), `1`],
  [() => math.erf(-(2 ** 53)), `-1`],
  [() => math.erf(Infinity), `1`],
  [() => math.erf(-Infinity), `-1`],
  [() => math.erf(NaN), `NaN`]
]

// strings are converted with Number() first
const strings = [
  [() => math.erf(`2`), `0.9953222650189527`],
  [() => math.erf(`-4.5`), `-0.9999999998033839`],
  [() => math.erf(` 2.5\n`), `0.999593047982555`],
  [() => math.erf(`5e0`), `0.9999999999984626`],
  [() => math.erf(`50e-1`), `0.9999999999984626`],
  [() => math.erf(`0x2`), `0.9953222650189527`],
  [() => math.erf(``), `0`],
  [() => math.erf(`Infinity`), `1`],
  [() => math.erf(`NaN`), `throws Error: Cannot convert "NaN" to a number`],
  [() => math.erf(`2px`), `throws Error: Cannot convert "2px" to a number`],
  [() => math.erf(`2,5`), `throws Error: Cannot convert "2,5" to a number`]
]

// booleans and bigints are converted too; bigints only within the safe range
const others = [
  [() => math.erf(true), `0.8427007929497148`],
  [() => math.erf(false), `0`],
  [() => math.erf(1n), `0.8427007929497148`],
  [() => math.erf(-2n), `-0.9953222650189527`],
  [() => math.erf(5n), `0.9999999999984626`],
  [() => math.erf(2n ** 53n - 1n), `1`],
  [() => math.erf(2n ** 53n), `throws TypeError: Cannot implicitly convert bigint to number: value exceeds the max safe integer value (value: 9007199254740992)`],
  [() => math.erf(-(2n ** 53n)), `throws TypeError: Cannot implicitly convert bigint to number: value is below the min safe integer value (value: -9007199254740992)`]
]

// types without a conversion to number, and a wrong number of arguments
const refused = [
  [() => math.erf(math.bignumber(2)), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: BigNumber, index: 0)`],
  [() => math.erf(math.fraction(5, 2)), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: Fraction, index: 0)`],
  [() => math.erf(math.complex(2, 0)), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: Complex, index: 0)`],
  [() => math.erf(math.unit(2, `cm`)), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: Unit, index: 0)`],
  [() => math.erf(null), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: identifier | null, index: 0)`],
  [() => math.erf(undefined), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: identifier | undefined, index: 0)`],
  [() => math.erf({}), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: Object, index: 0)`],
  [() => math.erf(Object(2)), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: any, index: 0)`],
  [() => math.erf(new Date(2)), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: Date, index: 0)`],
  [() => math.erf(new Float64Array([1, 5])), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: any, index: 0)`],
  [() => math.erf(Symbol(`2`)), `throws TypeError: Cannot convert a Symbol value to a string`],
  [() => math.erf(), `throws TypeError: Too few arguments in function name (expected: number or Array or Matrix or bigint or string or boolean, index: 0)`],
  [() => math.erf(2, 5), `throws TypeError: Too many arguments in function name (expected: 1, actual: 2)`]
]

// arrays and matrices: each element on its own, with the same conversions
const collections = [
  [() => math.erf([]), `[]`],
  [() => math.erf([0.2, 2, 5, Infinity]), `[ 0.22270258921047847, 0.9953222650189527, 0.9999999999984626, 1 ]`],
  [() => math.erf([[1.1, -1.1], [4.1, -4.1]]), `[
  [ 0.8802050695740817, -0.8802050695740817 ],
  [ 0.9999999932999724, -0.9999999932999724 ]
]`],
  [() => math.erf([1, [2, [5]]]), `[ 0.8427007929497148, [ 0.9953222650189527, [ 0.9999999999984626 ] ] ]`],
  [() => math.erf([true, `2.5`, 5n, NaN]), `[ 0.8427007929497148, 0.999593047982555, 0.9999999999984626, NaN ]`],
  [() => math.erf([2, null]), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: identifier | null, index: 0)`],
  [() => math.erf([2, `x`]), `throws Error: Cannot convert "x" to a number`],
  [() => math.erf([2, math.bignumber(5)]), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: BigNumber, index: 0)`],
  [() => math.erf(math.matrix([1.1, 4.1])), `DenseMatrix {
  _data: [ 0.8802050695740817, 0.9999999932999724 ],
  _size: [ 2 ],
  _datatype: undefined
}`],
  [() => math.erf(math.matrix([[2, 5]], `dense`, `number`)), `DenseMatrix {
  _data: [ [ 0.9953222650189527, 0.9999999999984626 ] ],
  _size: [ 1, 2 ],
  _datatype: 'number'
}`],
  [() => math.erf(math.range(3, 6)), `DenseMatrix {
  _data: [ 0.9999779095030014, 0.9999999845827421, 0.9999999999984626 ],
  _size: [ 3 ],
  _datatype: undefined
}`],
  [() => math.erf(math.sparse([[1.1, 0], [0, 4.1]])).toArray(), `[ [ 0.8802050695740817, 0 ], [ 0, 0.9999999932999724 ] ]`]
]

// other ways to call it: expressions, chains, callbacks and other configs
const callers = [
  [() => math.evaluate(`erf(2.5)`), `0.999593047982555`],
  [() => math.evaluate(`erf(-x)`, { x: 4.1 }), `-0.9999999932999724`],
  [() => math.evaluate(`erf("2")`), `0.9953222650189527`],
  [() => math.evaluate(`erf([1.1; 4.1])`), `DenseMatrix {
  _data: [ [ 0.8802050695740817 ], [ 0.9999999932999724 ] ],
  _size: [ 2, 1 ],
  _datatype: undefined
}`],
  [() => math.evaluate(`erf(2 cm)`), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: Unit, index: 0)`],
  [() => math.simplify(`erf(2) + x`).toString(), `'x + 0.9953222650189527'`],
  [() => math.chain(2.5).erf().done(), `0.999593047982555`],
  [() => math.map([1.1, 4.1], math.erf), `[ 0.8802050695740817, 0.9999999932999724 ]`],
  [() => [1.1, 4.1].map(math.erf), `throws TypeError: Too many arguments in function name (expected: 1, actual: 3)`],
  [() => math.create({ number: `BigNumber` }).evaluate(`erf(2)`), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: BigNumber, index: 0)`],
  [() => math.create({ number: `bigint` }).evaluate(`erf(2)`), `0.9953222650189527`],
  [() => math.create({ number: `Fraction` }).evaluate(`erf(2)`), `throws TypeError: Unexpected type of argument in function name (expected: number or Array or Matrix or bigint or string or boolean, actual: Fraction, index: 0)`]
]

for (const [call, expected] of [...middle, ...large, ...outside, ...strings, ...others, ...refused, ...collections, ...callers]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
