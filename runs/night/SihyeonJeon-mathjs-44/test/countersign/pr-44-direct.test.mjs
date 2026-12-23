// Records what the factories of the physical constants do where the public entry
// does not show it: the constant that is not public, what exactly is given to
// Unit, and dependencies that a math instance never passes.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'
import {
  createFermiCoupling,
  createJosephson,
  createSpeedOfLight
} from '../../src/type/unit/physicalConstants.js'

const { BigNumber, Unit } = math
const config = { number: 'number' }

function outcome (call) {
  try {
    return inspect(call(), { breakLength: Infinity })
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// shows the arguments it was called with
function Recorder (...args) {
  this.args = args
}

function Frozen () {
  return Object.freeze({})
}

function Refusing (value) {
  throw new RangeError(`refused ${typeof value} ${value}`)
}

// josephson: its number is followed by the text ' Hz V', which is ignored for a
// number and refused by BigNumber
const textAfterNumber = [
  [() => createJosephson({ config, BigNumber, Unit }).toJSON(), `{ mathjs: 'Unit', value: 483597848416983.6, unit: 'Hz / V', fixPrefix: true, skipSimp: true }`],
  [() => createJosephson({ config, BigNumber, Unit: Recorder }), `Recorder { args: [ 483597848416983.6, 'Hz V^-1' ], fixPrefix: true }`],
  [() => createJosephson({ config: { number: `bigint` }, BigNumber, Unit }).toString(), `'4.835978484169836e+14 Hz / V'`],
  [() => createJosephson({ config: { number: `BigNumber` }, BigNumber, Unit }), `throws Error: [DecimalError] Invalid argument: 4.835978484169836e14 Hz V`]
]

// what is given to Unit, before Unit converts it
const givenToUnit = [
  [() => createSpeedOfLight({ config, BigNumber, Unit: Recorder }), `Recorder { args: [ 299792458, 'm s^-1' ], fixPrefix: true }`],
  [() => createFermiCoupling({ config, BigNumber, Unit: Recorder }), `Recorder { args: [ 0.000011663787, 'GeV^-2' ], fixPrefix: true }`],
  [() => createSpeedOfLight({ config: { number: `BigNumber` }, BigNumber: Recorder, Unit: Recorder }).args[0], `Recorder { args: [ '299792458' ] }`]
]

// a config without the option, or that is not a plain object
const oddConfigs = [
  [() => createSpeedOfLight({ config: {}, BigNumber, Unit: Recorder }), `Recorder { args: [ 299792458, 'm s^-1' ], fixPrefix: true }`],
  [() => createSpeedOfLight({ config: `BigNumber`, BigNumber, Unit: Recorder }), `Recorder { args: [ 299792458, 'm s^-1' ], fixPrefix: true }`],
  [() => createSpeedOfLight({ config: { number: [`BigNumber`] }, BigNumber, Unit: Recorder }), `Recorder { args: [ 299792458, 'm s^-1' ], fixPrefix: true }`],
  [() => createSpeedOfLight({ config: null, BigNumber, Unit: Recorder }), `throws TypeError: Cannot read properties of null (reading 'number')`]
]

// BigNumber has to be there, but is only used when the config asks for it
const oddBigNumbers = [
  [() => createSpeedOfLight({ config, BigNumber: null, Unit: Recorder }), `Recorder { args: [ 299792458, 'm s^-1' ], fixPrefix: true }`],
  [() => createSpeedOfLight({ config: { number: `BigNumber` }, BigNumber: null, Unit: Recorder }), `throws TypeError: BigNumber is not a constructor`],
  [() => createSpeedOfLight({ config, Unit: Recorder }), `throws Error: Cannot create function "speedOfLight", some dependencies are missing: "BigNumber".`]
]

// a Unit that cannot take the number, or whose result cannot be changed
const oddUnits = [
  [() => createSpeedOfLight({ config, BigNumber, Unit: null }), `throws TypeError: Unit is not a constructor`],
  [() => createSpeedOfLight({ config, BigNumber, Unit: Refusing }), `throws RangeError: refused number 299792458`],
  [() => createSpeedOfLight({ config, BigNumber, Unit: Frozen }), `throws TypeError: Cannot add property fixPrefix, object is not extensible`]
]

// missing dependencies are reported before anything is parsed
const missing = [
  [() => createSpeedOfLight({ config, BigNumber }), `throws Error: Cannot create function "speedOfLight", some dependencies are missing: "Unit".`],
  [() => createSpeedOfLight({}), `throws Error: Cannot create function "speedOfLight", some dependencies are missing: "config", "Unit", "BigNumber".`],
  [() => createSpeedOfLight(), `throws TypeError: Cannot read properties of undefined (reading 'config')`]
]

for (const [call, expected] of [
  ...textAfterNumber, ...givenToUnit, ...oddConfigs, ...oddBigNumbers, ...oddUnits, ...missing
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
