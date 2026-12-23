// Records what createRationalize does with constants that the public entry never
// hands to the changed lines. There, simplify first turns constants into numbers,
// BigNumbers or bigints, or throws. Here simplify is replaced by one that returns
// the tree as it is, so the changed lines read the constant that the row gives.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'
import { createRationalize } from '../../src/function/algebra/rationalize.js'

// Returns the inspected value or the error. Expression trees are shown as their text.
function outcome (call) {
  try {
    return inspect(readable(call()), { compact: true, breakLength: Infinity })
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

function readable (value) {
  return math.isNode(value) ? value.toString() : value
}

let instance
function rationalize (...args) {
  instance ??= createRationalize({
    ...math,
    mathWithTransform: math.expression.mathWithTransform,
    simplify: (node) => node
  })
  return instance(...args)
}

const { ConstantNode, OperatorNode, SymbolNode } = math
const x = new SymbolNode('x')
const y = new SymbolNode('y')
const operator = (op, fn, left, right) => new OperatorNode(op, fn, [left, right])

// x^value + y: only the integer check reads the value
const checked = (value) =>
  rationalize(operator('+', 'add', operator('^', 'pow', x, new ConstantNode(value)), y))
// (x + y)^value: the integer check and the expansion read the value
const expanded = (value) =>
  rationalize(operator('^', 'pow', operator('+', 'add', x, y), new ConstantNode(value)))
// x^value, x + value and value * x: the coefficients, constant term first
const exponent = (value) =>
  rationalize(operator('^', 'pow', x, new ConstantNode(value)), true).coefficients
const constant = (value) =>
  rationalize(operator('+', 'add', x, new ConstantNode(value)), true).coefficients
const factor = (value) =>
  rationalize(operator('*', 'multiply', new ConstantNode(value), x), true).coefficients

// the integer check: values that are not a plain number
const checks = [
  [() => checked(-2), `'x ^ -2 + y'`],
  [() => checked(`2px`), `'x ^ "2px" + y'`],
  [() => checked(` \n2`), String.raw`'x ^ " \\n2" + y'`],
  [() => checked(`0x10`), `'x ^ "0x10" + y'`],
  [() => checked(`2.5px`), `throws Error: There is a non-integer exponent`],
  [() => checked(`px`), `throws Error: There is a non-integer exponent`],
  [() => checked(``), `throws Error: There is a non-integer exponent`],
  [() => checked(true), `throws Error: There is a non-integer exponent`],
  [() => checked(null), `throws Error: There is a non-integer exponent`],
  [() => checked(undefined), `throws Error: There is a non-integer exponent`],
  [() => checked([2, 5]), `'x ^ [2, 5] + y'`],
  [() => checked({ toString: () => `2` }), `'x ^ 2 + y'`],
  [() => checked({ toString: () => { throw new RangeError('no text') } }), `throws RangeError: no text`],
  [() => checked(Object.create(null)), `throws TypeError: Cannot convert object to primitive value`],
  [() => checked(Symbol('2')), `throws TypeError: Cannot convert a Symbol value to a string`]
]

// the expansion: exponents around 2, and text that starts with a number
const expansions = [
  [() => expanded(-2), `'(x + y) ^ -2'`],
  [() => expanded(0), `'(x + y) ^ 0'`],
  [() => expanded(1), `'(x + y) ^ 1'`],
  [() => expanded(2), `'(x + y) * (x + y)'`],
  [() => expanded(3), `'(x + y) * (x + y) * (x + y)'`],
  [() => expanded(3n), `'(x + y) * (x + y) * (x + y)'`],
  [() => expanded(`2px`), `'(x + y) * (x + y)'`],
  [() => expanded(`3.0px`), `'(x + y) * (x + y) * (x + y)'`]
]

// the polynomial: as an exponent, a constant term and a factor
const polynomials = [
  [() => exponent(0), `throws Error: Non-integer exponent is not allowed`],
  [() => exponent(-2), `throws Error: Non-integer exponent is not allowed`],
  [() => exponent(`2px`), `[ 0, 0, 1 ]`],
  [() => constant(`2.5px`), `[ 2.5, 1 ]`],
  [() => constant(`-Infinity`), `[ -Infinity, 1 ]`],
  [() => constant(`px`), `[ NaN, 1 ]`],
  [() => constant(null), `[ NaN, 1 ]`],
  [() => constant(Symbol('2')), `throws TypeError: Cannot convert a Symbol value to a string`],
  [() => factor(-0), `[ 0, 0 ]`],
  [() => factor(`.5e1px`), `[ 0, 5 ]`],
  [() => factor(`1_000`), `[ 0, 1 ]`],
  [() => factor([]), `[ 0, NaN ]`]
]

for (const [call, expected] of [...checks, ...expansions, ...polynomials]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
