// Records what promoteLogarithm does with values and arguments that log, log2 and
// log10 never pass: they give it a bigint, a config object and two functions.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { promoteLogarithm } from '../../src/utils/bigint.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// the logarithm of b, with callbacks that show which one was called and with what
function log (b, config = { predictable: true }) {
  const show = (name) => (...args) => `${name}(${args.map(arg => inspect(arg)).join()})`
  return promoteLogarithm(4, show('numberLog'), config, show('cplx'))(b)
}

// bigint: which callback gets the value, if any
const callbacks = [
  [() => log(-1n), `NaN`],
  [() => log(0n), `NaN`],
  [() => log(1n), `'0numberLog(1)'`],
  [() => log(16n ** 15n), `'4numberLog(72057594037927940)'`],
  [() => log(-1n, { predictable: false }), `throws TypeError: b.toNumber is not a function`]
]

// numbers
const numbers = [
  [() => log(0), `NaN`],
  [() => log(-0), `NaN`],
  [() => log(-2.5), `NaN`],
  [() => log(-Infinity), `NaN`],
  [() => log(NaN), `'0numberLog(NaN)'`],
  [() => log(26), `'0numberLog(26)'`],
  [() => log(2.5), `'0numberLog(NaN)'`],
  [() => log(Infinity), `'0numberLog(NaN)'`],
  [() => log(-1, { predictable: false }), `throws TypeError: b.toNumber is not a function`]
]

// other values, which the comparison with 0 converts to a number where it can
const converted = [
  [() => log(null), `NaN`],
  [() => log(undefined), `throws TypeError: Cannot read properties of undefined (reading 'toString')`],
  [() => log(false), `NaN`],
  [() => log(true), `'0numberLog(NaN)'`],
  [() => log(``), `NaN`],
  [() => log(`-3`), `NaN`],
  [() => log(`12`), `'0numberLog(18)'`],
  [() => log(`abc`), `'0numberLog(2748)'`],
  [() => log([]), `NaN`],
  [() => log([-1n]), `NaN`],
  [() => log({}), `'0numberLog(NaN)'`],
  [() => log(Object(-1n)), `NaN`],
  [() => log({ valueOf: () => -1 }), `NaN`],
  [() => log(Symbol(`b`)), `throws TypeError: Cannot convert a Symbol value to a number`],
  [() => log(), `throws TypeError: Cannot read properties of undefined (reading 'toString')`]
]

// a value that has toNumber, which the branch without predictable asks for
const withToNumber = [
  [() => log({ valueOf: () => -2, toNumber: () => -2 }, { predictable: false }), `'cplx(-2)'`],
  [() => log({ valueOf: () => -2, toNumber: () => -2 }, { predictable: true }), `NaN`]
]

// a config that is missing or empty only matters when the value is not positive
const configs = [
  [() => log(-1n, {}), `throws TypeError: b.toNumber is not a function`],
  [() => log(-1n, null), `throws TypeError: Cannot read properties of null (reading 'predictable')`],
  [() => log(1n, null), `'0numberLog(1)'`]
]

// callbacks that are missing
const missing = [
  [() => promoteLogarithm(4, undefined, { predictable: true })(-1n), `NaN`],
  [() => promoteLogarithm(4, undefined, { predictable: true })(1n), `throws TypeError: numberLog is not a function`],
  [() => promoteLogarithm()(-1n), `throws TypeError: Cannot read properties of undefined (reading 'predictable')`]
]

for (const [call, expected] of [...callbacks, ...numbers, ...converted, ...withToNumber, ...configs, ...missing]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
