/* eslint-disable quotes */
// Records how `x | y` and bitOr(x, y) in the expression parser treat their first
// argument: the NaN check decides between returning NaN and going on to bitOr.
import assert from 'node:assert/strict'
import test from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const outcome = (call) => {
  try {
    return inspect(call(), { compact: true, breakLength: Infinity })
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// bigint as first argument, with each type of second argument
const bigints = [
  [() => math.evaluate(`x | y`, { x: 5n, y: 2n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`bitOr(x, y)`, { x: 5n, y: 2n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`bigint(5) | bigint(2)`), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | y`, { x: 0n, y: 2n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | y`, { x: -1n, y: 2n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | missing`, { x: -1n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | y`, { x: 2n ** 64n, y: 1n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | y`, { x: 10n ** 400n, y: 1n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | 2`, { x: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | 2`, { x: 2n ** 64n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | 1.5`, { x: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | NaN`, { x: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | true`, { x: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | "2"`, { x: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | "abc"`, { x: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | bignumber(2)`, { x: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | fraction(2)`, { x: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | 2i`, { x: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | null`, { x: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | [1, 2]`, { x: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | y`, { x: 5n, y: [1n, 2n] }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | sparse([[1, 0]])`, { x: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | missing`, { x: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`bitOr(x)`, { x: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`]
]

// bigint elsewhere: second argument, or inside a collection, which skips the check
const bigintsElsewhere = [
  [() => math.evaluate(`5 | y`, { y: 2n }), `7`],
  [() => math.evaluate(`NaN | y`, { y: 2n }), `NaN`],
  [() => math.evaluate(`x | y`, { x: [5n], y: 2n }), `[ 7n ]`]
]

// bigint reaching the operator by other routes, and instances that parse numbers as another type
const routes = [
  [() => math.compile(`x | y`).evaluate(new Map([[`x`, 5n], [`y`, 2n]])), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`f(x) = x | bigint(2); f(bigint(5))`).valueOf(), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`map(x, f(v) = v | v)`, { x: [5n] }), `throws TypeError: Function map cannot apply callback arguments to function f: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`{ f: bitOr }.f(x, x)`, { x: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.create({ number: `bigint` }).evaluate(`5 | 2`), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.create({ number: `bigint` }).evaluate(`-1 | 2`), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.create({ number: `bigint` }).evaluate(`1.5 | 2`), `throws Error: Integers expected in function bitOr`],
  [() => math.create({ number: `bigint` }).evaluate(`NaN | 2`), `NaN`],
  [() => math.create({ number: `bigint` }).evaluate(`[5] | 2`), `DenseMatrix { _data: [ 7n ], _size: [ 1 ], _datatype: undefined }`],
  [() => math.create({ number: `BigNumber` }).evaluate(`5 | 2`), `7`],
  [() => math.create({ number: `Fraction` }).evaluate(`5 | 2`), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => math.bitOr(5n, 2n), `7n`],
  [() => math.bitOr(NaN, 2), `throws Error: Integers expected in function bitOr`]
]

// numbers; NaN, -1 and true return before the second argument is evaluated
const numbers = [
  [() => math.evaluate(`5 | 2`), `7`],
  [() => math.evaluate(`x | 0`, { x: -0 }), `0`],
  [() => math.evaluate(`-5 | 2`), `-5`],
  [() => math.evaluate(`1.5 | 2`), `throws Error: Integers expected in function bitOr`],
  [() => math.evaluate(`2^32 | 1`), `1`],
  [() => math.evaluate(`Infinity | 2`), `throws Error: Integers expected in function bitOr`],
  [() => math.evaluate(`-Infinity | 2`), `throws Error: Integers expected in function bitOr`],
  [() => math.evaluate(`NaN | 2`), `NaN`],
  [() => math.evaluate(`5 | NaN`), `throws Error: Integers expected in function bitOr`],
  [() => math.evaluate(`NaN | missing`), `NaN`],
  [() => math.evaluate(`-1 | missing`), `-1`],
  [() => math.evaluate(`5 | missing`), `throws Error: Undefined symbol missing`],
  [() => math.evaluate(`bitOr(NaN)`), `NaN`],
  [() => math.evaluate(`bitOr(5)`), `throws TypeError: Cannot read properties of undefined (reading 'compile')`],
  [() => math.evaluate(`bitOr()`), `throws TypeError: Cannot read properties of undefined (reading 'compile')`]
]

// booleans, null and undefined
const constants = [
  [() => math.evaluate(`true | missing`), `1`],
  [() => math.evaluate(`true | 2`), `1`],
  [() => math.evaluate(`false | 2`), `2`],
  [() => math.evaluate(`null | 2`), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`],
  [() => math.evaluate(`undefined | 2`), `NaN`]
]

// strings, by what they convert to
const strings = [
  [() => math.evaluate(`"5" | 2`), `7`],
  [() => math.evaluate(`"-1" | 2`), `-1`],
  [() => math.evaluate(`"1.5" | 2`), `throws Error: Integers expected in function bitOr`],
  [() => math.evaluate(`"0x10" | 2`), `18`],
  [() => math.evaluate(`" 5 " | 2`), `7`],
  [() => math.evaluate(`"" | 2`), `2`],
  [() => math.evaluate(`"Infinity" | 2`), `throws Error: Integers expected in function bitOr`],
  [() => math.evaluate(`"5n" | 2`), `NaN`],
  [() => math.evaluate(`"abc" | 2`), `NaN`],
  [() => math.evaluate(`"NaN" | missing`), `NaN`],
  [() => math.evaluate(`"5" | y`, { y: 2n }), `7n`]
]

// the other numeric types of mathjs
const mathTypes = [
  [() => math.evaluate(`bignumber(5) | 2`), `7`],
  [() => math.evaluate(`bignumber(-1) | 2`), `-1`],
  [() => math.evaluate(`bignumber(1.5) | 2`), `throws Error: Integers expected in function bitOr`],
  [() => math.evaluate(`bignumber(NaN) | missing`), `NaN`],
  [() => math.evaluate(`bignumber(Infinity) | 2`), `Infinity`],
  [() => math.evaluate(`bignumber("1e400") == (bignumber("1e400") | 0)`), `true`],
  [() => math.evaluate(`fraction(5) | 2`), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => math.evaluate(`fraction(1, 2) | 2`), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => math.evaluate(`complex(2, 0) | 2`), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`],
  [() => math.evaluate(`2i | 2`), `NaN`],
  [() => math.evaluate(`5 cm | 2`), `NaN`],
  [() => math.evaluate(`unit("5") | 2`), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`]
]

// collections skip the check
const collections = [
  [() => math.evaluate(`[5, 6] | 2`), `DenseMatrix { _data: [ 7, 6 ], _size: [ 2 ], _datatype: undefined }`],
  [() => math.evaluate(`[NaN] | 2`), `throws Error: Integers expected in function bitOr`],
  [() => math.evaluate(`[] | 2`), `DenseMatrix { _data: [], _size: [ 0 ], _datatype: undefined }`],
  [() => math.evaluate(`x | 2`, { x: [5, 6] }), `[ 7, 6 ]`],
  [() => math.evaluate(`sparse([[1, 0]]) | 2`), `DenseMatrix { _data: [ [ 3, 2 ] ], _size: [ 1, 2 ], _datatype: undefined }`]
]

// objects, by what valueOf or toString converts to
const objects = [
  [() => math.evaluate(`{ a: 1 } | 2`), `NaN`],
  [() => math.evaluate(`sin | 2`), `NaN`],
  [() => math.evaluate(`parse("5") | 2`), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`],
  [() => math.evaluate(`parse("x") | 2`), `NaN`],
  [() => math.evaluate(`x | 2`, { x: math.chain(5) }), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`],
  [() => math.evaluate(`x | 2`, { x: math.chain(5n) }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | 2`, { x: new math.ResultSet([5]) }), `NaN`],
  [() => math.evaluate(`x | 2`, { x: new Date(5) }), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`],
  [() => math.evaluate(`x | 2`, { x: new Date(NaN) }), `NaN`],
  [() => math.evaluate(`x | 2`, { x: Object(NaN) }), `NaN`],
  [() => math.evaluate(`x | 2`, { x: Object(5n) }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | 2`, { x: new Uint8Array([5]) }), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`],
  [() => math.evaluate(`x | 2`, { x: new BigInt64Array([5n]) }), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`],
  [() => math.evaluate(`x | 2`, { x: Symbol(`s`) }), `throws TypeError: Cannot convert a Symbol value to a number`],
  [() => math.evaluate(`x | 2`, { x: { valueOf: () => 5 } }), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`],
  [() => math.evaluate(`x | 2`, { x: { valueOf: () => 5n } }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.evaluate(`x | 2`, { x: { valueOf: () => ({}), toString: () => ({}) } }), `throws TypeError: Cannot convert object to primitive value`]
]

const rows = [
  ...bigints, ...bigintsElsewhere, ...routes, ...numbers, ...constants,
  ...strings, ...mathTypes, ...collections, ...objects
]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
