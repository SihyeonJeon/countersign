// Records what nthRootNumber and roundNumber do today with values that the public
// functions convert or refuse before they get here.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import Decimal from 'decimal.js'
import { nthRootNumber, roundNumber } from '../../src/plain/number/arithmetic.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

// nthRootNumber of strings: a finite number, zero, blank, not finite, not a number
const rootOfStrings = [
  [() => nthRootNumber(`16`), `4`],
  [() => nthRootNumber(`4`, -2), `0.5`],
  [() => nthRootNumber(`-8`, 3), `-2`],
  [() => nthRootNumber(`-8`), `throws Error: Root must be odd when a is negative.`],
  [() => nthRootNumber(`0`), `0`],
  [() => nthRootNumber(`0`, -2), `Infinity`],
  [() => nthRootNumber(``), `0`],
  [() => nthRootNumber(` 16\n`), `4`],
  [() => nthRootNumber(`0x10`), `4`],
  [() => nthRootNumber(`Infinity`), `'Infinity'`],
  [() => nthRootNumber(`Infinity`, -2), `0`],
  [() => nthRootNumber(`-Infinity`, 3), `'-Infinity'`],
  [() => nthRootNumber(`abc`), `'abc'`],
  [() => nthRootNumber(`abc`, -2), `0`]
]

// nthRootNumber of booleans, null, undefined and bigints
const rootOfPrimitives = [
  [() => nthRootNumber(true), `1`],
  [() => nthRootNumber(false), `0`],
  [() => nthRootNumber(false, -2), `Infinity`],
  [() => nthRootNumber(null), `0`],
  [() => nthRootNumber(null, -2), `Infinity`],
  [() => nthRootNumber(undefined), `undefined`],
  [() => nthRootNumber(undefined, -2), `0`],
  [() => nthRootNumber(16n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => nthRootNumber(16n, -2), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => nthRootNumber(0n), `throws TypeError: Cannot convert a BigInt value to a number`]
]

// nthRootNumber of objects: some convert to a finite number, some do not
const rootOfObjects = [
  [() => nthRootNumber([]), `0`],
  [() => nthRootNumber([16]), `4`],
  [() => nthRootNumber([4, 9]), `[ 4, 9 ]`],
  [() => nthRootNumber({}), `{}`],
  [() => nthRootNumber({}, -2), `0`],
  [() => nthRootNumber(new Date(16)), `4`],
  [() => nthRootNumber(new Date(NaN)), `Invalid Date`],
  [() => nthRootNumber(Object(16)), `4`],
  [() => nthRootNumber(new Decimal(16)), `4`],
  [() => nthRootNumber(new Decimal(Infinity), -2), `0`]
]

// nthRootNumber with a root that is not a number
const otherRoots = [
  [() => nthRootNumber(64, `3`), `3.9999999999999996`],
  [() => nthRootNumber(16, null), `Infinity`],
  [() => nthRootNumber(Infinity, -2n), `0`],
  [() => nthRootNumber(16, 2n), `throws TypeError: Cannot mix BigInt and other types, use explicit conversions`]
]

// roundNumber without the rounding to relTol that the public round does first
const roundNumbers = [
  [() => roundNumber(2.4999999999999996), `2`],
  [() => roundNumber(5e-324, 15), `0`],
  [() => roundNumber(2.55, true), `2.55`],
  [() => roundNumber(2.55, `1`), `throws Error: Number of decimals in function round must be an integer from 0 to 15 inclusive`]
]

// roundNumber of values that are not numbers: their text is parsed and not rounded
const roundOthers = [
  [() => roundNumber(`3.77`, 1), `3.77`],
  [() => roundNumber(`1E3`), `1000`],
  [() => roundNumber(` 3.7`), `3.7`],
  [() => roundNumber(`0x10`), `0`],
  [() => roundNumber(``), `NaN`],
  [() => roundNumber(`Infinity`), `Infinity`],
  [() => roundNumber(true), `NaN`],
  [() => roundNumber(null), `NaN`],
  [() => roundNumber(undefined), `NaN`],
  [() => roundNumber(3n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => roundNumber([3.7]), `3.7`],
  [() => roundNumber({}), `NaN`]
]

for (const [call, expected] of [
  ...rootOfStrings, ...rootOfPrimitives, ...rootOfObjects, ...otherRoots,
  ...roundNumbers, ...roundOthers
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
