// Records how many digits gamma multiplies with for a BigNumber. The public
// entry rounds them away, because its BigNumber class has the configured
// precision; here the class keeps 64 digits while the configuration says less.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'
import { createGamma } from '../../src/function/probability/gamma.js'

const { typed, multiplyScalar, pow, BigNumber, Complex } = math

function gamma (n, precision) {
  const config = { precision }
  return createGamma({ typed, config, multiplyScalar, pow, BigNumber, Complex })(new BigNumber(n))
}

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// one digit is added for each whole unit of log(n - 1): both sides of the
// steps at e^3 (20.1), e^4 (54.6), e^5 (148.4) and e^6 (403.4)
const steps = [
  [() => gamma(20, 5), `121645106000000000`],
  [() => gamma(21, 5), `2432902000000000000`],
  [() => gamma(22, 5), `51090942000000000000`],
  [() => gamma(55, 5), `2.3084371e+71`],
  [() => gamma(56, 5), `1.269640405e+73`],
  [() => gamma(149, 5), `2.55632393e+258`],
  [() => gamma(150, 5), `3.8089226557e+260`],
  [() => gamma(404, 5), `4.15996474348e+876`],
  [() => gamma(405, 5), `1.6806257557e+879`]
]

// a single configured digit
const oneDigit = [
  [() => gamma(9, 1), `40400`],
  [() => gamma(31, 1), `2.654e+32`]
]

for (const [call, expected] of [...steps, ...oneDigit]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
