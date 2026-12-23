// Records how lgamma builds its result for a complex NaN from the Complex class
// it is given. The public entry always passes the same class, so it does not
// show the arguments of the constructor or which class is used.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { createLgamma } from '../../src/function/probability/lgamma.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// a stand-in for Complex that keeps the arguments it is constructed with
class Recorder {
  constructor (...args) {
    this.args = args
  }
}

class Refuser {
  constructor (re, im) {
    throw new RangeError(`refused ${re}, ${im}`)
  }
}

// lgamma for complex numbers only, without the type checks of typed-function
function lgammaWith (Complex, n) {
  return createLgamma({ Complex, typed: (name, signatures) => signatures.Complex })(n)
}

// the constructor gets two numbers, and its result or error is passed on
const construction = [
  [() => lgammaWith(Recorder, { re: NaN, im: 1, isNaN: () => true }), `Recorder { args: [ NaN, NaN ] }`],
  [() => lgammaWith(Refuser, { re: NaN, im: 1, isNaN: () => true }), `throws RangeError: refused NaN, NaN`]
]

// isNaN() of the argument decides, not its parts
const decision = [
  [() => lgammaWith(Recorder, { re: 5, im: 0, isNaN: () => true }), `Recorder { args: [ NaN, NaN ] }`],
  [() => lgammaWith(Recorder, { re: 5, im: 0, isNaN: () => 1 }), `Recorder { args: [ NaN, NaN ] }`],
  [() => lgammaWith(Recorder, { re: NaN, im: 0, isNaN: () => false }), `Recorder { args: [ NaN, 0 ] }`],
  [() => lgammaWith(Recorder, { re: NaN, im: NaN }), `throws TypeError: n.isNaN is not a function`]
]

for (const [call, expected] of [...construction, ...decision]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
