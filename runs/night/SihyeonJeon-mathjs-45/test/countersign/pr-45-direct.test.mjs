// Records what createGamma (src/function/probability/gamma.js) does with a BigNumber that
// is not finite, where the public entry does not show it: the plain value that is given
// to the BigNumber class, and the BigNumber signature called without a type check.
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

const big = (value) => math.bignumber(value)

// gamma made with the given BigNumber class
function gammaWith (BigNumber) {
  const { typed, multiplyScalar, pow, Complex } = math
  return createGamma({ typed, config: math.config(), multiplyScalar, pow, BigNumber, Complex })
}

// a BigNumber class that keeps what it is given
class Given {
  constructor (...args) {
    this.args = args
  }
}

// the plain value handed to the BigNumber class
const given = [
  [() => gammaWith(Given)(big(-Infinity)), `Given { args: [ NaN ] }`],
  [() => gammaWith(Given)(big(Infinity)), `Given { args: [ Infinity ] }`],
  [() => gammaWith(Given)(big(NaN)), `Given { args: [ Infinity ] }`]
]

// the BigNumber signature by itself: any object with the methods it uses, or a plain number
const signature = [
  [() => gammaWith(Given).signatures.BigNumber({ isInteger: () => false, isFinite: () => false, isNegative: () => true }), `Given { args: [ NaN ] }`],
  [() => gammaWith(Given).signatures.BigNumber({ isInteger: () => false, isFinite: () => false, isNegative: () => false }), `Given { args: [ Infinity ] }`],
  [() => gammaWith(Given).signatures.BigNumber({ isInteger: () => false, isFinite: () => false }), `throws TypeError: n.isNegative is not a function`],
  [() => gammaWith(Given).signatures.BigNumber(-Infinity), `throws TypeError: n.isInteger is not a function`]
]

// without a BigNumber class
const missing = [
  [() => gammaWith(null)(big(-Infinity)), `throws TypeError: BigNumber is not a constructor`]
]

for (const [call, expected] of [...given, ...signature, ...missing]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
