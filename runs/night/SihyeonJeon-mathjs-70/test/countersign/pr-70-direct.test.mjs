// Records what the factories of src/type/unit/physicalConstants.js do where the
// public entry cannot reach or does not show it.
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

function outcome (call) {
  try {
    return inspect(call(), { breakLength: Infinity })
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// a Unit that only keeps what it was constructed with
class Recorder {
  constructor (...args) {
    this.args = args
  }
}

// the type of the parsed value, and all arguments passed to the Unit constructor
function passed (create, config) {
  const { args } = create({ config, Unit: Recorder, BigNumber })
  return [math.typeOf(args[0]), ...args]
}

// josephson is not in the public entry; its source text has units after the number
const trailingText = [
  [() => passed(createJosephson, { number: `number` }), `[ 'number', 483597848416983.6, 'Hz V^-1' ]`],
  [() => passed(createJosephson, { number: `Fraction` }), `[ 'number', 483597848416983.6, 'Hz V^-1' ]`],
  [() => passed(createJosephson, { number: `bigint` }), `[ 'number', 483597848416983.6, 'Hz V^-1' ]`],
  [() => passed(createJosephson, { number: `BigNumber` }), `throws Error: [DecimalError] Invalid argument: 4.835978484169836e14 Hz V`],
  [() => createJosephson({ config: { number: `number` }, Unit, BigNumber }).toString(), `'4.835978484169836e+14 Hz / V'`]
]

// the parsed value before Unit rescales it
const unscaled = [
  [() => passed(createFermiCoupling, { number: `number` }), `[ 'number', 0.000011663787, 'GeV^-2' ]`],
  [() => passed(createFermiCoupling, { number: `BigNumber` }), `[ 'BigNumber', 0.000011663787, 'GeV^-2' ]`]
]

// configs that math.create does not pass on: everything without number 'BigNumber' parses
const configs = [
  [() => passed(createSpeedOfLight, {}), `[ 'number', 299792458, 'm s^-1' ]`],
  [() => passed(createSpeedOfLight, `BigNumber`), `[ 'number', 299792458, 'm s^-1' ]`],
  [() => passed(createSpeedOfLight, { number: BigNumber }), `[ 'number', 299792458, 'm s^-1' ]`],
  [() => passed(createSpeedOfLight, null), `throws TypeError: Cannot read properties of null (reading 'number')`],
  [() => passed(createSpeedOfLight, undefined), `throws Error: Cannot create function "speedOfLight", some dependencies are missing: "config".`]
]

// dependencies that are missing or unusable
const dependencies = [
  [() => createSpeedOfLight({ config: { number: `number` }, Unit }), `throws Error: Cannot create function "speedOfLight", some dependencies are missing: "BigNumber".`],
  [() => createSpeedOfLight({ config: { number: `number` }, Unit, BigNumber: null }).toString(), `'2.99792458e+8 m / s'`],
  [() => createSpeedOfLight({ config: { number: `BigNumber` }, Unit, BigNumber: null }), `throws TypeError: BigNumber is not a constructor`],
  [() => createSpeedOfLight({ config: { number: `number` }, Unit: null, BigNumber }), `throws TypeError: Unit is not a constructor`]
]

for (const [call, expected] of [...trailingText, ...unscaled, ...configs, ...dependencies]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
