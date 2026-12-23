// Records what gammaNumber and lgammaNumber do today with values that math.gamma
// and math.lgamma convert or refuse before they get here.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { gammaNumber, lgammaNumber } from '../../src/plain/number/probability.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// gammaNumber: booleans count as integers, but false is not a finite number;
// other values are never integers and miss the check for poles
const gammaValues = [
  [() => gammaNumber(false), `NaN`],
  [() => gammaNumber(true), `1`],
  [() => gammaNumber(`0`), `Infinity`],
  [() => gammaNumber(`-1`), `-25653050788007548`],
  [() => gammaNumber(`abc`), `NaN`],
  [() => gammaNumber(null), `Infinity`],
  [() => gammaNumber(undefined), `NaN`],
  [() => gammaNumber([-1]), `-25653050788007548`],
  [() => gammaNumber({}), `NaN`],
  [() => gammaNumber(-1n), `throws TypeError: Cannot mix BigInt and other types, use explicit conversions`],
  [() => gammaNumber(Symbol(`a`)), `throws TypeError: Cannot convert a Symbol value to a number`]
]

// lgammaNumber: values that compare as less than zero
const lgammaNegative = [
  [() => lgammaNumber(`-1`), `NaN`],
  [() => lgammaNumber(`-Infinity`), `NaN`],
  [() => lgammaNumber(-1n), `NaN`],
  [() => lgammaNumber([-1]), `NaN`],
  [() => lgammaNumber(new Date(-1)), `NaN`]
]

// lgammaNumber: values that do not, and come back as they are
const lgammaOther = [
  [() => lgammaNumber(false), `false`],
  [() => lgammaNumber(`0`), `'0'`],
  [() => lgammaNumber(`abc`), `'abc'`],
  [() => lgammaNumber(null), `null`],
  [() => lgammaNumber(undefined), `undefined`],
  [() => lgammaNumber(0n), `0n`],
  [() => lgammaNumber([]), `[]`],
  [() => lgammaNumber({}), `{}`]
]

// lgammaNumber: values that cannot be compared with zero
const lgammaErrors = [
  [() => lgammaNumber(Symbol(`a`)), `throws TypeError: Cannot convert a Symbol value to a number`],
  [() => lgammaNumber(Object.create(null)), `throws TypeError: Cannot convert object to primitive value`]
]

for (const [call, expected] of [...gammaValues, ...lgammaNegative, ...lgammaOther, ...lgammaErrors]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
