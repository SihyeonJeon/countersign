// Records what math.hasNumericValue does with strings (src/function/utils/hasNumericValue.js, line 42).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const { hasNumericValue } = math

function outcome (call) {
  try {
    return inspect(call())
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

// strings holding a decimal number: signs, bare points, leading zeros, exponents
const decimals = [
  [() => hasNumericValue(`2`), `true`],
  [() => hasNumericValue(`0`), `true`],
  [() => hasNumericValue(`-0`), `true`],
  [() => hasNumericValue(`+2.3`), `true`],
  [() => hasNumericValue(`007`), `true`],
  [() => hasNumericValue(`.5`), `true`],
  [() => hasNumericValue(`5.`), `true`],
  [() => hasNumericValue(`.`), `false`],
  [() => hasNumericValue(`-`), `false`],
  [() => hasNumericValue(`--2`), `false`],
  [() => hasNumericValue(`- 2`), `false`],
  [() => hasNumericValue(`123e-1`), `true`],
  [() => hasNumericValue(`1E+3`), `true`],
  [() => hasNumericValue(`1e`), `false`],
  [() => hasNumericValue(`e3`), `false`],
  [() => hasNumericValue(`1e2.5`), `false`]
]

// numbers a double cannot hold: overflow, underflow, more digits than it keeps
const extremes = [
  [() => hasNumericValue(`1e999`), `true`],
  [() => hasNumericValue(`-1e999`), `true`],
  [() => hasNumericValue(`1e-999`), `true`],
  [() => hasNumericValue(`9007199254740993`), `true`]
]

// the names of the special numbers; only the exact spelling of Infinity counts
const specialNames = [
  [() => hasNumericValue(`NaN`), `false`],
  [() => hasNumericValue(` NaN `), `false`],
  [() => hasNumericValue(`-NaN`), `false`],
  [() => hasNumericValue(`Infinity`), `true`],
  [() => hasNumericValue(`-Infinity`), `true`],
  [() => hasNumericValue(` +Infinity\n`), `true`],
  [() => hasNumericValue(`infinity`), `false`],
  [() => hasNumericValue(`Inf`), `false`]
]

// hexadecimal, binary and octal notation, including the forms math.number accepts and Number does not
const radixes = [
  [() => hasNumericValue(`0x11`), `true`],
  [() => hasNumericValue(`0XfF`), `true`],
  [() => hasNumericValue(`0b11`), `true`],
  [() => hasNumericValue(`0o17`), `true`],
  [() => hasNumericValue(`0x`), `false`],
  [() => hasNumericValue(`0xg`), `false`],
  [() => hasNumericValue(`0b12`), `false`],
  [() => hasNumericValue(`0o8`), `false`],
  [() => hasNumericValue(`-0x11`), `false`],
  [() => hasNumericValue(`0x1.8`), `false`],
  [() => hasNumericValue(`0xffi8`), `false`]
]

// empty and blank strings, which Number would turn into 0
const blanks = [
  [() => hasNumericValue(``), `false`],
  [() => hasNumericValue(` `), `false`],
  [() => hasNumericValue(`\t\r\n`), `false`],
  [() => hasNumericValue(`\u00a0\ufeff\u2028`), `false`],
  [() => hasNumericValue(`\u200b`), `false`],
  [() => hasNumericValue(`\0`), `false`]
]

// white space around and inside a number
const padded = [
  [() => hasNumericValue(` 2`), `true`],
  [() => hasNumericValue(`2\n`), `true`],
  [() => hasNumericValue(`\u00a02\ufeff`), `true`],
  [() => hasNumericValue(`2\u200b`), `false`],
  [() => hasNumericValue(`1 2`), `false`]
]

// text, and numbers in notations that Number does not read
const texts = [
  [() => hasNumericValue(`foo`), `false`],
  [() => hasNumericValue(`100a`), `false`],
  [() => hasNumericValue(`true`), `false`],
  [() => hasNumericValue(`null`), `false`],
  [() => hasNumericValue(`1,5`), `false`],
  [() => hasNumericValue(`1_000`), `false`],
  [() => hasNumericValue(`1.2.3`), `false`],
  [() => hasNumericValue(`42n`), `false`],
  [() => hasNumericValue(`1/3`), `false`],
  [() => hasNumericValue(`50%`), `false`],
  [() => hasNumericValue(`2+4`), `false`],
  [() => hasNumericValue(`2i`), `false`],
  [() => hasNumericValue(`5 cm`), `false`],
  [() => hasNumericValue(`[2]`), `false`],
  [() => hasNumericValue(`\u0662`), `false`],
  [() => hasNumericValue(`\u22122`), `false`]
]

// functions and expressions that hand strings to hasNumericValue one by one
const callers = [
  [() => math.map([`2`, `foo`, ``, `NaN`], hasNumericValue), `[ true, false, false, false ]`],
  [() => math.map(math.matrix([`2`, `foo`]), hasNumericValue).toArray(), `[ true, false ]`],
  [() => math.filter([`2`, `foo`, `0x11`, ` `], hasNumericValue), `[ '2', '0x11' ]`],
  [() => math.chain(`2`).hasNumericValue().done(), `true`],
  [() => math.evaluate(`hasNumericValue("2")`), `true`],
  [() => math.evaluate(`hasNumericValue("foo")`), `false`],
  [() => math.evaluate(`hasNumericValue(text)`, { text: ` 2\n` }), `true`],
  [() => math.evaluate(`filter(["2", "foo", ""], hasNumericValue)`).toArray(), `[ '2' ]`]
]

// the string signature called by itself, which skips the type check
const stringSignature = [
  [() => hasNumericValue.signatures.string(`2`), `true`],
  [() => hasNumericValue.signatures.string(new String(`2`)), `true`], // eslint-disable-line no-new-wrappers
  [() => hasNumericValue.signatures.string(new String(`foo`)), `false`], // eslint-disable-line no-new-wrappers
  [() => hasNumericValue.signatures.string({ trim: () => `x` }), `false`],
  [() => hasNumericValue.signatures.string({ trim: () => `x`, valueOf: () => 2n }), `true`],
  [() => hasNumericValue.signatures.string({ trim: () => `x`, valueOf: () => Symbol(`2`) }), `throws TypeError: Cannot convert a Symbol value to a number`],
  [() => hasNumericValue.signatures.string(2), `throws TypeError: x.trim is not a function`],
  [() => hasNumericValue.signatures.string(null), `throws TypeError: Cannot read properties of null (reading 'trim')`]
]

// the edge of the string signature: values that go to another signature, also when they hold strings
const otherSignatures = [
  [() => hasNumericValue(NaN), `true`],
  [() => hasNumericValue(false), `true`],
  [() => hasNumericValue(null), `false`],
  [() => hasNumericValue([`2`, `foo`, 2]), `[ false, false, true ]`],
  [() => hasNumericValue(new String(`2`)), `throws TypeError: Unexpected type of argument in function isNumeric (expected: number or Complex or BigNumber or bigint or Fraction or Unit or string or Array or Matrix or boolean or null or undefined or Node, actual: any, index: 0)`], // eslint-disable-line no-new-wrappers
  [() => hasNumericValue(), `throws TypeError: Too few arguments in function hasNumericValue (expected: any, index: 0)`],
  [() => hasNumericValue(`1`, `2`), `throws TypeError: Too many arguments in function hasNumericValue (expected: 1, actual: 2)`]
]

for (const [call, expected] of [
  ...decimals, ...extremes, ...specialNames, ...radixes, ...blanks, ...padded,
  ...texts, ...callers, ...stringSignature, ...otherSignatures
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
