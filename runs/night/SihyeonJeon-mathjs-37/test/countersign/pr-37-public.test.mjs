// Records what the bitOr of the expression parser (`a | b`, `bitOr(a, b)`)
// answers for each kind of left operand, as seen through the public entry.
// The left operand is tested for NaN before the right one is evaluated.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const { bignumber, complex, evaluate, fraction, unit } = math

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// numbers and booleans, with the edges NaN, -1 and true that answer at once
const numbers = [
  [() => evaluate(`NaN | 3`), `NaN`],
  [() => evaluate(`0 / 0 | 3`), `NaN`],
  [() => evaluate(`5 | 3`), `7`],
  [() => evaluate(`0 | 3`), `3`],
  [() => evaluate(`-1 | 3`), `-1`],
  [() => evaluate(`1.5 | 3`), `throws Error: Integers expected in function bitOr`],
  [() => evaluate(`Infinity | 3`), `throws Error: Integers expected in function bitOr`],
  [() => evaluate(`2^31 | 3`), `-2147483645`],
  [() => evaluate(`true | 6`), `1`],
  [() => evaluate(`false | 6`), `6`]
]

// null and undefined: only undefined counts as NaN
const nothing = [
  [() => evaluate(`null | 3`), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`],
  [() => evaluate(`undefined | 3`), `NaN`],
  [() => evaluate(`a | 3`, { a: undefined }), `NaN`],
  [() => evaluate(`a | 3`, {}), `throws Error: Undefined symbol a`]
]

// strings that convert to a number
const numericStrings = [
  [() => evaluate(`"5" | 3`), `7`],
  [() => evaluate(`"-1" | 3`), `-1`],
  [() => evaluate(`"0x10" | 3`), `19`],
  [() => evaluate(`"" | 3`), `3`],
  [() => evaluate(`a | 3`, { a: ` 5\n` }), `7`],
  [() => evaluate(`"1.5" | 3`), `throws Error: Integers expected in function bitOr`],
  [() => evaluate(`"Infinity" | 3`), `throws Error: Integers expected in function bitOr`]
]

// strings that do not
const otherStrings = [
  [() => evaluate(`"abc" | 3`), `NaN`],
  [() => evaluate(`"NaN" | 3`), `NaN`],
  [() => evaluate(`"true" | 3`), `NaN`],
  [() => evaluate(`"5n" | 3`), `NaN`],
  [() => evaluate(`"5 cm" | 3`), `NaN`]
]

// BigNumbers
const bigNumbers = [
  [() => evaluate(`a | 3`, { a: bignumber(NaN) }), `NaN`],
  [() => evaluate(`a | b`, { a: bignumber(NaN), b: bignumber(3) }), `NaN`],
  [() => evaluate(`a | 1.5`, { a: bignumber(NaN) }), `NaN`],
  [() => evaluate(`a | 3`, { a: bignumber(5) }), `7`],
  [() => evaluate(`a | 3`, { a: bignumber(-1) }), `-1`],
  [() => evaluate(`a | 3`, { a: bignumber(1.5) }), `throws Error: Integers expected in function bitOr`],
  [() => evaluate(`a | 3`, { a: bignumber(Infinity) }), `Infinity`],
  [() => evaluate(`a | 3`, { a: bignumber(-Infinity) }), `-Infinity`],
  [() => evaluate(`a | 3`, { a: bignumber(`1e400`) }), `1.0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000003e+400`]
]

// bigints, next to each kind of right operand they can be combined with
const bigints = [
  [() => evaluate(`a | b`, { a: 5n, b: 3n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => evaluate(`a | b`, { a: 0n, b: 3n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => evaluate(`a | b`, { a: -1n, b: 3n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => evaluate(`a | b`, { a: 2n ** 70n, b: 3n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => evaluate(`a | 3`, { a: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => evaluate(`a | 1.5`, { a: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => evaluate(`a | true`, { a: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => evaluate(`a | "3"`, { a: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => evaluate(`a | b`, { a: 5n, b: bignumber(3) }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => evaluate(`a | b`, { a: 5n, b: [1n, 2n] }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => evaluate(`bigint(5) | bigint(3)`), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => evaluate(`3 | a`, { a: 5n }), `7`]
]

// fractions, complex numbers and units
const otherNumeric = [
  [() => evaluate(`a | 3`, { a: fraction(3) }), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => evaluate(`a | 3`, { a: fraction(1, 2) }), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => evaluate(`a | b`, { a: fraction(5), b: fraction(3) }), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => evaluate(`i | 3`), `NaN`],
  [() => evaluate(`2 + 3i | 3`), `NaN`],
  [() => evaluate(`a | 3`, { a: complex(2, 0) }), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`],
  [() => evaluate(`a | 3`, { a: complex(NaN, NaN) }), `NaN`],
  [() => evaluate(`sqrt(-4) | 3`), `NaN`],
  [() => evaluate(`5 cm | 3`), `NaN`],
  [() => evaluate(`cm | 3`), `NaN`],
  [() => evaluate(`5 cm | 3 cm`), `NaN`],
  [() => evaluate(`a | 3`, { a: unit(5) }), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`]
]

// collections skip the test for NaN, whatever they hold
const collections = [
  [() => evaluate(`a | 3`, { a: [] }), `[]`],
  [() => evaluate(`a | 3`, { a: [1, 4] }), `[ 3, 7 ]`],
  [() => evaluate(`a | 3`, { a: [1, NaN] }), `throws Error: Integers expected in function bitOr`],
  [() => evaluate(`a | 3`, { a: [`abc`] }), `throws Error: Cannot convert "abc" to a number`],
  [() => evaluate(`a | b`, { a: [5n], b: 3n }), `[ 7n ]`],
  [() => evaluate(`[1, 4] | 3`), `DenseMatrix { _data: [ 3, 7 ], _size: [ 2 ], _datatype: undefined }`],
  [() => evaluate(`[NaN] | 3`), `throws Error: Integers expected in function bitOr`],
  [() => evaluate(`1:3 | 4`), `DenseMatrix { _data: [ 5, 6, 7 ], _size: [ 3 ], _datatype: undefined }`],
  [() => evaluate(`sparse([1, 0]) | 4`), `DenseMatrix {
  _data: [ [ 5 ], [ 4 ] ],
  _size: [ 2, 1 ],
  _datatype: undefined
}`]
]

// objects of the parser and of JavaScript, judged by what they convert to
const objects = [
  [() => evaluate(`{} | 3`), `NaN`],
  [() => evaluate(`{ b: 1 } | 3`), `NaN`],
  [() => evaluate(`sin | 3`), `NaN`],
  [() => evaluate(`a | 3`, { a: (x) => x }), `NaN`],
  [() => evaluate(`a | 3`, { a: new math.Range(0, 3) }), `NaN`],
  [() => evaluate(`a | 3`, { a: math.index(1) }), `NaN`],
  [() => evaluate(`a | 3`, { a: evaluate(`1\n2`) }), `NaN`],
  [() => evaluate(`a | 3`, { a: math.parse(`1`) }), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`],
  [() => evaluate(`a | 3`, { a: math.parse(`x`) }), `NaN`],
  [() => evaluate(`a | 3`, { a: math.chain(5) }), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`],
  [() => evaluate(`a | 3`, { a: math.chain(NaN) }), `NaN`],
  [() => evaluate(`a | 3`, { a: new Date(5) }), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`],
  [() => evaluate(`a | 3`, { a: new Date(NaN) }), `NaN`],
  [() => evaluate(`a | 3`, { a: Object(5) }), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`],
  [() => evaluate(`a | 3`, { a: Object(NaN) }), `NaN`],
  [() => evaluate(`a | 3`, { a: { valueOf: () => 5 } }), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`],
  [() => evaluate(`a | 3`, { a: { valueOf: () => { throw new RangeError(`no value`) } } }), `throws RangeError: no value`],
  [() => evaluate(`a | 3`, { a: new Map() }), `NaN`],
  [() => evaluate(`a | 3`, { a: /x/ }), `NaN`],
  [() => evaluate(`a | 3`, { a: new Float64Array([5]) }), `throws TypeError: Unexpected type of argument in function bitOr (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)`],
  [() => evaluate(`a | 3`, { a: new Float64Array([5, 6]) }), `NaN`],
  [() => evaluate(`a | 3`, { a: Symbol(`s`) }), `throws TypeError: Cannot convert a Symbol value to a number`]
]

// a left operand that counts as NaN hides a right operand that would fail,
// be undefined or give a collection
const hiddenRight = [
  [() => evaluate(`NaN | "x"`), `NaN`],
  [() => evaluate(`NaN | missing`), `NaN`],
  [() => evaluate(`NaN | [1, 2]`), `NaN`],
  [() => evaluate(`"abc" | "x"`), `NaN`],
  [() => evaluate(`"abc" | missing`), `NaN`],
  [() => evaluate(`"abc" | [1, 2]`), `NaN`],
  [() => evaluate(`"abc" | []`), `NaN`],
  [() => evaluate(`undefined | missing`), `NaN`],
  [() => evaluate(`undefined | [1, 2]`), `NaN`],
  [() => evaluate(`undefined | []`), `NaN`],
  [() => evaluate(`5 cm | missing`), `NaN`],
  [() => evaluate(`i | [1, 2]`), `NaN`],
  [() => evaluate(`a | missing`, { a: bignumber(NaN) }), `NaN`],
  [() => evaluate(`a | [1, 2]`, { a: bignumber(NaN) }), `NaN`],
  [() => evaluate(`a | missing`, { a: 5n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => evaluate(`5 | missing`), `throws Error: Undefined symbol missing`],
  [() => evaluate(`5 | "x"`), `throws Error: Cannot convert "x" to a number`],
  [() => evaluate(`null | missing`), `throws Error: Undefined symbol missing`]
]

// whether an assignment in the right operand is carried out
const sideEffects = [
  [() => { const s = { a: NaN }; evaluate(`a | (b = 3)`, s); return s }, `{ a: NaN }`],
  [() => { const s = { a: `abc` }; evaluate(`a | (b = 3)`, s); return s }, `{ a: 'abc' }`],
  [() => { const s = { a: undefined }; evaluate(`a | (b = 3)`, s); return s }, `{ a: undefined }`],
  [() => { const s = { a: bignumber(NaN) }; evaluate(`a | (b = 3)`, s); return s.b }, `undefined`],
  [() => { const s = { a: 5n }; try { evaluate(`a | (b = 3)`, s) } catch {} return s }, `{ a: 5n }`],
  [() => { const s = { a: 5 }; evaluate(`a | (b = 3)`, s); return s }, `{ a: 5, b: 3 }`]
]

// NaN and its like as the right operand
const right = [
  [() => evaluate(`3 | NaN`), `throws Error: Integers expected in function bitOr`],
  [() => evaluate(`3 | "abc"`), `throws Error: Cannot convert "abc" to a number`],
  [() => evaluate(`3 | undefined`), `throws TypeError: Unexpected type of argument in function bitOr (expected: number or bigint or string or boolean or BigNumber or Fraction or Array or DenseMatrix or SparseMatrix or Matrix, actual: identifier | undefined, index: 1)`],
  [() => evaluate(`-1 | NaN`), `-1`]
]

// written as a function, also with too few or too many arguments
const functionForm = [
  [() => evaluate(`bitOr(5, 3)`), `7`],
  [() => evaluate(`bitOr("abc", 3)`), `NaN`],
  [() => evaluate(`bitOr(a, b)`, { a: 5n, b: 3n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => evaluate(`bitOr()`), `throws TypeError: Cannot read properties of undefined (reading 'compile')`],
  [() => evaluate(`bitOr(NaN)`), `NaN`],
  [() => evaluate(`bitOr("abc")`), `NaN`],
  [() => evaluate(`bitOr(5)`), `throws TypeError: Cannot read properties of undefined (reading 'compile')`],
  [() => evaluate(`bitOr(5, 3, 8)`), `7`]
]

// other ways to the operator: functions, callbacks, parser, chained operators
const callers = [
  [() => evaluate(`f(x) = x | 1; f("abc")`).entries, `[ NaN ]`],
  [() => evaluate(`f(x) = x | 1; f(bigint(4))`).entries, `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => evaluate(`map([4, NaN], f(x) = x | 1)`).toArray(), `[ 5, NaN ]`],
  [() => evaluate(`map(["4", "abc"], f(x) = x | 1)`).toArray(), `[ 5, NaN ]`],
  [() => evaluate(`"abc" | 1 | 2`), `NaN`],
  [() => evaluate(`1 | ("abc" | 2)`), `throws Error: Integers expected in function bitOr`],
  [() => evaluate(`[5, 6, 7][a | 1]`, { a: `abc` }), `throws IndexError: Invalid index (NaN)`],
  [() => { const p = math.parser(); p.set(`a`, undefined); return p.evaluate(`a | 1`) }, `NaN`],
  [() => math.parse(`a | 1`).compile().evaluate(new Map([[`a`, `abc`]])), `NaN`]
]

// the number type that literals get
const numberConfig = [
  [() => math.create({ number: 'BigNumber' }).evaluate(`5 | 3`), `7`],
  [() => math.create({ number: 'BigNumber' }).evaluate(`NaN | 3`), `NaN`],
  [() => math.create({ number: 'bigint' }).evaluate(`5 | 3`), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.create({ number: 'bigint' }).evaluate(`-1 | 3`), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => math.create({ number: 'bigint' }).evaluate(`NaN | 3`), `NaN`],
  [() => math.create({ number: 'Fraction' }).evaluate(`5 | 3`), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`]
]

// math.bitOr itself has no such test
const plainFunction = [
  [() => math.bitOr(NaN, 3), `throws Error: Integers expected in function bitOr`],
  [() => math.bitOr(`abc`, 3), `throws Error: Cannot convert "abc" to a number`],
  [() => math.bitOr(5n, 3n), `7n`]
]

const rows = [
  ...numbers, ...nothing, ...numericStrings, ...otherStrings, ...bigNumbers,
  ...bigints, ...otherNumeric, ...collections, ...objects, ...hiddenRight,
  ...sideEffects, ...right, ...functionForm, ...callers, ...numberConfig,
  ...plainFunction
]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
