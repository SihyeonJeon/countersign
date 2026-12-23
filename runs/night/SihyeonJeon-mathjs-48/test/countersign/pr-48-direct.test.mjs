// Records what Unit.parse does when the Fraction it was given refuses text
// without an exponent. The Fraction of a math instance accepts all such text, so
// the public entry only shows the fallback for text with an exponent.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'
import { createUnitClass } from '../../src/type/unit/Unit.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// refuses every string; the module also makes fractions of numbers while loading
function NoStrings (...args) {
  if (typeof args[0] === 'string') throw new Error('no strings')
  return new math.Fraction(...args)
}

function unitClass (number) {
  return createUnitClass({ ...math, on: undefined, config: { number }, Fraction: NoStrings })
}

// text without an exponent that falls back to a number
const refused = [
  [() => unitClass(`Fraction`).parse(`5.m`).toNumeric(), `5`],
  [() => unitClass(`Fraction`).parse(`-.5 m`).toNumeric(), `-0.5`],
  [() => unitClass(`Fraction`).parse(`007 m`).toNumeric(), `7`],
  [() => unitClass(`Fraction`).parse(`-0 m`).toNumeric(), `-0`],
  [() => unitClass(`Fraction`).parse(`9007199254740993 m`).toNumeric(), `9007199254740992`],
  [() => unitClass(`Fraction`).parse(`1`.repeat(400) + ` m`).toNumeric(), `Infinity`],
  [() => unitClass(`Fraction`).parse(`2.5`, { allowNoUnits: true }).toNumeric(), `2.5`]
]

// the error of Fraction is dropped, later errors are not
const errors = [
  [() => unitClass(`Fraction`).parse(`2.5`), `throws SyntaxError: "2.5" contains no units`],
  [() => unitClass(`Fraction`).parse(`2.5 foo`), `throws SyntaxError: Unit "foo" not found.`]
]

// Fraction is not asked for text without a number, or with another configuration
const notAsked = [
  [() => unitClass(`Fraction`).parse(`m`).value, `null`],
  [() => unitClass(`number`).parse(`2.5 m`).toNumeric(), `2.5`]
]

for (const [call, expected] of [...refused, ...errors, ...notAsked]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
