import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { gammaNumber, lgammaNumber } from '../../src/plain/number/probability.js'

// The public functions convert or refuse everything that is not a number.
// These rows pass such values to the plain functions as they are.

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// gammaNumber: booleans count as integers, and false gives the changed NaN
const gammaBooleans = [
  [() => gammaNumber(false), `NaN`],
  [() => gammaNumber(true), `1`],
  [() => [-1, false, 2].map(gammaNumber), `[ Infinity, NaN, 1 ]`]
]

// gammaNumber: other types never count as integers and pass the changed line by
const gammaOthers = [
  [() => gammaNumber(), `NaN`],
  [() => gammaNumber(null), `Infinity`],
  [() => gammaNumber(`-3`), `-1425169488222641.5`],
  [() => gammaNumber(`-Infinity`), `NaN`],
  [() => gammaNumber(-3n), `throws TypeError: Cannot mix BigInt and other types, use explicit conversions`],
  [() => gammaNumber([]), `Infinity`],
  [() => gammaNumber({}), `NaN`],
  [() => gammaNumber(Object(-3)), `-1425169488222641.5`],
  [() => gammaNumber(Object(false)), `Infinity`],
  [() => gammaNumber(Symbol(`x`)), `throws TypeError: Cannot convert a Symbol value to a number`]
]

// lgammaNumber: values that compare as less than 0 give the changed NaN
const lgammaNegative = [
  [() => lgammaNumber(-3n), `NaN`],
  [() => lgammaNumber(`-3`), `NaN`],
  [() => lgammaNumber(`-Infinity`), `NaN`],
  [() => lgammaNumber([-3]), `NaN`],
  [() => lgammaNumber(Object(-3)), `NaN`],
  [() => lgammaNumber({ valueOf: () => -3 }), `NaN`]
]

// lgammaNumber: values of another type that do not are returned unchanged
const lgammaUnchanged = [
  [() => lgammaNumber(), `undefined`],
  [() => lgammaNumber(null), `null`],
  [() => lgammaNumber(false), `false`],
  [() => lgammaNumber(0n), `0n`],
  [() => lgammaNumber(`-0`), `'-0'`],
  [() => lgammaNumber(`abc`), `'abc'`],
  [() => lgammaNumber([-3, 1]), `[ -3, 1 ]`],
  [() => lgammaNumber({}), `{}`]
]

// lgammaNumber: values that cannot be compared with 0
const lgammaErrors = [
  [() => lgammaNumber(Symbol(`x`)), `throws TypeError: Cannot convert a Symbol value to a number`],
  [() => lgammaNumber(Object.create(null)), `throws TypeError: Cannot convert object to primitive value`]
]

for (const [call, expected] of [
  ...gammaBooleans, ...gammaOthers,
  ...lgammaNegative, ...lgammaUnchanged, ...lgammaErrors
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
