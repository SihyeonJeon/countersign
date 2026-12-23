// Records what promoteLogarithm does where the public entry cannot show it:
// which of the given functions is called and with what, and values that the
// typed functions never pass on.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { promoteLogarithm } from '../../src/utils/bigint.js'

const numberLog = x => `, numberLog(${x})`
const cplx = x => `cplx(${x})`
const strict = value => promoteLogarithm(4, numberLog, { predictable: true }, cplx)(value)
const loose = value => promoteLogarithm(4, numberLog, { predictable: false }, cplx)(value)

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// bigints: neither function is called for one that is not positive
const bigints = [
  [() => strict(0n), `NaN`],
  [() => strict(-8n), `NaN`],
  [() => strict(1n), `'0, numberLog(1)'`],
  [() => strict(2n ** 60n), `'4, numberLog(72057594037927940)'`],
  [() => loose(1n), `'0, numberLog(1)'`]
]

// numbers: NaN is neither above nor below zero, so it passes both comparisons
const numbers = [
  [() => strict(0), `NaN`],
  [() => strict(-0), `NaN`],
  [() => strict(-0.5), `NaN`],
  [() => strict(-Infinity), `NaN`],
  [() => strict(255), `'0, numberLog(255)'`],
  [() => strict(0.5), `'0, numberLog(NaN)'`],
  [() => strict(Infinity), `'0, numberLog(NaN)'`],
  [() => strict(NaN), `'0, numberLog(NaN)'`],
  [() => loose(-8), `throws TypeError: b.toNumber is not a function`]
]

// other values: compared after conversion to a number
const others = [
  [() => strict(`-8`), `NaN`],
  [() => strict(``), `NaN`],
  [() => strict(`8`), `'0, numberLog(8)'`],
  [() => strict(`x`), `'0, numberLog(NaN)'`],
  [() => strict(false), `NaN`],
  [() => strict(true), `'0, numberLog(NaN)'`],
  [() => strict(null), `NaN`],
  [() => strict(undefined), `throws TypeError: Cannot read properties of undefined (reading 'toString')`],
  [() => strict([]), `NaN`],
  [() => strict({}), `'0, numberLog(NaN)'`],
  [() => strict(Object(-8n)), `NaN`],
  [() => strict(Symbol(`x`)), `throws TypeError: Cannot convert a Symbol value to a number`],
  [() => strict({ valueOf: () => -8, toNumber: () => -8 }), `NaN`],
  [() => loose({ valueOf: () => -8, toNumber: () => -8 }), `'cplx(-8)'`]
]

// configurations: only consulted when the value is not above zero
const configs = [
  [() => promoteLogarithm(4, numberLog, { predictable: `false` }, cplx)(-8n), `NaN`],
  [() => promoteLogarithm(4, numberLog, {}, cplx)(-8n), `throws TypeError: b.toNumber is not a function`],
  [() => promoteLogarithm(4, numberLog, undefined, cplx)(-8n), `throws TypeError: Cannot read properties of undefined (reading 'predictable')`],
  [() => promoteLogarithm(4, numberLog, undefined, cplx)(8n), `'0, numberLog(8)'`],
  [() => promoteLogarithm(undefined, undefined, { predictable: true })(-8n), `NaN`]
]

for (const [call, expected] of [...bigints, ...numbers, ...others, ...configs]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
