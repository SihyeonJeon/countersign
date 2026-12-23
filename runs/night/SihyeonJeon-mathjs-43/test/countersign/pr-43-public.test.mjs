// Records how binary, octal and hex strings with a radix point become numbers:
// through number() itself, and through the functions and the expression parser
// that hand their strings to it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const { number, numeric, evaluate, format } = math
const bigints = math.create({ number: 'bigint' })
const bignumbers = math.create({ number: 'BigNumber' })
const fractions = math.create({ number: 'Fraction' })

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// digits that all belong to the radix
const valid = [
  [() => number(`0b1.1`), `1.5`],
  [() => number(`0b101.011`), `5.375`],
  [() => number(`0o17.17`), `15.234375`],
  [() => number(`0xff.ff`), `255.99609375`],
  [() => number(`0xFf.aB`), `255.66796875`],
  [() => number(`0x0.0`), `0`],
  [() => number(`0x00ff.80`), `255.5`]
]

// nothing before the point, or nothing after it
const missingParts = [
  [() => number(`0b.1`), `throws SyntaxError: String "0b.1" is not a valid number`],
  [() => number(`0x.8`), `throws SyntaxError: String "0x.8" is not a valid number`],
  [() => number(`0x.`), `throws SyntaxError: String "0x." is not a valid number`],
  [() => number(`0b1.`), `1`],
  [() => number(`0o7.`), `7`],
  [() => number(`0xff.`), `255`]
]

// digits too large for the radix: the integer part stops at the first one,
// the fractional part is read digit by digit and does not accept any
const wrongDigits = [
  [() => number(`0b2.1`), `throws SyntaxError: String "0b2.1" is not a valid number`],
  [() => number(`0b12.1`), `1.5`],
  [() => number(`0b1f.1`), `1.5`],
  [() => number(`0b12.`), `1`],
  [() => number(`0o8.1`), `throws SyntaxError: String "0o8.1" is not a valid number`],
  [() => number(`0o78.1`), `7.125`],
  [() => number(`0b1.2`), `throws SyntaxError: String "0b1.2" is not a valid number`],
  [() => number(`0b1.12`), `throws SyntaxError: String "0b1.12" is not a valid number`],
  [() => number(`0b1.21`), `throws SyntaxError: String "0b1.21" is not a valid number`],
  [() => number(`0o7.8`), `throws SyntaxError: String "0o7.8" is not a valid number`],
  [() => number(`0o7.a`), `throws SyntaxError: String "0o7.a" is not a valid number`]
]

// other text around or inside the number: the first match counts, the rest,
// a sign included, is ignored
const surroundingText = [
  [() => number(`-0x1.8`), `1.5`],
  [() => number(` 0x1.8\n`), `1.5`],
  [() => number(`abc0x1.8xyz`), `1.5`],
  [() => number(`10x1.8`), `1.5`],
  [() => number(`0x1.g`), `1`],
  [() => number(`0xg.8`), `throws SyntaxError: String "0xg.8" is not a valid number`],
  [() => number(`0x1.8.8`), `1.5`],
  [() => number(`0x1..8`), `1`],
  [() => number(`0x1.8i8`), `1.5`],
  [() => number(`0x1.8p3`), `1.5`],
  [() => number(`0x1.8e3`), `1.555419921875`],
  [() => number(`0b1.1e3`), `throws SyntaxError: String "0b1.1e3" is not a valid number`],
  [() => number(`0b1.1 0b1.2`), `1.5`],
  [() => number(`0x.8 0x1.8`), `throws SyntaxError: String "0x.8 0x1.8" is not a valid number`],
  [() => number(`0b0x1.8`), `1.5`],
  [() => number(`0x0b1.8`), `177.5`],
  [() => number(`0x1_0.8`), `throws SyntaxError: String "0x1_0.8" is not a valid number`],
  [() => number(`0x1.8_8`), `1.5`],
  [() => number(`0x1.٣`), `1`]
]

// more digits than a number holds: rounding, overflow and underflow
const longStrings = [
  [() => number(`0x1fffffffffffff.8`), `9007199254740992`],
  [() => number(`0x20000000000001.0`), `9007199254740992`],
  [() => number(`0x20000000000003.`), `9007199254740996`],
  [() => number(`0x1.0000000000001`), `1.0000000000000002`],
  [() => number(`0x1.00000000000008`), `1`],
  [() => number(`0x1.00000000000018`), `1.0000000000000004`],
  [() => number(`0x${'f'.repeat(255)}.8`), `1.1235582092889474e+307`],
  [() => number(`0x1${'0'.repeat(256)}.8`), `Infinity`],
  [() => number(`0b1${'0'.repeat(1024)}.1`), `Infinity`],
  [() => number(`0x0.${'0'.repeat(254)}1`), `8.900295434028806e-308`],
  [() => number(`0x0.${'0'.repeat(255)}1`), `0`]
]

// strings just outside the format, which take another path
const otherStrings = [
  [() => number(`0X1.8`), `throws SyntaxError: String "0X1.8" is not a valid number`],
  [() => number(`0x1,8`), `throws SyntaxError: String "0x1,8" is not a valid number`],
  [() => number(`0xff`), `255`],
  [() => number(`0xffi8`), `-1`],
  [() => number(`1.8`), `1.8`]
]

// number() on collections, in a chain, as a callback and on what format() wrote
const numberCalls = [
  [() => number([`0b1.1`, [`0x1.8`, `2.5`]]), `[ 1.5, [ 1.5, 2.5 ] ]`],
  [() => number([`0x1.8`, `0b1.2`]), `throws SyntaxError: String "0b1.2" is not a valid number`],
  [() => number(math.matrix([`0x1.8`, `0o7.4`])), `DenseMatrix { _data: [ 1.5, 7.5 ], _size: [ 2 ], _datatype: undefined }`],
  [() => math.map([`0x1.8`, `0b1.1`], number), `[ 1.5, 1.5 ]`],
  [() => math.chain(`0x1.8`).number().done(), `1.5`],
  [() => number(format(10.5, { notation: `hex` })), `10.5`],
  [() => number(format(-10.5, { notation: `hex` })), `10.5`],
  [() => number(format(8.125, { notation: `oct` })), `8.125`],
  [() => number(format(0.1, { notation: `bin` })), `0.1`]
]

// functions that convert strings with number()
const callers = [
  [() => numeric(`0x1.8`), `1.5`],
  [() => numeric(`0b1.2`, `number`), `throws SyntaxError: String "0b1.2" is not a valid number`],
  [() => math.unaryPlus(`0x1.8`), `1.5`],
  [() => math.unaryPlus(`0x.8`), `throws SyntaxError: String "0x.8" is not a valid number`],
  [() => math.prod(`0o7.4`), `7.5`],
  [() => math.median(`0x1.8`), `1.5`],
  [() => math.cumsum([`0x1.8`, 1]), `[ 1.5, 2.5 ]`],
  [() => bigints.unaryPlus(`0x1.8`), `1.5`],
  [() => bigints.unaryPlus(`0x1.`), `1`]
]

// literals in expressions: the parser reads the sign, units and any letters
// after the digits itself
const literals = [
  [() => evaluate(`0b1.1`), `1.5`],
  [() => evaluate(`0o7.4`), `7.5`],
  [() => evaluate(`-0x1.8`), `-1.5`],
  [() => evaluate(`0x1.`), `1`],
  [() => evaluate(`0x.8`), `throws SyntaxError: String "0x.8" is not a valid number`],
  [() => evaluate(`0b12.1`), `1.5`],
  [() => evaluate(`0b2.1`), `throws SyntaxError: String "0b2.1" is not a valid number`],
  [() => evaluate(`0b1.2`), `throws SyntaxError: String "0b1.2" is not a valid number`],
  [() => evaluate(`0x1.8.8`), `throws SyntaxError: Unexpected part ".8" (char 6)`],
  [() => evaluate(`0x1.8i8`), `1.5`],
  [() => evaluate(`0x1.8e3`), `1.555419921875`],
  [() => evaluate(`0x1.8pi`), `1.5`],
  [() => evaluate(`0x1.8 pi`), `4.71238898038469`],
  [() => evaluate(`0x1.8 cm`).toString(), `'1.5 cm'`],
  [() => evaluate(`[0x1.8, 0b1.1]`).toArray(), `[ 1.5, 1.5 ]`],
  [() => evaluate(`number("0x1.8")`), `1.5`],
  [() => math.parse(`0xff.8`).toString(), `'255.5'`],
  [() => math.simplify(`0x1.8 * x`).toString(), `'x * 3 / 2'`],
  [() => math.derivative(`0x1.8 * x`, `x`).toString(), `'3 / 2'`]
]

// instances with another number type: bigint falls back to number for a
// literal with a point, BigNumber and Fraction only come here from number()
const configured = [
  [() => bigints.evaluate(`0x1.8`), `1.5`],
  [() => bigints.evaluate(`0x1.`), `1`],
  [() => bigints.evaluate(`0b1.2`), `throws SyntaxError: String "0b1.2" is not a valid number`],
  [() => bigints.evaluate(`0xff`), `255n`],
  [() => bignumbers.number(`0x1.8`), `1.5`],
  [() => bignumbers.evaluate(`number("0b1.2")`), `throws SyntaxError: String "0b1.2" is not a valid number`],
  [() => fractions.number(`0x1.8`), `1.5`]
]

for (const [call, expected] of [
  ...valid, ...missingParts, ...wrongDigits, ...surroundingText, ...longStrings, ...otherStrings,
  ...numberCalls, ...callers, ...literals, ...configured
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
