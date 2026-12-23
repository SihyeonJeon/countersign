// Records what src/type/number.js does today, through the public entry:
// math.number and its fromJSON, and the functions that hand strings to them.
import test from 'node:test'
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

// the string NaN is accepted only when spelled exactly so
const nanStrings = [
  [() => math.number(`NaN`), `NaN`],
  [() => math.number(` NaN`), `throws SyntaxError: String " NaN" is not a valid number`],
  [() => math.number(`nan`), `throws SyntaxError: String "nan" is not a valid number`],
  [() => math.number(`-NaN`), `throws SyntaxError: String "-NaN" is not a valid number`]
]

// strings that Number() can read
const readableStrings = [
  [() => math.number(`2.3`), `2.3`],
  [() => math.number(`-2.1e-3`), `-0.0021`],
  [() => math.number(`.5`), `0.5`],
  [() => math.number(`5.`), `5`],
  [() => math.number(`-0`), `-0`],
  [() => math.number(``), `0`],
  [() => math.number(` \t\n`), `0`],
  [() => math.number(` 7 `), `7`],
  [() => math.number(`Infinity`), `Infinity`],
  [() => math.number(`-Infinity`), `-Infinity`],
  [() => math.number(`1e500`), `Infinity`],
  [() => math.number(`9007199254740993`), `9007199254740992`],
  [() => math.number(`0x1F`), `31`],
  [() => math.number(`0X1F`), `31`],
  [() => math.number(`0b101`), `5`],
  [() => math.number(`0o17`), `15`]
]

// strings that Number() cannot read, also where parseFloat would find a number
const unreadableStrings = [
  [() => math.number(`abc`), `throws SyntaxError: String "abc" is not a valid number`],
  [() => math.number(`23a`), `throws SyntaxError: String "23a" is not a valid number`],
  [() => math.number(`2.3.4`), `throws SyntaxError: String "2.3.4" is not a valid number`],
  [() => math.number(`1,5`), `throws SyntaxError: String "1,5" is not a valid number`],
  [() => math.number(`1_000`), `throws SyntaxError: String "1_000" is not a valid number`],
  [() => math.number(`5n`), `throws SyntaxError: String "5n" is not a valid number`],
  [() => math.number(`infinity`), `throws SyntaxError: String "infinity" is not a valid number`],
  [() => math.number(`undefined`), `throws SyntaxError: String "undefined" is not a valid number`],
  [() => math.number(`1e`), `throws SyntaxError: String "1e" is not a valid number`],
  [() => math.number(`-0x10`), `throws SyntaxError: String "-0x10" is not a valid number`],
  [() => math.number(`0x`), `throws SyntaxError: String "0x" is not a valid number`],
  [() => math.number(`0b12`), `throws SyntaxError: String "0b12" is not a valid number`],
  [() => math.number(`0o8`), `throws SyntaxError: String "0o8" is not a valid number`]
]

// literals with a word size suffix; an error names the string without its suffix
const wordSizes = [
  [() => math.number(`0x7fi8`), `127`],
  [() => math.number(`0x80i8`), `-128`],
  [() => math.number(`0b11i2`), `-1`],
  [() => math.number(`0o17i32`), `15`],
  [() => math.number(`0x100i8`), `throws SyntaxError: String "0x100" is out of range`],
  [() => math.number(`0x0i`), `0`],
  [() => math.number(`0x1i`), `throws SyntaxError: String "0x1" is out of range`],
  [() => math.number(`0x1i2000`), `1`],
  [() => math.number(`-0xffi8`), `-1`],
  [() => math.number(`ab 0xffi8 cd`), `-1`],
  [() => math.number(`0b2i8`), `throws SyntaxError: String "0b2" is not a valid number`],
  [() => math.number(`0o9i8`), `throws SyntaxError: String "0o9" is not a valid number`],
  [() => math.number(`0xi8`), `throws SyntaxError: String "0x" is not a valid number`]
]

// binary, octal and hexadecimal strings with a point, all digits valid
const radixPoints = [
  [() => math.number(`0b10.11`), `2.75`],
  [() => math.number(`0o17.4`), `15.5`],
  [() => math.number(`0xff.8`), `255.5`],
  [() => math.number(`0xFf.Cc`), `255.796875`],
  [() => math.number(`0x0.0`), `0`],
  [() => math.number(`0x1.`), `1`],
  [() => math.number(`0b0.0001`), `0.0625`],
  [() => math.number(`0x1.fffffffffffffff`), `2`],
  [() => math.number(`0x${`f`.repeat(300)}.8`), `Infinity`],
  [() => math.number(`0x1.${`0`.repeat(300)}8`), `1`]
]

// the same with a digit outside the radix or no integer digits: parseInt stops
// at a bad digit in the integer part, but a bad fraction digit gives NaN
const radixPointsBadDigits = [
  [() => math.number(`0b12.1`), `1.5`],
  [() => math.number(`0o18.4`), `1.5`],
  [() => math.number(`0b2.1`), `throws SyntaxError: String "0b2.1" is not a valid number`],
  [() => math.number(`0o8.1`), `throws SyntaxError: String "0o8.1" is not a valid number`],
  [() => math.number(`0b1.2`), `throws SyntaxError: String "0b1.2" is not a valid number`],
  [() => math.number(`0b1.12`), `throws SyntaxError: String "0b1.12" is not a valid number`],
  [() => math.number(`0o1.8`), `throws SyntaxError: String "0o1.8" is not a valid number`],
  [() => math.number(`0b1.1e3`), `throws SyntaxError: String "0b1.1e3" is not a valid number`],
  [() => math.number(`0x.8`), `throws SyntaxError: String "0x.8" is not a valid number`],
  [() => math.number(`0x.`), `throws SyntaxError: String "0x." is not a valid number`]
]

// text around a literal with a point is ignored, but an error names all of it
const radixPointsInText = [
  [() => math.number(` 0x1.8 `), `1.5`],
  [() => math.number(`-0x1.8`), `1.5`],
  [() => math.number(`5 0x1.8 apples`), `1.5`],
  [() => math.number(`0x1.8.8`), `1.5`],
  [() => math.number(`0x1.8i8`), `1.5`],
  [() => math.number(`0x1.8p1`), `1.5`],
  [() => math.number(`a 0b1.2 z`), `throws SyntaxError: String "a 0b1.2 z" is not a valid number`],
  [() => math.number(`0X1.8`), `throws SyntaxError: String "0X1.8" is not a valid number`]
]

// strings inside arrays and matrices
const collections = [
  [() => math.number([`NaN`, [`0x1.8`, `2`], `0xffi8`]), `[ NaN, [ 1.5, 2 ], -1 ]`],
  [() => math.number([`1`, `x`]), `throws SyntaxError: String "x" is not a valid number`],
  [() => math.number([`1`, `0b1.2`]), `throws SyntaxError: String "0b1.2" is not a valid number`],
  [() => math.number(math.matrix([`NaN`, `0b1.1`])).toArray(), `[ NaN, 1.5 ]`],
  [() => math.number(math.matrix([[`1`, `x`]])), `throws SyntaxError: String "x" is not a valid number`]
]

// literals and names in expressions
const expressions = [
  [() => math.evaluate(`2.5`), `2.5`],
  [() => math.evaluate(`NaN`), `NaN`],
  [() => math.evaluate(`-0x1.8`), `-1.5`],
  [() => math.evaluate(`0b1.`), `1`],
  [() => math.evaluate(`0xffi8`), `-1`],
  [() => math.evaluate(`0b1.2`), `throws SyntaxError: String "0b1.2" is not a valid number`],
  [() => math.evaluate(`0x.8`), `throws SyntaxError: String "0x.8" is not a valid number`],
  [() => math.evaluate(`0b12`), `throws SyntaxError: String "0b12" is not a valid number`],
  [() => math.evaluate(`number("0o1.4")`), `1.5`],
  [() => math.evaluate(`number("two")`), `throws SyntaxError: String "two" is not a valid number`],
  [() => math.create({ number: `BigNumber` }).evaluate(`NaN`), `NaN`]
]

// other functions that convert strings with number()
const callers = [
  [() => math.numeric(`NaN`, `number`), `NaN`],
  [() => math.numeric(`0b1.1`), `1.5`],
  [() => math.numeric(`x`), `throws SyntaxError: String "x" is not a valid number`],
  [() => math.unaryPlus(`0x1.8`), `1.5`],
  [() => math.unaryPlus(`x`), `throws SyntaxError: String "x" is not a valid number`],
  [() => math.sum([`0x1.8`]), `1.5`],
  [() => math.max([`2`, `10`]), `10`],
  [() => math.prod([`0b1.2`]), `throws SyntaxError: String "0b1.2" is not a valid number`]
]

// JSON text through the reviver
const revived = [
  [() => JSON.parse(`{"mathjs":"number","value":"2.3"}`, math.reviver), `2.3`],
  [() => JSON.parse(`{"mathjs":"number","value":2.3}`, math.reviver), `2.3`],
  [() => JSON.parse(`{"mathjs":"number","value":null}`, math.reviver), `NaN`],
  [() => JSON.parse(`{"mathjs":"number"}`, math.reviver), `NaN`],
  [() => JSON.parse(JSON.stringify([NaN, Infinity, -Infinity], math.replacer), math.reviver), `[ NaN, Infinity, -Infinity ]`]
]

// fromJSON with string values: a leading number is enough, and no radix is read
const jsonStrings = [
  [() => math.number.fromJSON({ value: `NaN` }), `NaN`],
  [() => math.number.fromJSON({ value: `-Infinity` }), `-Infinity`],
  [() => math.number.fromJSON({ value: ` \n-1.5e3 ` }), `-1500`],
  [() => math.number.fromJSON({ value: `2.3abc` }), `2.3`],
  [() => math.number.fromJSON({ value: `2.3.4` }), `2.3`],
  [() => math.number.fromJSON({ value: `0x1.8` }), `0`],
  [() => math.number.fromJSON({ value: `-0` }), `-0`],
  [() => math.number.fromJSON({ value: `1e500` }), `Infinity`],
  [() => math.number.fromJSON({ value: `` }), `NaN`],
  [() => math.number.fromJSON({ value: `abc` }), `NaN`]
]

// fromJSON with values that are first turned into a string, or cannot be
const jsonOthers = [
  [() => math.number.fromJSON({ value: -0 }), `0`],
  [() => math.number.fromJSON({ value: 1e21 }), `1e+21`],
  [() => math.number.fromJSON({ value: 12n }), `12`],
  [() => math.number.fromJSON({ value: true }), `NaN`],
  [() => math.number.fromJSON({ value: [1.5, 2] }), `1.5`],
  [() => math.number.fromJSON({ value: {} }), `NaN`],
  [() => math.number.fromJSON({ value: math.bignumber(`0.1`) }), `0.1`],
  [() => math.number.fromJSON({ value: Symbol(`s`) }), `throws TypeError: Cannot convert a Symbol value to a string`],
  [() => math.number.fromJSON({ value: Object.create(null) }), `throws TypeError: Cannot convert object to primitive value`],
  [() => math.number.fromJSON(null), `throws TypeError: Cannot read properties of null (reading 'value')`]
]

const rows = [
  ...nanStrings, ...readableStrings, ...unreadableStrings, ...wordSizes,
  ...radixPoints, ...radixPointsBadDigits, ...radixPointsInText,
  ...collections, ...expressions, ...callers,
  ...revived, ...jsonStrings, ...jsonOthers
]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
