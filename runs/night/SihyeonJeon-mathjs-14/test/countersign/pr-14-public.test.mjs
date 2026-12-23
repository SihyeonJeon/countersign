import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

// math.replacer is the function made by the changed module. JSON.stringify
// calls it for every value; math.simplify also hands it to JSON.stringify to
// tell the matches of a rule apart.

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

function json (value) {
  return JSON.stringify(value, math.replacer)
}

// called directly: numbers, finite up to the edges of the range and not finite
const numbers = [
  [() => math.replacer('', 2.5), `2.5`],
  [() => math.replacer('', 0), `0`],
  [() => math.replacer('', -0), `-0`],
  [() => math.replacer('', Number.MIN_VALUE), `5e-324`],
  [() => math.replacer('', Number.MAX_VALUE), `1.7976931348623157e+308`],
  [() => math.replacer('', -Number.MAX_VALUE), `-1.7976931348623157e+308`],
  [() => math.replacer('', Infinity), `{ mathjs: 'number', value: 'Infinity' }`],
  [() => math.replacer('', -Infinity), `{ mathjs: 'number', value: '-Infinity' }`],
  [() => math.replacer('', NaN), `{ mathjs: 'number', value: 'NaN' }`]
]

// called directly: values of other types, most of which convert to NaN or
// cannot be converted to a number at all
const otherTypes = [
  [() => math.replacer('', 12345678901234567890n), `{ mathjs: 'bigint', value: '12345678901234567890' }`],
  [() => math.replacer('', `text`), `'text'`],
  [() => math.replacer('', `NaN`), `'NaN'`],
  [() => math.replacer('', `Infinity`), `'Infinity'`],
  [() => math.replacer('', ``), `''`],
  [() => math.replacer('', true), `true`],
  [() => math.replacer('', null), `null`],
  [() => math.replacer('', undefined), `undefined`],
  [() => math.replacer('', Symbol('s')), `Symbol(s)`],
  [() => math.replacer('', Math.sqrt), `[Function: sqrt]`],
  [() => math.replacer('', {}), `{}`],
  [() => math.replacer('', Object.create(null)), `[Object: null prototype] {}`],
  [() => math.replacer('', [NaN]), `[ NaN ]`],
  [() => math.replacer('', new Number(NaN)), `[Number: NaN]`], // eslint-disable-line no-new-wrappers
  [() => math.replacer('', new Date(NaN)), `Invalid Date`],
  [() => math.replacer('', { valueOf () { throw new Error('valueOf called') } }), `{ valueOf: [Function: valueOf] }`]
]

// called directly: the key is not looked at, and arguments can be missing
const argumentLists = [
  [() => math.replacer(), `undefined`],
  [() => math.replacer(NaN), `undefined`],
  [() => math.replacer(NaN, 1), `1`],
  [() => math.replacer(undefined, NaN), `{ mathjs: 'number', value: 'NaN' }`],
  [() => [NaN, Infinity].map(math.replacer), `[ 0, 1 ]`]
]

// JSON.stringify: plain values, at the top level and nested
const plainJson = [
  [() => json(2.3), `'2.3'`],
  [() => json(-0), `'0'`],
  [() => json(NaN), `'{"mathjs":"number","value":"NaN"}'`],
  [() => json(undefined), `undefined`],
  [() => json([1, Infinity, [-Infinity, null]]), `'[1,{"mathjs":"number","value":"Infinity"},[{"mathjs":"number","value":"-Infinity"},null]]'`],
  [() => json({ a: NaN, b: 'NaN', c: undefined, d: 5n }), `'{"a":{"mathjs":"number","value":"NaN"},"b":"NaN","d":{"mathjs":"bigint","value":"5"}}'`],
  [() => json([undefined, Symbol('s'), Math.sqrt]), `'[null,null,null]'`],
  [() => json(new Array(1)), `'[null]'`],
  [() => json(new Float64Array([1, NaN])), `'{"0":1,"1":{"mathjs":"number","value":"NaN"}}'`],
  [() => json([new Number(NaN), new Number(2)]), `'[null,2]'`], // eslint-disable-line no-new-wrappers
  [() => json(new Date(NaN)), `'null'`],
  [() => json({ toJSON: () => Infinity }), `'{"mathjs":"number","value":"Infinity"}'`]
]

// JSON.stringify: math.js types that hold numbers which are not finite
const mathTypes = [
  [() => json(math.evaluate('[1/0, log(0), 0/0]')), `'{"mathjs":"DenseMatrix","data":[{"mathjs":"number","value":"Infinity"},{"mathjs":"number","value":"-Infinity"},{"mathjs":"number","value":"NaN"}],"size":[3]}'`],
  [() => json(math.sparse([[0, NaN], [Infinity, 0]])), `'{"mathjs":"SparseMatrix","values":[{"mathjs":"number","value":"Infinity"},{"mathjs":"number","value":"NaN"}],"index":[1,0],"ptr":[0,1,2],"size":[2,2]}'`],
  [() => json(math.complex(NaN, -Infinity)), `'{"mathjs":"Complex","re":{"mathjs":"number","value":"NaN"},"im":{"mathjs":"number","value":"-Infinity"}}'`],
  [() => json(new math.Range(-Infinity, Infinity)), `'{"mathjs":"Range","start":{"mathjs":"number","value":"-Infinity"},"end":{"mathjs":"number","value":"Infinity"},"step":1}'`],
  [() => json(math.unit(Infinity, 'cm')), `'{"mathjs":"Unit","value":{"mathjs":"number","value":"Infinity"},"unit":"cm","fixPrefix":false,"skipSimp":true}'`],
  [() => json(new math.ResultSet([1, NaN])), `'{"mathjs":"ResultSet","entries":[1,{"mathjs":"number","value":"NaN"}]}'`],
  [() => json(math.chain(NaN)), `'{"mathjs":"Chain","value":{"mathjs":"number","value":"NaN"}}'`],
  [() => json(new math.ConstantNode(Infinity)), `'{"mathjs":"ConstantNode","value":{"mathjs":"number","value":"Infinity"}}'`],
  [() => { const parser = math.parser(); parser.set('a', NaN); return json(parser) }, `'{"mathjs":"Parser","variables":{"a":{"mathjs":"number","value":"NaN"}},"functions":{}}'`],
  // these write their value as a string themselves
  [() => json([math.bignumber(NaN), math.bignumber(-Infinity)]), `'[{"mathjs":"BigNumber","value":"NaN"},{"mathjs":"BigNumber","value":"-Infinity"}]'`],
  [() => json(math.fraction(3, 8)), `'{"mathjs":"Fraction","n":"3","d":"8"}'`]
]

// written with the replacer and read back with math.reviver
const roundTrips = [
  [() => JSON.parse(json([2, NaN, Infinity, -Infinity, 5n]), math.reviver), `[ 2, NaN, Infinity, -Infinity, 5n ]`],
  [() => JSON.parse(json(math.complex(NaN, 1)), math.reviver), `Complex { re: NaN, im: 1 }`]
]

// math.simplify: constants in the matched expression pass through the replacer
const simplified = [
  [() => math.simplify('2 x + 3 x').toString(), `'5 * x'`],
  [() => math.simplify(new math.OperatorNode('+', 'add', [new math.ConstantNode(NaN), new math.SymbolNode('x')]), ['n1 + n2 -> n2 * n1']).toString(), `'x * NaN'`],
  [() => math.simplify('x * y + x * y', ['n + n -> 2 * n'], { x: Infinity }).toString(), `'2 * Infinity * y'`],
  [() => math.simplify('a + b + c', ['n1 + n2 -> n1 * n2'], { a: NaN, b: Infinity, c: -Infinity }).toString(), `'NaN * Infinity * -Infinity'`]
]

for (const [call, expected] of [...numbers, ...otherTypes, ...argumentLists, ...plainJson, ...mathTypes, ...roundTrips, ...simplified]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
