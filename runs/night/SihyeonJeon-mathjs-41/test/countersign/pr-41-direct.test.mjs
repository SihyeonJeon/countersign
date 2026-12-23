// Records what the changed line hands to the BigNumber class it was given.
// The public entry only shows the BigNumber that class makes of it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'
import { createGamma } from '../../src/function/probability/gamma.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// stands in for the BigNumber class and keeps the arguments it was made with
class Made {
  constructor (...args) {
    this.args = args
  }
}

// gamma for BigNumbers, built with the class above
function gamma (n) {
  const { typed, config, multiplyScalar, pow, Complex } = math
  return createGamma({ typed, config, multiplyScalar, pow, Complex, BigNumber: Made })(n)
}

// BigNumbers that are not finite
const notFinite = [
  [() => gamma(math.bignumber(-Infinity)), `Made { args: [ NaN ] }`],
  [() => gamma(math.bignumber(Infinity)), `Made { args: [ Infinity ] }`],
  [() => gamma(math.bignumber(NaN)), `Made { args: [ Infinity ] }`]
]

for (const [call, expected] of notFinite) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
