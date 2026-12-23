import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// gamma of a number: integers up to 0 reach the changed line, the others are
// its neighbours. -Infinity does not count as an integer and passes it by.
const gammaNumbers = [
  [() => math.gamma(0), `Infinity`],
  [() => math.gamma(-0), `Infinity`],
  [() => math.gamma(-1), `Infinity`],
  [() => math.gamma(-Number.MAX_VALUE), `Infinity`],
  [() => math.gamma(1), `1`],
  [() => math.gamma(172), `Infinity`],
  [() => math.gamma(-Number.MIN_VALUE), `-Infinity`],
  [() => math.gamma(-0.5), `-3.5449077018110335`],
  [() => math.gamma(-1.0000000000000002), `4102829151884230`],
  [() => math.gamma(-Infinity), `NaN`],
  [() => math.gamma(Infinity), `Infinity`],
  [() => math.gamma(NaN), `NaN`]
]

// gamma of a value that is converted to a number first, or refused
const gammaConverted = [
  [() => math.gamma(false), `Infinity`],
  [() => math.gamma(true), `1`],
  [() => math.gamma(-3n), `Infinity`],
  [() => math.gamma(-9007199254740992n), `throws TypeError: Cannot implicitly convert bigint to number: value is below the min safe integer value (value: -9007199254740992)`],
  [() => math.gamma(`-3`), `Infinity`],
  [() => math.gamma(``), `Infinity`],
  [() => math.gamma(`-1e400`), `NaN`],
  [() => math.gamma(`NaN`), `throws Error: Cannot convert "NaN" to a number`],
  [() => math.gamma(math.fraction(-3)), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => math.gamma(null), `throws TypeError: Unexpected type of argument in function gamma (expected: number or Complex or BigNumber or bigint or Fraction or string or boolean, actual: identifier | null, index: 0)`],
  [() => math.gamma([-3]), `throws TypeError: Function 'gamma' doesn't apply to matrices. To call it elementwise on a matrix 'M', try 'map(M, gamma)'.`]
]

// gamma of a Complex: its real part is passed on when the imaginary part is 0.
// A Complex made from an object keeps the type of that part, and `false` is
// the one value that gives the NaN of the changed line.
const gammaComplex = [
  [() => math.gamma(math.complex(-3, 0)), `Infinity`],
  [() => math.gamma(math.complex(-2, -0)), `Infinity`],
  [() => math.gamma(math.complex(-2.5, 0)), `-0.9453087204829425`],
  [() => math.gamma(math.complex(-Infinity, 0)), `NaN`],
  [() => math.gamma(math.complex(-2, 1)), `Complex { re: 0.1339097176053258, im: -0.0962865153023788 }`],
  [() => math.gamma(math.complex(false)), `Infinity`],
  [() => math.gamma(math.complex({ re: false, im: 0 })), `NaN`],
  [() => math.gamma(math.complex({ re: true, im: 0 })), `1`],
  [() => math.gamma(math.complex({ re: null, im: 0 })), `Infinity`],
  [() => math.gamma(math.complex({ re: `-3`, im: 0 })), `-1425169488222641.5`]
]

// gamma of a BigNumber has its own code for the same cases
const gammaBigNumbers = [
  [() => math.gamma(math.bignumber(-3)), `Infinity`],
  [() => math.gamma(math.bignumber(-Infinity)), `NaN`]
]

// lgamma of a number: everything below 0 gives the NaN of the changed line
const lgammaNumbers = [
  [() => math.lgamma(-1), `NaN`],
  [() => math.lgamma(-0.5), `NaN`],
  [() => math.lgamma(-Number.MIN_VALUE), `NaN`],
  [() => math.lgamma(-Number.MAX_VALUE), `NaN`],
  [() => math.lgamma(-Infinity), `NaN`],
  [() => math.lgamma(-0), `Infinity`],
  [() => math.lgamma(0), `Infinity`],
  [() => math.lgamma(Number.MIN_VALUE), `Infinity`],
  [() => math.lgamma(0.25), `1.2880225246985024`],
  [() => math.lgamma(0.5), `0.5723649429227464`],
  [() => math.lgamma(1), `-4.440892098500626e-16`],
  [() => math.lgamma(Infinity), `Infinity`],
  [() => math.lgamma(NaN), `NaN`]
]

// lgamma of a value that is converted to a number first, or refused
const lgammaConverted = [
  [() => math.lgamma(false), `Infinity`],
  [() => math.lgamma(-3n), `NaN`],
  [() => math.lgamma(`-0.5`), `NaN`],
  [() => math.lgamma(`-0`), `Infinity`],
  [() => math.lgamma(`-1e400`), `NaN`],
  [() => math.lgamma(`abc`), `throws Error: Cannot convert "abc" to a number`],
  [() => math.lgamma(math.fraction(-1, 2)), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => math.lgamma(math.bignumber(-1)), `throws Error: mathjs doesn't yet provide an implementation of the algorithm lgamma for BigNumber`],
  [() => math.lgamma(undefined), `throws TypeError: Unexpected type of argument in function lgamma (expected: number or Complex or BigNumber or bigint or Fraction or string or boolean, actual: identifier | undefined, index: 0)`],
  [() => math.lgamma([-1]), `throws TypeError: Function 'lgamma' doesn't apply to matrices. To call it elementwise on a matrix 'M', try 'map(M, lgamma)'.`]
]

// lgamma of a Complex: the real part is passed on when the imaginary part is 0
const lgammaComplex = [
  [() => math.lgamma(math.complex(-1, 0)), `Complex { re: NaN, im: 0 }`],
  [() => math.lgamma(math.complex(-0.5, -0)), `Complex { re: NaN, im: 0 }`],
  [() => math.lgamma(math.complex(-Infinity, 0)), `Complex { re: NaN, im: 0 }`],
  [() => math.lgamma(math.complex(-0, 0)), `Complex { re: Infinity, im: 0 }`],
  [() => math.lgamma(math.complex(0.5, 0)), `Complex { re: 0.5723649429227464, im: 0 }`],
  [() => math.lgamma(math.complex(NaN, 0)), `Complex { re: NaN, im: NaN }`],
  [() => math.lgamma(math.complex(-1, 1)), `Complex { re: -0.9974967895818272, im: -4.228631137454775 }`],
  [() => math.lgamma(math.complex({ re: `-3`, im: 0 })), `Complex { re: NaN, im: 0 }`],
  [() => math.lgamma(math.complex({ re: false, im: 0 })), `Complex { re: false, im: 0 }`]
]

// other ways to the same lines: map, the expression parser, chain, simplify,
// and an instance whose parser makes another type of number
const indirect = [
  [() => math.map([0, -1, -Infinity, false, `-2`], math.gamma), `[ Infinity, Infinity, NaN, Infinity, Infinity ]`],
  [() => math.map([-1, 0, 0.5], math.lgamma), `[ NaN, Infinity, 0.5723649429227464 ]`],
  [() => math.evaluate(`gamma(-3)`), `Infinity`],
  [() => math.evaluate(`gamma(n)`, { n: -Infinity }), `NaN`],
  [() => math.evaluate(`lgamma(-1/2)`), `NaN`],
  [() => math.chain(-1).lgamma().done(), `NaN`],
  [() => math.simplify(`gamma(-1)`).toString(), `'Infinity'`],
  [() => math.simplify(`lgamma(-1)`).toString(), `'NaN'`],
  [() => math.create({ number: `bigint` }).evaluate(`lgamma(-3)`), `NaN`]
]

// factorial calls gamma(n + 1) and keeps negative numbers away from it
const factorials = [
  [() => math.factorial(0), `1`],
  [() => math.factorial(-1), `throws Error: Value must be non-negative`],
  [() => math.factorial(NaN), `NaN`]
]

for (const [call, expected] of [
  ...gammaNumbers, ...gammaConverted, ...gammaComplex, ...gammaBigNumbers,
  ...lgammaNumbers, ...lgammaConverted, ...lgammaComplex,
  ...indirect, ...factorials
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
