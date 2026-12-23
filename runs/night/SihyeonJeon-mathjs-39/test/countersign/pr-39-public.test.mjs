// Records what zeta returns at its pole, at the infinities and next to them,
// as seen through the public entry. Complex numbers with a NaN part, or with
// im -Infinity, are only here where zeta returns: the others never finish (see
// the direct tests).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const { zeta, bignumber, complex, fraction } = math
const loose = math.create({ relTol: 1e-3, absTol: 1e-6 })
const bigs = math.create({ number: 'BigNumber' })

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// numbers: the pole at 1, which is compared with a tolerance, and its edges
const pole = [
  [() => zeta(1), `NaN`],
  [() => zeta(1 + 1e-13), `NaN`],
  [() => zeta(1 - 1e-13), `NaN`],
  [() => zeta(1 + 1e-11), `100000236544.45183`],
  [() => zeta(1 - 1e-11), `-99998634848.81566`],
  [() => loose.zeta(1.0001), `NaN`],
  [() => loose.zeta(1.01), `100.57794333849735`]
]

// numbers: not finite, and the largest finite ones; NaN gives 1
const unbounded = [
  [() => zeta(Infinity), `1`],
  [() => zeta(-Infinity), `NaN`],
  [() => zeta(NaN), `1`],
  [() => zeta(1e308), `1.0000000000000187`],
  [() => zeta(-1e308), `NaN`],
  [() => zeta(-200), `-Infinity`]
]

// numbers: zero and ordinary values, which pass by the changed lines
const ordinary = [
  [() => zeta(0), `-0.5`],
  [() => zeta(-0), `-0.5`],
  [() => zeta(2), `1.6449340668482526`],
  [() => zeta(0.5), `-1.4603545088094976`],
  [() => zeta(-9.5), `-0.006672172296466777`]
]

// BigNumbers: the same kinds; the result is a BigNumber also when it is NaN
const bigNumbers = [
  [() => zeta(bignumber(1)), `NaN`],
  [() => math.typeOf(zeta(bignumber(1))), `'BigNumber'`],
  [() => zeta(bignumber(`1.0000000000001`)), `NaN`],
  [() => zeta(bignumber(`1.00000000001`)), `100000000001.5675300462253540011004581193276436462220204493129152`],
  [() => loose.zeta(loose.bignumber(`1.0001`)), `NaN`],
  [() => zeta(bignumber(Infinity)), `1`],
  [() => math.typeOf(zeta(bignumber(Infinity))), `'BigNumber'`],
  [() => zeta(bignumber(-Infinity)), `NaN`],
  [() => math.typeOf(zeta(bignumber(-Infinity))), `'BigNumber'`],
  [() => zeta(bignumber(NaN)), `1`],
  [() => zeta(bignumber(0)), `-0.5`],
  [() => zeta(bignumber(2)), `1.64493408730082322231343070122465544146326335035973219832784848`]
]

// complex numbers with re 1: NaN for every im, but without a tolerance
const complexPole = [
  [() => zeta(complex(1, 0)), `Complex { re: NaN, im: NaN }`],
  [() => zeta(complex(1, 5)), `Complex { re: NaN, im: NaN }`],
  [() => zeta(complex(1, -5)), `Complex { re: NaN, im: NaN }`],
  [() => zeta(complex(1, Infinity)), `Complex { re: NaN, im: NaN }`],
  [() => zeta(complex(1, -Infinity)), `Complex { re: NaN, im: NaN }`],
  [() => zeta(complex(1, NaN)), `Complex { re: NaN, im: NaN }`],
  [() => zeta(complex(1 + 1e-13, 0)), `Complex { re: 10005312128470.36, im: 0 }`]
]

// complex numbers with an infinite part
const complexUnbounded = [
  [() => zeta(complex(Infinity, 0)), `Complex { re: 1, im: 0 }`],
  [() => zeta(complex(Infinity, 1)), `Complex { re: 0, im: 0 }`],
  [() => zeta(complex(Infinity, Infinity)), `Complex { re: NaN, im: NaN }`],
  [() => zeta(complex(-Infinity, 0)), `Complex { re: NaN, im: NaN }`],
  [() => zeta(complex(-Infinity, 1)), `Complex { re: NaN, im: NaN }`],
  [() => zeta(complex(-Infinity, -Infinity)), `Complex { re: NaN, im: NaN }`],
  [() => zeta(complex(-Infinity, NaN)), `Complex { re: NaN, im: NaN }`],
  [() => zeta(complex(0, Infinity)), `Complex { re: NaN, im: NaN }`],
  [() => zeta(complex(NaN, Infinity)), `Complex { re: NaN, im: NaN }`]
]

// complex numbers that pass by the changed lines
const complexOrdinary = [
  [() => zeta(complex(0, 0)), `Complex { re: -0.5, im: 0 }`],
  [() => zeta(complex(0, 1)), `Complex { re: 0.0033002236852880396, im: -0.4181554491414651 }`],
  [() => zeta(complex(3, 2)), `Complex { re: 0.9730419604189456, im: -0.14769559300045398 }`],
  [() => zeta(complex(-20, 1)), `Complex { re: 175.09070083718063, im: 71.51254141746874 }`]
]

// values that are converted to a number first
const converted = [
  [() => zeta(`1`), `NaN`],
  [() => zeta(`-Infinity`), `NaN`],
  [() => zeta(`Infinity`), `1`],
  [() => zeta(``), `-0.5`],
  [() => zeta(true), `NaN`],
  [() => zeta(false), `-0.5`],
  [() => zeta(1n), `NaN`],
  [() => zeta(2n), `1.6449340668482526`]
]

// values that are refused
const refused = [
  [() => zeta(`NaN`), `throws Error: Cannot convert "NaN" to a number`],
  [() => zeta(fraction(1)), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => zeta(null), `throws TypeError: Unexpected type of argument in function zeta (expected: number or Complex or BigNumber or bigint or Fraction or string or boolean, actual: identifier | null, index: 0)`],
  [() => zeta(), `throws TypeError: Too few arguments in function zeta (expected: number or Complex or BigNumber or bigint or Fraction or string or boolean, index: 0)`],
  [() => zeta(1, 2), `throws TypeError: Too many arguments in function zeta (expected: 1, actual: 2)`],
  [() => zeta([1]), `throws TypeError: Function 'zeta' doesn't apply to matrices. To call it elementwise on a matrix 'M', try 'map(M, zeta)'.`]
]

// callers inside the package: map, the expression parser, simplify and chain
const callers = [
  [() => math.map([1, 0, -Infinity, Infinity], zeta), `[ NaN, -0.5, NaN, 1 ]`],
  [() => math.evaluate(`zeta(1)`), `NaN`],
  [() => math.evaluate(`zeta(1 + 2i)`), `Complex { re: NaN, im: NaN }`],
  [() => math.typeOf(bigs.evaluate(`zeta(1)`)), `'BigNumber'`],
  [() => math.simplify(`zeta(1) + x`).toString(), `'x + NaN'`],
  [() => math.chain(1).zeta().done(), `NaN`]
]

// what becomes of the NaN results when they are printed
const printed = [
  [() => math.format(zeta(complex(1, 2))), `'NaN + NaNi'`],
  [() => JSON.stringify(zeta(complex(1, 2))), `'{"mathjs":"Complex","re":null,"im":null}'`],
  [() => JSON.stringify(zeta(bignumber(1))), `'{"mathjs":"BigNumber","value":"NaN"}'`]
]

for (const [call, expected] of [
  ...pole, ...unbounded, ...ordinary, ...bigNumbers, ...complexPole, ...complexUnbounded,
  ...complexOrdinary, ...converted, ...refused, ...callers, ...printed
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
