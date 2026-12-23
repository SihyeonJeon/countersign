// Records what the print transform does with String objects. The public entry
// refuses these in its type check, so they reach the conversion only directly.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { createPrintTransform } from '../../src/expression/transform/print.transform.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

// Stands in for typed-function: picks the signature by the number of arguments, checks no types
const typed = (name, signatures) => (...args) => args.length > 2
  ? signatures['string, Object | Array, number | Object'](...args)
  : signatures['string, Object | Array'](...args)

const print = (...args) => createPrintTransform({ typed, matrix: null, zeros: null, add: null })(...args)

/* eslint-disable no-new-wrappers */

// String objects as template: a number, a name, an empty part, and a precision
const stringObjects = [
  [() => print(new String('$2'), ['a', 'b']), `'b'`],
  [() => print(new String('$0x1F.name.'), {}), `'$30.name.'`],
  [() => print(new String('$Infinity'), {}), `'$NaN'`],
  [() => print(new String('$1'), [1 / 3], 3), `'0.333'`]
]

// a template that has no replace method
const others = [
  [() => print(1, ['a']), `throws TypeError: template.replace is not a function`]
]

for (const [call, expected] of [...stringObjects, ...others]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
