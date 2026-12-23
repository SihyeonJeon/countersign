// Records what math.rationalize does today at the three places in
// src/function/algebra/rationalize.js that read a constant as a number:
// - the check that an exponent is an integer
// - the expansion of a power of a sum or product, such as (x + 1)^3
// - the coefficients, constants and exponents of a polynomial in one variable
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

// Returns the inspected value or the error. Expression trees are shown as their text.
function outcome (call) {
  try {
    return inspect(readable(call()), { compact: true, breakLength: Infinity, maxArrayLength: null })
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

function readable (value) {
  if (math.isNode(value)) return value.toString()
  if (!value?.expression) return value
  const { expression, denominator, coefficients } = value
  return { expression: readable(expression), denominator: readable(denominator), coefficients }
}

// Instances with another number type, made when a test first needs them
const instances = {}
const using = (number) => (instances[number] ??= math.create({ number }))

// x^value and x + value, where the value need not be something the parser can write
const x = new math.SymbolNode('x')
const power = (value) => new math.OperatorNode('^', 'pow', [x, new math.ConstantNode(value)])
const sum = (value) => new math.OperatorNode('+', 'add', [x, new math.ConstantNode(value)])

// exponents of a variable, written as a number
const exponents = [
  [() => math.rationalize(`x^2`, true), `{ expression: 'x ^ 2', denominator: null, coefficients: [ 0, 0, 1 ] }`],
  [() => math.rationalize(`x^1`, true), `{ expression: 'x', denominator: null, coefficients: [ 0, 1 ] }`],
  [() => math.rationalize(`x^0`, true), `{ expression: '1', denominator: null, coefficients: [] }`],
  [() => math.rationalize(`x^-1`, true), `{ expression: '1 / x', denominator: 'x', coefficients: [ 1 ] }`],
  [() => math.rationalize(`x^-2`, true), `throws Error: There is a non-integer exponent`],
  [() => math.rationalize(`x^2.0`, true), `{ expression: 'x ^ 2', denominator: null, coefficients: [ 0, 0, 1 ] }`],
  [() => math.rationalize(`x^2.5`, true), `throws Error: There is a non-integer exponent`],
  [() => math.rationalize(`x^0.5`, true), `throws Error: There is a non-integer exponent`],
  [() => math.rationalize(`x^1e1`, true), `{ expression: 'x ^ 10', denominator: null, coefficients: [ 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1 ] }`],
  [() => math.rationalize(`x^1e-7`, true), `throws Error: There is a non-integer exponent`],
  [() => math.rationalize(`x^0x3`, true), `{ expression: 'x ^ 3', denominator: null, coefficients: [ 0, 0, 0, 1 ] }`],
  [() => math.rationalize(`x^2.0000000000000000001`, true), `{ expression: 'x ^ 2', denominator: null, coefficients: [ 0, 0, 1 ] }`],
  [() => math.rationalize(`x^1e21 + y`, true), `{ expression: 'x ^ 1e+21 + y', denominator: null, coefficients: [] }`],
  [() => math.rationalize(`x^2.5 + y`, true), `throws Error: There is a non-integer exponent`],
  [() => math.rationalize(`x^Infinity`, true), `throws Error: There is a non-integer exponent`],
  [() => math.rationalize(`x^NaN`, true), `throws Error: There is a non-integer exponent`]
]

// exponents that are an expression, a name or another kind of value
const otherExponents = [
  [() => math.rationalize(`x^(1 + 1)`, true), `{ expression: 'x ^ 2', denominator: null, coefficients: [ 0, 0, 1 ] }`],
  [() => math.rationalize(`x^(4 / 2)`, true), `{ expression: 'x ^ 2', denominator: null, coefficients: [ 0, 0, 1 ] }`],
  [() => math.rationalize(`x^(5 / 2)`, true), `throws Error: There is a non-integer exponent`],
  [() => math.rationalize(`x^2^3`, true), `{ expression: 'x ^ 8', denominator: null, coefficients: [ 0, 0, 0, 0, 0, 0, 0, 0, 1 ] }`],
  [() => math.rationalize(`x^sqrt(4)`, true), `{ expression: 'x ^ 2', denominator: null, coefficients: [ 0, 0, 1 ] }`],
  [() => math.rationalize(`x^y`, true), `throws Error: There is a non-integer exponent`],
  [() => math.rationalize(`2^x`, true), `throws Error: There is a non-integer exponent`],
  [() => math.rationalize(`x^i`, true), `throws Error: There is a non-integer exponent`],
  [() => math.rationalize(`x^[2]`, true), `throws Error: There is a non-integer exponent`],
  [() => math.rationalize(`x^"3"`, true), `{ expression: 'x ^ 3', denominator: null, coefficients: [ 0, 0, 0, 1 ] }`],
  [() => math.rationalize(`x^" 3"`, true), `{ expression: 'x ^ 3', denominator: null, coefficients: [ 0, 0, 0, 1 ] }`],
  [() => math.rationalize(`x^""`, true), `{ expression: '1', denominator: null, coefficients: [] }`],
  [() => math.rationalize(`x^"2a"`, true), `throws Error: Cannot convert "2a" to a number`],
  [() => math.rationalize(`x^true`, true), `{ expression: 'x', denominator: null, coefficients: [ 0, 1 ] }`],
  [() => math.rationalize(`x^false`, true), `{ expression: '1', denominator: null, coefficients: [] }`],
  [() => math.rationalize(`x^null`, true), `throws TypeError: Unexpected type of argument in function isZero (expected: number or Complex or BigNumber or bigint or Fraction or Unit or Array or Matrix or string or boolean, actual: identifier | null, index: 0)`]
]

// powers of a sum, a product or a quotient, which are multiplied out from exponent 2
const expandedPowers = [
  [() => math.rationalize(`(x + 1)^0`, true), `{ expression: '1', denominator: null, coefficients: [] }`],
  [() => math.rationalize(`(x + 1)^1`, true), `{ expression: 'x + 1', denominator: null, coefficients: [ 1, 1 ] }`],
  [() => math.rationalize(`(x + 1)^2`, true), `{ expression: 'x ^ 2 + 2 * x + 1', denominator: null, coefficients: [ 1, 2, 1 ] }`],
  [() => math.rationalize(`(x + 1)^3`, true), `{ expression: 'x ^ 3 + 3 * x ^ 2 + 3 * x + 1', denominator: null, coefficients: [ 1, 3, 3, 1 ] }`],
  [() => math.rationalize(`(x + 1)^-1`, true), `{ expression: '1 / (x + 1)', denominator: 'x + 1', coefficients: [ 1 ] }`],
  [() => math.rationalize(`(x + 1)^-2`, true), `throws Error: There is a non-integer exponent`],
  [() => math.rationalize(`(x + 1)^2.5`, true), `throws Error: There is a non-integer exponent`],
  [() => math.rationalize(`(x + 1)^"3"`, true), `{ expression: 'x ^ 3 + 3 * x ^ 2 + 3 * x + 1', denominator: null, coefficients: [ 1, 3, 3, 1 ] }`],
  [() => math.rationalize(`(x + 1)^true`, true), `{ expression: 'x + 1', denominator: null, coefficients: [ 1, 1 ] }`],
  [() => math.rationalize(`((x + 1)^2)^2`, true), `{ expression: 'x ^ 4 + 4 * x ^ 3 + 6 * x ^ 2 + 4 * x + 1', denominator: null, coefficients: [ 1, 4, 6, 4, 1 ] }`],
  [() => math.rationalize(`(x + y)^2`, true), `{ expression: 'x ^ 2 + x * y + y * x + y ^ 2', denominator: null, coefficients: [] }`],
  [() => math.rationalize(`(2 x)^3`, true), `{ expression: '8 * x ^ 3', denominator: null, coefficients: [ 0, 0, 0, 8 ] }`],
  [() => math.rationalize(`(-x)^2`, true), `{ expression: 'x ^ 2', denominator: null, coefficients: [ 0, 0, 1 ] }`],
  [() => math.rationalize(`(-x)^3`, true), `throws Error: Invalid ^ placing`],
  [() => math.rationalize(`(1 / x)^3`, true), `{ expression: '1 / x ^ 3', denominator: 'x ^ 3', coefficients: [ 1 ] }`],
  [() => math.rationalize(`1 / (x + 1)^2`, true), `{ expression: '1 / (x ^ 2 + 2 * x + 1)', denominator: 'x ^ 2 + 2 * x + 1', coefficients: [ 1 ] }`]
]

// coefficients and constant terms
const coefficients = [
  [() => math.rationalize(`3`, true), `{ expression: '3', denominator: null, coefficients: [] }`],
  [() => math.rationalize(`x`, true), `{ expression: 'x', denominator: null, coefficients: [ 0, 1 ] }`],
  [() => math.rationalize(`x - x`, true), `{ expression: '0', denominator: null, coefficients: [ 0, 0 ] }`],
  [() => math.rationalize(`3 x^2 - 2 x - 5`, true), `{ expression: '3 * x ^ 2 - 2 * x - 5', denominator: null, coefficients: [ -5, -2, 3 ] }`],
  [() => math.rationalize(`5 - 2 x^3`, true), `{ expression: '-2 * x ^ 3 + 5', denominator: null, coefficients: [ 5, 0, 0, -2 ] }`],
  [() => math.rationalize(`-x^2`, true), `throws Error: Invalid ^ placing`],
  [() => math.rationalize(`0.1 x + 0.1 + 0.2`, true), `{ expression: '0.1 * x + 0.30000000000000004', denominator: null, coefficients: [ 0.30000000000000004, 0.1 ] }`],
  [() => math.rationalize(`x / 3 + 1 / 3`, true), `{ expression: '0.3333333333333333 * x + 0.3333333333333333', denominator: null, coefficients: [ 0.3333333333333333, 0.3333333333333333 ] }`],
  [() => math.rationalize(`1e-7 x`, true), `{ expression: '1e-7 * x', denominator: null, coefficients: [ 0, 1e-7 ] }`],
  [() => math.rationalize(`1e21 x + 1e400`, true), `{ expression: '1e+21 * x + Infinity', denominator: null, coefficients: [ Infinity, 1e+21 ] }`],
  [() => math.rationalize(`1e400 x`, true), `{ expression: 'Infinity * x', denominator: null, coefficients: [ 0, Infinity ] }`],
  [() => math.rationalize(`x + 12345678901234567890`, true), `{ expression: 'x + 1.2345678901234567e+19', denominator: null, coefficients: [ 12345678901234567000, 1 ] }`],
  [() => math.rationalize(`NaN * x`, true), `{ expression: 'NaN * x', denominator: null, coefficients: [ 0, NaN ] }`],
  [() => math.rationalize(`x + "2"`, true), `{ expression: 'x + 2', denominator: null, coefficients: [ 2, 1 ] }`],
  [() => math.rationalize(`"2" * x`, true), `{ expression: '2 * x', denominator: null, coefficients: [ 0, 2 ] }`],
  [() => math.rationalize(`x + "a"`, true), `throws Error: Cannot convert "a" to a number`],
  [() => math.rationalize(`x + true`, true), `{ expression: 'x + 1', denominator: null, coefficients: [ 1, 1 ] }`],
  [() => math.rationalize(`x + null`, true), `throws TypeError: Unexpected type of argument in function isZero (expected: number or Complex or BigNumber or bigint or Fraction or Unit or Array or Matrix or string or boolean, actual: identifier | null, index: 0)`],
  [() => math.rationalize(`x + 2 i`, true), `{ expression: 'x + 2 i', denominator: null, coefficients: [] }`],
  [() => math.rationalize(`x + [1]`, true), `throws Error: type ArrayNode is not allowed in polynomial expression`],
  [() => math.rationalize(`4 / x`, true), `{ expression: '4 / x', denominator: 'x', coefficients: [ 4 ] }`],
  [() => math.rationalize(`x / (2 x - 7)`, true), `{ expression: 'x / (2 * x - 7)', denominator: '2 * x - 7', coefficients: [ 0, 1 ] }`]
]

// the other ways to call it: a tree, a scope, without details, from an expression
const callForms = [
  [() => math.rationalize(math.parse(`(x + 1)^2`)), `'x ^ 2 + 2 * x + 1'`],
  [() => math.rationalize(`x^2 + y`, { y: 3 }), `'x ^ 2 + 3'`],
  [() => math.rationalize(`x^n`, { n: 2 }, true), `{ expression: 'x ^ 2', denominator: null, coefficients: [ 0, 0, 1 ] }`],
  [() => math.rationalize(`x^n`, { n: 2.5 }, true), `throws Error: There is a non-integer exponent`],
  [() => math.rationalize(`x^n`, { n: `3` }, true), `{ expression: 'x ^ 3', denominator: null, coefficients: [ 0, 0, 0, 1 ] }`],
  [() => math.rationalize(`(x + 1)^n`, { n: math.bignumber(2) }, true), `{ expression: 'x ^ 2 + 2 * x + 1', denominator: null, coefficients: [ 1, 2, 1 ] }`],
  [() => math.rationalize(`x + n`, { n: math.fraction(1, 3) }, true), `{ expression: 'x + 0.3333333333333333', denominator: null, coefficients: [ 0.3333333333333333, 1 ] }`],
  [() => math.rationalize(`x + n`, { n: 7n }, true), `{ expression: 'x + 7', denominator: null, coefficients: [ 7, 1 ] }`],
  [() => math.evaluate(`rationalize("(x + 1)^2 / x")`), `'(x ^ 2 + 2 * x + 1) / x'`]
]

// constants in a tree that hold a value the parser does not write
const nodeValues = [
  [() => math.rationalize(power(-2), true), `throws Error: There is a non-integer exponent`],
  [() => math.rationalize(power(3n), true), `{ expression: 'x ^ 3', denominator: null, coefficients: [ 0, 0, 0, 1 ] }`],
  [() => math.rationalize(power(math.bignumber(`2.00000000000000000001`)), true), `{ expression: 'x ^ 2', denominator: null, coefficients: [ 0, 0, 1 ] }`],
  [() => math.rationalize(power(math.fraction(3, 1)), true), `{ expression: 'x ^ 3', denominator: null, coefficients: [ 0, 0, 0, 1 ] }`],
  [() => math.rationalize(power(math.fraction(5, 2)), true), `throws Error: There is a non-integer exponent`],
  [() => math.rationalize(power(math.complex(2, 0)), true), `{ expression: 'x ^ 2', denominator: null, coefficients: [ 0, 0, 1 ] }`],
  [() => math.rationalize(power(math.unit(`2 cm`)), true), `throws TypeError: Unexpected type of argument in function equalScalar (expected: Unit, actual: number, index: 1)`],
  [() => math.rationalize(power([2]), true), `{ expression: '1', denominator: null, coefficients: [] }`],
  [() => math.rationalize(sum(-0), true), `{ expression: 'x', denominator: null, coefficients: [ 0, 1 ] }`],
  [() => math.rationalize(sum(-2), true), `{ expression: 'x - 2', denominator: null, coefficients: [ -2, 1 ] }`],
  [() => math.rationalize(sum(12345678901234567890n), true), `{ expression: 'x + 1.2345678901234567e+19', denominator: null, coefficients: [ 12345678901234567000, 1 ] }`],
  [() => math.rationalize(sum(math.bignumber(`0.12345678901234567890123`)), true), `{ expression: 'x + 0.12345678901234568', denominator: null, coefficients: [ 0.12345678901234568, 1 ] }`],
  [() => math.rationalize(sum(math.unit(`2 cm`)), true), `{ expression: 'x + 2', denominator: null, coefficients: [ 2, 1 ] }`],
  [() => math.rationalize(sum(new Date(5)), true), `throws TypeError: Unexpected type of argument in function isZero (expected: number or Complex or BigNumber or bigint or Fraction or Unit or Array or Matrix or string or boolean, actual: Date, index: 0)`]
]

// BigNumbers: digits and sizes that a number cannot hold
const bigNumbers = [
  [() => using('BigNumber').rationalize(`x^2`, true), `{ expression: 'x ^ 2', denominator: null, coefficients: [ 0, 0, 1 ] }`],
  [() => using('BigNumber').rationalize(`x^2.5`, true), `throws Error: There is a non-integer exponent`],
  [() => using('BigNumber').rationalize(`x^2.00000000000000000001`, true), `{ expression: 'x ^ 2', denominator: null, coefficients: [ 0, 0, 1 ] }`],
  [() => using('BigNumber').rationalize(`x^1e-400`, true), `{ expression: '1', denominator: null, coefficients: [] }`],
  [() => using('BigNumber').rationalize(`x^1e-400 + y`, true), `{ expression: 'y + 1', denominator: null, coefficients: [ 1, 1 ] }`],
  [() => using('BigNumber').rationalize(`x^1e400 + y`, true), `throws Error: There is a non-integer exponent`],
  [() => using('BigNumber').rationalize(`(x + 1)^3`, true), `{ expression: 'x ^ 3 + 3 * x ^ 2 + 3 * x + 1', denominator: null, coefficients: [ 1, 3, 3, 1 ] }`],
  [() => using('BigNumber').rationalize(`(x + 1)^1.99999999999999999999`, true), `{ expression: 'x ^ 2 + 2 * x + 1', denominator: null, coefficients: [ 1, 2, 1 ] }`],
  [() => using('BigNumber').rationalize(`x / 3 + 0.12345678901234567890123`, true), `{ expression: '0.3333333333333333 * x + 0.12345678901234568', denominator: null, coefficients: [ 0.12345678901234568, 0.3333333333333333 ] }`],
  [() => using('BigNumber').rationalize(`1e400 x + 1e-400`, true), `{ expression: 'Infinity * x', denominator: null, coefficients: [ 0, Infinity ] }`]
]

// bigints
const bigints = [
  [() => using('bigint').rationalize(`(x + 1)^2`, true), `{ expression: 'x ^ 2 + 2 * x + 1', denominator: null, coefficients: [ 1, 2, 1 ] }`],
  [() => using('bigint').rationalize(`x^2.5`, true), `throws Error: There is a non-integer exponent`],
  [() => using('bigint').rationalize(`(x + 1)^(5 / 2)`, true), `{ expression: 'x ^ 2 + 2 * x + 1', denominator: null, coefficients: [ 1, 2, 1 ] }`],
  [() => using('bigint').rationalize(`x^9007199254740993 + y`, true), `throws TypeError: Cannot implicitly convert bigint to number: value exceeds the max safe integer value (value: 9007199254740993)`],
  [() => using('bigint').rationalize(`x + 12345678901234567890`, true), `{ expression: 'x + 1.2345678901234567e+19', denominator: null, coefficients: [ 12345678901234567000, 1 ] }`]
]

// Fractions
const fractions = [
  [() => using('Fraction').rationalize(`(x + 1)^3`, true), `{ expression: 'x ^ 3 + 3 * x ^ 2 + 3 * x + 1', denominator: null, coefficients: [ 1, 3, 3, 1 ] }`],
  [() => using('Fraction').rationalize(`x^2.5`, true), `throws Error: There is a non-integer exponent`],
  [() => using('Fraction').rationalize(`x / 3 + 0.5`, true), `{ expression: '0.3333333333333333 * x + 0.5', denominator: null, coefficients: [ 0.5, 0.3333333333333333 ] }`],
  [() => using('Fraction').rationalize(`x^2.00000000000000000001`, true), `{ expression: 'x ^ 2', denominator: null, coefficients: [ 0, 0, 1 ] }`]
]

const rows = [
  ...exponents, ...otherExponents, ...expandedPowers, ...coefficients, ...callForms,
  ...nodeValues, ...bigNumbers, ...bigints, ...fractions
]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
