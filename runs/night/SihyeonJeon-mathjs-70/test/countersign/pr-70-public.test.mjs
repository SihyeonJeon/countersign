// Records what the physical constants of src/type/unit/physicalConstants.js are
// when they are read through the public entry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

function outcome (call) {
  try {
    return inspect(call(), { breakLength: Infinity })
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// the numeric type, the stored value (in SI units), the text, and fixPrefix
const parts = unit => [unit.valueType(), unit.value, unit.toString(), unit.fixPrefix]

const withNumber = number => math.create({ number })

// change config.number before the constant is read for the first time
function switched (from, to) {
  const instance = math.create({ number: from })
  instance.config({ number: to })
  return instance.speedOfLight
}

// change config.number after the constant has been read
function readThenSwitched (from, to) {
  const instance = math.create({ number: from })
  assert.ok(instance.speedOfLight)
  instance.config({ number: to })
  return instance.speedOfLight
}

// the notations in which the constants are written in the source
const notations = [
  // integer
  [() => parts(math.speedOfLight), `[ 'number', 299792458, '2.99792458e+8 m / s', true ]`],
  // decimals: short, full precision, leading zero, trailing zero
  [() => parts(math.gravity), `[ 'number', 9.80665, '9.80665 m / s^2', true ]`],
  [() => parts(math.gasConstant), `[ 'number', 8.31446261815324, '8.31446261815324 J / (K mol)', true ]`],
  [() => parts(math.molarVolume), `[ 'number', 0.022413969545014137, '0.022413969545014137 m^3 / mol', true ]`],
  [() => parts(math.rydberg), `[ 'number', 10973731.56816, '1.097373156816e+7 m^-1', true ]`],
  // negative exponent: small, trailing zero, 17 digits, two digits before the point, smallest value
  [() => parts(math.magneticConstant), `[ 'number', 0.00000125663706212, '1.25663706212e-6 N / A^2', true ]`],
  [() => parts(math.atomicMass), `[ 'number', 1.6605390666e-27, '1.6605390666e-27 kg', true ]`],
  [() => parts(math.reducedPlanckConstant), `[ 'number', 1.0545718176461565e-34, '1.0545718176461565e-34 J s', true ]`],
  [() => parts(math.molarMassC12), `[ 'number', 0.0119999999958, '0.0119999999958 kg / mol', true ]`],
  [() => parts(math.planckTime), `[ 'number', 5.391245e-44, '5.391245e-44 s', true ]`],
  // positive exponent: without a sign, beyond the safe integers, with a plus sign
  [() => parts(math.coulomb), `[ 'number', 8987551792.261171, '8.987551792261171e+9 (N m^2) / C^2', true ]`],
  [() => parts(math.avogadro), `[ 'number', 6.02214076e+23, '6.02214076e+23 mol^-1', true ]`],
  [() => parts(math.planckTemperature), `[ 'number', 1.416785e+32, '1.416785e+32 K', true ]`],
  // a unit that rescales the parsed value
  [() => parts(math.fermiCoupling), `[ 'number', 454379566261215.94, '1.1663787e-5 GeV^-2', true ]`],
  // not part of the public entry
  [() => math.josephson, `undefined`]
]

// config.number: only 'BigNumber' avoids parsing into a number
const configs = [
  [() => parts(withNumber(`number`).speedOfLight), `[ 'number', 299792458, '2.99792458e+8 m / s', true ]`],
  [() => parts(withNumber(`BigNumber`).speedOfLight), `[ 'BigNumber', 299792458, '2.99792458e+8 m / s', true ]`],
  [() => parts(withNumber(`BigNumber`).fermiCoupling), `[ 'BigNumber', 454379566261215.8336760927850495901239769602974324884752042070579, '1.1663787e-5 GeV^-2', true ]`],
  [() => parts(math.create({ number: `BigNumber`, precision: 4 }).gravity), `[ 'BigNumber', 9.807, '9.807 m / s^2', true ]`],
  [() => parts(withNumber(`bigint`).speedOfLight), `[ 'number', 299792458, '2.99792458e+8 m / s', true ]`],
  [() => parts(withNumber(`bigint`).gravity), `[ 'number', 9.80665, '9.80665 m / s^2', true ]`],
  [() => parts(math.create({ number: `bigint`, numberFallback: `BigNumber` }).gravity), `[ 'number', 9.80665, '9.80665 m / s^2', true ]`],
  [() => parts(withNumber(`Fraction`).speedOfLight), `[ 'number', 299792458, '2.99792458e+8 m / s', true ]`],
  [() => parts(withNumber(`Fraction`).planckTime), `[ 'number', 5.391245e-44, '5.391245e-44 s', true ]`],
  // values that are not an option
  [() => parts(withNumber(`bignumber`).speedOfLight), `[ 'number', 299792458, '2.99792458e+8 m / s', true ]`],
  [() => parts(withNumber(undefined).speedOfLight), `[ 'number', 299792458, '2.99792458e+8 m / s', true ]`],
  [() => parts(withNumber(null).speedOfLight), `[ 'number', 299792458, '2.99792458e+8 m / s', true ]`]
]

// config.number changed later: the first read decides which type is kept
const changes = [
  [() => parts(switched(`number`, `BigNumber`)), `[ 'BigNumber', 299792458, '2.99792458e+8 m / s', true ]`],
  [() => parts(switched(`BigNumber`, `number`)), `[ 'number', 299792458, '2.99792458e+8 m / s', true ]`],
  [() => parts(switched(`BigNumber`, `Fraction`)), `[ 'number', 299792458, '2.99792458e+8 m / s', true ]`],
  [() => parts(readThenSwitched(`number`, `BigNumber`)), `[ 'number', 299792458, '2.99792458e+8 m / s', true ]`],
  [() => parts(readThenSwitched(`BigNumber`, `number`)), `[ 'BigNumber', 299792458, '2.99792458e+8 m / s', true ]`]
]

// constants inside expressions, also combined with other numeric types
const expressions = [
  [() => parts(math.evaluate(`speedOfLight`)), `[ 'number', 299792458, '2.99792458e+8 m / s', true ]`],
  [() => math.evaluate(`speedOfLight to km/hour`).toString(), `'1.0792528488e+9 km / hour'`],
  [() => math.evaluate(`2 * planckConstant * speedOfLight`).toString(), `'3.972891714297857e-34 (kg km^3) / s^2'`],
  [() => math.evaluate(`gravity * 80 kg to N`).toString(), `'784.5319999999999 N'`],
  [() => math.evaluate(`speedOfLight + 1`), `throws TypeError: Unexpected type of argument in function addScalar (expected: Unit, actual: number, index: 1)`],
  [() => math.evaluate(`avogadro`, { avogadro: 6 }), `6`],
  [() => withNumber(`BigNumber`).evaluate(`speedOfLight * 3`).toString(), `'8.99377374e+8 m / s'`],
  [() => withNumber(`Fraction`).evaluate(`speedOfLight * 1/3`).toString(), `'299792458/3 m / s'`],
  [() => withNumber(`Fraction`).evaluate(`gravity * 0.5`).toString(), `'196133/40000 m / s^2'`],
  [() => withNumber(`bigint`).evaluate(`speedOfLight * 2`).toString(), `'5.99584916e+8 m / s'`]
]

// constants handed to functions and methods that use the parsed value
const uses = [
  [() => math.speedOfLight.toNumber(`km/s`), `299792.458`],
  [() => math.speedOfLight === math.speedOfLight, `true`],
  [() => math.multiply(math.electronMass, math.square(math.speedOfLight)).to(`J`).toString(), `'8.187105776823886e-14 J'`],
  [() => math.sqrt(math.gravity).toString(), `'3.1315571206669692 m^0.5 / s'`],
  [() => math.format(math.gasConstant, 3), `'8.31 J / (K mol)'`],
  [() => JSON.stringify(math.speedOfLight), `'{"mathjs":"Unit","value":299792458,"unit":"m / s","fixPrefix":true,"skipSimp":true}'`],
  [() => JSON.stringify(withNumber(`BigNumber`).speedOfLight), `'{"mathjs":"Unit","value":{"mathjs":"BigNumber","value":"299792458"},"unit":"m / s","fixPrefix":true,"skipSimp":true}'`]
]

for (const [call, expected] of [...notations, ...configs, ...changes, ...expressions, ...uses]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
