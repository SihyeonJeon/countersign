// Records what the public entry does not show: when createSqrt reads the config and uses
// the Complex class it was given, and what it passes to that class.
import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { createSqrt } from '../../src/function/arithmetic/sqrt.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// a Complex class whose square root tells what the constructor was given
class Complex {
  constructor (re, im) {
    this.parts = [re, im]
  }

  sqrt () {
    return { rootOf: this.parts }
  }
}

const unreadable = {
  get predictable () { throw new Error('config was read') }
}

// typed hands back the plain signatures
const sqrt = config => createSqrt({ config, Complex, typed: (name, signatures) => signatures })

// what the Complex class receives
const complexArguments = [
  [() => sqrt({}).number(NaN), `NaN`],
  [() => sqrt({}).number(-4), `{ rootOf: [ -4, 0 ] }`],
  [() => sqrt({}).number(`-4`), `{ rootOf: [ '-4', 0 ] }`],
  [() => sqrt({}).number(`abc`), `NaN`],
  [() => sqrt({}).number(undefined), `NaN`],
  [() => sqrt({}).BigNumber({ isNegative: () => true, toNumber: () => -4 }), `{ rootOf: [ -4, 0 ] }`]
]

// a config that throws when read: only a negative value gets that far
const configReads = [
  [() => sqrt(unreadable).number(NaN), `NaN`],
  [() => sqrt(unreadable).number(`abc`), `NaN`],
  [() => sqrt(unreadable).number({}), `NaN`],
  [() => sqrt(unreadable).number(4), `2`],
  [() => sqrt(unreadable).number(-4), `throws Error: config was read`]
]

for (const [call, expected] of [...complexArguments, ...configReads]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
