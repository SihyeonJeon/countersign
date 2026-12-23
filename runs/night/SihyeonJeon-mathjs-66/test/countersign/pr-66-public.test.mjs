// Records which spellings of a number splitNumber accepts, and what formatting
// and rounding make of them, as seen through the public entry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const exponential = { notation: 'exponential' }
const engineering = { notation: 'engineering' }
const fixed = { notation: 'fixed' }

// math.complex keeps the parts of an object as they are given, so a string
// gets to the formatter unparsed
const formatRe = (re, precision) =>
  math.format(math.complex({ re, im: 0 }), { notation: 'exponential', precision })

// rounding a BigNumber reads the exponent of the configured relTol
const roundWith = (relTol, value, decimals) => {
  const { round, bignumber } = math.create({ relTol })
  return decimals === undefined
    ? round(bignumber(value)).toString()
    : round(bignumber(value), bignumber(decimals)).toString()
}

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// numbers: every way in which JavaScript writes one, in each notation
const numbers = [
  [() => math.format(0), `'0'`],
  [() => math.format(-0), `'0'`],
  [() => math.format(7), `'7'`],
  [() => math.format(-0.5), `'-0.5'`],
  [() => math.format(1234.5678, 6), `'1234.57'`],
  [() => math.format(1e21), `'1e+21'`],
  [() => math.format(-2.5e-7), `'-2.5e-7'`],
  [() => math.format(Number.MAX_VALUE), `'1.7976931348623157e+308'`],
  [() => math.format(Number.MIN_VALUE), `'5e-324'`],
  [() => math.format(7, exponential), `'7e+0'`],
  [() => math.format(0.5, exponential), `'5e-1'`],
  [() => math.format(-1.5e21, exponential), `'-1.5e+21'`],
  [() => math.format(50, engineering), `'50e+0'`],
  [() => math.format(-0.05, engineering), `'-50e-3'`],
  [() => math.format(1.5e-7, engineering), `'150e-9'`],
  [() => math.format(0.5, fixed), `'0.5'`],
  [() => math.format(1e21, fixed), `'1000000000000000000000'`],
  [() => math.format(2.5e-7, fixed), `'0.00000025'`],
  [() => math.round(0.5), `1`],
  [() => math.round(-2.345, 2), `-2.35`],
  [() => math.round(1e21), `1e+21`],
  [() => math.round(1e-7, 3), `0`]
]

// numbers inside other values, and numbers that were written with a bare point
const containers = [
  [() => math.format([0.5, 7], exponential), `'[5e-1, 7e+0]'`],
  [() => math.format(math.complex(0.5, -7), exponential), `'5e-1 - 7e+0i'`],
  [() => math.format(math.unit(`5. cm`), exponential), `'5e+0 cm'`],
  [() => math.format(math.unit(`.5 cm`), exponential), `'5e-1 cm'`],
  [() => math.format(new math.Range(`.5`, `5.`), exponential), `'5e-1:5e+0'`],
  [() => math.format(math.complex(`5. + .5i`), exponential), `'5e+0 + 5e-1i'`],
  [() => math.print(`$x`, { x: 0.5 }, exponential), `'5e-1'`],
  [() => math.evaluate(`format(5., 3)`), `'5'`],
  [() => math.evaluate(`round(.5)`), `1`],
  [() => math.parse(`.5`).toString(), `'0.5'`]
]

// a complex part that is a string: digits on both sides of the point, or no point
const plainStrings = [
  [() => formatRe(`5`), `'5e+0'`],
  [() => formatRe(`-0.50`), `'-5e-1'`],
  [() => formatRe(`5.5E3`), `'5.5e+3'`],
  [() => formatRe(`1e-400`), `'1e-400'`]
]

// a string that ends its digits with a point
const trailingPoint = [
  [() => formatRe(`5.`), `'5e+0'`],
  [() => formatRe(`-50.`), `'-5e+1'`],
  [() => formatRe(`0.`), `'0e+0'`],
  [() => formatRe(`5.e3`), `'5e+3'`],
  [() => formatRe(`5.`, 3), `'5.00e+0'`]
]

// a string that starts its digits with a point
const leadingPoint = [
  [() => formatRe(`.5`), `throws SyntaxError: Invalid number .5`],
  [() => formatRe(`-.05`), `throws SyntaxError: Invalid number -.05`],
  [() => formatRe(`.0`), `throws SyntaxError: Invalid number .0`],
  [() => formatRe(`.5e3`), `throws SyntaxError: Invalid number .5e3`],
  [() => formatRe(`.5`, 3), `throws SyntaxError: Invalid number .5`]
]

// strings that Number() can read but splitNumber cannot
const otherStrings = [
  [() => formatRe(``), `throws SyntaxError: Invalid number `],
  [() => formatRe(` 5`), `throws SyntaxError: Invalid number  5`],
  [() => formatRe(`+5`), `throws SyntaxError: Invalid number +5`],
  [() => formatRe(`0x1f`), `throws SyntaxError: Invalid number 0x1f`]
]

// strings that are returned as they are, because of their value or the notation
const untouched = [
  [() => formatRe(`5.e400`), `'5.e400'`],
  [() => formatRe(`five`), `'NaN'`],
  [() => math.format(math.complex({ re: `5.`, im: 0 })), `'5.'`],
  [() => math.format(math.complex({ re: `.5`, im: 0 }), fixed), `'.5'`]
]

// the imaginary part, a part restored from JSON, and parts of another type
const otherParts = [
  [() => math.format(math.complex({ re: 0, im: `5.` }), exponential), `'5e+0i'`],
  [() => math.format(math.complex({ re: 0, im: `.5` }), exponential), `throws SyntaxError: Invalid number .5`],
  [() => math.format(math.reviver(``, { mathjs: `Complex`, re: `5.`, im: 2 }), exponential), `'5e+0 + 2e+0i'`],
  [() => math.format(math.reviver(``, { mathjs: `Complex`, re: `.5`, im: 2 }), exponential), `throws SyntaxError: Invalid number .5`],
  [() => formatRe(math.bignumber(`.5`)), `'5e-1'`],
  [() => formatRe(math.fraction(1, 2)), `'5e-1'`],
  [() => formatRe(math.fraction(1, 3)), `throws SyntaxError: Invalid number 0.3333333333333333`]
]

// relTol as a number, a BigNumber or an ordinary string
const tolerances = [
  [() => roundWith(1e-12, `2.4999999999999`), `'3'`],
  [() => roundWith(0.01, `2.4999`), `'3'`],
  [() => roundWith(math.bignumber(`1e-5`), `2.4999999`), `'3'`],
  [() => roundWith(`1e-12`, `2.4999999999999`), `'3'`],
  [() => roundWith(`0.01`, `2.44999`, 1), `'2.5'`],
  [() => roundWith(`+1e-12`, `2.5`), `throws SyntaxError: Invalid number +1e-12`],
  [() => roundWith(null, `2.5`), `throws SyntaxError: Invalid number null`]
]

// relTol as a string with a point at either end of its digits
const pointedTolerances = [
  [() => roundWith(`1.e-12`, `2.4999999999999`), `'3'`],
  [() => roundWith(`1.e-12`, `2.4499999999999`, 1), `'2.5'`],
  [() => roundWith(`1.`, `2.5`), `'3'`],
  [() => roundWith(`.1e-11`, `2.4999999999999`), `throws SyntaxError: Invalid number .1e-11`],
  [() => roundWith(`.1e-11`, `2.4499999999999`, 1), `throws SyntaxError: Invalid number .1e-11`],
  [() => roundWith(`.01`, `2.5`), `throws SyntaxError: Invalid number .01`]
]

const rows = [
  ...numbers, ...containers, ...plainStrings, ...trailingPoint, ...leadingPoint,
  ...otherStrings, ...untouched, ...otherParts, ...tolerances, ...pointedTolerances
]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
