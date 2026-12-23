/* eslint-disable quotes */
// Records what the results of the public entry do not show: which arguments the
// transform evaluates, and how often and with which hint it converts the first one.
import assert from 'node:assert/strict'
import test from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'
import { createBitOrTransform } from '../../src/expression/transform/bitOr.transform.js'

const outcome = (call) => {
  try {
    return inspect(call(), { compact: true, breakLength: Infinity })
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// calls the transform with x and 2 as argument nodes; returns the steps it took and how it ended
function steps (x) {
  const log = []
  const node = (name, value) => ({
    compile: () => ({ evaluate: () => { log.push(name); return value } })
  })
  const bitOr = createBitOrTransform(math)
  const end = outcome(() => bitOr([node(`x`, x(log)), node(`y`, 2)], math, new Map()))
  return `${log.join(`, `)}: ${end}`
}

// an object that logs each conversion to a primitive
const converts = (value) => (log) => ({
  [Symbol.toPrimitive]: (hint) => { log.push(`to ${hint}`); return value }
})

// which arguments are evaluated, per kind of first argument
const evaluated = [
  [() => steps(() => 5), `'x, y: 7'`],
  [() => steps(() => NaN), `'x: NaN'`],
  [() => steps(() => 5n), `'x: throws TypeError: Cannot convert a BigInt value to a number'`],
  [() => steps(() => Symbol(`s`)), `'x: throws TypeError: Cannot convert a Symbol value to a number'`],
  [() => steps(() => [NaN]), `'x, y: throws Error: Integers expected in function bitOr'`]
]

// conversions of an object as first argument, by the primitive it gives
const conversions = [
  [() => steps(converts(5)), `'x, to number, y: throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)'`],
  [() => steps(converts(NaN)), `'x, to number: NaN'`],
  [() => steps(converts(`abc`)), `'x, to number: NaN'`],
  [() => steps(converts(5n)), `'x, to number: throws TypeError: Cannot convert a BigInt value to a number'`]
]

for (const [call, expected] of [...evaluated, ...conversions]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
