// Records what the constant NaN is on a math instance (createNaN in src/constants.js).
// The parser turns the text NaN into a number by itself, so expressions reach the
// constant through a SymbolNode, a FunctionNode or help() instead of evaluate('NaN').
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

// a BigNumber NaN prints as NaN too, so record its type next to it
const typed = (value) => [math.typeOf(value), value]

// a new instance on which NaN was read before the config is changed
function reconfigured (before, ...changes) {
  const instance = math.create(before)
  typed(instance.NaN)
  changes.forEach(change => instance.config(change))
  return instance
}

// a new BigNumber instance with another value in the place of its BigNumber class
function withBigNumber (BigNumber, number = 'BigNumber') {
  const instance = math.create({ number })
  instance.import({ BigNumber }, { override: true })
  return instance
}

// a new BigNumber instance, handed to a callback that needs it more than once
const big = (callback) => callback(math.create({ number: 'BigNumber' }))

// the default instance, and each value of the option number at creation
const created = [
  [() => typed(math.NaN), `[ 'number', NaN ]`],
  [() => typed(math.create().NaN), `[ 'number', NaN ]`],
  [() => typed(math.create({ number: `number` }).NaN), `[ 'number', NaN ]`],
  [() => typed(math.create({ number: `BigNumber` }).NaN), `[ 'BigNumber', NaN ]`],
  [() => typed(math.create({ number: `bigint` }).NaN), `[ 'number', NaN ]`],
  [() => typed(math.create({ number: `Fraction` }).NaN), `[ 'number', NaN ]`],
  [() => typed(math.create({ number: `bigint`, numberFallback: `BigNumber` }).NaN), `[ 'number', NaN ]`]
]

// values that are not an option: only the exact string BigNumber counts
const unknownOptions = [
  [() => typed(math.create({ number: `bignumber` }).NaN), `[ 'number', NaN ]`],
  [() => typed(math.create({ number: `` }).NaN), `[ 'number', NaN ]`],
  [() => typed(math.create({ number: undefined }).NaN), `[ 'number', NaN ]`],
  [() => typed(math.create({ number: null }).NaN), `[ 'number', NaN ]`],
  [() => typed(math.create({ number: [`BigNumber`] }).NaN), `[ 'number', NaN ]`],
  [() => typed(math.create(null).NaN), `[ 'number', NaN ]`]
]

// the constant is made again when the config changes
const configChanges = [
  [() => typed(reconfigured({}, { number: `BigNumber` }).NaN), `[ 'BigNumber', NaN ]`],
  [() => typed(reconfigured({ number: `BigNumber` }, { number: `number` }).NaN), `[ 'number', NaN ]`],
  [() => typed(reconfigured({ number: `BigNumber` }, { number: `Fraction` }).NaN), `[ 'number', NaN ]`],
  [() => typed(reconfigured({}, { number: `BigNumber` }, { number: `number` }).NaN), `[ 'number', NaN ]`],
  [() => typed(reconfigured({ number: `BigNumber` }, { matrix: `Array` }).NaN), `[ 'BigNumber', NaN ]`],
  [() => typed(reconfigured({ number: `BigNumber` }, { number: undefined }).NaN), `[ 'number', NaN ]`],
  [() => typed(reconfigured({ number: `BigNumber` }, { number: `other` }).NaN), `[ 'number', NaN ]`]
]

// what the BigNumber NaN is made of, also at the smallest precision
const bigNumberParts = [
  [() => inspect(math.create({ number: `BigNumber` }).NaN, { customInspect: false, depth: 0 }), `'Decimal { constructor: [Function], s: NaN, e: NaN, d: null }'`],
  [() => big(m => m.NaN instanceof m.BigNumber), `true`],
  [() => big(m => m.NaN instanceof math.BigNumber), `false`],
  [() => big(m => m.NaN === m.NaN), `true`], // eslint-disable-line no-self-compare
  [() => big(m => m.NaN.isNaN()), `true`],
  [() => typed(math.create({ number: `BigNumber`, precision: 1 }).NaN), `[ 'BigNumber', NaN ]`]
]

// both kinds of NaN handed to functions that treat them differently
const consumers = [
  [() => Object.is(math.NaN, NaN), `true`],
  [() => JSON.stringify(math.NaN), `'null'`],
  [() => big(m => JSON.stringify(m.NaN)), `'{"mathjs":"BigNumber","value":"NaN"}'`],
  [() => math.format(math.NaN), `'NaN'`],
  [() => big(m => m.format(m.NaN)), `'NaN'`],
  [() => math.isNaN(math.NaN), `true`],
  [() => big(m => m.isNaN(m.NaN)), `true`],
  [() => math.equal(math.NaN, math.NaN), `false`],
  [() => big(m => m.equal(m.NaN, m.NaN)), `false`],
  [() => typed(math.add(math.NaN, 1)), `[ 'number', NaN ]`],
  [() => big(m => typed(m.add(m.NaN, 1))), `[ 'BigNumber', NaN ]`]
]

// expressions that look the constant up on the instance
const expressions = [
  [() => typed(new math.SymbolNode(`NaN`).evaluate()), `[ 'number', NaN ]`],
  [() => big(m => typed(new m.SymbolNode(`NaN`).evaluate())), `[ 'BigNumber', NaN ]`],
  [() => new math.FunctionNode(`NaN`, []).evaluate(), `throws TypeError: 'NaN' is not a function; its value is:\n  NaN`],
  [() => big(m => new m.FunctionNode(`NaN`, []).evaluate()), `throws TypeError: 'NaN' is not a function; its value is:\n  NaN`],
  [() => math.help(math.NaN).doc.name, `'NaN'`],
  [() => big(m => m.help(m.NaN).doc.name), `'NaN'`]
]

// importing over the constant, and a factory that depends on it
const imports = [
  [() => math.create().import({ NaN: 1 }), `throws Error: Cannot import "NaN": already exists`],
  [() => big(m => m.import({ NaN: 1 })), `throws Error: Cannot import "NaN": already exists`],
  [() => big(m => {
    m.import(m.factory(`usesNaN`, [`NaN`], ({ NaN: value }) => typed(value)))
    return m.usesNaN
  }), `[ 'BigNumber', NaN ]`]
]

// another BigNumber in the place of the class: called with new and the number NaN
const replacedClass = [
  [() => withBigNumber(class Big { constructor (...args) { this.args = args } }).NaN, `Big { args: [ NaN ] }`],
  [() => withBigNumber(class Big { constructor (x) { throw new RangeError(`no ${x}`) } }).NaN, `throws RangeError: no NaN`],
  [() => withBigNumber((x) => x).NaN, `throws TypeError: BigNumber is not a constructor`],
  [() => withBigNumber(5).NaN, `throws TypeError: BigNumber is not a constructor`],
  [() => withBigNumber(5, `number`).NaN, `NaN`]
]

for (const [call, expected] of [
  ...created, ...unknownOptions, ...configChanges, ...bigNumberParts,
  ...consumers, ...expressions, ...imports, ...replacedClass
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
