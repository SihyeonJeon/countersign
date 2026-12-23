// Records what the string conversion of number() does with values that the
// typed function of the public entry rejects before they get there. The module
// is created with a stand-in for typed that returns the string signature as is.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { createNumber } from '../../src/type/number.js'

const typed = Object.assign((name, signatures) => signatures.string, { referToSelf: callback => callback })
const convert = value => createNumber({ typed })(value)

// an object whose match() decides what the two parts of the number are
const parts = (integerPart, fractionalPart) => ({
  match: () => [``, `0x`, integerPart, fractionalPart],
  toString: () => `parts`
})

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// String objects are read like strings; values without match() fail earlier
const values = [
  [() => convert(new String(`0x1.8`)), `1.5`], // eslint-disable-line no-new-wrappers
  [() => convert(new String(`0b1.2`)), `throws SyntaxError: String "0b1.2" is not a valid number`], // eslint-disable-line no-new-wrappers
  [() => convert(24), `throws TypeError: input.match is not a function`]
]

// an integer part that the pattern for strings never yields
const integerParts = [
  [() => convert(parts(` -1`, `8`)), `-0.5`],
  [() => convert(parts(`-0`, ``)), `0`],
  [() => convert(parts(`0x1f`, `8`)), `31.5`],
  [() => convert(parts(255, `8`)), `597.5`],
  [() => convert(parts(10n, `8`)), `16.5`],
  [() => convert(parts(undefined, `8`)), `throws SyntaxError: String "parts" is not a valid number`],
  [() => convert(parts(Symbol(`x`), `8`)), `throws TypeError: Cannot convert a Symbol value to a string`]
]

// a fractional part that is a list, so that a digit can be any value
const fractionalParts = [
  [() => convert(parts(`1`, [`ff`, ` 8`])), `16.96875`],
  [() => convert(parts(`1`, [8])), `1.5`],
  [() => convert(parts(`1`, [``])), `throws SyntaxError: String "parts" is not a valid number`],
  [() => convert(parts(`1`, [Symbol(`x`)])), `throws TypeError: Cannot convert a Symbol value to a string`]
]

for (const [call, expected] of [...values, ...integerParts, ...fractionalParts]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
