// Records what the public entry cannot show: createPow with a configuration and
// dependencies of our own, and its number function without typed-function in
// front of it, so that arguments arrive unchecked and unconverted.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'
import { createPow } from '../../src/function/arithmetic/pow.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

// the function that pow registers for two numbers
function numberPow (config, dependencies) {
  const typed = (name, signatures) => signatures['number, number']
  return createPow({ ...math, typed, config, ...dependencies })
}

function rawPow (x, y) {
  return numberPow({ predictable: true })(x, y)
}

function fail () {
  throw new Error('not available')
}

// values of predictable that are not booleans
const configurations = [
  [() => numberPow({ predictable: 1 })(-2, Infinity), `NaN`],
  [() => numberPow({ predictable: 'false' })(-0.5, -Infinity), `NaN`],
  [() => numberPow({ predictable: 0 })(-2, Infinity), `Complex { re: NaN, im: NaN }`],
  [() => numberPow({})(-2, Infinity), `Complex { re: NaN, im: NaN }`]
]

// bases that are compared as numbers without being one
const bases = [
  [() => rawPow(`-2`, Infinity), `NaN`],
  [() => rawPow(`-0.5`, -Infinity), `NaN`],
  [() => rawPow(`x`, Infinity), `NaN`],
  [() => rawPow(-2n, Infinity), `NaN`],
  [() => rawPow([-2], Infinity), `NaN`],
  [() => rawPow({ valueOf: () => -2 }, Infinity), `NaN`],
  [() => rawPow(math.bignumber(-2), Infinity), `NaN`],
  [() => rawPow(math.fraction(-1, 2), -Infinity), `NaN`],
  [() => rawPow(null, -Infinity), `Infinity`],
  [() => rawPow(undefined, Infinity), `NaN`],
  [() => rawPow(Symbol('x'), Infinity), `throws TypeError: Cannot convert a Symbol value to a number`]
]

// exponents that are not strictly equal to Infinity
const exponents = [
  [() => rawPow(-2, 'Infinity'), `Infinity`],
  [() => rawPow(-2, new Number(Infinity)), `Infinity`], // eslint-disable-line no-new-wrappers
  [() => rawPow(-2, math.bignumber(Infinity)), `Infinity`],
  [() => rawPow(-2), `NaN`]
]

// the attempt to write the exponent as a fraction, which comes first
const fractions = [
  [() => numberPow({ predictable: true }, { fraction: fail })(-2, Infinity), `NaN`],
  [() => numberPow({ predictable: true }, { fraction: () => ({ n: 1n, d: 2n }), number: () => Infinity })(-2, Infinity), `NaN`],
  [() => numberPow({ predictable: true }, { fraction: () => ({ n: 1n, d: 1n }), number: () => Infinity })(-2, Infinity), `-Infinity`]
]

for (const [call, expected] of [...configurations, ...bases, ...exponents, ...fractions]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
