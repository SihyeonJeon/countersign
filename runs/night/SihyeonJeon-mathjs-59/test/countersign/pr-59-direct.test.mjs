// Records what createPow does where the public entry cannot show it: with
// other functions and configurations passed in than those of a math instance.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { createPow } from '../../src/function/arithmetic/pow.js'

// pow for two numbers, with nothing but the given dependencies behind it
const pow = (config, given) => createPow({
  typed: (name, signatures) => signatures['number, number'],
  config,
  identity: null,
  multiply: null,
  matrix: null,
  inv: null,
  fraction: () => { throw new Error('no fraction') },
  number: x => x.value,
  Complex: function (re, im) { this.pow = (x, y) => `complex(${re}, ${im}) ^ (${x}, ${y})` },
  ...given
})
const strict = { predictable: true }

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// configurations: only a truthy predictable leads to the changed return
const configs = [
  [() => pow(strict)(-2, Infinity), `NaN`],
  [() => pow(strict)(-0.5, -Infinity), `NaN`],
  [() => pow({})(-2, Infinity), `'complex(-2, 0) ^ (Infinity, 0)'`],
  [() => pow(null)(-2, Infinity), `throws TypeError: Cannot read properties of null (reading 'predictable')`]
]

// a fraction function that accepts an infinite exponent: an odd denominator
// returns before the changed line, everything else still reaches it
const fractions = [
  [() => pow(strict, { fraction: value => ({ n: 1n, d: 1n, value }) })(-2, Infinity), `-Infinity`],
  [() => pow(strict, { fraction: value => ({ n: 2n, d: 1n, value }) })(-0.5, -Infinity), `Infinity`],
  [() => pow(strict, { fraction: value => ({ n: 1n, d: 2n, value }) })(-2, Infinity), `NaN`],
  [() => pow(strict, { fraction: () => ({ n: 1n, d: 1n, value: 5 }) })(-2, Infinity), `NaN`],
  [() => pow(strict, { fraction: () => null })(-0.5, -Infinity), `NaN`]
]

for (const [call, expected] of [...configs, ...fractions]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
