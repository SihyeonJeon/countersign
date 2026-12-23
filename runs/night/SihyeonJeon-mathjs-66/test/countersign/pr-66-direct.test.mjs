// Records what splitNumber does where the public entry cannot show it: the
// parts it returns, and values that its callers stop before they get to it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { splitNumber, toExponential } from '../../src/utils/number.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// digits with a point between them or without one, and the zeros around them
const ordinary = [
  [() => splitNumber(-12.5), `{ sign: '-', coefficients: [ 1, 2, 5 ], exponent: 1 }`],
  [() => splitNumber(1e-7), `{ sign: '', coefficients: [ 1 ], exponent: -7 }`],
  [() => splitNumber(`0050`), `{ sign: '', coefficients: [ 5 ], exponent: 1 }`],
  [() => splitNumber(`00.050`), `{ sign: '', coefficients: [ 5 ], exponent: -2 }`],
  [() => splitNumber(`-0`), `{ sign: '-', coefficients: [ 0 ], exponent: 0 }`],
  [() => splitNumber(`0.00`), `{ sign: '', coefficients: [ 0 ], exponent: -2 }`],
  [() => splitNumber(`0e5`), `{ sign: '', coefficients: [ 0 ], exponent: 5 }`],
  [() => splitNumber(`1.5E+400`), `{ sign: '', coefficients: [ 1, 5 ], exponent: 400 }`]
]

// a point after the last digit
const trailingPoint = [
  [() => splitNumber(`5.`), `{ sign: '', coefficients: [ 5 ], exponent: 0 }`],
  [() => splitNumber(`-120.`), `{ sign: '-', coefficients: [ 1, 2 ], exponent: 2 }`],
  [() => splitNumber(`00.`), `{ sign: '', coefficients: [ 0 ], exponent: 0 }`],
  [() => splitNumber(`-0.`), `{ sign: '-', coefficients: [ 0 ], exponent: 0 }`],
  [() => splitNumber(`5.E-3`), `{ sign: '', coefficients: [ 5 ], exponent: -3 }`],
  [() => splitNumber(`5.e400`), `{ sign: '', coefficients: [ 5 ], exponent: 400 }`]
]

// a point before the first digit
const leadingPoint = [
  [() => splitNumber(`.5`), `throws SyntaxError: Invalid number .5`],
  [() => splitNumber(`-.050`), `throws SyntaxError: Invalid number -.050`],
  [() => splitNumber(`.00`), `throws SyntaxError: Invalid number .00`],
  [() => splitNumber(`.5E-3`), `throws SyntaxError: Invalid number .5E-3`],
  [() => splitNumber(`.5e400`), `throws SyntaxError: Invalid number .5e400`]
]

// strings without digits, or with a point, sign or exponent out of place
const malformed = [
  [() => splitNumber(`.`), `throws SyntaxError: Invalid number .`],
  [() => splitNumber(`-`), `throws SyntaxError: Invalid number -`],
  [() => splitNumber(`.e3`), `throws SyntaxError: Invalid number .e3`],
  [() => splitNumber(`e3`), `throws SyntaxError: Invalid number e3`],
  [() => splitNumber(`5..`), `throws SyntaxError: Invalid number 5..`],
  [() => splitNumber(`..5`), `throws SyntaxError: Invalid number ..5`],
  [() => splitNumber(`1.2.3`), `throws SyntaxError: Invalid number 1.2.3`],
  [() => splitNumber(`--5`), `throws SyntaxError: Invalid number --5`],
  [() => splitNumber(`+5.`), `throws SyntaxError: Invalid number +5.`],
  [() => splitNumber(`5e`), `throws SyntaxError: Invalid number 5e`],
  [() => splitNumber(`5e1.5`), `throws SyntaxError: Invalid number 5e1.5`],
  [() => splitNumber(`5,5`), `throws SyntaxError: Invalid number 5,5`],
  [() => splitNumber(`٥`), `throws SyntaxError: Invalid number ٥`],
  [() => splitNumber(`5.\n`), `throws SyntaxError: Invalid number 5.\n`]
]

// values that are neither a finite number nor a string
const otherTypes = [
  [() => splitNumber(NaN), `throws SyntaxError: Invalid number NaN`],
  [() => splitNumber(-Infinity), `throws SyntaxError: Invalid number -Infinity`],
  [() => splitNumber(-50n), `{ sign: '-', coefficients: [ 5 ], exponent: 1 }`],
  [() => splitNumber([`5.`]), `{ sign: '', coefficients: [ 5 ], exponent: 0 }`],
  [() => splitNumber([`.5`]), `throws SyntaxError: Invalid number .5`],
  [() => splitNumber([1, 2]), `throws SyntaxError: Invalid number 1,2`],
  [() => splitNumber(undefined), `throws SyntaxError: Invalid number undefined`],
  [() => splitNumber({}), `throws SyntaxError: Invalid number [object Object]`],
  [() => splitNumber(Symbol(`5`)), `throws TypeError: Cannot convert a Symbol value to a string`],
  [() => toExponential(null), `throws SyntaxError: Invalid number null`],
  [() => toExponential(true), `throws SyntaxError: Invalid number true`]
]

const rows = [...ordinary, ...trailingPoint, ...leadingPoint, ...malformed, ...otherTypes]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
