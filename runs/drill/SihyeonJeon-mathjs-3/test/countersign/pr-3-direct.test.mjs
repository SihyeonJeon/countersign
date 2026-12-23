// Records what createNaN does with dependencies that a math instance never passes:
// an instance always has a config object and something under the name BigNumber.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { createNaN } from '../../src/constants.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// shows whether it was called with new, and with which arguments
function Recorder (...args) {
  return { isNew: new.target === Recorder, args }
}

// no BigNumber: it is optional, and only missed when the config asks for it
const withoutBigNumber = [
  [() => createNaN({ config: { number: `number` } }), `NaN`],
  [() => createNaN({ config: {} }), `NaN`],
  [() => createNaN({ config: { number: `BigNumber` } }), `throws TypeError: BigNumber is not a constructor`],
  [() => createNaN({ config: { number: `BigNumber` }, BigNumber: null }), `throws TypeError: BigNumber is not a constructor`]
]

// how BigNumber is called
const recorded = [
  [() => createNaN({ config: { number: `BigNumber` }, BigNumber: Recorder }), `{ isNew: true, args: [ NaN ] }`],
  [() => createNaN({ config: { number: `number` }, BigNumber: Recorder }), `NaN`]
]

// a config that is missing or not an object
const oddConfigs = [
  [() => createNaN({}), `throws Error: Cannot create function "NaN", some dependencies are missing: "config", "?BigNumber".`],
  [() => createNaN({ BigNumber: Recorder }), `throws Error: Cannot create function "NaN", some dependencies are missing: "config", "?BigNumber".`],
  [() => createNaN({ config: null }), `throws TypeError: Cannot read properties of null (reading 'number')`],
  [() => createNaN({ config: `BigNumber`, BigNumber: Recorder }), `NaN`],
  [() => createNaN(), `throws TypeError: Cannot read properties of undefined (reading 'config')`]
]

for (const [call, expected] of [...withoutBigNumber, ...recorded, ...oddConfigs]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
