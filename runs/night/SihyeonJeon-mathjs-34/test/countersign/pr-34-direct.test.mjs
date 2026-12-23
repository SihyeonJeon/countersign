// Records what an expression does not show about src/expression/transform/bitAnd.transform.js:
// whether a result comes from the check of the first operand or from bitAnd, and what
// happens with nodes and scopes that the parser never passes.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { createBitAndTransform } from '../../src/expression/transform/bitAnd.transform.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// the transform on top of a bitAnd that only returns the operands it is called with
function transform (...args) {
  const typed = () => (...operands) => ({ operands })
  typed.referToSelf = typed.referTo = typed.find = () => {}
  const unused = () => {}
  return createBitAndTransform({
    typed, matrix: unused, zeros: unused, add: unused, equalScalar: unused, isZero: unused, not: unused, concat: unused
  })(...args)
}

// a node that evaluates to a value
const node = (value) => ({ compile: () => ({ evaluate: () => value }) })
const passes = (x, y) => transform([node(x), node(y)], {}, new Map())

// a node that evaluates to the scope it is given
const scopeNode = { compile: () => ({ evaluate: scope => scope }) }

// the operands arrive at bitAnd as they are, or the check returns a result before that
const operands = [
  [() => passes(5, 3), `{ operands: [ 5, 3 ] }`],
  [() => passes(-0, 3), `0`],
  [() => passes(NaN, 3), `NaN`],
  [() => passes(`5`, 3), `{ operands: [ '5', 3 ] }`],
  [() => passes(``, 3), `{ operands: [ '', 3 ] }`],
  [() => passes(`ab`, 3), `NaN`],
  [() => passes(null, 3), `{ operands: [ null, 3 ] }`],
  [() => passes(undefined, 3), `NaN`],
  [() => passes(5n, 3n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => passes({ a: 1 }, 3), `NaN`],
  [() => passes([NaN], 3), `{ operands: [ [ NaN ], 3 ] }`]
]

// the second node is missing or not a node: only noticed when it is needed
const secondNodes = [
  [() => transform([node(5)], {}, new Map()), `throws TypeError: Cannot read properties of undefined (reading 'compile')`],
  [() => transform([node(NaN)], {}, new Map()), `NaN`],
  [() => transform([node(`ab`), 3], {}, new Map()), `NaN`]
]

// the scope is the first operand: none, or an object as it is
const scopes = [
  [() => transform([scopeNode, node(3)]), `NaN`],
  [() => transform([scopeNode, node(3)], {}, null), `{ operands: [ null, 3 ] }`],
  [() => transform([scopeNode, node(3)], {}, new Map()), `NaN`]
]

for (const [call, expected] of [...operands, ...secondNodes, ...scopes]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
