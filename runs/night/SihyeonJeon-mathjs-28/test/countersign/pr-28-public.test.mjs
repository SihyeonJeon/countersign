// Records what math.fraction does with one number (createFraction in
// src/type/fraction/function/fraction.js), called by itself and through the
// functions that hand it a number: units, collections, numeric, pow, simplify.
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

// the signature for a number, without the type check that typed-function does first
const signature = (...args) => math.fraction.signatures.number(...args)

// pow only makes a fraction of the exponent when the option predictable is on
const predictable = math.create({ predictable: true })

// an object that is asked for its value: how often, and what came of it
function countValueOf (call) {
  let count = 0
  const result = outcome(() => call({ valueOf: () => { count++; return 5 } }))
  return [count, result]
}

// finite numbers: zeros, integers, decimals, and values that are approximated
const finite = [
  [() => math.fraction(0), `Fraction { s: 1n, n: 0n, d: 1n }`],
  [() => math.fraction(-0), `Fraction { s: 1n, n: 0n, d: 1n }`],
  [() => math.fraction(42), `Fraction { s: 1n, n: 42n, d: 1n }`],
  [() => math.fraction(-7), `Fraction { s: -1n, n: 7n, d: 1n }`],
  [() => math.fraction(0.125), `Fraction { s: 1n, n: 1n, d: 8n }`],
  [() => math.fraction(-0.3), `Fraction { s: -1n, n: 3n, d: 10n }`],
  [() => math.fraction(1 / 3), `Fraction { s: 1n, n: 1n, d: 3n }`],
  [() => math.fraction(Math.PI), `Fraction { s: 1n, n: 11985110n, d: 3814979n }`]
]

// the smallest and largest numbers that are still finite
const extremes = [
  [() => math.fraction(Number.MIN_VALUE), `Fraction { s: 1n, n: 0n, d: 1n }`],
  [() => math.fraction(-Number.MIN_VALUE), `Fraction { s: -1n, n: 0n, d: 1n }`],
  [() => math.fraction(Number.MAX_SAFE_INTEGER), `Fraction { s: 1n, n: 9007199254740991n, d: 1n }`],
  [() => math.fraction(1e21), `Fraction { s: 1n, n: 1000000000000000000000n, d: 1n }`],
  [() => math.number(math.fraction(Number.MAX_VALUE)), `1.7976931348623157e+308`],
  [() => math.number(math.fraction(-Number.MAX_VALUE)), `-1.7976931348623157e+308`]
]

// numbers that are not finite
const notFinite = [
  [() => math.fraction(NaN), `throws Error: NaN cannot be represented as a fraction`],
  [() => math.fraction(Infinity), `throws Error: Infinity cannot be represented as a fraction`],
  [() => math.fraction(-Infinity), `throws Error: -Infinity cannot be represented as a fraction`],
  [() => math.fraction(1e309), `throws Error: Infinity cannot be represented as a fraction`]
]

// booleans are converted to a number first
const booleans = [
  [() => math.fraction(true), `Fraction { s: 1n, n: 1n, d: 1n }`],
  [() => math.fraction(false), `Fraction { s: 1n, n: 0n, d: 1n }`]
]

// the same values in another type or with a denominator go to another signature
const otherSignatures = [
  [() => math.fraction(`NaN`), `throws Error: Invalid argument`],
  [() => math.fraction(`0.5`), `Fraction { s: 1n, n: 1n, d: 2n }`],
  [() => math.fraction(null), `Fraction { s: 1n, n: 0n, d: 1n }`],
  [() => math.fraction(5n), `Fraction { s: 1n, n: 5n, d: 1n }`],
  [() => math.fraction(math.bignumber(NaN)), `throws Error: Invalid argument`],
  [() => math.fraction(math.bignumber(Infinity)), `throws Error: Invalid argument`],
  [() => math.fraction(NaN, 1), `throws Error: Invalid argument`],
  [() => math.fraction(Infinity, 1), `throws Error: Parameters must be integer`],
  [() => math.fraction({ n: NaN, d: 1 }), `throws RangeError: The number NaN cannot be converted to a BigInt because it is not an integer`],
  [() => math.fraction(Object(5)), `throws TypeError: Unexpected type of argument in function fraction (expected: number or BigNumber or bigint or Fraction or Unit or string or Array or Matrix or null or Object or boolean, actual: any, index: 0)`],
  [() => math.fraction(undefined), `throws TypeError: Unexpected type of argument in function fraction (expected: number or BigNumber or bigint or Fraction or Unit or string or Array or Matrix or null or Object or boolean, actual: identifier | undefined, index: 0)`]
]

// arrays and matrices: every number in them, and the first one that fails
const collections = [
  [() => math.fraction([]), `[]`],
  [() => math.fraction([[0.5], [true]]), `[ [ Fraction { s: 1n, n: 1n, d: 2n } ], [ Fraction { s: 1n, n: 1n, d: 1n } ] ]`],
  [() => math.fraction([1, NaN]), `throws Error: NaN cannot be represented as a fraction`],
  [() => math.fraction([[Infinity], [NaN]]), `throws Error: Infinity cannot be represented as a fraction`],
  [() => math.fraction(math.matrix([0.5, 2])).toArray(), `[ Fraction { s: 1n, n: 1n, d: 2n }, Fraction { s: 1n, n: 2n, d: 1n } ]`],
  [() => math.fraction(math.matrix([1, -Infinity])), `throws Error: -Infinity cannot be represented as a fraction`],
  [() => math.fraction(math.sparse([[0, 0.5]])).toArray(), `[ [ 0, Fraction { s: 1n, n: 1n, d: 2n } ] ]`],
  [() => math.fraction(math.sparse([[0, NaN]])), `throws Error: NaN cannot be represented as a fraction`],
  [() => math.map([0.5, 2], math.fraction), `[ Fraction { s: 1n, n: 1n, d: 2n }, Fraction { s: 1n, n: 2n, d: 1n } ]`],
  [() => math.map([0.5, NaN], math.fraction), `throws TypeError: Function map cannot apply callback arguments to function fraction: NaN cannot be represented as a fraction`]
]

// units: the value in the base unit is what is converted, so 1e308 km overflows
const units = [
  [() => math.fraction(math.unit(0.5, `cm`)).value, `Fraction { s: 1n, n: 1n, d: 200n }`],
  [() => math.fraction(math.unit(NaN, `cm`)), `throws Error: NaN cannot be represented as a fraction`],
  [() => math.fraction(math.unit(-Infinity, `cm`)), `throws Error: -Infinity cannot be represented as a fraction`],
  [() => math.fraction(math.unit(1e308, `km`)), `throws Error: Infinity cannot be represented as a fraction`]
]

// numeric(), expressions and chains
const wrappers = [
  [() => math.numeric(0.5, `Fraction`), `Fraction { s: 1n, n: 1n, d: 2n }`],
  [() => math.numeric(NaN, `Fraction`), `throws Error: NaN cannot be represented as a fraction`],
  [() => math.numeric(-Infinity, `Fraction`), `throws Error: -Infinity cannot be represented as a fraction`],
  [() => math.evaluate(`fraction(0.125)`), `Fraction { s: 1n, n: 1n, d: 8n }`],
  [() => math.evaluate(`fraction(0/0)`), `throws Error: NaN cannot be represented as a fraction`],
  [() => math.evaluate(`fraction(1/0)`), `throws Error: Infinity cannot be represented as a fraction`],
  [() => math.chain(0.5).fraction().done(), `Fraction { s: 1n, n: 1n, d: 2n }`],
  [() => math.chain(NaN).fraction().done(), `throws Error: NaN cannot be represented as a fraction`]
]

// pow of a negative number: it catches the error for an exponent that is not finite
const powers = [
  [() => predictable.pow(-8, 1 / 3), `-2`],
  [() => predictable.pow(-1, 2 / 3), `1`],
  [() => predictable.pow(-8, 0.5), `NaN`],
  [() => predictable.pow(-8, NaN), `NaN`],
  [() => predictable.pow(-8, Infinity), `NaN`],
  [() => predictable.pow(-8, -Infinity), `0`],
  [() => predictable.pow(-0.5, Infinity), `0`],
  [() => predictable.pow(-0.5, -Infinity), `NaN`],
  [() => predictable.dotPow([-8, -1], 1 / 3), `[ -2, -1 ]`]
]

// simplifyConstant: only asks for a fraction when the number is bounded
const simplified = [
  [() => math.simplifyConstant(`0.5 + 0.25`).toString(), `'3 / 4'`],
  [() => math.simplifyConstant(`x + 0/0`).toString(), `'x + NaN'`],
  [() => math.simplifyConstant(`1/0`).toString(), `'Infinity'`],
  [() => math.simplifyConstant(`sqrt(2) x`).toString(), `'1.4142135623730951 x'`]
]

// the number signature called by itself: anything but a number is refused,
// also what could be converted to one
const signatureCalls = [
  [() => signature(0.5), `Fraction { s: 1n, n: 1n, d: 2n }`],
  [() => signature(NaN), `throws Error: NaN cannot be represented as a fraction`],
  [() => signature(), `throws Error: undefined cannot be represented as a fraction`],
  [() => signature(null), `throws Error: null cannot be represented as a fraction`],
  [() => signature(true), `throws Error: true cannot be represented as a fraction`],
  [() => signature(`5`), `throws Error: 5 cannot be represented as a fraction`],
  [() => signature(`abc`), `throws Error: abc cannot be represented as a fraction`],
  [() => signature(``), `throws Error:  cannot be represented as a fraction`],
  [() => signature(5n), `throws Error: 5 cannot be represented as a fraction`],
  [() => signature([5]), `throws Error: 5 cannot be represented as a fraction`],
  [() => signature({}), `throws Error: [object Object] cannot be represented as a fraction`],
  [() => signature(Object(5)), `throws Error: 5 cannot be represented as a fraction`],
  [() => signature(new Date(NaN)), `throws Error: Invalid Date cannot be represented as a fraction`],
  [() => signature(math.bignumber(5)), `throws Error: 5 cannot be represented as a fraction`],
  [() => signature(math.fraction(1, 2)), `throws Error: 0.5 cannot be represented as a fraction`],
  [() => signature(math.complex(1, 2)), `throws Error: 1 + 2i cannot be represented as a fraction`],
  [() => signature(Symbol(`x`)), `throws TypeError: Cannot convert a Symbol value to a string`],
  [() => signature(Object.create(null)), `throws TypeError: Cannot convert object to primitive value`],
  [() => countValueOf(signature), `[ 1, 'throws Error: 5 cannot be represented as a fraction' ]`]
]

for (const [call, expected] of [
  ...finite, ...extremes, ...notFinite, ...booleans, ...otherSignatures, ...collections,
  ...units, ...wrappers, ...powers, ...simplified, ...signatureCalls
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
