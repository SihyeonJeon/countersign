import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

// math.Range is the class made by the changed module, so everything in it can
// be called from here: the constructor, parse, fromJSON, clone, size, min, max.
const { Range } = math

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// a range whose public properties were assigned after construction
function changed (props) {
  return Object.assign(new Range(0, 4), props)
}

// constructor: parameters that are left out, null or undefined get the default
const defaults = [
  [() => new Range(), `Range { start: 0, end: 0, step: 1 }`],
  [() => new Range(3), `Range { start: 3, end: 0, step: 1 }`],
  [() => new Range(null, 4, null), `Range { start: 0, end: 4, step: 1 }`],
  [() => new Range(undefined, 4, undefined), `Range { start: 0, end: 4, step: 1 }`],
  [() => new Range(1, null, 2), `Range { start: 1, end: 0, step: 2 }`]
]

// constructor: numbers, including those whose text form is special
const numbers = [
  [() => new Range(2, 6), `Range { start: 2, end: 6, step: 1 }`],
  [() => new Range(10, 4.5, -1.5), `Range { start: 10, end: 4.5, step: -1.5 }`],
  [() => new Range(-0, -0), `Range { start: 0, end: 0, step: 1 }`],
  [() => new Range(0.1 + 0.2, 1e21, 5e-324), `Range { start: 0.30000000000000004, end: 1e+21, step: 5e-324 }`],
  [() => new Range(-Number.MAX_VALUE, Number.MAX_VALUE), `Range {
  start: -1.7976931348623157e+308,
  end: 1.7976931348623157e+308,
  step: 1
}`],
  [() => new Range(-Infinity, Infinity, Infinity), `Range { start: -Infinity, end: Infinity, step: Infinity }`],
  [() => new Range(NaN, 4), `throws TypeError: Parameter start must be numeric, not "NaN"`],
  [() => new Range(0, NaN), `throws TypeError: Parameter end must be numeric, not "NaN"`],
  [() => new Range(0, 4, NaN), `throws TypeError: Parameter step must be numeric, not "NaN"`],
  [() => new Range(NaN, NaN, NaN), `throws TypeError: Parameter start must be numeric, not "NaN"`],
  [() => new Range(0, 4, 0), `throws Error: Step must not be zero`],
  [() => new Range(0, 4, -0), `throws Error: Step must not be zero`],
  [() => new Range(NaN, 4, 0), `throws Error: Step must not be zero`]
]

// constructor: strings that start with a number, in each position
const numericStrings = [
  [() => new Range(`2`, `6`, `3`), `Range { start: 2, end: 6, step: 3 }`],
  [() => new Range(` \t\n2 `, `\u00a06`), `Range { start: 2, end: 6, step: 1 }`],
  [() => new Range(`+2`, `-6.50`, `-.5`), `Range { start: 2, end: -6.5, step: -0.5 }`],
  [() => new Range(`2.`, `1e3`, `1E-2`), `Range { start: 2, end: 1000, step: 0.01 }`],
  [() => new Range(`2px`, `6 cm`, `1.5.7`), `Range { start: 2, end: 6, step: 1.5 }`],
  [() => new Range(`0x10`, `0b11`, `1_000`), `Range { start: 0, end: 0, step: 1 }`],
  [() => new Range(`1,5`, `3e`, `2/3`), `Range { start: 1, end: 3, step: 2 }`],
  [() => new Range(`-0`, `12n`), `Range { start: -0, end: 12, step: 1 }`],
  [() => new Range(`-Infinity`, `Infinityx`), `Range { start: -Infinity, end: Infinity, step: 1 }`],
  [() => new Range(`-1e1000`, `1e1000`, `1e-1000`), `throws Error: Step must not be zero`],
  [() => new Range(`9007199254740993`, `0.1000000000000000055`), `Range { start: 9007199254740992, end: 0.1, step: 1 }`],
  [() => new Range(0, 4, `0`), `throws Error: Step must not be zero`],
  [() => new Range(0, 4, `0x2`), `throws Error: Step must not be zero`]
]

// constructor: strings that do not start with a number, in each position
const otherStrings = [
  [() => new Range(`str`, 4), `throws TypeError: Parameter start must be numeric, not "str"`],
  [() => new Range(0, `str`), `throws TypeError: Parameter end must be numeric, not "str"`],
  [() => new Range(0, 4, `str`), `throws TypeError: Parameter step must be numeric, not "str"`],
  [() => new Range(``, 4), `throws TypeError: Parameter start must be numeric, not ""`],
  [() => new Range(0, ` `), `throws TypeError: Parameter end must be numeric, not " "`],
  [() => new Range(0, 4, ``), `throws TypeError: Parameter step must be numeric, not ""`],
  [() => new Range(`NaN`, 4), `throws TypeError: Parameter start must be numeric, not "NaN"`],
  [() => new Range(`infinity`, 4), `throws TypeError: Parameter start must be numeric, not "infinity"`],
  [() => new Range(`$5`, 4), `throws TypeError: Parameter start must be numeric, not "$5"`],
  [() => new Range(`- 5`, 4), `throws TypeError: Parameter start must be numeric, not "- 5"`],
  [() => new Range(`\u22125`, 4), `throws TypeError: Parameter start must be numeric, not "−5"`],
  [() => new Range(`\uff15`, 4), `throws TypeError: Parameter start must be numeric, not "５"`]
]

// constructor: the other numeric types, demoted to number
const numericTypes = [
  [() => new Range(2n, 6n, 3n), `Range { start: 2, end: 6, step: 3 }`],
  [() => new Range(-9007199254740993n, 10n ** 400n), `Range { start: -9007199254740992, end: Infinity, step: 1 }`],
  [() => new Range(0, 4, 0n), `throws Error: Step must not be zero`],
  [() => new Range(math.bignumber(2), math.bignumber(`6.5`), math.bignumber(`0.5`)), `Range { start: 2, end: 6.5, step: 0.5 }`],
  [() => new Range(math.bignumber(`0.12345678901234567890123`), math.bignumber(`1e500`)), `Range { start: 0.12345678901234568, end: Infinity, step: 1 }`],
  [() => new Range(math.bignumber(-Infinity), math.bignumber(`-0`)), `Range { start: -Infinity, end: 0, step: 1 }`],
  [() => new Range(math.bignumber(NaN), 4), `throws TypeError: Parameter start must be numeric, not "NaN"`],
  [() => new Range(0, 4, math.bignumber(0)), `throws Error: Step must not be zero`],
  [() => new Range(math.fraction(1, 2), math.fraction(7, 3), math.fraction(1, 3)), `Range { start: 0.5, end: 2.3333333333333335, step: 0.3333333333333333 }`],
  [() => new Range(0, 4, math.fraction(0)), `throws Error: Step must not be zero`],
  [() => new Range(math.complex(2, 3), math.complex(4, 0)), `Range { start: 2, end: 4, step: 1 }`],
  [() => new Range(math.complex(0, 1), 4), `throws TypeError: Parameter start must be numeric, not "i"`],
  [() => new Range(math.unit(5, `cm`), math.unit(`7 m`)), `Range { start: 5, end: 7, step: 1 }`],
  [() => new Range(math.unit(`cm`), 4), `throws TypeError: Parameter start must be numeric, not "cm"`]
]

// constructor: values that are not numeric, which are read through their text
const otherTypes = [
  [() => new Range(true, 4), `throws TypeError: Parameter start must be numeric, not "true"`],
  [() => new Range(0, false), `throws TypeError: Parameter end must be numeric, not "false"`],
  [() => new Range(0, 4, true), `throws TypeError: Parameter step must be numeric, not "true"`],
  [() => new Range([], 4), `throws TypeError: Parameter start must be numeric, not ""`],
  [() => new Range([2, 3], [[6]], [2]), `Range { start: 2, end: 6, step: 2 }`],
  [() => new Range(math.matrix([2, 3]), 4), `throws TypeError: Parameter start must be numeric, not "[2, 3]"`],
  [() => new Range(new Range(2, 6), 4), `Range { start: 2, end: 4, step: 1 }`],
  [() => new Range({}, 4), `throws TypeError: Parameter start must be numeric, not "[object Object]"`],
  [() => new Range(new Date(NaN), 4), `throws TypeError: Parameter start must be numeric, not "Invalid Date"`],
  [() => new Range(Object(2), Object(`6`), Object(3n)), `Range { start: 2, end: 6, step: 3 }`],
  [() => new Range({ valueOf: () => 2 }, 4), `throws TypeError: Parameter start must be numeric, not "[object Object]"`],
  [() => new Range({ toString: () => `2`, valueOf: () => 3 }, 4), `Range { start: 2, end: 4, step: 1 }`],
  [() => new Range(0, { [Symbol.toPrimitive]: (hint) => hint === `string` ? 5 : 6 }), `Range { start: 0, end: 5, step: 1 }`],
  [() => new Range({ toString () { throw new RangeError(`no text`) } }, 4), `throws RangeError: no text`]
]

// constructor: values that have no text at all, in each position
const withoutText = [
  [() => new Range(Symbol(`a`), 4), `throws TypeError: Cannot convert a Symbol value to a string`],
  [() => new Range(0, Symbol(`a`)), `throws TypeError: Cannot convert a Symbol value to a string`],
  [() => new Range(0, 4, Symbol(`a`)), `throws TypeError: Cannot convert a Symbol value to a string`],
  [() => new Range(Object.create({ toString: null }), 4), `throws TypeError: Cannot convert object to primitive value`]
]

// constructor called through fromJSON, the JSON reviver and clone
const revived = [
  [() => Range.fromJSON({ start: `2`, end: 6n, step: math.bignumber(2) }), `Range { start: 2, end: 6, step: 2 }`],
  [() => Range.fromJSON({}), `Range { start: 0, end: 0, step: 1 }`],
  [() => Range.fromJSON({ start: 0, end: `x` }), `throws TypeError: Parameter end must be numeric, not "x"`],
  [() => JSON.parse(`{"mathjs":"Range","start":"2","end":"6"}`, math.reviver), `Range { start: 2, end: 6, step: 1 }`],
  [() => JSON.parse(`{"mathjs":"Range","start":"a","end":6}`, math.reviver), `throws TypeError: Parameter start must be numeric, not "a"`],
  [() => JSON.parse(JSON.stringify(new Range(1, Infinity, 2)), math.reviver), `Range { start: 1, end: 0, step: 2 }`],
  [() => math.clone(new Range(2, 6, 3)), `Range { start: 2, end: 6, step: 3 }`],
  [() => changed({ start: `1`, end: null }).clone(), `Range { start: 1, end: 0, step: 1 }`],
  [() => changed({ start: NaN }).clone(), `throws TypeError: Parameter start must be numeric, not "NaN"`]
]

// parse: strings that hold a range
const parsed = [
  [() => Range.parse(`2:6`), `Range { start: 2, end: 6, step: 1 }`],
  [() => Range.parse(`10:-1:4`), `Range { start: 10, end: 4, step: -1 }`],
  [() => Range.parse(` 2 :\t0.5\n: 6 `), `Range { start: 2, end: 6, step: 0.5 }`],
  [() => Range.parse(`-0:.5e1`), `Range { start: 0, end: 5, step: 1 }`],
  [() => Range.parse(`2px:3px:6px`), `Range { start: 2, end: 6, step: 3 }`],
  [() => Range.parse(`0x10:0x20`), `Range { start: 0, end: 0, step: 1 }`],
  [() => Range.parse(`-Infinity:Infinity`), `Range { start: -Infinity, end: Infinity, step: 1 }`],
  [() => Range.parse(`0:1e1000:1e1000`), `Range { start: 0, end: Infinity, step: Infinity }`],
  [() => Range.parse(`0:0:4`), `throws Error: Step must not be zero`],
  [() => Range.parse(`0:1e-1000:4`), `throws Error: Step must not be zero`]
]

// parse: a part that is not a number, or another number of parts
const notParsed = [
  [() => Range.parse(`a:4`), `null`],
  [() => Range.parse(`0:a`), `null`],
  [() => Range.parse(`0:a:4`), `null`],
  [() => Range.parse(`0:NaN`), `null`],
  [() => Range.parse(`:`), `null`],
  [() => Range.parse(`:4`), `null`],
  [() => Range.parse(`0:`), `null`],
  [() => Range.parse(`0: :4`), `null`],
  [() => Range.parse(``), `null`],
  [() => Range.parse(`3`), `null`],
  [() => Range.parse(`1:2:3:4`), `null`],
  [() => Range.parse(`0:end`), `null`]
]

// parse: values that are not a string
const notStrings = [
  [() => Range.parse(), `null`],
  [() => Range.parse(2), `null`],
  [() => Range.parse([`2:6`]), `null`],
  [() => Range.parse(Object(`2:6`)), `null`]
]

// size: direction, rounding and empty ranges
const sizes = [
  [() => new Range(0, 8.1, 2).size(), `[ 5 ]`],
  [() => new Range(3, -1.1, -2).size(), `[ 3 ]`],
  [() => new Range(4, 4).size(), `[ 0 ]`],
  [() => new Range(0, 4, -1).size(), `[ 0 ]`],
  [() => new Range(4, 0).size(), `[ 0 ]`],
  [() => new Range(`0`, 4n, math.fraction(1, 2)).size(), `[ 8 ]`]
]

// size, and min and max which use it: infinite bounds and steps, where the
// length can be Infinity or NaN
const infiniteSizes = [
  [() => new Range(0, Infinity).size(), `[ Infinity ]`],
  [() => new Range(0, -Infinity, -1).size(), `[ Infinity ]`],
  [() => new Range(0, 4, Infinity).size(), `[ 0 ]`],
  [() => new Range(Infinity, Infinity).size(), `[ 0 ]`],
  [() => new Range(0, Infinity, Infinity).size(), `[ 0 ]`],
  [() => new Range(0, -Infinity, -Infinity).size(), `[ 0 ]`],
  [() => new Range(0, Infinity, Infinity).min(), `undefined`],
  [() => new Range(0, Infinity, Infinity).max(), `undefined`],
  [() => new Range(0, Infinity).max(), `Infinity`]
]

// size: properties assigned after construction, which skip the constructor
const changedSizes = [
  [() => changed({ start: NaN }).size(), `[ 0 ]`],
  [() => changed({ step: 0 }).size(), `[ 0 ]`],
  [() => changed({ end: 0, step: 0 }).size(), `[ 0 ]`],
  [() => changed({ end: 0, step: NaN }).size(), `[ 0 ]`],
  [() => changed({ end: `x`, step: 0 }).size(), `[ 0 ]`],
  [() => changed({ end: undefined, step: undefined }).size(), `[ 0 ]`],
  [() => changed({ end: `4`, step: `2` }).size(), `[ 2 ]`],
  [() => changed({ end: math.bignumber(5), step: math.bignumber(2) }).size(), `[ 3 ]`],
  [() => changed({ start: 0n, end: 4n, step: 2n }).size(), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => changed({ start: 0n }).size(), `throws TypeError: Cannot mix BigInt and other types, use explicit conversions`]
]

// ranges inside an Index, in a matrix subset and in the expression parser
const callers = [
  [() => math.index(new Range(`1`, 3n), 0).size(), `[ 2, 1 ]`],
  [() => math.index(new Range(0, Infinity, Infinity)).size(), `[ 0 ]`],
  [() => math.index(new Range(0, Infinity, Infinity)).max(), `[ undefined ]`],
  [() => math.subset([5, 6, 7, 8], math.index(new Range(`1`, 3n))), `[ 6, 7 ]`],
  [() => math.subset([5, 6, 7, 8], math.index(new Range(2, 2))), `[]`],
  [() => math.subset([5, 6, 7, 8], math.index(Range.parse(`0:2:4`))), `[ 5, 7 ]`],
  [() => math.subset([5, 6, 7, 8], math.index(new Range(0, Infinity, Infinity))), `[ 5 ]`],
  [() => math.evaluate(`index(r)`, { r: new Range(`1`, 3n) }).size(), `[ 3 ]`],
  [() => math.evaluate(`[5, 6, 7, 8][r]`, { r: Range.parse(`4:-1:1`) }).toArray(), `[ 8, 7, 6, 5 ]`]
]

const rows = [
  ...defaults, ...numbers, ...numericStrings, ...otherStrings, ...numericTypes,
  ...otherTypes, ...withoutText, ...revived, ...parsed, ...notParsed,
  ...notStrings, ...sizes, ...infiniteSizes, ...changedSizes, ...callers
]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
