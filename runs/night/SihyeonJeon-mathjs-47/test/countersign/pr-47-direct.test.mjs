// Records what createZeta does today with dependencies the public entry never
// gives it: recording constructors, and no Complex or BigNumber at all (both are
// optional dependencies, and the number-only build has neither).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'
import { createZeta } from '../../src/function/special/zeta.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

const { bignumber, complex } = math

// zeta with the dependencies of the default instance, some of them replaced
function zetaWith (replaced) {
  return createZeta({ ...math, config: math.config(), ...replaced })
}

// stands in for Complex or BigNumber and keeps the arguments it was called with
class Recorder {
  constructor (...args) {
    this.args = args
  }
}

// what the special cases hand to the constructor
const constructorArguments = [
  [() => zetaWith({ BigNumber: Recorder })(bignumber(1)), `Recorder { args: [ NaN ] }`],
  [() => zetaWith({ BigNumber: Recorder })(bignumber(-Infinity)), `Recorder { args: [ NaN ] }`],
  [() => zetaWith({ BigNumber: Recorder })(bignumber(Infinity)), `Recorder { args: [ 1 ] }`],
  [() => zetaWith({ Complex: Recorder })(complex(1, 2)), `Recorder { args: [ NaN, NaN ] }`],
  [() => zetaWith({ Complex: Recorder })(complex(0, Infinity)), `Recorder { args: [ NaN, NaN ] }`],
  [() => zetaWith({ Complex: Recorder })(complex(-Infinity, 0)), `Recorder { args: [ NaN, NaN ] }`],
  [() => zetaWith({ Complex: Recorder })(complex(Infinity, 0)), `Recorder { args: [ 1 ] }`]
]

// without the optional dependencies: numbers work, the other types throw
const withoutOptional = [
  [() => zetaWith({ BigNumber: undefined, Complex: undefined })(1), `NaN`],
  [() => zetaWith({ BigNumber: undefined, Complex: undefined })(-Infinity), `NaN`],
  [() => zetaWith({ BigNumber: undefined })(bignumber(1)), `throws TypeError: BigNumber is not a constructor`],
  [() => zetaWith({ BigNumber: undefined })(bignumber(-Infinity)), `throws TypeError: BigNumber is not a constructor`],
  [() => zetaWith({ Complex: undefined })(complex(1, 2)), `throws TypeError: Complex is not a constructor`],
  [() => zetaWith({ Complex: undefined })(complex(0, Infinity)), `throws TypeError: Complex is not a constructor`]
]

for (const [call, expected] of [...constructorArguments, ...withoutOptional]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
