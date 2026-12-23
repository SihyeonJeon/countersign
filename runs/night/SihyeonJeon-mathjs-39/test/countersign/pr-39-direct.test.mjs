// Records what the public entry cannot show of zeta: what the BigNumber and
// Complex constructors are given, and which inputs get past the special cases
// to the series. The series functions are replaced by one that throws, because
// for some of these inputs the real ones never finish.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { createZeta } from '../../src/function/special/zeta.js'

class BigNumber {
  constructor (...args) { this.args = args }
}
class Complex {
  constructor (...args) { this.args = args }
}
const series = () => { throw new Error('series reached') }

// typed returns the signatures, so that each can be called by its type
const create = classes => createZeta({
  typed: (name, signatures) => signatures,
  config: { relTol: 1e-12 },
  equal: (a, b) => a === b,
  isBounded: Number.isFinite,
  isNegative: x => x < 0,
  multiply: series,
  pow: series,
  divide: series,
  factorial: series,
  smallerEq: series,
  gamma: series,
  sin: series,
  subtract: series,
  add: series,
  pi: Math.PI,
  ...classes
})
const zeta = (type, s) => create({ BigNumber, Complex })[type](s)
const zetaWithoutClasses = (type, s) => create({})[type](s)

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// BigNumber: the constructor gets one number
const bigNumbers = [
  [() => zeta('BigNumber', 1), `BigNumber { args: [ NaN ] }`],
  [() => zeta('BigNumber', -Infinity), `BigNumber { args: [ NaN ] }`],
  [() => zeta('BigNumber', Infinity), `BigNumber { args: [ 1 ] }`]
]

// Complex: the constructor gets two numbers for NaN, one for a real result
const complexes = [
  [() => zeta('Complex', { re: 1, im: 0 }), `Complex { args: [ NaN, NaN ] }`],
  [() => zeta('Complex', { re: 0, im: Infinity }), `Complex { args: [ NaN, NaN ] }`],
  [() => zeta('Complex', { re: -Infinity, im: 0 }), `Complex { args: [ NaN, NaN ] }`],
  [() => zeta('Complex', { re: Infinity, im: 0 }), `Complex { args: [ 1 ] }`]
]

// Complex: not a special case, though a part is NaN or infinite; with the real
// series functions these calls do not return
const endless = [
  [() => zeta('Complex', { re: NaN, im: 0 }), `throws Error: series reached`],
  [() => zeta('Complex', { re: 0, im: NaN }), `throws Error: series reached`],
  [() => zeta('Complex', { re: Infinity, im: NaN }), `throws Error: series reached`],
  [() => zeta('Complex', { re: 2, im: -Infinity }), `throws Error: series reached`],
  [() => zeta('Complex', { re: Infinity, im: -Infinity }), `throws Error: series reached`]
]

// without the optional classes, as in a build for numbers only
const withoutClasses = [
  [() => zetaWithoutClasses('number', 1), `NaN`],
  [() => zetaWithoutClasses('number', -Infinity), `NaN`],
  [() => zetaWithoutClasses('BigNumber', 1), `throws TypeError: BigNumber is not a constructor`],
  [() => zetaWithoutClasses('Complex', { re: 1, im: 0 }), `throws TypeError: Complex is not a constructor`],
  [() => zetaWithoutClasses('Complex', { re: 0, im: Infinity }), `throws TypeError: Complex is not a constructor`]
]

for (const [call, expected] of [...bigNumbers, ...complexes, ...endless, ...withoutClasses]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
