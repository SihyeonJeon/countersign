// Records what erf's number implementation does with values that the typed
// function of a math instance converts or refuses before they get there. The
// stand-in for typed below hands out that implementation as it is.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { createErf } from '../../src/function/special/erf.js'

const typed = Object.assign((name, signatures) => signatures.number, { referToSelf: () => undefined })
const erf = x => createErf({ typed })(x)

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// values that Math.abs turns into a number above 0.46875: both changed lines
// get that number, not the value itself
const numeric = [
  [() => erf(2.5), `0.999593047982555`],
  [() => erf(-4.1), `-0.9999999932999724`],
  [() => erf(`2.5`), `0.999593047982555`],
  [() => erf(`-4.1`), `-0.9999999932999724`],
  [() => erf(`0x5`), `0.9999999999984626`],
  [() => erf(true), `0.8427007929497148`],
  [() => erf([2.5]), `0.999593047982555`],
  [() => erf([`4.1`]), `0.9999999932999724`],
  [() => erf(Object(2.5)), `0.999593047982555`],
  [() => erf(new Date(5)), `0.9999999999984626`],
  [() => erf({ valueOf: () => `4.1` }), `0.9999999932999724`]
]

// values that become NaN: they reach the second changed line. The sign is taken
// from the value itself
const notNumeric = [
  [() => erf(NaN), `NaN`],
  [() => erf(undefined), `NaN`],
  [() => erf({}), `NaN`],
  [() => erf([1, 5]), `NaN`],
  [() => erf(`2px`), `NaN`]
]

// values that become 0 or cannot become a number do not reach the lines
const stopped = [
  [() => erf(null), `0`],
  [() => erf(``), `0`],
  [() => erf([]), `0`],
  [() => erf(2n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => erf(Symbol(`2`)), `throws TypeError: Cannot convert a Symbol value to a number`],
  [() => erf(Object.create(null)), `throws TypeError: Cannot convert object to primitive value`]
]

for (const [call, expected] of [...numeric, ...notNumeric, ...stopped]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
