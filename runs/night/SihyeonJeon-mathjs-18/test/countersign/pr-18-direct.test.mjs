// Records simplifyConstant as built for plain numbers only, without Fraction,
// BigNumber, Complex and Matrix. The default instance always has those.
import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { create } from '../../src/core/create.js'
import * as numberFactories from '../../src/factoriesNumber.js'
import { createSimplifyConstant } from '../../src/function/algebra/simplifyConstant.js'

function outcome (call) {
  try {
    return inspect(call(), { breakLength: Infinity })
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

function build () {
  return create({ ...numberFactories, createSimplifyConstant })
}

// simplify a single constant
function constant (value) {
  const math = build()
  return math.simplifyConstant(new math.ConstantNode(value))
}

// tells whether the very same node comes back
function keepsNode (value) {
  const math = build()
  const node = new math.ConstantNode(value)
  return math.simplifyConstant(node) === node
}

// simplify a call to a function that fails once and then returns this string
function reread (answer) {
  const math = build()
  let attempts = 0
  const flaky = () => {
    if (attempts++ === 0) throw new Error('try again')
    return answer
  }
  math.import({ flaky })
  return math.simplifyConstant(math.parse('flaky(1)'), {})
}

// constants that are neither a number nor a string
const constants = [
  [() => constant(true), `ConstantNode { value: 1 }`],
  [() => keepsNode(true), `false`],
  [() => keepsNode(undefined), `true`],
  [() => constant([]), `throws Error: Cannot convert array into a Matrix: no class 'DenseMatrix' provided`],
  [() => constant([5]), `throws Error: Cannot convert array into a Matrix: no class 'DenseMatrix' provided`]
]

// numbers read from a string stay numbers, as there are no fractions
const strings = [
  [() => reread(`0.25`), `ConstantNode { value: 0.25 }`],
  [() => reread(`-0`), `ConstantNode { value: -0 }`],
  [() => reread(`abc`), `ConstantNode { value: NaN }`]
]

for (const [call, expected] of [...constants, ...strings]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
