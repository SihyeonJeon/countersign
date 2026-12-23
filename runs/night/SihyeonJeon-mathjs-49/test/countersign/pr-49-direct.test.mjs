// Records how rationalize reads the value of a ConstantNode. Through the public entry
// simplify first converts or refuses most values that are not a number, so here
// createRationalize gets a simplify that returns the expression as it is.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'
import { createRationalize } from '../../src/function/algebra/rationalize.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

function rat (expr) {
  const rationalize = createRationalize({ ...math, mathWithTransform: math, simplify: node => node })
  const result = rationalize(expr, {}, true)
  return [result.expression.toString(), result.coefficients]
}

const operator = (op, fn, ...args) => new math.OperatorNode(op, fn, args)
const symbol = name => new math.SymbolNode(name)

// x ^ value: the integer check, then the exponent of the polynomial
const xPow = value => rat(operator('^', 'pow', symbol('x'), new math.ConstantNode(value)))
// x + value: the constant term
const xPlus = value => rat(operator('+', 'add', symbol('x'), new math.ConstantNode(value)))
// (x + y) ^ value: the integer check, then the expansion; two variables have no coefficients
const sumPow = value => rat(operator('^', 'pow', operator('+', 'add', symbol('x'), symbol('y')), new math.ConstantNode(value)))[0]

// numbers and number types as exponent
const exponents = [
  [() => xPow(1), `[ 'x', [ 0, 1 ] ]`],
  [() => xPow(0), `throws Error: Non-integer exponent is not allowed`],
  [() => xPow(-0), `throws Error: Non-integer exponent is not allowed`],
  [() => xPow(-2), `throws Error: Non-integer exponent is not allowed`],
  [() => xPow(2.5), `throws Error: There is a non-integer exponent`],
  [() => xPow(-1n), `throws Error: Non-integer exponent is not allowed`],
  [() => xPow(math.bignumber(2.5)), `throws Error: There is a non-integer exponent`],
  [() => xPow(math.fraction(5, 2)), `throws Error: There is a non-integer exponent`],
  [() => xPow(math.fraction(7, 3)), `[ 'x ^ 2', [ 0, 0, 1 ] ]`],
  [() => xPow(math.fraction(1, 3)), `throws Error: Non-integer exponent is not allowed`],
  [() => xPow(math.unit(`5cm`)), `[ 'x ^ 5', [ 0, 0, 0, 0, 0, 1 ] ]`]
]

// strings as exponent: the number at the start counts
const stringExponents = [
  [() => xPow(`3abc`), `[ 'x ^ 3', [ 0, 0, 0, 1 ] ]`],
  [() => xPow(`\n\t3`), `[ 'x ^ 3', [ 0, 0, 0, 1 ] ]`],
  [() => xPow(`2,5`), `[ 'x ^ 2', [ 0, 0, 1 ] ]`],
  [() => xPow(`2.5`), `throws Error: There is a non-integer exponent`],
  [() => xPow(`0b11`), `throws Error: Non-integer exponent is not allowed`],
  [() => xPow(`abc`), `throws Error: There is a non-integer exponent`],
  [() => xPow(``), `throws Error: There is a non-integer exponent`]
]

// other values as exponent: converted to a string first
const otherExponents = [
  [() => xPow(true), `throws Error: There is a non-integer exponent`],
  [() => xPow(null), `throws Error: There is a non-integer exponent`],
  [() => xPow(undefined), `throws Error: There is a non-integer exponent`],
  [() => xPow([3, 5]), `[ 'x ^ 3', [ 0, 0, 0, 1 ] ]`],
  [() => xPow([]), `throws Error: There is a non-integer exponent`],
  [() => xPow({ valueOf: () => 3 }), `throws Error: There is a non-integer exponent`],
  [() => xPow({ toString: () => `3` }), `[ 'x ^ 3', [ 0, 0, 0, 1 ] ]`],
  [() => xPow({ toString () { throw new RangeError(`no text`) } }), `throws RangeError: no text`],
  [() => xPow(Object.create(null)), `throws TypeError: Cannot convert object to primitive value`],
  [() => xPow(Symbol(`x`)), `throws TypeError: Cannot convert a Symbol value to a string`]
]

// power of a sum: no expansion below 2, one product per step above it
const expansions = [
  [() => sumPow(1), `'(x + y) ^ 1'`],
  [() => sumPow(-2), `'(x + y) ^ -2'`],
  [() => sumPow(2), `'(x + y) * (x + y)'`],
  [() => sumPow(3), `'(x + y) * (x + y) * (x + y)'`],
  [() => sumPow(3n), `'(x + y) * (x + y) * (x + y)'`],
  [() => sumPow(math.bignumber(3)), `'(x + y) * (x + y) * (x + y)'`],
  [() => sumPow(math.fraction(7, 3)), `'(x + y) * (x + y)'`],
  [() => sumPow(`3abc`), `'(x + y) * (x + y) * (x + y)'`],
  [() => sumPow(`0x10`), `'(x + y) ^ "0x10"'`],
  [() => sumPow([2, 5]), `'(x + y) * (x + y)'`],
  [() => sumPow(true), `throws Error: There is a non-integer exponent`]
]

// constant term: not checked, so what is not a number becomes NaN
const terms = [
  [() => rat(new math.ConstantNode(`3abc`)), `[ '"3abc"', [] ]`],
  [() => xPlus(-0), `[ 'x', [ 0, 1 ] ]`],
  [() => xPlus(10n ** 21n), `[ 'x + 1e+21', [ 1e+21, 1 ] ]`],
  [() => xPlus(math.bignumber(`0.3333333333333333333333`)), `[ 'x + 0.3333333333333333', [ 0.3333333333333333, 1 ] ]`],
  [() => xPlus(math.fraction(7, 3)), `[ 'x + 2', [ 2, 1 ] ]`],
  [() => xPlus(math.fraction(-7, 3)), `[ 'x - 2', [ -2, 1 ] ]`],
  [() => xPlus(`3abc`), `[ 'x + 3', [ 3, 1 ] ]`],
  [() => xPlus(`.5`), `[ 'x + 0.5', [ 0.5, 1 ] ]`],
  [() => xPlus(`1_000`), `[ 'x + 1', [ 1, 1 ] ]`],
  [() => xPlus(`-Infinity`), `[ 'x - Infinity', [ -Infinity, 1 ] ]`],
  [() => xPlus(``), `[ 'x + NaN', [ NaN, 1 ] ]`],
  [() => xPlus(true), `[ 'x + NaN', [ NaN, 1 ] ]`],
  [() => xPlus(null), `[ 'x + NaN', [ NaN, 1 ] ]`],
  [() => xPlus([2, 5]), `[ 'x + 2', [ 2, 1 ] ]`],
  [() => xPlus({}), `[ 'x + NaN', [ NaN, 1 ] ]`],
  [() => xPlus(Symbol(`x`)), `throws TypeError: Cannot convert a Symbol value to a string`]
]

for (const [call, expected] of [...exponents, ...stringExponents, ...otherExponents, ...expansions, ...terms]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
