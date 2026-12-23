import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

// the inspected result of a call, or the error it throws
function outcome (call) {
  try {
    return inspect(call())
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

// run a function under another configuration, and put the old one back
function withConfig (options, fn) {
  const { relTol, absTol } = math.config()
  math.config(options)
  try {
    return fn()
  } finally {
    math.config({ relTol, absTol })
  }
}

// a complex number with parts its constructor refuses: complex.js throws on a bigint
function complexOf (re, im) {
  return Object.assign(math.complex(0, 0), { re, im })
}

// format, automatic notation: NaN, the infinities, zero, and both sides of the exponent bounds
const formatAuto = [
  [() => math.format(NaN), `'NaN'`],
  [() => math.format(Infinity), `'Infinity'`],
  [() => math.format(-Infinity), `'-Infinity'`],
  [() => math.format(0), `'0'`],
  [() => math.format(-0), `'0'`],
  [() => math.format(-2.5), `'-2.5'`],
  [() => math.format(0.001), `'0.001'`],
  [() => math.format(0.00099), `'9.9e-4'`],
  [() => math.format(99999), `'99999'`],
  [() => math.format(100000), `'1e+5'`],
  [() => math.format(2000, { lowerExp: -2, upperExp: 2 }), `'2e+3'`]
]

// format, the other notations, each with a finite number and with NaN or an infinity
const formatNotations = [
  [() => math.format(12.071, { notation: `fixed` }), `'12.071'`],
  [() => math.format(0.005, { notation: `fixed`, precision: 2 }), `'0.01'`],
  [() => math.format(NaN, { notation: `fixed`, precision: 2 }), `'NaN'`],
  [() => math.format(52.8, { notation: `exponential` }), `'5.28e+1'`],
  [() => math.format(0, { notation: `exponential`, precision: 3 }), `'0.00e+0'`],
  [() => math.format(12345678, { notation: `engineering` }), `'12.345678e+6'`],
  [() => math.format(-0.00012, { notation: `engineering`, precision: 4 }), `'-120.0e-6'`],
  [() => math.format(10, { notation: `hex` }), `'0xa'`],
  [() => math.bin(NaN), `'NaN'`],
  [() => math.format(1, { notation: `roman` }), `throws Error: Unknown notation "roman". Choose "auto", "exponential", "fixed", "bin", "oct", or "hex.`],
  [() => math.format(NaN, { notation: `roman` }), `'NaN'`],
  [() => math.format(NaN, value => `callback got ${value}`), `'callback got NaN'`]
]

// values other than plain numbers that hold numbers to format
const formatContainers = [
  [() => math.string(NaN), `'NaN'`],
  [() => math.format([1, NaN, 2n]), `'[1, NaN, 2]'`],
  [() => math.format(math.unit(NaN, `cm`)), `'NaN cm'`],
  [() => math.print(`$x and $y`, { x: NaN, y: 1 / 3 }, 3), `'NaN and 0.333'`],
  [() => new math.Range(0, 1e6, 0.5).toString(), `'0:0.5:1e+6'`],
  [() => new math.Range(3n, 9n, 2n).toString(), `'3:2:9'`],
  [() => Object.assign(new math.Range(0, 4), { end: 9n }).toString(), `throws TypeError: Cannot convert a BigInt value to a number`]
]

// complex numbers format both parts, also when these are not numbers
const formatComplex = [
  [() => math.format(math.complex(2, -3)), `'2 - 3i'`],
  [() => math.format(math.complex(NaN, 1)), `'NaN + i'`],
  [() => math.format(complexOf(2n, 3n)), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.format(complexOf(2, 0n)), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.format(complexOf(123456n, 1)), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.format(complexOf(2n, 3n), 3), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.format(complexOf(2n, 3n), { notation: `fixed` }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.format(math.complex({ re: `2`, im: `3` })), `'2 + 3i'`],
  [() => math.format(math.complex({ re: `two`, im: 3 })), `'NaN + 3i'`],
  [() => math.format(math.complex({ re: null, im: 3 })), `'0'`],
  [() => math.format(math.complex({ re: true, im: 3 })), `'true + 3i'`],
  [() => math.format(math.complex({ re: math.bignumber(2), im: math.bignumber(3) })), `'2 + 3i'`],
  [() => math.format(math.complex({ re: math.bignumber(NaN), im: 3 })), `'NaN + 3i'`],
  [() => math.format(math.complex({ re: math.fraction(1, 2), im: 3 })), `'0.5 + 3i'`]
]

// equality: NaN, infinities, the tolerance, and arguments converted to number
const equality = [
  [() => math.equal(NaN, NaN), `false`],
  [() => math.equal(NaN, 1), `false`],
  [() => math.equal(1, NaN), `false`],
  [() => math.equal(Infinity, Infinity), `true`],
  [() => math.equal(Infinity, -Infinity), `false`],
  [() => math.equal(0.1 + 0.2, 0.3), `true`],
  [() => math.equal(1, 1.001), `false`],
  [() => math.equal(0, 1e-16), `true`],
  [() => math.equal(`2`, 2), `true`],
  [() => math.equal(2n, 2), `true`],
  [() => math.equal([1, NaN], [1, NaN]), `[ true, false ]`]
]

// equality of complex numbers compares the parts, of any type
const complexEquality = [
  [() => math.equal(math.complex(1, 2), math.complex(1, 2)), `true`],
  [() => math.equal(math.complex(1, NaN), math.complex(1, NaN)), `false`],
  [() => math.equal(complexOf(1n, 2n), complexOf(1n, 2n)), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.equal(complexOf(1n, 2n), complexOf(1n, 3n)), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.equal(complexOf(1n, 2n), math.complex(1, 2)), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.equal(math.complex(1, 2), complexOf(1, 2n)), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.equal(math.complex({ re: `1`, im: `2` }), math.complex(1, 2)), `false`]
]

// the other functions that compare with a tolerance
const comparisons = [
  [() => math.compare(NaN, 1), `-1`],
  [() => math.larger(0.1 + 0.2, 0.3), `false`],
  [() => math.largerEq(NaN, NaN), `false`],
  [() => math.smallerEq(0.1 + 0.2, 0.3), `true`],
  [() => math.isPositive(1e-16), `false`],
  [() => math.isPositive(NaN), `false`],
  [() => math.isNegative(-Infinity), `true`]
]

// the step of a range is compared with zero before it is checked for NaN
const rangeSteps = [
  [() => new math.Range(0, 4, 0), `throws Error: Step must not be zero`],
  [() => new math.Range(0, 4, 0n), `throws Error: Step must not be zero`],
  [() => new math.Range(0, 4, `two`), `throws TypeError: Parameter step must be numeric, not "two"`],
  [() => new math.Range(0, 4, 1e-20).step, `1e-20`]
]

// rounding: toFixed on the value, splitNumber on the configured tolerance
const rounding = [
  [() => math.round(NaN), `NaN`],
  [() => math.round(-Infinity, 2), `-Infinity`],
  [() => math.round(2.5), `3`],
  [() => math.round(-0.4), `-0`],
  [() => math.round(1.005, 2), `1.01`],
  [() => math.round(1.23456789012345, 13), `1.2345678901235`],
  [() => math.ceil(NaN), `NaN`],
  [() => math.ceil(3.0000000000000004), `3`],
  [() => math.floor(0.29 * 100), `29`],
  [() => withConfig({ relTol: 0.01 }, () => math.round(2.4951)), `3`],
  [() => withConfig({ relTol: 1 }, () => math.round(2.4951, 1)), `2.5`]
]

const rows = [
  ...formatAuto, ...formatNotations, ...formatContainers, ...formatComplex,
  ...equality, ...complexEquality, ...comparisons, ...rangeSteps, ...rounding
]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
