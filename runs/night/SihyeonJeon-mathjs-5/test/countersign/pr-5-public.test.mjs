// Records what the implicit string -> number conversion of typed functions
// (src/core/function/typed.js) does, reached through the default instance.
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

// a typed function that only accepts a number and returns what it was given
const num = (...args) => math.typed('num', { number: x => x })(...args)

// the same with any number of arguments
const nums = (...args) => math.typed('nums', { '...number': x => x })(...args)

// strings in a notation that Number() understands
const numericStrings = [
  [() => num(`2`), `2`],
  [() => num(`-2.5`), `-2.5`],
  [() => num(`+3`), `3`],
  [() => num(`.5`), `0.5`],
  [() => num(`5.`), `5`],
  [() => num(`1e3`), `1000`],
  [() => num(`007`), `7`],
  [() => num(`0`), `0`],
  [() => num(`-0`), `-0`],
  [() => num(`0x1F`), `31`],
  [() => num(`0b101`), `5`],
  [() => num(`0o17`), `15`]
]

// blank strings, which become zero, and whitespace around a number
const whitespace = [
  [() => num(``), `0`],
  [() => num(` `), `0`],
  [() => num(`\n\t`), `0`],
  [() => num(` 2 `), `2`],
  [() => num(`2\n`), `2`],
  [() => num(`\u00a02`), `2`],
  [() => num(`\ufeff2`), `2`],
  [() => num(`\u200b2`), `throws Error: Cannot convert "\u200b2" to a number`]
]

// infinities, overflow, underflow and lost digits: not NaN, so accepted
const extremes = [
  [() => num(`Infinity`), `Infinity`],
  [() => num(`+Infinity`), `Infinity`],
  [() => num(`-Infinity`), `-Infinity`],
  [() => num(`1e400`), `Infinity`],
  [() => num(`-1e400`), `-Infinity`],
  [() => num(`1e-400`), `0`],
  [() => num(`9007199254740993`), `9007199254740992`],
  [() => num(`0.1234567890123456789`), `0.12345678901234568`]
]

// strings that spell NaN, or infinity in another way
const nanStrings = [
  [() => num(`NaN`), `throws Error: Cannot convert "NaN" to a number`],
  [() => num(`nan`), `throws Error: Cannot convert "nan" to a number`],
  [() => num(`infinity`), `throws Error: Cannot convert "infinity" to a number`]
]

// strings that are almost a number
const almostNumbers = [
  [() => num(`2px`), `throws Error: Cannot convert "2px" to a number`],
  [() => num(`1,5`), `throws Error: Cannot convert "1,5" to a number`],
  [() => num(`1_000`), `throws Error: Cannot convert "1_000" to a number`],
  [() => num(`1 000`), `throws Error: Cannot convert "1 000" to a number`],
  [() => num(`--2`), `throws Error: Cannot convert "--2" to a number`],
  [() => num(`1e`), `throws Error: Cannot convert "1e" to a number`],
  [() => num(`.`), `throws Error: Cannot convert "." to a number`],
  [() => num(`0x`), `throws Error: Cannot convert "0x" to a number`],
  [() => num(`-0x10`), `throws Error: Cannot convert "-0x10" to a number`],
  [() => num(`0b2`), `throws Error: Cannot convert "0b2" to a number`],
  [() => num(`2\0`), `throws Error: Cannot convert "2\0" to a number`]
]

// strings that hold another kind of value
const otherValues = [
  [() => num(`2n`), `throws Error: Cannot convert "2n" to a number`],
  [() => num(`1/2`), `throws Error: Cannot convert "1/2" to a number`],
  [() => num(`2i`), `throws Error: Cannot convert "2i" to a number`],
  [() => num(`true`), `throws Error: Cannot convert "true" to a number`],
  [() => num(`null`), `throws Error: Cannot convert "null" to a number`],
  [() => num(`[1]`), `throws Error: Cannot convert "[1]" to a number`]
]

// text: an identifier, several lines, a quote, and characters outside ASCII
const text = [
  [() => num(`abc`), `throws Error: Cannot convert "abc" to a number`],
  [() => num(`a\nb`), `throws Error: Cannot convert "a\nb" to a number`],
  [() => num(`"`), `throws Error: Cannot convert """ to a number`],
  [() => num(`\u0663`), `throws Error: Cannot convert "\u0663" to a number`],
  [() => num(`😀`), `throws Error: Cannot convert "😀" to a number`],
  [() => num(`\ud800`), `throws Error: Cannot convert "\ud800" to a number`]
]

// arguments that are not a primitive string, next to the string conversion
const notStrings = [
  [() => num(NaN), `NaN`],
  [() => num(true), `1`],
  [() => num(5n), `5`],
  [() => num(new String(`2`)), `throws TypeError: Unexpected type of argument in function num (expected: number or bigint or string or boolean, actual: any, index: 0)`], // eslint-disable-line no-new-wrappers
  [() => num(null), `throws TypeError: Unexpected type of argument in function num (expected: number or bigint or string or boolean, actual: identifier | null, index: 0)`],
  [() => num([`2`]), `throws TypeError: Function 'num' doesn't apply to matrices. To call it elementwise on a matrix 'M', try 'map(M, num)'.`]
]

// rest parameters, a union with a type of its own, and a string signature that wins
const signatures = [
  [() => nums(`1`, 2, true), `[ 1, 2, 1 ]`],
  [() => nums(1, `b`, `c`), `throws Error: Cannot convert "b" to a number`],
  [() => math.typed({ 'number | BigNumber': x => x })(`x`), `throws Error: Cannot convert "x" to a number`],
  [() => math.typed({ number: x => x, string: x => x })(`NaN`), `'NaN'`]
]

// the conversion asked for by name
const convert = [
  [() => math.typed.convert(`2`, `number`), `2`],
  [() => math.typed.convert(``, `number`), `0`],
  [() => math.typed.convert(`NaN`, `number`), `throws Error: Cannot convert "NaN" to a number`],
  [() => math.typed.convert(`x`, `number`), `throws Error: Cannot convert "x" to a number`],
  [() => math.typed.find(math.sqrt, `string`)(`x`), `throws Error: Cannot convert "x" to a number`]
]

// functions of one argument
const unary = [
  [() => math.sqrt(`4`), `2`],
  [() => math.sqrt(`-4`), `Complex { re: 0, im: 2 }`],
  [() => math.sqrt(`x`), `throws Error: Cannot convert "x" to a number`],
  [() => math.unaryMinus(`0`), `-0`],
  [() => math.factorial(``), `1`],
  [() => math.not(`x`), `throws Error: Cannot convert "x" to a number`],
  [() => math.isNaN(`2`), `false`],
  [() => math.isNaN(`NaN`), `throws Error: Cannot convert "NaN" to a number`]
]

// functions of more arguments: which one is converted, and which one is reported
const binary = [
  [() => math.add(`2`, `3`), `5`],
  [() => math.add(`2`, 3), `5`],
  [() => math.add(2, `x`), `throws Error: Cannot convert "x" to a number`],
  [() => math.add(`x`, `y`), `throws Error: Cannot convert "x" to a number`],
  [() => math.add(`1`, `2`, `x`), `throws Error: Cannot convert "x" to a number`],
  [() => math.divide(`1`, `-0`), `-Infinity`],
  [() => math.subtract(`Infinity`, `Infinity`), `NaN`],
  [() => math.equal(`x`, `x`), `throws Error: Cannot convert "x" to a number`],
  [() => math.round(2.567, `2`), `2.57`],
  [() => math.bitAnd(`5.5`, `3`), `throws Error: Integers expected in function bitAnd`],
  [() => math.range(1, 4, `x`), `throws Error: Cannot convert "x" to a number`],
  [() => math.unit(`x`, `cm`), `throws Error: Cannot convert "x" to a number`],
  [() => math.complex(`2`, `3`), `Complex { re: 2, im: 3 }`]
]

// the other argument decides that a string becomes something else than a number
const otherTargets = [
  [() => math.add(`2`, 3n), `5n`],
  [() => math.add(`x`, math.bignumber(3)), `throws Error: Cannot convert "x" to BigNumber`],
  [() => math.add(`x`, math.fraction(1, 3)), `throws Error: Cannot convert "x" to Fraction`],
  [() => math.add(`x`, math.complex(1, 1)), `throws Error: Cannot convert "x" to Complex`]
]

// aggregates, arrays and matrices that hold strings
const collections = [
  [() => math.sum([`1`, `2`]), `3`],
  [() => math.sum(`1`, `NaN`), `throws Error: Cannot convert "NaN" to a number`],
  [() => math.max(`3`, `20`), `20`],
  [() => math.max(`3`, `x`), `throws Error: Cannot convert "x" to a number`],
  [() => math.add([`1`, ``], 1), `[ 2, 1 ]`],
  [() => math.add([`1`, `x`], 1), `throws Error: Cannot convert "x" to a number`],
  [() => math.map([`4`, `x`], math.sqrt), `throws TypeError: Function map cannot apply callback arguments to function sqrt: Cannot convert "x" to a number`]
]

// matrices with a data type, which convert the string to that type themselves
const typedMatrices = [
  [() => math.add(math.matrix([1, 2], `dense`, `number`), `3`).valueOf(), `[ 4, 5 ]`],
  [() => math.add(math.matrix([1, 2], `dense`, `number`), `x`), `throws Error: Cannot convert "x" to a number`],
  [() => math.multiply(math.sparse([[1, 0]], `number`), `x`), `throws Error: Cannot convert "x" to a number`],
  [() => math.sparse([[`1`, `x`]]), `throws Error: Cannot convert "x" to a number`],
  [() => math.sparse([[`1`, ``]], `number`).valueOf(), `[ [ 1, 0 ] ]`],
  // a failed conversion is caught there and tried again with numeric()
  [() => math.sparse([[`1`, `NaN`]], `number`).valueOf(), `[ [ 1, NaN ] ]`],
  [() => math.sparse([[`1`, `x`]], `number`), `throws SyntaxError: String "x" is not a valid number`]
]

// strings in expressions, in a scope and in a chain
const expressions = [
  [() => math.evaluate(`"2" + 3`), `5`],
  [() => math.evaluate(`"0x10" + 1`), `17`],
  [() => math.evaluate(`"NaN" * 2`), `throws Error: Cannot convert "NaN" to a number`],
  [() => math.evaluate(`x + 1`, { x: `5` }), `6`],
  [() => math.evaluate(`x + 1`, { x: `five` }), `throws Error: Cannot convert "five" to a number`],
  [() => math.chain(`4`).sqrt().done(), `2`],
  [() => math.chain(`x`).sqrt(), `throws Error: Cannot convert "x" to a number`]
]

// an instance configured for BigNumber still converts strings to number
const configured = [
  [() => math.create({ number: `BigNumber` }).add(`0.1`, `0.2`), `0.30000000000000004`],
  [() => math.create({ number: `BigNumber` }).sqrt(`x`), `throws Error: Cannot convert "x" to a number`]
]

for (const [call, expected] of [
  ...numericStrings, ...whitespace, ...extremes, ...nanStrings, ...almostNumbers,
  ...otherValues, ...text, ...notStrings, ...signatures, ...convert, ...unary,
  ...binary, ...otherTargets, ...collections, ...typedMatrices, ...expressions,
  ...configured
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
