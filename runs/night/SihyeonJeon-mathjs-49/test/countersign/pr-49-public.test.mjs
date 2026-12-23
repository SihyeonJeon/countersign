// Records what rationalize does with the constants of an expression
// (src/function/algebra/rationalize.js): the check that an exponent is an integer,
// the expansion of a power of a sum, and the coefficients of a polynomial.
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

// the resulting expression as text, with the coefficients of its numerator
function rat (expr, scope = {}, instance = math) {
  const result = instance.rationalize(expr, scope, true)
  return [result.expression.toString(), result.coefficients]
}

// the same on an instance that parses numbers as another type
const as = (number, expr) => rat(expr, {}, math.create({ number }))

// nodes that hold a value the parser does not make itself
const constant = value => new math.ConstantNode(value)
const operator = (op, fn, ...args) => new math.OperatorNode(op, fn, args)
const x = () => new math.SymbolNode('x')
const xPow = value => rat(operator('^', 'pow', x(), constant(value)))
const xPlus = value => rat(operator('+', 'add', x(), constant(value)))
const sumPow = value => rat(operator('^', 'pow', operator('+', 'add', x(), constant(1)), constant(value)))

// exponent of a variable: integer, not an integer, not a constant
const exponents = [
  [() => rat(`x^0`), `[ '1', [] ]`],
  [() => rat(`x^1`), `[ 'x', [ 0, 1 ] ]`],
  [() => rat(`x^2`), `[ 'x ^ 2', [ 0, 0, 1 ] ]`],
  [() => rat(`x^3.0`), `[ 'x ^ 3', [ 0, 0, 0, 1 ] ]`],
  [() => rat(`x^(1+1)`), `[ 'x ^ 2', [ 0, 0, 1 ] ]`],
  [() => rat(`x^0b11`), `[ 'x ^ 3', [ 0, 0, 0, 1 ] ]`],
  [() => rat(`x^2.0000000000000000001`), `[ 'x ^ 2', [ 0, 0, 1 ] ]`],
  [() => rat(`x^2.5`), `throws Error: There is a non-integer exponent`],
  [() => rat(`x^(7/3)`), `throws Error: There is a non-integer exponent`],
  [() => rat(`x^1e-7`), `throws Error: There is a non-integer exponent`],
  [() => rat(`x^-1`), `[ '1 / x', [ 1 ] ]`],
  [() => rat(`x^-2`), `throws Error: There is a non-integer exponent`],
  [() => rat(`x^NaN`), `throws Error: There is a non-integer exponent`],
  [() => rat(`x^Infinity`), `throws Error: There is a non-integer exponent`],
  [() => rat(`x^true`), `[ 'x', [ 0, 1 ] ]`],
  [() => rat(`x^"2"`), `[ 'x ^ 2', [ 0, 0, 1 ] ]`],
  [() => rat(`x^"a"`), `throws Error: Cannot convert "a" to a number`],
  [() => rat(`x^[2]`), `throws Error: There is a non-integer exponent`],
  [() => rat(`x^y`), `throws Error: There is a non-integer exponent`],
  [() => rat(`2^x`), `throws Error: There is a non-integer exponent`]
]

// power of something that is not a single variable: expanded from exponent 2 on
const powers = [
  [() => rat(`(x+1)^0`), `[ '1', [] ]`],
  [() => rat(`(x+1)^1`), `[ 'x + 1', [ 1, 1 ] ]`],
  [() => rat(`(x+1)^2`), `[ 'x ^ 2 + 2 * x + 1', [ 1, 2, 1 ] ]`],
  [() => rat(`(x+1)^3`), `[ 'x ^ 3 + 3 * x ^ 2 + 3 * x + 1', [ 1, 3, 3, 1 ] ]`],
  [() => rat(`(x+1)^2.5`), `throws Error: There is a non-integer exponent`],
  [() => rat(`(x+1)^-2`), `throws Error: There is a non-integer exponent`],
  [() => rat(`(2x)^3`), `[ '8 * x ^ 3', [ 0, 0, 0, 8 ] ]`],
  [() => rat(`(-x)^2`), `[ 'x ^ 2', [ 0, 0, 1 ] ]`],
  [() => rat(`(-x)^3`), `throws Error: Invalid ^ placing`],
  [() => rat(`((x+1)^2)^2`), `[ 'x ^ 4 + 4 * x ^ 3 + 6 * x ^ 2 + 4 * x + 1', [ 1, 4, 6, 4, 1 ] ]`],
  [() => rat(`(x*y)^2`), `[ 'y ^ 2 * x ^ 2', [] ]`],
  [() => rat(`(x+1)^2/(x-1)^3`), `[\n  '(x ^ 2 + 2 * x + 1) / (x ^ 3 - 3 * x ^ 2 + 3 * x - 1)',\n  [ 1, 2, 1 ]\n]`]
]

// constant term and coefficient of the variable
const coefficients = [
  [() => rat(`5`), `[ '5', [] ]`],
  [() => rat(`x-x`), `[ '0', [ 0, 0 ] ]`],
  [() => rat(`-x^2+3x-4`), `[ '-x ^ 2 + 3 * x - 4', [ -4, 3, -1 ] ]`],
  [() => rat(`2.5x+0.5`), `[ '2.5 * x + 0.5', [ 0.5, 2.5 ] ]`],
  [() => rat(`1e-7x+1`), `[ '1e-7 * x + 1', [ 1, 1e-7 ] ]`],
  [() => rat(`1e21x+3`), `[ '1e+21 * x + 3', [ 3, 1e+21 ] ]`],
  [() => rat(`x/3`), `[ '0.3333333333333333 * x', [ 0, 0.3333333333333333 ] ]`],
  [() => rat(`x+9007199254740993`), `[ 'x + 9.007199254740992e+15', [ 9007199254740992, 1 ] ]`],
  [() => rat(`x+NaN`), `[ 'x + NaN', [ NaN, 1 ] ]`],
  [() => rat(`x-Infinity`), `[ 'x - Infinity', [ -Infinity, 1 ] ]`],
  [() => rat(`x+true`), `[ 'x + 1', [ 1, 1 ] ]`],
  [() => rat(`x+"3"`), `[ 'x + 3', [ 3, 1 ] ]`],
  [() => rat(`(x+1)/(x^2-1)`), `[ '(x + 1) / (x ^ 2 - 1)', [ 1, 1 ] ]`]
]

// other ways to call: a node, no details, from an expression, values from the scope
const calls = [
  [() => rat(math.parse(`(x+1)^2`)), `[ 'x ^ 2 + 2 * x + 1', [ 1, 2, 1 ] ]`],
  [() => math.rationalize(`(x+1)^2`).toString(), `'x ^ 2 + 2 * x + 1'`],
  [() => math.rationalize(`3x^2`, true).coefficients, `[ 0, 0, 3 ]`],
  [() => math.evaluate(`rationalize("(x+1)^2")`).toString(), `'x ^ 2 + 2 * x + 1'`],
  [() => rat(`x^n`, { n: 2 }), `[ 'x ^ 2', [ 0, 0, 1 ] ]`],
  [() => rat(`x^n`, { n: 2.5 }), `throws Error: There is a non-integer exponent`],
  [() => rat(`(x+a)^n`, { a: 1n, n: 2n }), `[ 'x ^ 2 + 2 * x + 1', [ 1, 2, 1 ] ]`]
]

// numbers parsed as BigNumber, bigint and Fraction
const numberTypes = [
  [() => as(`BigNumber`, `(x+1)^3`), `[ 'x ^ 3 + 3 * x ^ 2 + 3 * x + 1', [ 1, 3, 3, 1 ] ]`],
  [() => as(`BigNumber`, `x^2.5`), `throws Error: There is a non-integer exponent`],
  [() => as(`BigNumber`, `x+0.1+0.2`), `[ 'x + 0.3', [ 0.3, 1 ] ]`],
  [() => as(`bigint`, `(x+1)^3`), `[ 'x ^ 3 + 3 * x ^ 2 + 3 * x + 1', [ 1, 3, 3, 1 ] ]`],
  [() => as(`bigint`, `x^2.5`), `throws Error: There is a non-integer exponent`],
  [() => as(`bigint`, `x^(7/3)`), `[ 'x ^ 2', [ 0, 0, 1 ] ]`],
  [() => as(`bigint`, `x+2/3`), `[ 'x', [ 0, 1 ] ]`],
  [() => as(`Fraction`, `(x+1)^3`), `[ 'x ^ 3 + 3 * x ^ 2 + 3 * x + 1', [ 1, 3, 3, 1 ] ]`],
  [() => as(`Fraction`, `x^(7/3)`), `throws Error: There is a non-integer exponent`],
  [() => as(`Fraction`, `x+1/3`), `[ 'x + 0.3333333333333333', [ 0.3333333333333333, 1 ] ]`]
]

// nodes made by hand with a value of another type
const nodes = [
  [() => xPow(-2), `throws Error: There is a non-integer exponent`],
  [() => xPlus(-2), `[ 'x - 2', [ -2, 1 ] ]`],
  [() => xPow(3n), `[ 'x ^ 3', [ 0, 0, 0, 1 ] ]`],
  [() => xPow(math.bignumber(`2.00000000000000000000001`)), `[ 'x ^ 2', [ 0, 0, 1 ] ]`],
  [() => sumPow(math.fraction(3)), `[ 'x ^ 3 + 3 * x ^ 2 + 3 * x + 1', [ 1, 3, 3, 1 ] ]`],
  [() => xPow(math.complex(0, 2)), `[ 'x ^ 2', [ 0, 0, 1 ] ]`],
  [() => xPlus(math.complex(0, 2)), `[ 'x + 2', [ 2, 1 ] ]`],
  [() => xPlus(math.unit(`5cm`)), `[ 'x + 5', [ 5, 1 ] ]`],
  [() => xPow(` 3 `), `[ 'x ^ 3', [ 0, 0, 0, 1 ] ]`],
  [() => xPow(`0x10`), `throws Error: Non-integer exponent is not allowed`],
  [() => sumPow(`0x10`), `throws Error: Invalid + placing`],
  [() => xPlus(`0x10`), `[ 'x', [ 0, 1 ] ]`],
  [() => xPlus(`3abc`), `throws Error: Cannot convert "3abc" to a number`],
  [() => xPow(Symbol(`x`)), `throws TypeError: Cannot convert a Symbol value to a string`],
  [() => xPlus(Object.create(null)), `throws TypeError: value.toString is not a function`]
]

for (const [call, expected] of [...exponents, ...powers, ...coefficients, ...calls, ...numberTypes, ...nodes]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
