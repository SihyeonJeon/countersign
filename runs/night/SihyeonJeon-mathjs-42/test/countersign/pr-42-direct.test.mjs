// Records what the public entry does not show: the arguments lgamma gives to the
// Complex class it was created with, and what it does with arguments that
// typed-function would refuse.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { createLgamma } from '../../src/function/probability/lgamma.js'

// stands in for Complex and keeps the arguments it was constructed with
class Recorded {
  constructor (...args) {
    this.args = args
  }
}

class Refusing {
  constructor () {
    throw new RangeError('refused')
  }
}

// the Complex signature itself, without the type check of typed-function
function lgammaComplex (n, Complex = Recorded) {
  const typed = (name, signatures) => signatures
  return createLgamma({ Complex, typed }).Complex(n)
}

function outcome (call) {
  try {
    return inspect(call(), { breakLength: Infinity })
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

// isNaN() of the argument decides, not its parts; any truthy answer counts
const isNaNAnswers = [
  [() => lgammaComplex({ re: NaN, im: 1, isNaN: () => true }), `Recorded { args: [ NaN, NaN ] }`],
  [() => lgammaComplex({ re: 2, im: 0, isNaN: () => true }), `Recorded { args: [ NaN, NaN ] }`],
  [() => lgammaComplex({ re: 2, im: 0, isNaN: () => `yes` }), `Recorded { args: [ NaN, NaN ] }`],
  [() => lgammaComplex({ re: 2, im: 0, isNaN: () => 0 }), `Recorded { args: [ -4.440892098500626e-16, 0 ] }`],
  [() => lgammaComplex({ re: NaN, im: 0, isNaN: () => false }), `Recorded { args: [ NaN, 0 ] }`]
]

// arguments without a usable isNaN()
const notComplex = [
  [() => lgammaComplex({ re: NaN, im: 1 }), `throws TypeError: n.isNaN is not a function`],
  [() => lgammaComplex(NaN), `throws TypeError: n.isNaN is not a function`],
  [() => lgammaComplex(undefined), `throws TypeError: Cannot read properties of undefined (reading 'isNaN')`]
]

// a Complex dependency that cannot be constructed
const brokenComplex = [
  [() => lgammaComplex({ isNaN: () => true }, null), `throws TypeError: Complex is not a constructor`],
  [() => lgammaComplex({ isNaN: () => true }, Refusing), `throws RangeError: refused`]
]

for (const [call, expected] of [...isNaNAnswers, ...notComplex, ...brokenComplex]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
