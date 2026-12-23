// Records what bitwise and does in expressions (src/expression/transform/bitAnd.transform.js).
// `x & y` and `bitAnd(x, y)` check the first operand before they evaluate the second one.
// The function math.bitAnd does not go through that check, so all calls here are expressions.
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

const { bignumber, complex, fraction, matrix, sparse, unit } = math

// the operator, with operands that are variables in the scope
const and = (x, y) => math.evaluate('x & y', { x, y })

// a BigNumber prints like a number, so record the type next to the value
const typed = (value) => [math.typeOf(value), value]

// a sparse matrix prints with its internals, so record its type and values
const values = (value) => [math.typeOf(value), value.valueOf()]

// whether the second operand is evaluated, also when the call throws
function evaluatesSecond (x) {
  const scope = { x }
  try {
    math.evaluate('x & (second = 3)', scope)
  } catch (err) {}
  return 'second' in scope
}

// an expression on a new instance with another configuration
const evaluateWith = (config, expr) => typed(math.create(config).evaluate(expr))

// the errors of bitAnd itself for operands that it does not support
const noSignature = 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)'
const noFraction = 'throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.'

// numbers and booleans
const numbers = [
  [() => and(5, 3), `1`],
  [() => and(-5, 3), `3`],
  [() => and(0, 3), `0`],
  [() => and(-0, 3), `0`],
  [() => and(1.5, 3), `throws Error: Integers expected in function bitAnd`],
  [() => and(NaN, 3), `NaN`],
  [() => and(Infinity, 3), `throws Error: Integers expected in function bitAnd`],
  [() => and(true, 3), `1`],
  [() => and(false, 3), `0`]
]

// strings that JavaScript reads as a number
const numericStrings = [
  [() => and(`5`, 3), `1`],
  [() => and(` 5 `, 3), `1`],
  [() => and(`0x1f`, 3), `3`],
  [() => and(`0`, 3), `0`],
  [() => and(``, 3), `0`],
  [() => and(` `, 3), `0`],
  [() => and(`1.5`, 3), `throws Error: Integers expected in function bitAnd`],
  [() => and(`Infinity`, 3), `throws Error: Integers expected in function bitAnd`]
]

// strings that are no number
const otherStrings = [
  [() => and(`ab`, 3), `NaN`],
  [() => and(`NaN`, 3), `NaN`],
  [() => and(`true`, 3), `NaN`],
  [() => and(`5n`, 3), `NaN`],
  [() => and(`5 cm`, 3), `NaN`]
]

// null and undefined
const empty = [
  [() => and(null, 3), noSignature],
  [() => and(undefined, 3), `NaN`]
]

// bigint
const bigints = [
  [() => and(5n, 3n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => and(0n, 3n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => and(-5n, 3n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => and(2n ** 70n + 1n, 3n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => and(5n, 3), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => and(5n, 1.5), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => and(5n, bignumber(3)), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => and(5n, `ab`), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => and(5n, [1n, 2n]), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => and(5, 3n), `1`],
  [() => and([5n, 0n], 3n), `[ 1n, 0n ]`]
]

// BigNumber
const bignumbers = [
  [() => typed(and(bignumber(5), 3)), `[ 'BigNumber', 1 ]`],
  [() => typed(and(bignumber(0), 3)), `[ 'BigNumber', 0 ]`],
  [() => typed(and(bignumber(1.5), 3)), `throws Error: Integers expected in function bitAnd`],
  [() => typed(and(bignumber(Infinity), 3)), `[ 'BigNumber', 3 ]`],
  [() => typed(and(bignumber(`1e400`), 0)), `[ 'BigNumber', 0 ]`],
  [() => typed(and(bignumber(NaN), 3)), `[ 'number', NaN ]`],
  [() => typed(and(bignumber(NaN), bignumber(3))), `[ 'number', NaN ]`],
  [() => typed(and(bignumber(NaN), 1.5)), `[ 'number', NaN ]`],
  [() => typed(and(bignumber(NaN), `ab`)), `[ 'number', NaN ]`],
  [() => typed(and(bignumber(NaN), [1, 2])), `[ 'number', NaN ]`],
  [() => typed(and(3, bignumber(NaN))), `[ 'BigNumber', NaN ]`]
]

// other math types: a fraction and a real complex number have a numeric value
const mathTypes = [
  [() => and(fraction(5), 3), noFraction],
  [() => and(fraction(0), 3), noFraction],
  [() => and(complex(5, 0), 3), noSignature],
  [() => and(complex(2, 3), 3), `NaN`],
  [() => and(complex(NaN, NaN), 3), `NaN`],
  [() => and(unit(5, `cm`), 3), `NaN`],
  [() => and(unit(`cm`), 3), `NaN`],
  [() => and(new math.Range(0, 3), 3), `NaN`],
  [() => and(math.index(1), 3), `NaN`],
  [() => and(math.evaluate(`1; 2`), 3), `NaN`],
  [() => and(math.parse(`5`), 3), noSignature],
  [() => and(math.parse(`x`), 3), `NaN`],
  [() => and(math.chain(5), 3), noSignature],
  [() => and(math.chain(5n), 3), `throws TypeError: Cannot convert a BigInt value to a number`]
]

// arrays and matrices skip the check, also when they hold or look like NaN
const collections = [
  [() => and([5, 6], 3), `[ 1, 2 ]`],
  [() => and([], 3), `[]`],
  [() => and([NaN], 3), `throws Error: Integers expected in function bitAnd`],
  [() => and([`ab`], 3), `throws Error: Cannot convert "ab" to a number`],
  [() => values(and(matrix([5, 6]), 3)), `[ 'DenseMatrix', [ 1, 2 ] ]`],
  [() => values(and(sparse([[5, 0]]), 3)), `[ 'SparseMatrix', [ [ 1, 0 ] ] ]`]
]

// other JavaScript values
const objects = [
  [() => and({ a: 1 }, 3), `NaN`],
  [() => and({ valueOf: () => 5 }, 3), noSignature],
  [() => and({ valueOf: () => NaN }, 3), `NaN`],
  [() => and({ valueOf: () => 5n }, 3), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => and({ valueOf: () => ({}), toString: () => ({}) }, 3), `throws TypeError: Cannot convert object to primitive value`],
  [() => and(Object(5), 3), noSignature],
  [() => and(Object(NaN), 3), `NaN`],
  [() => and(new Date(5), 3), noSignature],
  [() => and(new Date(NaN), 3), `NaN`],
  [() => and(new Map(), 3), `NaN`],
  [() => and(/5/, 3), `NaN`],
  [() => and(x => x, 3), `NaN`],
  [() => and(Symbol(`s`), 3), `throws TypeError: Cannot convert a Symbol value to a number`]
]

// a first operand that is not a number, with other kinds of second operand
const seconds = [
  [() => and(NaN, `ab`), `NaN`],
  [() => and(NaN, 3n), `NaN`],
  [() => and(NaN, [1, 2]), `NaN`],
  [() => and(NaN, []), `NaN`],
  [() => and(`ab`, [1, 2]), `NaN`],
  [() => and(`ab`, []), `NaN`],
  [() => and(`ab`, sparse([[1, 0]])), `NaN`],
  [() => and(undefined, []), `NaN`],
  [() => and(undefined, undefined), `NaN`],
  [() => and(unit(`cm`), [1, 2]), `NaN`],
  [() => and(complex(2, 3), complex(2, 3)), `NaN`]
]

// the check is only for the first operand
const swapped = [
  [() => and(3, NaN), `throws Error: Integers expected in function bitAnd`],
  [() => and(3, `ab`), `throws Error: Cannot convert "ab" to a number`],
  [() => and(0, `ab`), `0`]
]

// whether the second operand is evaluated
const lazy = [
  [() => evaluatesSecond(5), `true`],
  [() => evaluatesSecond(0), `false`],
  [() => evaluatesSecond(NaN), `false`],
  [() => evaluatesSecond(`5`), `true`],
  [() => evaluatesSecond(`ab`), `false`],
  [() => evaluatesSecond(undefined), `false`],
  [() => evaluatesSecond(null), `true`],
  [() => evaluatesSecond(5n), `false`],
  [() => evaluatesSecond(bignumber(NaN)), `false`],
  [() => evaluatesSecond(unit(`cm`)), `false`],
  [() => evaluatesSecond([NaN]), `true`],
  [() => math.evaluate(`NaN & missing`), `NaN`],
  [() => math.evaluate(`"ab" & missing`), `NaN`],
  [() => math.evaluate(`5 & missing`), `throws Error: Undefined symbol missing`]
]

// operands written in the expression, and the ways to call the function in one
const expressions = [
  [() => math.evaluate(`2 cm & 3`), `NaN`],
  [() => math.evaluate(`0 / 0 & 3`), `NaN`],
  [() => math.evaluate(`bitAnd("ab", 3)`), `NaN`],
  [() => math.evaluate(`bitAnd("ab")`), `NaN`],
  [() => math.evaluate(`bitAnd(5)`), `throws TypeError: Cannot read properties of undefined (reading 'compile')`],
  [() => math.evaluate(`bitAnd("ab", 3, 1)`), `NaN`],
  [() => math.evaluate(`"ab" & 3 & 1`), `NaN`],
  [() => math.evaluate(`bigint(5) & bigint(3)`), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`f(x) = x & 3`)(`ab`), `NaN`],
  [() => math.evaluate(`map(["5", "ab"], f(x) = bitAnd(x, 3))`).valueOf(), `[ 1, NaN ]`]
]

// the configuration decides the type of the numbers in an expression
const configs = [
  [() => evaluateWith({ number: `bigint` }, `5 & 3`), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => evaluateWith({ number: `bigint` }, `0 & 3`), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => evaluateWith({ number: `BigNumber` }, `5 & 3`), `[ 'BigNumber', 1 ]`],
  [() => evaluateWith({ number: `BigNumber` }, `0 / 0 & 3`), `[ 'number', NaN ]`],
  [() => evaluateWith({ number: `Fraction` }, `5 & 3`), noFraction]
]

for (const [call, expected] of [
  ...numbers, ...numericStrings, ...otherStrings, ...empty, ...bigints, ...bignumbers, ...mathTypes,
  ...collections, ...objects, ...seconds, ...swapped, ...lazy, ...expressions, ...configs
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
