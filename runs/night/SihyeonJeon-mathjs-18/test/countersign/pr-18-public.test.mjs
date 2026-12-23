// Records what simplifyConstant does with constants that are not plain numbers
// or strings, and with numbers that it has to read back from a string.
import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

function outcome (call) {
  try {
    return inspect(call(), { breakLength: Infinity })
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

// simplify a single constant that holds any JavaScript or math.js value
function constant (value, options = {}) {
  return math.simplifyConstant(new math.ConstantNode(value), options)
}

// simplify an expression
function simplified (expression, options = {}) {
  return math.simplifyConstant(math.parse(expression), options)
}

// Simplify a call to a function that refuses its first arguments (as many
// functions refuse fractions) and answers the second attempt with a string:
// simplifyConstant then reads a number from that string.
function reread (answer, options = {}) {
  let attempts = 0
  const flaky = () => {
    if (attempts++ === 0) throw new Error('no fractions please')
    return answer
  }
  math.import({ flaky }, { override: true })
  return simplified('flaky(1)', options)
}

function withConfig (config, call) {
  const { number, numberFallback } = math.config()
  math.config(config)
  try {
    return call()
  } finally {
    math.config({ number, numberFallback })
  }
}

// constants without a number type of their own: booleans, null, undefined
const primitives = [
  [() => constant(true), `ConstantNode { value: 1 }`],
  [() => constant(false), `ConstantNode { value: 0 }`],
  [() => constant(null), `throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: identifier | null, index: 0)`],
  [() => constant(undefined), `ConstantNode { value: undefined }`],
  [() => constant(Symbol('s')), `throws TypeError: Cannot convert a Symbol value to a number`],
  [() => constant(true, { exactFractions: false }), `ConstantNode { value: 1 }`],
  [() => constant(true, { fractionsLimit: 1 }), `ConstantNode { value: 1 }`]
]

// math.js number types: BigNumber, Fraction, Complex, Unit
const numberTypes = [
  [() => constant(math.bignumber('0.1')), `ConstantNode { value: 0.1 }`],
  [() => constant(math.bignumber(-3)).toString(), `'-3'`],
  [() => constant(math.bignumber(NaN)), `ConstantNode { value: NaN }`],
  [() => constant(math.bignumber(Infinity)), `ConstantNode { value: Infinity }`],
  [() => constant(math.bignumber('1e500')), `ConstantNode { value: 1e+500 }`],
  [() => constant(math.fraction(4)), `ConstantNode { value: 4 }`],
  [() => constant(math.fraction(-1, 3)).toString(), `'-1 / 3'`],
  [() => constant(math.fraction(1, 3), { exactFractions: false }).toString(), `'1 / 3'`],
  [() => constant(math.complex(2, 0)), `ConstantNode { value: 2 }`],
  [() => constant(math.complex(0.5, 0)).toString(), `'1 / 2'`],
  [() => constant(math.complex(0.5, 0), { exactFractions: false }), `ConstantNode { value: 0.5 }`],
  [() => constant(math.complex(2, 3)), `ConstantNode { value: Complex { re: 2, im: 3 } }`],
  [() => constant(math.complex(0, 1)), `ConstantNode { value: Complex { re: 0, im: 1 } }`],
  [() => constant(math.complex(NaN, 0)), `ConstantNode { value: Complex { re: NaN, im: 0 } }`],
  [() => constant(math.complex(Infinity, 0)), `ConstantNode { value: Infinity }`],
  [() => constant(math.unit('5 cm')).toString(), `'5 cm'`],
  [() => constant(math.unit(5)), `throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: Unit, index: 0)`]
]

// arrays and matrices: an array of at most one item can look like a number
const collections = [
  [() => constant([]), `ArrayNode { items: [] }`],
  [() => constant([5]), `ArrayNode { items: [ ConstantNode { value: 5 } ] }`],
  [() => constant([0.5]), `ArrayNode { items: [ ConstantNode { value: 0.5 } ] }`],
  [() => constant([[5]]).toString(), `'[[5]]'`],
  [() => constant(['7']), `ArrayNode { items: [ ConstantNode { value: '7' } ] }`],
  [() => constant(['x']), `ConstantNode { value: [ 'x' ] }`],
  [() => constant([2n]), `ArrayNode { items: [ ConstantNode { value: 2n } ] }`],
  [() => constant([null]), `throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Matrix or boolean or Array, actual: identifier | null, index: 0)`],
  [() => constant([true]), `ConstantNode { value: [ true ] }`],
  [() => constant([NaN]), `ConstantNode { value: [ NaN ] }`],
  [() => constant([1, 2]), `ConstantNode { value: [ 1, 2 ] }`],
  [() => constant([Symbol('s')]), `throws TypeError: Cannot convert a Symbol value to a string`],
  [() => constant(math.matrix([5])), `ConstantNode { value: DenseMatrix { _data: [ 5 ], _size: [ 1 ], _datatype: undefined } }`],
  [() => constant(math.matrix([])), `ConstantNode { value: DenseMatrix { _data: [], _size: [ 0 ], _datatype: undefined } }`],
  [() => constant(math.sparse([[5]])).toString(), String.raw`'Sparse Matrix [1 x 1] density: 1\n\n    (0, 0) ==> 5'`],
  [() => constant(new math.Range(1, 3)), `ConstantNode { value: Range { start: 1, end: 3, step: 1 } }`],
  [() => constant(new math.ResultSet([1])), `ConstantNode { value: ResultSet { entries: [ 1 ] } }`]
]

// other objects: what counts is the primitive that they convert to
const objects = [
  [() => constant({}), `ConstantNode { value: {} }`],
  [() => constant(new Map()), `ConstantNode { value: Map(0) {} }`],
  [() => constant(/a/), `ConstantNode { value: /a/ }`],
  [() => constant(Math.max), `ConstantNode { value: [Function: max] }`],
  [() => constant(new Date(0)), `throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: Date, index: 0)`],
  [() => constant(new Date(NaN)), `ConstantNode { value: Invalid Date }`],
  [() => constant(Object(2.5)), `throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: any, index: 0)`],
  [() => constant(Object('')), `throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: any, index: 0)`],
  [() => constant(Object('x')), `ConstantNode { value: [String: 'x'] }`],
  [() => constant(Object(true)), `throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: identifier, index: 0)`],
  [() => constant(math.parse('3')), `throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: ConstantNode | Node, index: 0)`],
  [() => constant(math.parse('x')), `ConstantNode { value: SymbolNode { name: 'x' } }`],
  [() => constant(math.chain(2)), `throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: Chain, index: 0)`],
  [() => constant(math.chain('x')), `ConstantNode { value: Chain { value: 'x' } }`],
  [() => constant(Object.create(null)), `throws TypeError: Cannot convert object to primitive value`],
  [() => constant({ valueOf () { throw new RangeError('no value') } }), `throws RangeError: no value`]
]

// objects that convert to a bigint
const bigintObjects = [
  [() => constant(Object(2n)), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => constant(math.chain(2n)), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => constant({ valueOf: () => 4n }), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => constant({ [Symbol.toPrimitive]: () => 4n }), `throws TypeError: Cannot convert a BigInt value to a number`]
]

// the same constants written in an expression, in each place that can hold one
const expressions = [
  [() => simplified(`true + 1`), `ConstantNode { value: 2 }`],
  [() => simplified(`null + 1`), `throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: identifier | null, index: 0)`],
  [() => simplified(`undefined + 1`).toString(), `'undefined + 1'`],
  [() => simplified(`x * (true)`).toString(), `'x * 1'`],
  [() => simplified(`-true`).toString(), `'-1'`],
  [() => simplified(`not true`), `ConstantNode { value: 0 }`],
  [() => simplified(`f(false, undefined)`).toString(), `'f(0, undefined)'`],
  [() => simplified(`f(null)`), `throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: identifier | null, index: 0)`],
  [() => simplified(`[true, x]`).toString(), `'[1, x]'`],
  [() => simplified(`[true, undefined]`).toString(), `'[1, undefined]'`],
  [() => simplified(`{a: true, b: undefined}`).toString(), `'{"a": 1, "b": undefined}'`],
  [() => simplified(`[4, 5][true]`), `ConstantNode { value: 4 }`],
  [() => simplified(`[4, 5][undefined]`), `throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: identifier | undefined, index: 0)`]
]

// other functions that simplify constants on their way
const callers = [
  [() => math.simplify('true + x').toString(), `'x + 1'`],
  [() => math.simplify('f(null)'), `throws TypeError: Unexpected type of argument in function unnamed (expected: number or Complex or BigNumber or bigint or Fraction or string or Array or Matrix or boolean, actual: identifier | null, index: 0)`],
  [() => math.simplify('f(undefined)').toString(), `'f(undefined)'`],
  [() => math.simplify('hex(255) + x').toString(), `'x'`],
  [() => math.rationalize('true + x').toString(), `'x + 1'`],
  [() => math.derivative('true * x', 'x').toString(), `'1'`],
  [() => math.evaluate('simplifyConstant(parse("true + 1"))'), `ConstantNode { value: 2 }`]
]

// built-in functions that refuse fractions and then return a string
const builtins = [
  [() => simplified(`hex(255)`), `ConstantNode { value: 0 }`],
  [() => simplified(`bin(-3)`), `ConstantNode { value: 0 }`],
  [() => simplified(`format(0.5, 3)`).toString(), `'1 / 2'`],
  [() => simplified(`format(0.5, 3)`, { exactFractions: false }), `ConstantNode { value: '0.5' }`],
  [() => simplified(`format(1/3, 3) + x`).toString(), `'333 / 1000 + x'`],
  [() => simplified(`format(-123456, 2)`).toString(), `'-1.2e+5'`],
  [() => simplified(`format(NaN, 3)`), `ConstantNode { value: NaN }`],
  [() => simplified(`format(-Infinity, 3)`).toString(), `'-Infinity'`],
  [() => simplified(`format(true, 3)`), `ConstantNode { value: 1 }`],
  [() => simplified(`format("12", 3)`), `ConstantNode { value: NaN }`],
  [() => simplified(`format([1, 2], 3)`), `ConstantNode { value: NaN }`]
]

// strings that are a number from start to end
const numericStrings = [
  [() => reread(`42`), `ConstantNode { value: 42 }`],
  [() => reread(`+5`), `ConstantNode { value: 5 }`],
  [() => reread(`-2.5`).toString(), `'-5 / 2'`],
  [() => reread(`.5`).toString(), `'1 / 2'`],
  [() => reread(`5.`), `ConstantNode { value: 5 }`],
  [() => reread(`2.5e-3`).toString(), `'1 / 400'`],
  [() => reread(` \n\t7 `), `ConstantNode { value: 7 }`],
  [() => reread(`\u00a0\ufeff7`), `ConstantNode { value: 7 }`],
  [() => reread(`-0`), `ConstantNode { value: 0 }`],
  [() => reread(`-0`, { exactFractions: false }), `ConstantNode { value: -0 }`],
  [() => reread(`9007199254740993`), `ConstantNode { value: 9007199254740992 }`],
  [() => reread(`1e400`), `ConstantNode { value: Infinity }`],
  [() => reread(`1e-400`), `ConstantNode { value: 0 }`],
  [() => reread(`-Infinity`).toString(), `'-Infinity'`]
]

// strings that only start with a number, or hold none
const otherStrings = [
  [() => reread(`12 apples`), `ConstantNode { value: 12 }`],
  [() => reread(`1,5`), `ConstantNode { value: 1 }`],
  [() => reread(`1_000`), `ConstantNode { value: 1 }`],
  [() => reread(`1.2.3`).toString(), `'6 / 5'`],
  [() => reread(`3e`), `ConstantNode { value: 3 }`],
  [() => reread(`12n`), `ConstantNode { value: 12 }`],
  [() => reread(`0x1f`), `ConstantNode { value: 0 }`],
  [() => reread(``), `ConstantNode { value: NaN }`],
  [() => reread(` `), `ConstantNode { value: NaN }`],
  [() => reread(`NaN`), `ConstantNode { value: NaN }`],
  [() => reread(`infinity`), `ConstantNode { value: NaN }`],
  [() => reread(`abc`), `ConstantNode { value: NaN }`],
  [() => reread(`- 1`), `ConstantNode { value: NaN }`],
  [() => reread(`\u0663`), `ConstantNode { value: NaN }`]
]

// options that decide whether the number read becomes a fraction
const fractionOptions = [
  [() => reread(`0.25`, { exactFractions: false }), `ConstantNode { value: 0.25 }`],
  [() => reread(`0.25`, { fractionsLimit: 5 }).toString(), `'1 / 4'`],
  [() => reread(`0.25`, { fractionsLimit: 4 }), `ConstantNode { value: 0.25 }`],
  [() => reread(`0.25`, { fractionsLimit: '4' }).toString(), `'1 / 4'`]
]

// configured number types: bigint uses its fallback for what is no integer
const configs = [
  [() => withConfig({ number: 'bigint' }, () => reread(`2.5`)).toString(), `'5 / 2'`],
  [() => withConfig({ number: 'bigint' }, () => reread(`12n`)), `ConstantNode { value: 12 }`],
  [() => withConfig({ number: 'bigint' }, () => reread(`0x1f`)), `ConstantNode { value: 31n }`],
  [() => withConfig({ number: 'bigint', numberFallback: 'BigNumber' }, () => reread(`2.5`)), `ConstantNode { value: 2.5 }`],
  [() => withConfig({ number: 'BigNumber' }, () => reread(`2.5`)), `ConstantNode { value: 2.5 }`],
  [() => withConfig({ number: 'Fraction' }, () => reread(`2.5`)).toString(), `'5 / 2'`],
  [() => withConfig({ number: 'BigNumber' }, () => constant(true)), `ConstantNode { value: 1 }`]
]

const rows = [
  ...primitives, ...numberTypes, ...collections, ...objects, ...bigintObjects,
  ...expressions, ...callers, ...builtins,
  ...numericStrings, ...otherStrings, ...fractionOptions, ...configs
]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
