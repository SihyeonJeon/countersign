// Records what approxEqual and approxDeepEqual in tools/approx.js do around the NaN check.
// There is no public counterpart: src/ does not use tools/approx.js, only the tests do.
/* eslint-disable no-new-wrappers -- approxEqual accepts Number objects explicitly */
import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { approxEqual, approxDeepEqual } from '../../tools/approx.js'
import math from '../../src/defaultInstance.js'

// The value as text (undefined means "approximately equal"), or the error
function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// a is the primitive NaN, b is each kind of number
const primitiveNaN = [
  [() => approxEqual(NaN, NaN), `undefined`],
  [() => approxEqual(NaN, 3), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '3'\n`],
  [() => approxEqual(NaN, 0), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '0'\n`],
  [() => approxEqual(NaN, Infinity), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== 'Infinity'\n`],
  [() => approxEqual(NaN, new Number(NaN)), `undefined`],
  [() => approxEqual(NaN, new Number(3)), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '3'\n`]
]

// a is a Number object holding NaN, b is each kind of number
const boxedNaN = [
  [() => approxEqual(new Number(NaN), NaN), `undefined`],
  [() => approxEqual(new Number(NaN), new Number(NaN)), `undefined`],
  [() => approxEqual(new Number(NaN), 3), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '3'\n`],
  [() => approxEqual(new Number(NaN), 0), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '0'\n`],
  [() => approxEqual(new Number(NaN), -0), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '0'\n`],
  [() => approxEqual(new Number(NaN), Infinity), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== 'Infinity'\n`],
  [() => approxEqual(new Number(NaN), new Number(3)), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '3'\n`],
  [() => approxEqual(new Number(NaN), new Number(0)), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '0'\n`],
  [() => { const a = new Number(NaN); return approxEqual(a, a) }, `undefined`]
]

// Number objects whose conversion to a number is not that of a plain Number object
const unusualNumberObjects = [
  [() => approxEqual(new (class Reading extends Number {})(NaN), NaN), `undefined`],
  [() => approxEqual(Object.assign(new Number(5), { valueOf: () => NaN }), 5), `undefined`],
  [() => approxEqual(Object.assign(new Number(NaN), { valueOf: () => 5 }), 5), `undefined`],
  [() => approxEqual(Object.assign(new Number(5), { valueOf: () => 5n }), 5), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => approxEqual(Object.create(Number.prototype), 5), `throws TypeError: Number.prototype.valueOf requires that 'this' be a Number`]
]

// a is not NaN, so the check is passed over
const notNaN = [
  [() => approxEqual(2, 2.0001), `undefined`],
  [() => approxEqual(2, 2.1), `throws AssertionError: 2 ~= 2.1 (epsilon: 0.0001)`],
  [() => approxEqual(2, NaN), `throws AssertionError: 2 ~= NaN (epsilon: 0.0001)`],
  [() => approxEqual(2, new Number(NaN)), `throws AssertionError: 2 ~= NaN (epsilon: 0.0001)`],
  [() => approxEqual(0, 0.00001), `undefined`],
  [() => approxEqual(0, 1), `throws AssertionError: 0 ~= 1`],
  [() => approxEqual(0, NaN), `throws AssertionError: 0 ~= NaN`],
  [() => approxEqual(0.00001, 0), `undefined`],
  [() => approxEqual(1, 0), `throws AssertionError: 1 ~= 0`],
  [() => approxEqual(Infinity, 3), `undefined`],
  [() => approxEqual(Infinity, -Infinity), `undefined`],
  [() => approxEqual(Infinity, NaN), `throws AssertionError: Infinity ~= NaN (epsilon: 0.0001)`],
  [() => approxEqual(new Number(2), 2), `undefined`],
  [() => approxEqual(new Number(2), 3), `throws AssertionError: 2 ~= 3 (epsilon: 0.0001)`],
  [() => approxEqual(new Number(0), 0), `undefined`],
  [() => approxEqual(new Number(0), 0.00001), `throws AssertionError: 0 ~= 0.00001 (epsilon: 0.0001)`],
  [() => approxEqual(new Number(Infinity), Infinity), `throws AssertionError: Infinity ~= Infinity (epsilon: 0.0001)`]
]

// an explicit epsilon, which plays no part once a is found to be NaN
const epsilons = [
  [() => approxEqual(NaN, NaN, 0), `undefined`],
  [() => approxEqual(NaN, 3, Infinity), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '3'\n`],
  [() => approxEqual(new Number(NaN), NaN, 0.5), `undefined`],
  [() => approxEqual(new Number(NaN), 3, 0.5), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '3'\n`],
  [() => approxEqual(new Number(NaN), 0, Infinity), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '0'\n`],
  [() => approxEqual(2, 2.1, 0.1), `undefined`]
]

// one side is not a number, so the values are compared strictly instead
const otherTypes = [
  [() => approxEqual(NaN, `NaN`), `throws AssertionError: Expected values to be strictly equal:\n\nNaN !== 'NaN'\n`],
  [() => approxEqual(`NaN`, NaN), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== NaN\n`],
  [() => approxEqual(NaN, undefined), `throws AssertionError: Expected values to be strictly equal:\n\nNaN !== undefined\n`],
  [() => approxEqual(undefined, NaN), `throws AssertionError: Expected values to be strictly equal:\n\nundefined !== NaN\n`],
  [() => approxEqual(new Number(NaN), null), `throws AssertionError: Expected values to be strictly equal:\n+ actual - expected\n\n+ [Number: NaN]\n- null\n`]
]

// a BigNumber or Complex next to a number: its parts come back to the check as numbers
const mathTypes = [
  [() => approxEqual(math.bignumber(NaN), NaN), `undefined`],
  [() => approxEqual(math.bignumber(NaN), 3), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '3'\n`],
  [() => approxEqual(math.bignumber(NaN), new Number(NaN)), `undefined`],
  [() => approxEqual(NaN, math.bignumber(NaN)), `undefined`],
  [() => approxEqual(new Number(NaN), math.bignumber(NaN)), `undefined`],
  [() => approxEqual(new Number(NaN), math.bignumber(3)), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '3'\n`],
  [() => approxEqual(math.complex(NaN, NaN), math.complex(NaN, NaN)), `undefined`],
  [() => approxEqual(math.complex(1, NaN), math.complex(1, 2)), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '2'\n`],
  [() => approxEqual(math.complex(NaN, 0), NaN), `undefined`],
  [() => approxEqual(NaN, math.complex(NaN, 0)), `undefined`],
  [() => approxEqual(new Number(NaN), math.complex(NaN, 0)), `undefined`],
  [() => approxEqual(new Number(NaN), math.complex(3, 0)), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '3'\n`]
]

// through approxDeepEqual, where two Number objects are compared as objects without
// properties of their own and so never get to the check
const deep = [
  [() => approxDeepEqual(NaN, NaN), `undefined`],
  [() => approxDeepEqual([1, NaN], [1, NaN]), `undefined`],
  [() => approxDeepEqual([1, NaN], [1, 2]), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '2'\n`],
  [() => approxDeepEqual({ a: NaN }, { a: NaN }), `undefined`],
  [() => approxDeepEqual({ a: NaN }, { a: 2 }), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '2'\n`],
  [() => approxDeepEqual(math.matrix([NaN]), math.matrix([NaN])), `undefined`],
  [() => approxDeepEqual(new Number(NaN), NaN), `undefined`],
  [() => approxDeepEqual([new Number(NaN)], [NaN]), `undefined`],
  [() => approxDeepEqual([new Number(NaN)], [3]), `throws AssertionError: Expected values to be strictly equal:\n\n'NaN' !== '3'\n`],
  [() => approxDeepEqual({ a: new Number(NaN) }, { a: NaN }), `undefined`],
  [() => approxDeepEqual({ a: NaN }, { a: new Number(NaN) }), `undefined`],
  [() => approxDeepEqual(new Number(NaN), new Number(3)), `undefined`]
]

const rows = [
  ...primitiveNaN, ...boxedNaN, ...unusualNumberObjects, ...notNaN,
  ...epsilons, ...otherTypes, ...mathTypes, ...deep
]

for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
