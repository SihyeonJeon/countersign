// Records Unit.parse for a Unit class built from the changed module with
// dependencies that the default instance never supplies.
import test from 'node:test'
import assert from 'node:assert/strict'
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

// a Fraction class that refuses every string, not only exponents; the module
// also builds a few constants from two numbers, which have to work
function RefusingFraction (n, d) {
  if (typeof n === 'string') throw new RangeError('refused')
  return new math.Fraction(n, d)
}

// parse a string that may lack a unit and return the value
function parse (text, dependencies) {
  const Unit = createUnitClass({ ...math, config: { number: 'number' }, ...dependencies })
  return Unit.parse(text, { allowNoUnits: true }).value
}

const refusing = { config: { number: 'Fraction' }, Fraction: RefusingFraction }

// strings without an exponent in the Fraction fallback; the real Fraction accepts all of these
const fallback = [
  [() => parse(`5`, refusing), `5`],
  [() => parse(`-0`, refusing), `-0`],
  [() => parse(`-.5`, refusing), `-0.5`],
  [() => parse(`5.`, refusing), `5`],
  [() => parse(`9007199254740993`, refusing), `9007199254740992`],
  [() => parse(`9`.repeat(400), refusing), `Infinity`],
  [() => parse(`5 cm`, refusing), `0.05`]
]

// a config without a known number setting is treated as number
const unknownSetting = [
  [() => parse(`2.5e-3`, { config: {} }), `0.0025`],
  [() => parse(`2.5e-3`, { config: { number: `other` } }), `0.0025`]
]

for (const [call, expected] of [...fallback, ...unknownSetting]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
