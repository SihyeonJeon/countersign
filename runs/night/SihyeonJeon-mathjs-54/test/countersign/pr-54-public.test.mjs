// Records how numbers are split into digits and an exponent, as seen through the
// public entry: number formatting, everything that formats numbers, and round.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const roundWith = (relTol, ...args) => math.create({ relTol }).round(...args)

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// numbers that print without an exponent: the exponent falls back to zero
const withoutExponent = [
  [() => math.format(0), `'0'`],
  [() => math.format(-0), `'0'`],
  [() => math.format(7), `'7'`],
  [() => math.format(-12.5), `'-12.5'`],
  [() => math.format(0.001), `'0.001'`],
  [() => math.format(0.000999), `'9.99e-4'`],
  [() => math.format(0.000001), `'1e-6'`],
  [() => math.format(99999), `'99999'`],
  [() => math.format(100000), `'1e+5'`],
  [() => math.format(0.1 + 0.2), `'0.30000000000000004'`],
  [() => math.format(999999999999999900000), `'9.999999999999999e+20'`]
]

// numbers that print with an exponent: positive from 1e21, negative below 1e-6
const withExponent = [
  [() => math.format(1e21), `'1e+21'`],
  [() => math.format(-1.25e21), `'-1.25e+21'`],
  [() => math.format(Number.MAX_VALUE), `'1.7976931348623157e+308'`],
  [() => math.format(9.99e-7), `'9.99e-7'`],
  [() => math.format(-1e-7), `'-1e-7'`],
  [() => math.format(1.5e-10), `'1.5e-10'`],
  [() => math.format(Number.MIN_VALUE), `'5e-324'`]
]

// numbers without digits return before they are split
const notFinite = [
  [() => math.format(Infinity), `'Infinity'`],
  [() => math.format(-Infinity, { notation: `fixed` }), `'-Infinity'`],
  [() => math.format(NaN, { notation: `engineering` }), `'NaN'`]
]

// fixed notation: the exponent decides how many zeros are written
const fixed = [
  [() => math.format(1.5e21, { notation: `fixed` }), `'1500000000000000000000'`],
  [() => math.format(-1.5e-7, { notation: `fixed` }), `'-0.00000015'`],
  [() => math.format(1.5e-7, { notation: `fixed`, precision: 7 }), `'0.0000002'`],
  [() => math.format(1.5e-7, { notation: `fixed`, precision: 2 }), `'0.00'`],
  [() => math.format(1e21, { notation: `fixed`, precision: 2 }), `'1000000000000000000000.00'`],
  [() => math.format(0, { notation: `fixed`, precision: 2 }), `'0.00'`],
  [() => math.format(9.999, { notation: `fixed`, precision: 2 }), `'10.00'`]
]

// exponential notation, with and without rounding into the next power of ten
const exponential = [
  [() => math.format(0, { notation: `exponential` }), `'0e+0'`],
  [() => math.format(1234, { notation: `exponential` }), `'1.234e+3'`],
  [() => math.format(1e21, { notation: `exponential`, precision: 3 }), `'1.00e+21'`],
  [() => math.format(9.99e-7, { notation: `exponential`, precision: 2 }), `'1.0e-6'`],
  [() => math.format(9.99e99, { notation: `exponential`, precision: 2 }), `'1.0e+100'`]
]

// engineering notation: each remainder of the exponent divided by three
const engineering = [
  [() => math.format(0, { notation: `engineering` }), `'0e+0'`],
  [() => math.format(12345, { notation: `engineering` }), `'12.345e+3'`],
  [() => math.format(1e21, { notation: `engineering` }), `'1e+21'`],
  [() => math.format(1e22, { notation: `engineering` }), `'10e+21'`],
  [() => math.format(1e23, { notation: `engineering` }), `'100e+21'`],
  [() => math.format(1e-7, { notation: `engineering` }), `'100e-9'`],
  [() => math.format(1e-8, { notation: `engineering` }), `'10e-9'`],
  [() => math.format(1e-9, { notation: `engineering` }), `'1e-9'`],
  [() => math.format(9.996e-7, { notation: `engineering`, precision: 3 }), `'1.00e-6'`]
]

// automatic notation: precision, and bounds that are compared with the exponent
const auto = [
  [() => math.format(1.2345e-7, 3), `'1.23e-7'`],
  [() => math.format(9.996e21, 3), `'1e+22'`],
  [() => math.format(99999, 2), `'1e+5'`],
  [() => math.format(1.5e-7, math.bignumber(1)), `'2e-7'`],
  [() => math.format(1.5e-7, { lowerExp: -7 }), `'0.00000015'`],
  [() => math.format(1.5e-7, { lowerExp: -6 }), `'1.5e-7'`],
  [() => math.format(1e21, { upperExp: 22 }), `'1000000000000000000000'`],
  [() => math.format(1e21, { upperExp: 21 }), `'1e+21'`]
]

// values and functions that format the numbers they hold
const holders = [
  [() => math.format([1e-7, [1e21, 5]]), `'[1e-7, [1e+21, 5]]'`],
  [() => math.format({ a: 1e-7 }), `'{"a": 1e-7}'`],
  [() => math.format(math.complex(1e-7, -2e21)), `'1e-7 - 2e+21i'`],
  [() => math.format(math.complex(1.55e21, 1.55e21), 2), `'1.6e+21 + 1.6e+21i'`],
  [() => math.format(math.unit(1.5e-7, `kg`), { notation: `fixed` }), `'149.99999999999997 ug'`],
  [() => math.unit(2e40, `m`).toString(), `'2e+10 Qm'`],
  [() => math.format(new math.Range(1e-7, 1e21, 1e20)), `'1e-7:1e+20:1e+21'`],
  [() => math.matrix([1e-7, 1e21]).toString(), `'[1e-7, 1e+21]'`],
  [() => math.sparse([[1e-7, 0]]).format(), String.raw`'Sparse Matrix [1 x 2] density: 0.5\n\n    (0, 0) ==> 1e-7'`],
  [() => math.string(1e21), `'1e+21'`],
  [() => math.print(`$x`, { x: 1.55e-7 }, 2), `'1.6e-7'`],
  [() => math.chain(1e-7).toString(), `'1e-7'`],
  [() => math.inv([[1, 2, 3]]), `throws RangeError: Matrix must be square (size: [1, 3])`]
]

// expressions: constants written back as text
const expressions = [
  [() => math.parse(`0.0000001 + x`).toString(), `'1e-7 + x'`],
  [() => math.parse(`1E21`).toTex(), String.raw`'1\\cdot10^{+21}'`],
  [() => math.evaluate(`format(1e-7, 1)`), `'1e-7'`],
  [() => math.evaluate(`round(1.26e-7, 8)`), `1.3e-7`]
]

// round: the value is split, rounded and read back as a number
const round = [
  [() => math.round(0), `0`],
  [() => math.round(2.5), `3`],
  [() => math.round(-2.5), `-3`],
  [() => math.round(1e-7), `0`],
  [() => math.round(-1e-7), `-0`],
  [() => math.round(1.5e21), `1.5e+21`],
  [() => math.round(Number.MAX_VALUE), `1.7976931348623157e+308`],
  [() => math.round(Infinity), `Infinity`],
  [() => math.round(NaN), `NaN`],
  [() => math.round(1.5e-7, 7), `2e-7`],
  [() => math.round(1.26e-14, 15), `1.3e-14`],
  [() => math.round(1.5, 16), `throws Error: Number of decimals in function round must be an integer from 0 to 15 inclusive`],
  [() => math.round([1e-7, 1.26e-7], 8), `[ 1e-7, 1.3e-7 ]`],
  [() => math.round(math.unit(1.26e-7, `m`), 8, math.unit(`m`)).toNumber(`m`), `1.3e-7`]
]

// round: the exponent of the relative tolerance is the number of decimals that
// are rounded first; the default is 1e-12
const tolerance = [
  [() => math.round(2.499999999999), `2`],
  [() => math.round(2.4999999999999), `3`],
  [() => math.round(math.bignumber(`2.4999999999999`)).toString(), `'3'`],
  [() => math.round(math.bignumber(`2.4999999999999`), math.bignumber(12)).toString(), `'2.5'`],
  [() => roundWith(1e-7, 2.49999999), `3`],
  [() => roundWith(1e-7, 2.4999999), `2`],
  [() => roundWith(0.001, 2.4996), `3`],
  [() => roundWith(0.001, 2.4996, 3), `2.5`],
  [() => roundWith(1, 2.4996), `2`],
  [() => roundWith(`1E-7`, 2.49999999), `3`],
  [() => roundWith(math.bignumber(`1e-7`), 2.49999999), `3`],
  [() => roundWith(0, 2.5), `throws Error: Relative tolerance must be greater than 0`],
  [() => roundWith(-1e-7, 2.5), `throws Error: Relative tolerance must be greater than 0`],
  [() => roundWith(NaN, 2.5), `throws SyntaxError: Invalid number NaN`],
  [() => roundWith(`1e-`, 2.5), `throws SyntaxError: Invalid number 1e-`],
  [() => roundWith(null, 2.5), `throws SyntaxError: Invalid number null`]
]

for (const [call, expected] of [
  ...withoutExponent, ...withExponent, ...notFinite, ...fixed, ...exponential, ...engineering,
  ...auto, ...holders, ...expressions, ...round, ...tolerance
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
