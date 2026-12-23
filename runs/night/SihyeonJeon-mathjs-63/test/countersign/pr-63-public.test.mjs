/* eslint quotes: off -- calls and recorded texts are template literals */
import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

// what a call gives: the inspected value, or the error it throws
function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// strings that hold a decimal number: false for zero, true for the rest
const decimals = [
  [() => math.boolean(`1`), `true`],
  [() => math.boolean(`0`), `false`],
  [() => math.boolean(`-0`), `false`],
  [() => math.boolean(`+5`), `true`],
  [() => math.boolean(`-3`), `true`],
  [() => math.boolean(`007`), `true`],
  [() => math.boolean(`2.5`), `true`],
  [() => math.boolean(`.5`), `true`],
  [() => math.boolean(`5.`), `true`],
  [() => math.boolean(`0.0`), `false`],
  [() => math.boolean(`4e2`), `true`],
  [() => math.boolean(`0e5`), `false`]
]

// strings at the limits of a double: overflow to Infinity, underflow to zero
const limits = [
  [() => math.boolean(`Infinity`), `true`],
  [() => math.boolean(`-Infinity`), `true`],
  [() => math.boolean(`1e400`), `true`],
  [() => math.boolean(`5e-324`), `true`],
  [() => math.boolean(`1e-400`), `false`]
]

// hexadecimal, binary and octal strings, which take no sign
const radixes = [
  [() => math.boolean(`0x1F`), `true`],
  [() => math.boolean(`0x0`), `false`],
  [() => math.boolean(`0b101`), `true`],
  [() => math.boolean(`0o17`), `true`],
  [() => math.boolean(`0x`), `throws Error: Cannot convert "0x" to a boolean`],
  [() => math.boolean(`-0x10`), `throws Error: Cannot convert "-0x10" to a boolean`],
  [() => math.boolean(`0b2`), `throws Error: Cannot convert "0b2" to a boolean`],
  [() => math.boolean(`0o8`), `throws Error: Cannot convert "0o8" to a boolean`]
]

// the empty string is refused, but blank strings count as zero
const blanks = [
  [() => math.boolean(``), `throws Error: Cannot convert "" to a boolean`],
  [() => math.boolean(` `), `false`],
  [() => math.boolean(`\n\t`), `false`],
  [() => math.boolean(`\u3000`), `false`]
]

// white space around a number is ignored; a zero width space is no white space
const padded = [
  [() => math.boolean(` 0 `), `false`],
  [() => math.boolean(` 4e2 `), `true`],
  [() => math.boolean(`2\n`), `true`],
  [() => math.boolean(`\u00a07`), `true`],
  [() => math.boolean(`\ufeff0`), `false`],
  [() => math.boolean(`\u200b1`), `throws Error: Cannot convert "\u200b1" to a boolean`],
  [() => math.boolean(`0\0`), `throws Error: Cannot convert "0\0" to a boolean`]
]

// strings that spell NaN, or Infinity in another way than JavaScript does
const spelledNaN = [
  [() => math.boolean(`NaN`), `throws Error: Cannot convert "NaN" to a boolean`],
  [() => math.boolean(` NaN `), `throws Error: Cannot convert " NaN " to a boolean`],
  [() => math.boolean(`-NaN`), `throws Error: Cannot convert "-NaN" to a boolean`],
  [() => math.boolean(`infinity`), `throws Error: Cannot convert "infinity" to a boolean`]
]

// strings that only resemble a number
const malformed = [
  [() => math.boolean(`23a`), `throws Error: Cannot convert "23a" to a boolean`],
  [() => math.boolean(`5 cm`), `throws Error: Cannot convert "5 cm" to a boolean`],
  [() => math.boolean(`1 2`), `throws Error: Cannot convert "1 2" to a boolean`],
  [() => math.boolean(`1,5`), `throws Error: Cannot convert "1,5" to a boolean`],
  [() => math.boolean(`1_000`), `throws Error: Cannot convert "1_000" to a boolean`],
  [() => math.boolean(`10n`), `throws Error: Cannot convert "10n" to a boolean`],
  [() => math.boolean(`--5`), `throws Error: Cannot convert "--5" to a boolean`],
  [() => math.boolean(`- 5`), `throws Error: Cannot convert "- 5" to a boolean`],
  [() => math.boolean(`.`), `throws Error: Cannot convert "." to a boolean`],
  [() => math.boolean(`-`), `throws Error: Cannot convert "-" to a boolean`],
  [() => math.boolean(`1e`), `throws Error: Cannot convert "1e" to a boolean`],
  [() => math.boolean(`1.2.3`), `throws Error: Cannot convert "1.2.3" to a boolean`],
  [() => math.boolean(`1/2`), `throws Error: Cannot convert "1/2" to a boolean`],
  [() => math.boolean(`2+3i`), `throws Error: Cannot convert "2+3i" to a boolean`],
  [() => math.boolean(`[1]`), `throws Error: Cannot convert "[1]" to a boolean`],
  [() => math.boolean(`\u0661`), `throws Error: Cannot convert "\u0661" to a boolean`]
]

// words: true and false in any case return early, all others are refused
const words = [
  [() => math.boolean(`true`), `true`],
  [() => math.boolean(`false`), `false`],
  [() => math.boolean(`TRUE`), `true`],
  [() => math.boolean(`False`), `false`],
  [() => math.boolean(` true `), `throws Error: Cannot convert " true " to a boolean`],
  [() => math.boolean(`false\n`), `throws Error: Cannot convert "false\n" to a boolean`],
  [() => math.boolean(`yes`), `throws Error: Cannot convert "yes" to a boolean`],
  [() => math.boolean(`null`), `throws Error: Cannot convert "null" to a boolean`]
]

// strings as elements of arrays and matrices; the first bad element throws
const collections = [
  [() => math.boolean([`1`, `0`, `true`, `false`, ` `]), `[ true, false, true, false, false ]`],
  [() => math.boolean([[`2`, [`0`]], []]), `[ [ true, [ false ] ], [] ]`],
  [() => math.boolean([1, `0`, null, true, 2n]), `[ true, false, false, true, true ]`],
  [() => math.boolean([`1`, `abc`, ``]), `throws Error: Cannot convert "abc" to a boolean`],
  [() => math.boolean([``]), `throws Error: Cannot convert "" to a boolean`],
  [() => math.boolean(math.matrix([`1`, `0`])), `DenseMatrix {\n  _data: [ true, false ],\n  _size: [ 2 ],\n  _datatype: undefined\n}`],
  [() => math.boolean(math.matrix([[`1`, `NaN`]])), `throws Error: Cannot convert "NaN" to a boolean`],
  [() => math.boolean(math.sparse([[`1`, `0`], [`0`, `7`]])).toArray(), `[ [ true, 0 ], [ 0, true ] ]`]
]

// boolean called by the expression parser, by map and in a chain
const callers = [
  [() => math.evaluate(`boolean("12")`), `true`],
  [() => math.evaluate(`boolean("0")`), `false`],
  [() => math.evaluate(`boolean("")`), `throws Error: Cannot convert "" to a boolean`],
  [() => math.evaluate(`boolean("NaN")`), `throws Error: Cannot convert "NaN" to a boolean`],
  [() => math.evaluate(`boolean(s)`, { s: ` ` }), `false`],
  [() => math.map([`1`, `0`], math.boolean), `[ true, false ]`],
  [() => math.map([`1`, `x`], math.boolean), `throws TypeError: Function map cannot apply callback arguments to function boolean: Cannot convert "x" to a boolean`],
  [() => math.chain(`0`).boolean().done(), `false`],
  [() => math.chain(`abc`).boolean().done(), `throws Error: Cannot convert "abc" to a boolean`]
]

// the string signature called by itself, which skips the type check: a String
// object is never === '', and other objects are converted by Number()
const signature = [
  [() => math.boolean.signatures.string(`7`), `true`],
  [() => math.boolean.signatures.string(Object(``)), `false`],
  [() => math.boolean.signatures.string(Object(`7`)), `true`],
  [() => math.boolean.signatures.string(Object(`x`)), `throws Error: Cannot convert "x" to a boolean`],
  [() => math.boolean.signatures.string({ toLowerCase: () => ``, valueOf: () => 5n }), `true`],
  [() => math.boolean.signatures.string({ toLowerCase: () => ``, valueOf: () => NaN }), `throws Error: Cannot convert "NaN" to a boolean`],
  [() => math.boolean.signatures.string({ toLowerCase: () => ``, valueOf: () => Symbol(`n`) }), `throws TypeError: Cannot convert a Symbol value to a number`]
]

// neighbours of the string kinds that other signatures take, or none does
const otherTypes = [
  [() => math.boolean(), `false`],
  [() => math.boolean(NaN), `false`],
  [() => math.boolean(0), `false`],
  [() => math.boolean(Infinity), `true`],
  [() => math.boolean(null), `false`],
  [() => math.boolean(true), `true`],
  [() => math.boolean(0n), `false`],
  [() => math.boolean(math.bignumber(`NaN`)), `true`],
  [() => math.boolean(`1`, `2`), `throws TypeError: Too many arguments in function boolean (expected: 1, actual: 2)`],
  [() => math.boolean(Object(`1`)), `throws TypeError: Unexpected type of argument in function boolean (expected: number or BigNumber or string or Array or Matrix or boolean or null or bigint or Fraction, actual: any, index: 0)`]
]

for (const [call, expected] of [
  ...decimals, ...limits, ...radixes, ...blanks, ...padded, ...spelledNaN, ...malformed,
  ...words, ...collections, ...callers, ...signature, ...otherTypes
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
