// Records what splitNumber returns, and what it and the notation functions do
// with strings and other values that the public entry never passes on.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { splitNumber, toEngineering, toExponential, toFixed, toPrecision } from '../../src/utils/number.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// numbers: the split value itself
const numbers = [
  [() => splitNumber(0), `{ sign: '', coefficients: [ 0 ], exponent: 0 }`],
  [() => splitNumber(-120.5), `{ sign: '-', coefficients: [ 1, 2, 0, 5 ], exponent: 2 }`],
  [() => splitNumber(1.5e21), `{ sign: '', coefficients: [ 1, 5 ], exponent: 21 }`],
  [() => splitNumber(-1.5e-7), `{ sign: '-', coefficients: [ 1, 5 ], exponent: -7 }`],
  [() => splitNumber(Infinity), `throws SyntaxError: Invalid number Infinity`]
]

// strings with an exponent: letter case, sign, leading zeros
const exponents = [
  [() => splitNumber(`2e3`), `{ sign: '', coefficients: [ 2 ], exponent: 3 }`],
  [() => splitNumber(`2E+3`), `{ sign: '', coefficients: [ 2 ], exponent: 3 }`],
  [() => splitNumber(`2e-003`), `{ sign: '', coefficients: [ 2 ], exponent: -3 }`],
  [() => splitNumber(`2e0`), `{ sign: '', coefficients: [ 2 ], exponent: 0 }`],
  [() => splitNumber(`2e-0`), `{ sign: '', coefficients: [ 2 ], exponent: 0 }`],
  [() => splitNumber(`0e5`), `{ sign: '', coefficients: [ 0 ], exponent: 5 }`],
  [() => splitNumber(`-0.0e-5`), `{ sign: '-', coefficients: [ 0 ], exponent: -6 }`],
  [() => splitNumber(`0012.50e2`), `{ sign: '', coefficients: [ 1, 2, 5 ], exponent: 3 }`],
  [() => splitNumber(`5.e1`), `{ sign: '', coefficients: [ 5 ], exponent: 1 }`]
]

// exponents beyond those of a number, up to where they lose digits or overflow
const largeExponents = [
  [() => splitNumber(`1e400`), `{ sign: '', coefficients: [ 1 ], exponent: 400 }`],
  [() => splitNumber(`1e-400`), `{ sign: '', coefficients: [ 1 ], exponent: -400 }`],
  [() => splitNumber(`1e9007199254740993`), `{ sign: '', coefficients: [ 1 ], exponent: 9007199254740992 }`],
  [() => splitNumber(`1e` + `9`.repeat(400)), `{ sign: '', coefficients: [ 1 ], exponent: Infinity }`],
  [() => splitNumber(`1e-` + `9`.repeat(400)), `{ sign: '', coefficients: [ 1 ], exponent: -Infinity }`]
]

// strings that are refused, most of them numbers to JavaScript
const refused = [
  [() => splitNumber(``), `throws SyntaxError: Invalid number `],
  [() => splitNumber(`2e`), `throws SyntaxError: Invalid number 2e`],
  [() => splitNumber(`2e1.5`), `throws SyntaxError: Invalid number 2e1.5`],
  [() => splitNumber(`2e3\n`), `throws SyntaxError: Invalid number 2e3\n`],
  [() => splitNumber(`+2`), `throws SyntaxError: Invalid number +2`],
  [() => splitNumber(`.5`), `throws SyntaxError: Invalid number .5`],
  [() => splitNumber(`0x10`), `throws SyntaxError: Invalid number 0x10`]
]

// other values: whatever their text is
const others = [
  [() => splitNumber(1200n), `{ sign: '', coefficients: [ 1, 2 ], exponent: 3 }`],
  [() => splitNumber([`2e3`]), `{ sign: '', coefficients: [ 2 ], exponent: 3 }`],
  [() => splitNumber({ toString: () => `2e-3` }), `{ sign: '', coefficients: [ 2 ], exponent: -3 }`],
  [() => splitNumber(true), `throws SyntaxError: Invalid number true`],
  [() => splitNumber(undefined), `throws SyntaxError: Invalid number undefined`],
  [() => splitNumber(Symbol(`2`)), `throws TypeError: Cannot convert a Symbol value to a string`]
]

// notation functions: only toExponential splits a string, the others return it
const notations = [
  [() => toExponential(`1500E-10`), `'1.5e-7'`],
  [() => toExponential(`1.55e21`, 2), `'1.6e+21'`],
  [() => toExponential(`1e-400`), `'1e-400'`],
  [() => toExponential(`1e400`), `'1e400'`],
  [() => toExponential(` 2 `), `throws SyntaxError: Invalid number  2 `],
  [() => toExponential(null), `throws SyntaxError: Invalid number null`],
  [() => toFixed(`2E3`, 1), `'2E3'`],
  [() => toEngineering(`2E4`), `'2E4'`],
  [() => toPrecision(`2E3`, 1), `'2E3'`],
  [() => toPrecision(1.5e-7, 4), `'1.500e-7'`]
]

for (const [call, expected] of [
  ...numbers, ...exponents, ...largeExponents, ...refused, ...others, ...notations
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
