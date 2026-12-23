// Records the string -> number conversion of a typed instance that is created
// without the classes BigNumber, Complex, DenseMatrix and Fraction. The default
// instance always has them, so its public entry cannot show this.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { createTyped } from '../../src/core/function/typed.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// one kind of string each: a number, blank, infinite, NaN and text
const withoutClasses = [
  [() => createTyped({}).convert(`2`, `number`), `2`],
  [() => createTyped({}).convert(``, `number`), `0`],
  [() => createTyped({}).convert(`-Infinity`, `number`), `-Infinity`],
  [() => createTyped({}).convert(`NaN`, `number`), `throws Error: Cannot convert "NaN" to a number`],
  [() => createTyped({}).convert(`x`, `number`), `throws Error: Cannot convert "x" to a number`]
]

// number is tried before the class that is missing
const missingClass = [
  [() => createTyped({})({ BigNumber: x => x, number: x => x })(`2`), `2`],
  [() => createTyped({})({ BigNumber: x => x, number: x => x })(`x`), `throws Error: Cannot convert "x" to a number`],
  [() => createTyped({})({ BigNumber: x => x })(`2`), `throws Error: Cannot convert value 2 into a BigNumber: no class 'BigNumber' provided`]
]

for (const [call, expected] of [...withoutClasses, ...missingClass]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
