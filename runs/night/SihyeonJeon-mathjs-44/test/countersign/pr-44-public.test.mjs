// Records the values of the physical constants that have a unit, as seen through
// the public entry. An instance makes a constant when it is first read, from a
// string in the source, so the inputs are which constant, and which `number`
// option the instance has at that moment.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const bigints = math.create({ number: 'bigint' })
const fractions = math.create({ number: 'Fraction' })
const bigNumbers = math.create({ number: 'BigNumber' })

function outcome (call) {
  try {
    return inspect(call(), { breakLength: Infinity })
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// a new instance whose option is changed before gravity is read for the first time
function gravityReadAfter (before, after) {
  const instance = math.create({ number: before })
  instance.config({ number: after })
  return instance.gravity
}

// a new instance whose option is changed after gravity was read
function gravityReadBefore (before, after) {
  const instance = math.create({ number: before })
  assert.ok(instance.gravity)
  instance.config({ number: after })
  return instance.gravity
}

// one constant for each way the number is written in the source
const notations = [
  // digits only
  [() => math.speedOfLight.toJSON(), `{ mathjs: 'Unit', value: 299792458, unit: 'm / s', fixPrefix: true, skipSimp: true }`],
  // decimals, the second one with a zero at the end
  [() => math.gravity.toJSON(), `{ mathjs: 'Unit', value: 9.80665, unit: 'm / s^2', fixPrefix: true, skipSimp: true }`],
  [() => math.rydberg.toJSON(), `{ mathjs: 'Unit', value: 10973731.56816, unit: 'm^-1', fixPrefix: true, skipSimp: true }`],
  // 17 significant digits, above and below one
  [() => math.klitzing.toJSON(), `{ mathjs: 'Unit', value: 25812.807459304513, unit: 'ohm', fixPrefix: true, skipSimp: true }`],
  [() => math.molarVolume.toJSON(), `{ mathjs: 'Unit', value: 0.022413969545014137, unit: 'm^3 / mol', fixPrefix: true, skipSimp: true }`],
  // negative exponent: zero at the end of the digits, 17 digits, the smallest value
  [() => math.gravitationConstant.toJSON(), `{ mathjs: 'Unit', value: 6.6743e-11, unit: 'm^3 / (kg s^2)', fixPrefix: true, skipSimp: true }`],
  [() => math.reducedPlanckConstant.toJSON(), `{ mathjs: 'Unit', value: 1.0545718176461565e-34, unit: 'J s', fixPrefix: true, skipSimp: true }`],
  [() => math.planckTime.toJSON(), `{ mathjs: 'Unit', value: 5.391245e-44, unit: 's', fixPrefix: true, skipSimp: true }`],
  // negative exponent after a number below one, and after one above ten
  [() => math.molarMass.toJSON(), `{ mathjs: 'Unit', value: 0.00099999999965, unit: 'kg / mol', fixPrefix: true, skipSimp: true }`],
  [() => math.molarMassC12.toJSON(), `{ mathjs: 'Unit', value: 0.0119999999958, unit: 'kg / mol', fixPrefix: true, skipSimp: true }`],
  // positive exponent, without and with a plus sign
  [() => math.coulomb.toJSON(), `{ mathjs: 'Unit', value: 8987551792.261171, unit: '(N m^2) / C^2', fixPrefix: true, skipSimp: true }`],
  [() => math.avogadro.toJSON(), `{ mathjs: 'Unit', value: 6.02214076e+23, unit: 'mol^-1', fixPrefix: true, skipSimp: true }`],
  [() => math.planckTemperature.toJSON(), `{ mathjs: 'Unit', value: 1.416785e+32, unit: 'K', fixPrefix: true, skipSimp: true }`],
  // a unit that is not in base units, so that the value is converted
  [() => math.fermiCoupling.toJSON(), `{ mathjs: 'Unit', value: 0.000011663787, unit: 'GeV^-2', fixPrefix: true, skipSimp: true }`],
  [() => math.fermiCoupling.value, `454379566261215.94`]
]

// the only constant with text after its number is not in the public entry
const notPublic = [
  [() => math.josephson, `undefined`],
  [() => math.evaluate(`josephson`), `throws Error: Undefined symbol josephson`]
]

// the number option: only BigNumber gives a BigNumber, all others a number
const numberOptions = [
  [() => math.typeOf(math.gravity.value), `'number'`],
  [() => math.typeOf(bigints.speedOfLight.value), `'number'`],
  [() => math.typeOf(bigints.gravity.value), `'number'`],
  [() => math.typeOf(fractions.gravity.value), `'number'`],
  [() => math.typeOf(bigNumbers.gravity.value), `'BigNumber'`],
  [() => bigints.speedOfLight.value, `299792458`],
  [() => fractions.gravity.value, `9.80665`],
  [() => bigNumbers.gravity.value, `9.80665`]
]

// other options next to it: precision only matters for a BigNumber
const otherOptions = [
  [() => math.create({ number: `number`, precision: 4 }).speedOfLight.value, `299792458`],
  [() => math.create({ number: `BigNumber`, precision: 4 }).speedOfLight.value, `299800000`],
  [() => math.typeOf(math.create({ number: `bigint`, numberFallback: `BigNumber` }).gravity.value), `'number'`]
]

// create() does not check the option, so other values get here as well
const uncheckedOptions = [
  [() => math.typeOf(math.create({ number: `bignumber` }).gravity.value), `'number'`],
  [() => math.typeOf(math.create({ number: undefined }).gravity.value), `'number'`],
  [() => math.typeOf(math.create({ number: null }).gravity.value), `'number'`]
]

// the option is read once, when the constant is first used
const changedOptions = [
  [() => math.typeOf(gravityReadAfter(`BigNumber`, `number`).value), `'number'`],
  [() => math.typeOf(gravityReadAfter(`number`, `BigNumber`).value), `'BigNumber'`],
  [() => math.typeOf(gravityReadBefore(`BigNumber`, `number`).value), `'BigNumber'`],
  [() => math.typeOf(gravityReadBefore(`number`, `BigNumber`).value), `'number'`],
  [() => math.gravity === math.gravity, `true`]
]

// use in expressions and as a unit
const uses = [
  [() => math.speedOfLight.toString(), `'2.99792458e+8 m / s'`],
  [() => math.speedOfLight.toNumber(`km/s`), `299792.458`],
  [() => math.evaluate(`speedOfLight to km/s`).toString(), `'2.99792458e+5 km / s'`],
  [() => math.evaluate(`electronMass * speedOfLight^2 to J`).toString(), `'8.187105776823886e-14 J'`],
  [() => math.evaluate(`number(gravity, m/s^2)`), `9.80665`],
  [() => math.chain(math.gravity).multiply(2).done().toString(), `'19.6133 m / s^2'`]
]

// expressions that combine the number with a bigint or a Fraction
const mixedTypes = [
  [() => bigints.evaluate(`2 * speedOfLight`).value, `599584916`],
  [() => bigints.evaluate(`2 * gravity`).value, `19.6133`],
  [() => fractions.evaluate(`2 * gravity`).value, `Fraction { s: 1n, n: 196133n, d: 10000n }`],
  [() => fractions.evaluate(`speedOfLight + 1 m/s`).value, `Fraction { s: 1n, n: 299792459n, d: 1n }`],
  [() => fractions.evaluate(`gravity to cm/s^2`).toString(), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`]
]

for (const [call, expected] of [
  ...notations, ...notPublic, ...numberOptions, ...otherOptions,
  ...uncheckedOptions, ...changedOptions, ...uses, ...mixedTypes
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
