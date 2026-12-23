import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import {
  format, nearlyEqual, splitNumber, toEngineering, toExponential, toFixed, toPrecision
} from '../../src/utils/number.js'

// the inspected result of a call, or the error it throws
function outcome (call) {
  try {
    return inspect(call())
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

// format with values that are not numbers; Complex passes its parts on unchecked
const formatValues = [
  [() => format(undefined), `'NaN'`],
  [() => format(``), `''`],
  [() => format(` 12 `), `' 12 '`],
  [() => format(`Infinity`), `'Infinity'`],
  [() => format({}), `'NaN'`],
  [() => format(Symbol(`s`)), `throws TypeError: Cannot convert a Symbol value to a number`],
  [() => format(255n, { notation: `fixed`, precision: 2 }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => format(255n, { notation: `exponential` }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => format(255n, { notation: `engineering` }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => format(255n, { notation: `hex` }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => format(255n, 2), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => format(10n ** 400n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => format(`255`, { notation: `exponential` }), `'2.55e+2'`]
]

// toFixed: only finite numbers are formatted, the rest becomes a string
const fixed = [
  [() => toFixed(NaN, 2), `'NaN'`],
  [() => toFixed(Infinity), `'Infinity'`],
  [() => toFixed(`1.25`, 1), `'1.25'`],
  [() => toFixed(`foo`), `'foo'`],
  [() => toFixed(undefined), `'undefined'`],
  [() => toFixed(null), `'null'`],
  [() => toFixed(12n, 1), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => toFixed(Symbol(`s`)), `throws TypeError: Cannot convert a Symbol value to a number`]
]

// toEngineering: the same kinds
const engineering = [
  [() => toEngineering(NaN), `'NaN'`],
  [() => toEngineering(-Infinity), `'-Infinity'`],
  [() => toEngineering(`12345`), `'12345'`],
  [() => toEngineering(`foo`), `'foo'`],
  [() => toEngineering(12345n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => toEngineering(Symbol(`s`)), `throws TypeError: Cannot convert a Symbol value to a number`]
]

// toPrecision: the same kinds
const precision = [
  [() => toPrecision(NaN, 2), `'NaN'`],
  [() => toPrecision(Infinity), `'Infinity'`],
  [() => toPrecision(`1.25`, 2), `'1.25'`],
  [() => toPrecision(`foo`), `'foo'`],
  [() => toPrecision(125n, 2), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => toPrecision(Symbol(`s`)), `throws TypeError: Cannot convert a Symbol value to a number`]
]

// toExponential: also formats strings and objects that convert to a finite number
const exponential = [
  [() => toExponential(NaN), `'NaN'`],
  [() => toExponential(Infinity), `'Infinity'`],
  [() => toExponential(`12.50`), `'1.25e+1'`],
  [() => toExponential(`1e400`), `'1e400'`],
  [() => toExponential(`foo`), `'foo'`],
  [() => toExponential(``), `throws SyntaxError: Invalid number `],
  [() => toExponential(`0x10`), `throws SyntaxError: Invalid number 0x10`],
  [() => toExponential(undefined), `'undefined'`],
  [() => toExponential(null), `throws SyntaxError: Invalid number null`],
  [() => toExponential(125n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => toExponential(125n, 2), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => toExponential(10n ** 400n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => toExponential(Symbol(`s`)), `throws TypeError: Cannot convert a Symbol value to a number`]
]

// splitNumber: with and without exponent, dot, sign and leading or trailing zeros
const split = [
  [() => splitNumber(-0.0205), `{ sign: '-', coefficients: [ 2, 0, 5 ], exponent: -2 }`],
  [() => splitNumber(1200), `{ sign: '', coefficients: [ 1, 2 ], exponent: 3 }`],
  [() => splitNumber(0), `{ sign: '', coefficients: [ 0 ], exponent: 0 }`],
  [() => splitNumber(`2.3E+4`), `{ sign: '', coefficients: [ 2, 3 ], exponent: 4 }`],
  [() => splitNumber(`005e-02`), `{ sign: '', coefficients: [ 5 ], exponent: -2 }`],
  [() => splitNumber(120n), `{ sign: '', coefficients: [ 1, 2 ], exponent: 2 }`],
  [() => splitNumber(`1e${`9`.repeat(400)}`), `{ sign: '', coefficients: [ 1 ], exponent: Infinity }`],
  [() => splitNumber(NaN), `throws SyntaxError: Invalid number NaN`],
  [() => splitNumber(`2.3e4.3`), `throws SyntaxError: Invalid number 2.3e4.3`]
]

// nearlyEqual with arguments that are not numbers, and its order of checks
const nearly = [
  [() => nearlyEqual(2n, 2n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => nearlyEqual(1, 2n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => nearlyEqual(NaN, 2n), `false`],
  [() => nearlyEqual(2n, NaN), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => nearlyEqual(`foo`, `foo`), `false`],
  [() => nearlyEqual(`2`, `2`), `true`],
  [() => nearlyEqual(undefined, undefined), `false`],
  [() => nearlyEqual(null, null), `true`],
  [() => nearlyEqual(Symbol(`s`), 1), `throws TypeError: Cannot convert a Symbol value to a number`],
  [() => nearlyEqual(NaN, NaN, 0), `throws Error: Relative tolerance must be greater than 0`]
]

const rows = [
  ...formatValues, ...fixed, ...engineering, ...precision, ...exponential, ...split, ...nearly
]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
