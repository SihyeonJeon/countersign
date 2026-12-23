/* eslint quotes: off -- calls and recorded texts are template literals */
import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { createBoolean } from '../../src/type/boolean.js'
import { createTyped } from '../../src/core/function/typed.js'

// what a call gives: the inspected value, or the error it throws
function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// boolean as the number-only build makes it, without BigNumber, Fraction and
// Matrix classes; the public entry always has those
const boolean = (...args) => createBoolean({ typed: createTyped({}) })(...args)

// one string of each kind, alone and as an array element
const numberOnly = [
  [() => boolean(`7`), `true`],
  [() => boolean(`0`), `false`],
  [() => boolean(` `), `false`],
  [() => boolean(``), `throws Error: Cannot convert "" to a boolean`],
  [() => boolean(`NaN`), `throws Error: Cannot convert "NaN" to a boolean`],
  [() => boolean(`7a`), `throws Error: Cannot convert "7a" to a boolean`],
  [() => boolean([`1`, `0`]), `[ true, false ]`]
]

for (const [call, expected] of numberOnly) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
