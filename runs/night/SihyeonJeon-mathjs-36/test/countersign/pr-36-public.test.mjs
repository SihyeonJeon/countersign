// Records what range() does with a string: src/function/matrix/range.js, _parse,
// where every part between colons is converted with Number() and checked for NaN.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

const arrays = math.create({ matrix: 'Array' })
const big = math.create({ matrix: 'Array', number: 'BigNumber' })
const fractions = math.create({ matrix: 'Array', number: 'Fraction' })
const bigints = math.create({ matrix: 'Array', number: 'bigint' })
const range = arrays.range

// every part is a number: two or three parts, up, down and empty
const valid = [
  [() => range(`1:4`), `[ 1, 2, 3 ]`],
  [() => range(`0:2:5`), `[ 0, 2, 4 ]`],
  [() => range(`5:-2:0`), `[ 5, 3, 1 ]`],
  [() => range(`4:1`), `[]`],
  [() => range(`2:2`), `[]`],
  [() => range(`-2:0`), `[ -2, -1 ]`],
  [() => range(`-0:1`), `[ -0 ]`],
  [() => range(`0:0.1:0.4`), `[ 0, 0.1, 0.2, 0.30000000000000004 ]`],
  [() => range(`9007199254740993:9007199254740994`), `[]`]
]

// other notations that Number() accepts
const notations = [
  [() => range(` 1 : 3 `), `[ 1, 2 ]`],
  [() => range(`\t1:3\n`), `[ 1, 2 ]`],
  [() => range(`\u00a01:\ufeff3`), `[ 1, 2 ]`],
  [() => range(`+1:+3`), `[ 1, 2 ]`],
  [() => range(`.5:2.`), `[ 0.5, 1.5 ]`],
  [() => range(`007:9`), `[ 7, 8 ]`],
  [() => range(`1e0:3E0`), `[ 1, 2 ]`],
  [() => range(`0x1:0b11`), `[ 1, 2 ]`],
  [() => range(`0o1:3`), `[ 1, 2 ]`]
]

// empty and blank parts, which count as 0, and a step of 0
const empty = [
  [() => range(`:`), `[]`],
  [() => range(`:3`), `[ 0, 1, 2 ]`],
  [() => range(` :2`), `[ 0, 1 ]`],
  [() => range(`1:`), `[]`],
  [() => range(`:1:2`), `[ 0, 1 ]`],
  [() => range(`1:3:`), `[]`],
  [() => range(`::`), `throws Error: Step must be non-zero`],
  [() => range(`1::3`), `throws Error: Step must be non-zero`],
  [() => range(`1:0:3`), `throws Error: Step must be non-zero`],
  [() => range(`1:-0:3`), `throws Error: Step must be non-zero`]
]

// infinite parts, also by overflow, and a step that underflows to 0
const infinite = [
  [() => range(`Infinity:3`), `[]`],
  [() => range(`3:-Infinity`), `[]`],
  [() => range(`-Infinity:-Infinity`), `[]`],
  [() => range(`1:Infinity:3`), `[ 1 ]`],
  [() => range(`1e400:3`), `[]`],
  [() => range(`1:1e-400:3`), `throws Error: Step must be non-zero`]
]

// numbers only, but not two or three of them
const wrongCount = [
  [() => range(``), `throws SyntaxError: String "" is no valid range`],
  [() => range(` `), `throws SyntaxError: String " " is no valid range`],
  [() => range(`1`), `throws SyntaxError: String "1" is no valid range`],
  [() => range(`1:2:3:4`), `throws SyntaxError: String "1:2:3:4" is no valid range`],
  [() => range(`::::`), `throws SyntaxError: String "::::" is no valid range`]
]

// a part that is no number, in each position
const invalidPosition = [
  [() => range(`a`), `throws SyntaxError: String "a" is no valid range`],
  [() => range(`a:3`), `throws SyntaxError: String "a:3" is no valid range`],
  [() => range(`1:a`), `throws SyntaxError: String "1:a" is no valid range`],
  [() => range(`1:a:3`), `throws SyntaxError: String "1:a:3" is no valid range`],
  [() => range(`1:2:a`), `throws SyntaxError: String "1:2:a" is no valid range`],
  [() => range(`a:b:c`), `throws SyntaxError: String "a:b:c" is no valid range`],
  [() => range(`1:2:3:a`), `throws SyntaxError: String "1:2:3:a" is no valid range`]
]

// words that name a JavaScript or expression value
const words = [
  [() => range(`NaN`), `throws SyntaxError: String "NaN" is no valid range`],
  [() => range(`NaN:3`), `throws SyntaxError: String "NaN:3" is no valid range`],
  [() => range(`1:NaN:3`), `throws SyntaxError: String "1:NaN:3" is no valid range`],
  [() => range(`1:-NaN`), `throws SyntaxError: String "1:-NaN" is no valid range`],
  [() => range(`undefined:3`), `throws SyntaxError: String "undefined:3" is no valid range`],
  [() => range(`null:3`), `throws SyntaxError: String "null:3" is no valid range`],
  [() => range(`true:3`), `throws SyntaxError: String "true:3" is no valid range`],
  [() => range(`1:infinity`), `throws SyntaxError: String "1:infinity" is no valid range`],
  [() => range(`1:end`), `throws SyntaxError: String "1:end" is no valid range`]
]

// parts that look like a number but are none to Number()
const almostNumbers = [
  [() => range(`1,5:3`), `throws SyntaxError: String "1,5:3" is no valid range`],
  [() => range(`1_0:12`), `throws SyntaxError: String "1_0:12" is no valid range`],
  [() => range(`1n:3`), `throws SyntaxError: String "1n:3" is no valid range`],
  [() => range(`1 2:3`), `throws SyntaxError: String "1 2:3" is no valid range`],
  [() => range(`--1:3`), `throws SyntaxError: String "--1:3" is no valid range`],
  [() => range(`-0x1:3`), `throws SyntaxError: String "-0x1:3" is no valid range`],
  [() => range(`0x:3`), `throws SyntaxError: String "0x:3" is no valid range`],
  [() => range(`1e:3`), `throws SyntaxError: String "1e:3" is no valid range`],
  [() => range(`1/2:3`), `throws SyntaxError: String "1/2:3" is no valid range`],
  [() => range(`1cm:3cm`), `throws SyntaxError: String "1cm:3cm" is no valid range`],
  [() => range(`[1:3]`), `throws SyntaxError: String "[1:3]" is no valid range`],
  [() => range(`1..3`), `throws SyntaxError: String "1..3" is no valid range`],
  [() => range(`\uff11:3`), `throws SyntaxError: String "\uff11:3" is no valid range`],
  [() => range(`\u200b1:3`), `throws SyntaxError: String "\u200b1:3" is no valid range`],
  [() => range(`1:3\0`), `throws SyntaxError: String "1:3\0" is no valid range`]
]

// with includeEnd; a boolean in front of it is converted to a string
const includeEnd = [
  [() => range(`1:3`, true), `[ 1, 2, 3 ]`],
  [() => range(`1:3`, false), `[ 1, 2 ]`],
  [() => range(`3:-1:1`, true), `[ 3, 2, 1 ]`],
  [() => range(`:`, true), `[ 0 ]`],
  [() => range(`1:a`, true), `throws SyntaxError: String "1:a" is no valid range`],
  [() => range(`1`, false), `throws SyntaxError: String "1" is no valid range`],
  [() => range(true, true), `throws SyntaxError: String "true" is no valid range`]
]

// configured for BigNumber, where includeEnd has no effect
const bigNumbers = [
  [() => big.range(`1:3`), `[ 1, 2 ]`],
  [() => big.range(`1:3`).map(x => big.typeOf(x)), `[ 'BigNumber', 'BigNumber' ]`],
  [() => big.range(`1:3`, true), `[ 1, 2 ]`],
  [() => big.range(`0:0.1:0.4`), `[ 0, 0.1, 0.2, 0.3 ]`],
  [() => big.range(`0.12345678901234567:1`), `[ 0.12345678901234566 ]`],
  [() => big.range(`:2`), `[ 0, 1 ]`],
  [() => big.range(`Infinity:3`), `[]`],
  [() => big.range(`1::3`), `throws Error: Step must be non-zero`],
  [() => big.range(`1`), `throws SyntaxError: String "1" is no valid range`],
  [() => big.range(`NaN:3`), `throws SyntaxError: String "NaN:3" is no valid range`],
  [() => big.range(`1:a`), `throws SyntaxError: String "1:a" is no valid range`]
]

// other configurations: Fraction, bigint, and the default with its matrix output
const configurations = [
  [() => fractions.range(`0.5:3`), `[ 0.5, 1.5, 2.5 ]`],
  [() => fractions.range(`1/2:3`), `throws SyntaxError: String "1/2:3" is no valid range`],
  [() => bigints.range(`1:3`), `[ 1, 2 ]`],
  [() => bigints.range(`1n:3`), `throws SyntaxError: String "1n:3" is no valid range`],
  [() => math.range(`1:4`), `DenseMatrix { _data: [ 1, 2, 3 ], _size: [ 3 ], _datatype: undefined }`],
  [() => math.range(`4:1`), `DenseMatrix { _data: [], _size: [ 0 ], _datatype: undefined }`],
  [() => math.range(`1:a`), `throws SyntaxError: String "1:a" is no valid range`]
]

// through the expression parser, which includes the end by default
const expressions = [
  [() => arrays.evaluate(`range("1:3")`), `[ 1, 2, 3 ]`],
  [() => arrays.evaluate(`range("1:3", false)`), `[ 1, 2 ]`],
  [() => arrays.evaluate(`range(":2")`), `[ 0, 1, 2 ]`],
  [() => arrays.evaluate(`[5, 6, 7][range("1:2")]`), `[ 5, 6 ]`],
  [() => arrays.evaluate(`range("")`), `throws SyntaxError: String "" is no valid range`],
  [() => arrays.evaluate(`range("1:a")`), `throws SyntaxError: String "1:a" is no valid range`],
  [() => arrays.evaluate(`range("0:step:4")`, { step: 2 }), `throws SyntaxError: String "0:step:4" is no valid range`],
  [() => big.evaluate(`range("1:3")`), `[ 1, 2 ]`],
  [() => big.evaluate(`range("1:a")`), `throws SyntaxError: String "1:a" is no valid range`]
]

// through chain and map, and the string signature without its type check
const callers = [
  [() => arrays.chain(`1:3`).range().done(), `[ 1, 2 ]`],
  [() => arrays.map([`1:3`, `0:2:4`], range), `[ [ 1, 2 ], [ 0, 2 ] ]`],
  [() => arrays.map([`1:3`, `1:a`], range), `throws TypeError: Function map cannot apply callback arguments to function range: String "1:a" is no valid range`],
  [() => range.signatures.string(Object(`1:3`)), `[ 1, 2 ]`],
  [() => range.signatures.string(Object(`1:a`)), `throws SyntaxError: String "1:a" is no valid range`]
]

for (const [call, expected] of [
  ...valid, ...notations, ...empty, ...infinite, ...wrongCount, ...invalidPosition, ...words,
  ...almostNumbers, ...includeEnd, ...bigNumbers, ...configurations, ...expressions, ...callers
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
