// Records what math.zeta returns today around its special cases: the pole at 1,
// the infinities and NaN.
//
// Not recorded, because the call does not return within seconds: complex numbers
// with a NaN part (unless re is 1 or -Infinity, or im is Infinity), complex
// numbers with im -Infinity (unless re is 1 or -Infinity), and bignumber('-1e500').
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

const { bignumber, complex, fraction, typeOf, zeta } = math

const complexNaN = `Complex { re: NaN, im: NaN }`
const accepted = `number or Complex or BigNumber or bigint or Fraction or string or boolean`
const unexpected = `throws TypeError: Unexpected type of argument in function zeta (expected: ${accepted}, actual:`
const noMatrix = `throws TypeError: Function 'zeta' doesn't apply to matrices. To call it elementwise on a matrix 'M', try 'map(M, zeta)'.`
const noFraction = `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`

// numbers: the special cases, and ordinary values that pass them by
const numbers = [
  [() => zeta(1), `NaN`],
  [() => zeta(0), `-0.5`],
  [() => zeta(-0), `-0.5`],
  [() => zeta(Infinity), `1`],
  [() => zeta(-Infinity), `NaN`],
  [() => zeta(NaN), `1`],
  [() => zeta(2), `1.6449340668482526`],
  [() => zeta(-1), `-0.08333333333183382`],
  [() => zeta(-9.5), `-0.006672172296466777`],
  [() => zeta(Number.MAX_VALUE), `1.0000000000000187`],
  [() => zeta(-Number.MAX_VALUE), `NaN`]
]

// numbers next to 1 and 0: equal within the configured tolerance, or just not
const nearlySpecial = [
  [() => zeta(1 + 1e-13), `NaN`],
  [() => zeta(1 - 1e-13), `NaN`],
  [() => zeta(1 + 2e-12), `500025209688.3101`],
  [() => zeta(1 - 2e-12), `-500025209687.8488`],
  [() => zeta(1e-16), `-0.5`],
  [() => zeta(1e-14), `-0.49999999999981326`],
  [() => math.create({ relTol: 1e-3, absTol: 1e-6 }).zeta(1.0001), `NaN`],
  [() => math.create({ relTol: 1e-3, absTol: 1e-6 }).zeta(1.01), `100.57794333849735`]
]

// BigNumbers; typeOf shows that a NaN or 1 is a BigNumber and not a number
const bigNumbers = [
  [() => zeta(bignumber(1)), `NaN`],
  [() => typeOf(zeta(bignumber(1))), `'BigNumber'`],
  [() => zeta(bignumber(0)), `-0.5`],
  [() => zeta(bignumber(Infinity)), `1`],
  [() => typeOf(zeta(bignumber(Infinity))), `'BigNumber'`],
  [() => zeta(bignumber(-Infinity)), `NaN`],
  [() => typeOf(zeta(bignumber(-Infinity))), `'BigNumber'`],
  [() => zeta(bignumber(NaN)), `1`],
  [() => typeOf(zeta(bignumber(NaN))), `'BigNumber'`],
  [() => zeta(bignumber(`1.0000000000001`)), `NaN`],
  [() => zeta(bignumber(`1.00000000001`)), `100000000001.5675300462253540011004581193276436462220204493129152`],
  [() => zeta(bignumber(2)), `1.64493408730082322231343070122465544146326335035973219832784848`],
  [() => zeta(bignumber(`1e500`)), `1.000000014315490487336399337457757151163046212533698388057941833`]
]

// complex numbers with re 1: always NaN, whatever im is
const complexPole = [
  [() => zeta(complex(1, 0)), complexNaN],
  [() => zeta(complex(1, 2)), complexNaN],
  [() => zeta(complex(1, -2)), complexNaN],
  [() => zeta(complex(1, Infinity)), complexNaN],
  [() => zeta(complex(1, -Infinity)), complexNaN],
  [() => zeta(complex(1, NaN)), complexNaN],
  [() => zeta(complex(`1`)), complexNaN]
]

// complex numbers next to 1: compared exactly, unlike numbers
const complexNearPole = [
  [() => zeta(complex(1 + 1e-13, 0)), `Complex { re: 10005312128470.36, im: 0 }`],
  [() => zeta(complex(1 + Number.EPSILON, 0)), `Complex { re: 6243314768165360, im: 0 }`]
]

// complex numbers with an infinite part
const complexInfinite = [
  [() => zeta(complex(Infinity, 0)), `Complex { re: 1, im: 0 }`],
  [() => zeta(complex(Infinity, -0)), `Complex { re: 1, im: 0 }`],
  [() => zeta(complex(Infinity, 1)), `Complex { re: 0, im: 0 }`],
  [() => zeta(complex(Infinity, Infinity)), complexNaN],
  [() => zeta(complex(0, Infinity)), complexNaN],
  [() => zeta(complex(NaN, Infinity)), complexNaN],
  [() => zeta(complex(-Infinity, 0)), complexNaN],
  [() => zeta(complex(-Infinity, 3)), complexNaN],
  [() => zeta(complex(-Infinity, Infinity)), complexNaN],
  [() => zeta(complex(-Infinity, -Infinity)), complexNaN],
  [() => zeta(complex(-Infinity, NaN)), complexNaN]
]

// complex numbers that pass the NaN cases by
const complexOrdinary = [
  [() => zeta(complex(0, 0)), `Complex { re: -0.5, im: 0 }`],
  [() => zeta(complex(2, 0)), `Complex { re: 1.6449340668482526, im: 0 }`],
  [() => zeta(complex(0, 1)), `Complex { re: 0.0033002236852880396, im: -0.4181554491414651 }`],
  [() => zeta(complex(-20, 1)), `Complex { re: 175.09070083718063, im: 71.51254141746874 }`],
  [() => zeta(complex(-1e308, 1)), `Complex { re: Infinity, im: Infinity }`]
]

// strings, booleans and bigints are converted to a number first
const converted = [
  [() => zeta(`1`), `NaN`],
  [() => zeta(` 1 `), `NaN`],
  [() => zeta(`0x1`), `NaN`],
  [() => zeta(``), `-0.5`],
  [() => zeta(`Infinity`), `1`],
  [() => zeta(`1e400`), `1`],
  [() => zeta(`-Infinity`), `NaN`],
  [() => zeta(true), `NaN`],
  [() => zeta(false), `-0.5`],
  [() => zeta(1n), `NaN`],
  [() => zeta(0n), `-0.5`],
  [() => zeta(2n), `1.6449340668482526`]
]

// arguments that are refused before the special cases
const refused = [
  [() => zeta(`NaN`), `throws Error: Cannot convert "NaN" to a number`],
  [() => zeta(`1i`), `throws Error: Cannot convert "1i" to a number`],
  [() => zeta(9007199254740993n), `throws TypeError: Cannot implicitly convert bigint to number: value exceeds the max safe integer value (value: 9007199254740993)`],
  [() => zeta(fraction(1)), noFraction],
  [() => zeta(fraction(1, 2)), noFraction],
  [() => zeta(null), `${unexpected} identifier | null, index: 0)`],
  [() => zeta(undefined), `${unexpected} identifier | undefined, index: 0)`],
  [() => zeta({ re: 1, im: 0 }), `${unexpected} Object, index: 0)`],
  [() => zeta(math.unit(`1 m`)), `${unexpected} Unit, index: 0)`],
  [() => zeta([1]), noMatrix],
  [() => zeta(math.matrix([1])), noMatrix],
  [() => zeta(), `throws TypeError: Too few arguments in function zeta (expected: ${accepted}, index: 0)`],
  [() => zeta(1, 2), `throws TypeError: Too many arguments in function zeta (expected: 1, actual: 2)`]
]

// through the expression parser, map, chain and simplify
const callers = [
  [() => math.evaluate(`zeta(1)`), `NaN`],
  [() => math.evaluate(`zeta(-Infinity)`), `NaN`],
  [() => math.evaluate(`zeta(1 + 2i)`), complexNaN],
  [() => math.evaluate(`zeta(i * Infinity)`), complexNaN],
  [() => math.evaluate(`map([0, 1, 2], zeta)`).toArray(), `[ -0.5, NaN, 1.6449340668482526 ]`],
  [() => math.map([1, complex(1, 1), bignumber(1)], zeta), `[ NaN, ${complexNaN}, NaN ]`],
  [() => math.map([1, Infinity, -Infinity], zeta), `[ NaN, 1, NaN ]`],
  [() => math.chain(1).zeta().done(), `NaN`],
  [() => math.simplify(`zeta(2 - 1) + x`).toString(), `'x + NaN'`]
]

// instances with another number type or precision
const configured = [
  [() => math.create({ number: 'BigNumber' }).evaluate(`zeta(1)`), `NaN`],
  [() => typeOf(math.create({ number: 'BigNumber' }).evaluate(`zeta(1)`)), `'BigNumber'`],
  [() => typeOf(math.create({ number: 'BigNumber' }).evaluate(`zeta(-Infinity)`)), `'number'`],
  [() => math.create({ number: 'BigNumber', precision: 20 }).evaluate(`zeta(2)`), `1.6449340873008232223`],
  [() => math.create({ number: 'Fraction' }).evaluate(`zeta(1)`), noFraction]
]

for (const [call, expected] of [
  ...numbers,
  ...nearlySpecial,
  ...bigNumbers,
  ...complexPole,
  ...complexNearPole,
  ...complexInfinite,
  ...complexOrdinary,
  ...converted,
  ...refused,
  ...callers,
  ...configured
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
