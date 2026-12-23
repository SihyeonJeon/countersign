// Records what the public entry does not show: whether derivative calls its
// simplify dependency, and with which arguments, for each kind of options.
// It uses the number-only factories, which the public entry does not load.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { create } from '../../src/core/create.js'
import * as numberFactories from '../../src/factoriesNumber.js'
import { createDerivative } from '../../src/function/algebra/derivative.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// the derivative of x^2, made with a simplify that returns its arguments as text;
// without that call the result is the text of the unsimplified node
function derive (types, ...options) {
  const math = create(numberFactories)
  const simplify = (...args) => `simplify(${args.join(`, `)})`
  const derivative = createDerivative({ ...dependencies(math), simplify })
  const run = types ? derivative.signatures[types] : derivative
  return run(math.parse(`x^2`), math.parse(`x`), ...options).toString()
}

function dependencies (math) {
  const { typed, parse, equal, isZero, numeric, ConstantNode, FunctionNode, OperatorNode, ParenthesisNode, SymbolNode } = math
  return { typed, config: math.config(), parse, equal, isZero, numeric, ConstantNode, FunctionNode, OperatorNode, ParenthesisNode, SymbolNode }
}

// through derivative itself, which checks the types of its arguments
const checked = [
  [() => derive(``), `'simplify(2 * 1 * x ^ (2 - 1))'`],
  [() => derive(``, { simplify: true }), `'simplify(2 * 1 * x ^ (2 - 1))'`],
  [() => derive(``, { simplify: false }), `'2 * 1 * x ^ (2 - 1)'`],
  [() => derive(``, {}), `'2 * 1 * x ^ (2 - 1)'`],
  [() => derive(``, null), `throws TypeError: Unexpected type of argument in function derivative (expected: Object, actual: identifier | null, index: 2)`]
]

// through a signature, which takes any options
const unchecked = [
  [() => derive(`Node,SymbolNode`, undefined), `'simplify(2 * 1 * x ^ (2 - 1))'`],
  [() => derive(`Node,SymbolNode`, null), `throws TypeError: Cannot read properties of null (reading 'simplify')`],
  [() => derive(`Node,SymbolNode`, false), `'2 * 1 * x ^ (2 - 1)'`]
]

for (const [call, expected] of [...checked, ...unchecked]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
