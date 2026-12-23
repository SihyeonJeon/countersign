// Records what gamma and lgamma return today for the inputs that reach, or
// just miss, the poles and the NaN results in src/plain/number/probability.js.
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

// gamma of numbers: zero and negative integers are poles, the rest is not
const gammaNumbers = [
  [() => math.gamma(0), `Infinity`],
  [() => math.gamma(-0), `Infinity`],
  [() => math.gamma(-1), `Infinity`],
  [() => math.gamma(-1e300), `Infinity`],
  [() => math.gamma(-5e-324), `-Infinity`],
  [() => math.gamma(-0.5), `-3.5449077018110335`],
  [() => math.gamma(-1.5), `2.3632718012073544`],
  [() => math.gamma(-170.5), `-0`],
  [() => math.gamma(1), `1`],
  [() => math.gamma(-Infinity), `NaN`],
  [() => math.gamma(Infinity), `Infinity`],
  [() => math.gamma(NaN), `NaN`]
]

// lgamma of numbers: everything below zero is NaN, zero is not
const lgammaNumbers = [
  [() => math.lgamma(0), `Infinity`],
  [() => math.lgamma(-0), `Infinity`],
  [() => math.lgamma(-5e-324), `NaN`],
  [() => math.lgamma(-0.5), `NaN`],
  [() => math.lgamma(-1), `NaN`],
  [() => math.lgamma(-1e300), `NaN`],
  [() => math.lgamma(-Infinity), `NaN`],
  [() => math.lgamma(Infinity), `Infinity`],
  [() => math.lgamma(NaN), `NaN`],
  [() => math.lgamma(0.25), `1.2880225246985024`],
  [() => math.lgamma(1), `-4.440892098500626e-16`]
]

// values that typed-function converts to a number first
const converted = [
  [() => math.gamma(false), `Infinity`],
  [() => math.gamma(`0`), `Infinity`],
  [() => math.gamma(` -2 `), `Infinity`],
  [() => math.gamma(``), `Infinity`],
  [() => math.gamma(`-0.5`), `-3.5449077018110335`],
  [() => math.gamma(`-Infinity`), `NaN`],
  [() => math.gamma(0n), `Infinity`],
  [() => math.gamma(-1n), `Infinity`],
  [() => math.lgamma(false), `Infinity`],
  [() => math.lgamma(`-1`), `NaN`],
  [() => math.lgamma(``), `Infinity`],
  [() => math.lgamma(`-Infinity`), `NaN`],
  [() => math.lgamma(0n), `Infinity`],
  [() => math.lgamma(-1n), `NaN`]
]

// complex numbers: without an imaginary part they take the number code
const complexNumbers = [
  [() => math.gamma(math.complex(0, 0)), `Infinity`],
  [() => math.gamma(math.complex(-1, 0)), `Infinity`],
  [() => math.gamma(math.complex(-1, -0)), `Infinity`],
  [() => math.gamma(math.complex(-0.5, 0)), `-3.5449077018110335`],
  [() => math.gamma(math.complex(-Infinity, 0)), `NaN`],
  [() => math.gamma(math.complex(-1, 1)), `Complex { re: -0.17153291990827266, im: 0.3264827482100834 }`],
  [() => math.lgamma(math.complex(0, 0)), `Complex { re: Infinity, im: 0 }`],
  [() => math.lgamma(math.complex(-1, 0)), `Complex { re: NaN, im: 0 }`],
  [() => math.lgamma(math.complex(-0.5, -0)), `Complex { re: NaN, im: 0 }`],
  [() => math.lgamma(math.complex(-Infinity, 0)), `Complex { re: NaN, im: 0 }`],
  [() => math.lgamma(math.complex(NaN, 0)), `Complex { re: NaN, im: NaN }`],
  [() => math.lgamma(math.complex(-1, 1)), `Complex { re: -0.9974967895818272, im: -4.228631137454775 }`]
]

// BigNumbers have code of their own, with the same poles for gamma
const bigNumbers = [
  [() => math.gamma(math.bignumber(-1)), `Infinity`],
  [() => math.gamma(math.bignumber(-Infinity)), `NaN`],
  [() => math.gamma(math.bignumber(-0.5)), `throws Error: Integer BigNumber expected`],
  [() => math.lgamma(math.bignumber(-1)), `throws Error: mathjs doesn't yet provide an implementation of the algorithm lgamma for BigNumber`]
]

// values that are refused before the number code
const refused = [
  [() => math.gamma(`abc`), `throws Error: Cannot convert "abc" to a number`],
  [() => math.lgamma(`NaN`), `throws Error: Cannot convert "NaN" to a number`],
  [() => math.gamma(-(10n ** 20n)), `throws TypeError: Cannot implicitly convert bigint to number: value is below the min safe integer value (value: -100000000000000000000)`],
  [() => math.lgamma(math.fraction(-1, 2)), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => math.lgamma(null), `throws TypeError: Unexpected type of argument in function lgamma (expected: number or Complex or BigNumber or bigint or Fraction or string or boolean, actual: identifier | null, index: 0)`],
  [() => math.gamma([-1]), `throws TypeError: Function 'gamma' doesn't apply to matrices. To call it elementwise on a matrix 'M', try 'map(M, gamma)'.`],
  [() => math.lgamma(-1, 2), `throws TypeError: Too many arguments in function lgamma (expected: 1, actual: 2)`]
]

// the same values through map, chain, the parser, simplify and the number signature
const otherRoutes = [
  [() => math.map([-1, 0, 2], math.gamma), `[ Infinity, Infinity, 1 ]`],
  [() => math.map([-1, 0, 1], math.lgamma), `[ NaN, Infinity, -4.440892098500626e-16 ]`],
  [() => math.chain(-1).lgamma().done(), `NaN`],
  [() => math.evaluate(`1 / gamma(-3)`), `0`],
  [() => math.evaluate(`lgamma(-1/2)`), `NaN`],
  [() => math.evaluate(`lgamma(-2) > 0`), `false`],
  [() => math.simplify(`gamma(-1) + x`).toString(), `'x + Infinity'`],
  [() => math.simplify(`lgamma(-1) * x`).toString(), `'NaN * x'`],
  [() => math.gamma.signatures.number(false), `NaN`]
]

// functions that call gamma, and keep it away from the poles
const callers = [
  [() => math.factorial(-1), `throws Error: Value must be non-negative`],
  [() => math.factorial(0), `1`],
  [() => math.permutations(-1), `throws Error: Value must be non-negative`],
  [() => math.zeta(-21), `-281.46014492754176`]
]

for (const [call, expected] of [
  ...gammaNumbers, ...lgammaNumbers, ...converted, ...complexNumbers,
  ...bigNumbers, ...refused, ...otherRoutes, ...callers
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
