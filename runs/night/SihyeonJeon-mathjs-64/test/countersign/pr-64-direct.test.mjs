// Characterization of the number signature of createFraction (src/type/fraction/function/fraction.js),
// called directly with what the type check in front of math.fraction() keeps away from it, and with
// a stand-in for the Fraction class. Expected texts were recorded by running the code.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { createTyped } from '../../src/core/function/typed.js'
import { createFractionClass } from '../../src/type/fraction/Fraction.js'
import { createFraction } from '../../src/type/fraction/function/fraction.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// the number signature itself, without the type check
function fromNumber (x) {
  const Fraction = createFractionClass()
  return createFraction({ typed: createTyped({ Fraction }), Fraction }).signatures.number(x)
}

// the arguments with which the Fraction class is constructed for x, followed by the error if any
function constructedWith (x) {
  const seen = []
  class Fraction {
    constructor (...args) {
      seen.push(args)
    }
  }
  try {
    createFraction({ typed: createTyped({ Fraction }), Fraction })(x)
  } catch (err) {
    seen.push(err.message)
  }
  return seen
}

// numbers, for comparison with the rows below
const numbers = [
  [() => fromNumber(0.5), `Fraction { s: 1n, n: 1n, d: 2n }`],
  [() => fromNumber(NaN), `throws Error: NaN cannot be represented as a fraction`]
]

// other types: refused, also where they would convert to a finite number
const otherTypes = [
  [() => fromNumber(), `throws Error: undefined cannot be represented as a fraction`],
  [() => fromNumber(null), `throws Error: null cannot be represented as a fraction`],
  [() => fromNumber(true), `throws Error: true cannot be represented as a fraction`],
  [() => fromNumber(`0.5`), `throws Error: 0.5 cannot be represented as a fraction`],
  [() => fromNumber(``), `throws Error:  cannot be represented as a fraction`],
  [() => fromNumber(`abc`), `throws Error: abc cannot be represented as a fraction`],
  [() => fromNumber(5n), `throws Error: 5 cannot be represented as a fraction`],
  [() => fromNumber([5]), `throws Error: 5 cannot be represented as a fraction`],
  [() => fromNumber({}), `throws Error: [object Object] cannot be represented as a fraction`],
  [() => fromNumber(Object(0.5)), `throws Error: 0.5 cannot be represented as a fraction`],
  [() => fromNumber(Object(NaN)), `throws Error: NaN cannot be represented as a fraction`],
  [() => fromNumber({ valueOf: () => 5 }), `throws Error: 5 cannot be represented as a fraction`],
  [() => fromNumber({ valueOf: () => { throw new RangeError('from valueOf') } }), `throws RangeError: from valueOf`]
]

// values that cannot be converted to a number or to the text of the message
const notConvertible = [
  [() => fromNumber(Symbol('five')), `throws TypeError: Cannot convert a Symbol value to a string`],
  [() => fromNumber(Object.create(null)), `throws TypeError: Cannot convert object to primitive value`]
]

// what reaches the Fraction class: the number unchanged, or nothing when it is refused
const constructed = [
  [() => constructedWith(-0), `[ [ -0 ] ]`],
  [() => constructedWith(0.1), `[ [ 0.1 ] ]`],
  [() => constructedWith(Number.MAX_VALUE), `[ [ 1.7976931348623157e+308 ] ]`],
  [() => constructedWith(NaN), `[ 'NaN cannot be represented as a fraction' ]`],
  [() => constructedWith(-Infinity), `[ '-Infinity cannot be represented as a fraction' ]`]
]

for (const [call, expected] of [...numbers, ...otherTypes, ...notConvertible, ...constructed]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
