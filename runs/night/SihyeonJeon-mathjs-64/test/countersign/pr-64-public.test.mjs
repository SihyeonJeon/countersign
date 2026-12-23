// Characterization of the number branch of math.fraction() (src/type/fraction/function/fraction.js),
// reached through the public entry. Expected texts were recorded by running the code.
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

// runs a call with the config option predictable switched on
function predictable (call) {
  math.config({ predictable: true })
  try {
    return call()
  } finally {
    math.config({ predictable: false })
  }
}

// numbers without a finite value: refused by the changed check
const notFinite = [
  [() => math.fraction(NaN), `throws Error: NaN cannot be represented as a fraction`],
  [() => math.fraction(Infinity), `throws Error: Infinity cannot be represented as a fraction`],
  [() => math.fraction(-Infinity), `throws Error: -Infinity cannot be represented as a fraction`]
]

// finite numbers: zeros, integers, decimals, and the edges of size and precision
const finite = [
  [() => math.fraction(0), `Fraction { s: 1n, n: 0n, d: 1n }`],
  [() => math.fraction(-0), `Fraction { s: 1n, n: 0n, d: 1n }`],
  [() => math.fraction(42), `Fraction { s: 1n, n: 42n, d: 1n }`],
  [() => math.fraction(-3), `Fraction { s: -1n, n: 3n, d: 1n }`],
  [() => math.fraction(0.5), `Fraction { s: 1n, n: 1n, d: 2n }`],
  [() => math.fraction(-6.283), `Fraction { s: -1n, n: 6283n, d: 1000n }`],
  [() => math.fraction(1 / 3), `Fraction { s: 1n, n: 1n, d: 3n }`],
  [() => math.fraction(Math.PI), `Fraction { s: 1n, n: 11985110n, d: 3814979n }`],
  [() => math.fraction(Number.MAX_SAFE_INTEGER), `Fraction { s: 1n, n: 9007199254740991n, d: 1n }`],
  [() => math.fraction(1e21), `Fraction { s: 1n, n: 1000000000000000000000n, d: 1n }`],
  [() => math.fraction(Number.MAX_VALUE).valueOf(), `1.7976931348623157e+308`],
  [() => math.fraction(-Number.MAX_VALUE).valueOf(), `-1.7976931348623157e+308`],
  [() => math.fraction(1e-7), `Fraction { s: 1n, n: 1n, d: 10000000n }`],
  [() => math.fraction(1e-8), `Fraction { s: 1n, n: 0n, d: 1n }`],
  [() => math.fraction(Number.MIN_VALUE), `Fraction { s: 1n, n: 0n, d: 1n }`],
  [() => math.fraction(-Number.MIN_VALUE), `Fraction { s: -1n, n: 0n, d: 1n }`]
]

// single arguments of other types: converted to a number, or handled by a neighbouring signature
const otherTypes = [
  [() => math.fraction(true), `Fraction { s: 1n, n: 1n, d: 1n }`],
  [() => math.fraction(false), `Fraction { s: 1n, n: 0n, d: 1n }`],
  [() => math.fraction(null), `Fraction { s: 1n, n: 0n, d: 1n }`],
  [() => math.fraction(undefined), `throws TypeError: Unexpected type of argument in function fraction (expected: number or BigNumber or bigint or Fraction or Unit or string or Array or Matrix or null or Object or boolean, actual: identifier | undefined, index: 0)`],
  [() => math.fraction(), `throws TypeError: Too few arguments in function fraction (expected: number or BigNumber or bigint or Fraction or Unit or string or Array or Matrix or null or Object or boolean, index: 0)`],
  [() => math.fraction(`0.5`), `Fraction { s: 1n, n: 1n, d: 2n }`],
  [() => math.fraction(`NaN`), `throws Error: Invalid argument`],
  [() => math.fraction(`Infinity`), `throws Error: Invalid argument`],
  [() => math.fraction(``), `throws Error: Invalid argument`],
  [() => math.fraction(7n), `Fraction { s: 1n, n: 7n, d: 1n }`],
  [() => math.fraction(math.bignumber(0.5)), `Fraction { s: 1n, n: 1n, d: 2n }`],
  [() => math.fraction(math.bignumber(NaN)), `throws Error: Invalid argument`],
  [() => math.fraction(math.bignumber(Infinity)), `throws Error: Invalid argument`],
  [() => math.fraction(math.fraction(0.5)), `Fraction { s: 1n, n: 1n, d: 2n }`],
  [() => math.fraction(math.complex(0.5, 0)), `throws TypeError: Unexpected type of argument in function fraction (expected: number or BigNumber or bigint or Fraction or Unit or string or Array or Matrix or null or Object or boolean, actual: Complex, index: 0)`],
  [() => math.fraction({ n: 1, d: 2 }), `Fraction { s: 1n, n: 1n, d: 2n }`],
  [() => math.fraction({ n: NaN, d: 2 }), `throws RangeError: The number NaN cannot be converted to a BigInt because it is not an integer`],
  [() => math.fraction(Object(0.5)), `throws TypeError: Unexpected type of argument in function fraction (expected: number or BigNumber or bigint or Fraction or Unit or string or Array or Matrix or null or Object or boolean, actual: any, index: 0)`],
  [() => math.fraction(Object(NaN)), `throws TypeError: Unexpected type of argument in function fraction (expected: number or BigNumber or bigint or Fraction or Unit or string or Array or Matrix or null or Object or boolean, actual: identifier, index: 0)`],
  [() => math.fraction(new Date(NaN)), `throws TypeError: Unexpected type of argument in function fraction (expected: number or BigNumber or bigint or Fraction or Unit or string or Array or Matrix or null or Object or boolean, actual: Date, index: 0)`]
]

// numerator and denominator: a signature of its own, with other messages for the same numbers
const pairs = [
  [() => math.fraction(1, 3), `Fraction { s: 1n, n: 1n, d: 3n }`],
  [() => math.fraction(NaN, 3), `throws Error: Invalid argument`],
  [() => math.fraction(1, Infinity), `throws Error: Parameters must be integer`],
  [() => math.fraction(1, 0), `throws Error: Division by Zero`]
]

// arrays and matrices: each entry is converted by itself, numbers in the number branch
const collections = [
  [() => math.fraction([]), `[]`],
  [() => math.fraction([0.5, [-2, true]]), `[
  Fraction { s: 1n, n: 1n, d: 2n },
  [
    Fraction { s: -1n, n: 2n, d: 1n },
    Fraction { s: 1n, n: 1n, d: 1n }
  ]
]`],
  [() => math.fraction([0.5, NaN]), `throws Error: NaN cannot be represented as a fraction`],
  [() => math.fraction([[1], [-Infinity]]), `throws Error: -Infinity cannot be represented as a fraction`],
  [() => math.fraction([0.5, `NaN`]), `throws Error: Invalid argument`],
  [() => math.fraction(math.matrix([0.5, 2])).toArray(), `[ Fraction { s: 1n, n: 1n, d: 2n }, Fraction { s: 1n, n: 2n, d: 1n } ]`],
  [() => math.fraction(math.matrix([0.5, NaN])), `throws Error: NaN cannot be represented as a fraction`],
  [() => math.fraction(math.sparse([[0, 0.5]])).toArray(), `[ [ 0, Fraction { s: 1n, n: 1n, d: 2n } ] ]`],
  [() => math.fraction(math.sparse([[0, Infinity]])), `throws Error: Infinity cannot be represented as a fraction`],
  [() => math.map([0.5, 2], math.fraction), `[ Fraction { s: 1n, n: 1n, d: 2n }, Fraction { s: 1n, n: 2n, d: 1n } ]`],
  [() => math.map([0.5, NaN], math.fraction), `throws TypeError: Function map cannot apply callback arguments to function fraction: NaN cannot be represented as a fraction`]
]

// units: the value in base units goes through the number branch
const units = [
  [() => math.fraction(math.unit(0.5, `cm`)).value, `Fraction { s: 1n, n: 1n, d: 200n }`],
  [() => math.fraction(math.unit(20, `degC`)).value, `Fraction { s: 1n, n: 20n, d: 1n }`],
  [() => math.fraction(math.unit(NaN, `cm`)), `throws Error: NaN cannot be represented as a fraction`],
  [() => math.fraction(math.unit(-Infinity, `cm`)), `throws Error: -Infinity cannot be represented as a fraction`],
  [() => math.fraction(math.unit(`cm`)).value, `Fraction { s: 1n, n: 0n, d: 1n }`]
]

// math.numeric with output type Fraction
const numeric = [
  [() => math.numeric(0.5, `Fraction`), `Fraction { s: 1n, n: 1n, d: 2n }`],
  [() => math.numeric(NaN, `Fraction`), `throws Error: NaN cannot be represented as a fraction`],
  [() => math.numeric(Infinity, `Fraction`), `throws Error: Infinity cannot be represented as a fraction`],
  [() => math.numeric(`NaN`, `Fraction`), `throws Error: Invalid argument`],
  [() => math.numeric(true, `Fraction`), `throws TypeError: Cannot convert true of type "boolean"; valid input types are string, number, BigNumber, Fraction`]
]

// the expression parser and chains
const expressions = [
  [() => math.evaluate(`fraction(0.75)`), `Fraction { s: 1n, n: 3n, d: 4n }`],
  [() => math.evaluate(`fraction(NaN)`), `throws Error: NaN cannot be represented as a fraction`],
  [() => math.evaluate(`fraction(0 / 0)`), `throws Error: NaN cannot be represented as a fraction`],
  [() => math.evaluate(`fraction(-1 / 0)`), `throws Error: -Infinity cannot be represented as a fraction`],
  [() => math.evaluate(`fraction(x)`, { x: NaN }), `throws Error: NaN cannot be represented as a fraction`],
  [() => math.evaluate(`fraction([0.5, Infinity])`), `throws Error: Infinity cannot be represented as a fraction`],
  [() => math.chain(0.5).fraction().done(), `Fraction { s: 1n, n: 1n, d: 2n }`],
  [() => math.chain(NaN).fraction().done(), `throws Error: NaN cannot be represented as a fraction`]
]

// powers of a negative base in predictable mode: the exponent is made a fraction, and an error
// from fraction() is swallowed
const powers = [
  [() => predictable(() => math.pow(-8, 1 / 3)), `-2`],
  [() => predictable(() => math.pow(-8, 2 / 3)), `3.9999999999999996`],
  [() => predictable(() => math.pow(-8, 0.5)), `NaN`],
  [() => predictable(() => math.pow(-8, Math.PI)), `NaN`],
  [() => predictable(() => math.pow(-8, 1e-9)), `NaN`],
  [() => predictable(() => math.pow(-8, NaN)), `NaN`],
  [() => predictable(() => math.pow(-8, Infinity)), `NaN`],
  [() => predictable(() => math.pow(-8, -Infinity)), `0`],
  [() => predictable(() => math.pow(-0.5, Infinity)), `0`],
  [() => predictable(() => math.pow(-0.5, -Infinity)), `NaN`],
  [() => predictable(() => math.dotPow([-8, -8], [1 / 3, NaN])), `[ -2, NaN ]`],
  [() => predictable(() => math.evaluate(`(-8) ^ (1 / 3)`)), `-2`],
  [() => math.pow(-8, NaN), `Complex { re: NaN, im: NaN }`]
]

// simplification: constants become fractions where that is exact and within the limit
const simplification = [
  [() => math.simplifyConstant(`0.5 + 0.25`).toString(), `'3 / 4'`],
  [() => math.simplifyConstant(`x + 1 / 3`).toString(), `'x + 1 / 3'`],
  [() => math.simplifyConstant(`x + 1e-10`).toString(), `'x + 1e-10'`],
  [() => math.simplifyConstant(`0.5 + 0.25`, { exactFractions: false }).toString(), `'0.75'`],
  [() => math.simplifyConstant(`0.12345 + x`, { fractionsLimit: 100 }).toString(), `'0.12345 + x'`],
  [() => math.simplifyConstant(`x + 0 / 0`).toString(), `'x + NaN'`],
  [() => math.simplifyConstant(`x + 1 / 0`).toString(), `'x + Infinity'`],
  [() => math.simplifyConstant(`x + NaN`).toString(), `'x + NaN'`],
  [() => math.simplifyConstant(`x + Infinity`).toString(), `'x + Infinity'`],
  [() => math.simplify(`0.5 x + 0.25 x`).toString(), `'x * 3 / 4'`],
  [() => math.simplify(`x + y`, { y: NaN }).toString(), `'x + NaN'`],
  [() => math.rationalize(`0.5 x + 1 / x`).toString(), `'(0.5 * x ^ 2 + 1) / x'`],
  [() => math.derivative(`0.5 x ^ 3`, `x`).toString(), `'x ^ 2 * 3 / 2'`]
]

const rows = [
  ...notFinite, ...finite, ...otherTypes, ...pairs, ...collections,
  ...units, ...numeric, ...expressions, ...powers, ...simplification
]

for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
