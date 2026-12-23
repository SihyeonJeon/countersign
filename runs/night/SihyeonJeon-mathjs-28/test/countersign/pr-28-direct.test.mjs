// Records what createFraction does with a Fraction class of our own: which number the
// class is given, and that a number is refused before the class is used at all.
// A math instance always has the real class, so the public entry does not show this.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { createFraction } from '../../src/type/fraction/function/fraction.js'

function outcome (call) {
  try {
    return inspect(call(), { breakLength: Infinity })
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// in the place of typed-function: gives back the signatures as they are
const typed = (name, signatures) => signatures
typed.referToSelf = (callback) => callback

// shows whether it was called with new, and with which arguments
function Recorder (...args) {
  return { isNew: new.target === Recorder, args }
}

const fromNumber = (x, Fraction) => createFraction({ typed, Fraction }).number(x)

// finite numbers are passed on unchanged, with their sign and without rounding
const passedOn = [
  [() => fromNumber(0.1, Recorder), `{ isNew: true, args: [ 0.1 ] }`],
  [() => fromNumber(-0, Recorder), `{ isNew: true, args: [ -0 ] }`],
  [() => fromNumber(Number.MIN_VALUE, Recorder), `{ isNew: true, args: [ 5e-324 ] }`],
  [() => fromNumber(-Number.MAX_VALUE, Recorder), `{ isNew: true, args: [ -1.7976931348623157e+308 ] }`]
]

// without a usable class: only a finite number gets as far as needing it
const withoutClass = [
  [() => fromNumber(5, null), `throws TypeError: Fraction is not a constructor`],
  [() => fromNumber(NaN, null), `throws Error: NaN cannot be represented as a fraction`],
  [() => fromNumber(Infinity, null), `throws Error: Infinity cannot be represented as a fraction`],
  [() => fromNumber(`5`, null), `throws Error: 5 cannot be represented as a fraction`]
]

for (const [call, expected] of [...passedOn, ...withoutClass]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
