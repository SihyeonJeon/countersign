// Records what createErf() makes of a `typed` other than the default instance's,
// which the public entry cannot show.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { createTyped } from '../../src/core/function/typed.js'
import { createErf } from '../../src/function/special/erf.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// erf with a `typed` that knows no BigNumber, Complex, Fraction or Matrix class
function plainErf (x) {
  return createErf({ typed: createTyped({}) })(x)
}

// erf with a `typed` that only tells arrays from the rest and converts nothing
function looseErf (x) {
  const typed = (name, signatures) => x =>
    signatures[Array.isArray(x) ? 'Array | Matrix' : 'number'](x)
  typed.referToSelf = callback => callback(looseErf)
  return createErf({ typed })(x)
}

// no classes: both changed lines, NaN, and each conversion that is still there
const withoutClasses = [
  [() => plainErf(1.03), `0.8547842114541484`],
  [() => plainErf(-5.3), `-0.9999999999999338`],
  [() => plainErf(NaN), `NaN`],
  [() => plainErf(true), `0.8427007929497148`],
  [() => plainErf(2n), `0.9953222650189527`],
  [() => plainErf(`2`), `0.9953222650189527`],
  [() => plainErf(`x`), `throws Error: Cannot convert "x" to a number`],
  [() => plainErf([1, 5]), `[ 0.8427007929497148, 0.9999999999984626 ]`]
]

// no conversions: array elements that the default instance converts or refuses
const withoutConversions = [
  [() => looseErf([1, `5.3`, null]), `[ 0.8427007929497148, 0.9999999999999338, 0 ]`],
  [() => looseErf([`2px`, undefined]), `[ NaN, NaN ]`],
  [() => looseErf([1, 2n]), `throws TypeError: Cannot convert a BigInt value to a number`]
]

for (const [call, expected] of [...withoutClasses, ...withoutConversions]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
