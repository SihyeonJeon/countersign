/* eslint quotes: "off" -- inputs and recorded texts are template literals on purpose */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

// The recorded text of a call: the inspected value, or the error it throws
function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// A parser in which the given expression has been evaluated
function parserAfter (expression) {
  const parser = math.parser()
  parser.evaluate(expression)
  return parser
}

// numbers that JSON cannot hold; the key plays no role
const nonFinite = [
  [() => math.replacer(`x`, NaN), `{ mathjs: 'number', value: 'NaN' }`],
  [() => math.replacer(`x`, Infinity), `{ mathjs: 'number', value: 'Infinity' }`],
  [() => math.replacer(`x`, -Infinity), `{ mathjs: 'number', value: '-Infinity' }`],
  [() => math.replacer(``, NaN), `{ mathjs: 'number', value: 'NaN' }`],
  [() => math.replacer(undefined, Number.MAX_VALUE * 2), `{ mathjs: 'number', value: 'Infinity' }`]
]

// finite numbers, up to the edges of the range
const finite = [
  [() => math.replacer(`x`, 0), `0`],
  [() => math.replacer(`x`, -0), `-0`],
  [() => math.replacer(`x`, 2.3), `2.3`],
  [() => math.replacer(`x`, -7), `-7`],
  [() => math.replacer(`x`, Number.MAX_VALUE), `1.7976931348623157e+308`],
  [() => math.replacer(`x`, -Number.MAX_VALUE), `-1.7976931348623157e+308`],
  [() => math.replacer(`x`, Number.MIN_VALUE), `5e-324`]
]

// bigints, for which the global isNaN would throw
const bigints = [
  [() => math.replacer(`x`, 0n), `{ mathjs: 'bigint', value: '0' }`],
  [() => math.replacer(`x`, -12345678901234567890n), `{ mathjs: 'bigint', value: '-12345678901234567890' }`]
]

// primitives that are not numbers, several of which the global isNaN would convert to NaN
const otherPrimitives = [
  [() => math.replacer(`x`, `NaN`), `'NaN'`],
  [() => math.replacer(`x`, `Infinity`), `'Infinity'`],
  [() => math.replacer(`x`, `abc`), `'abc'`],
  [() => math.replacer(`x`, `2`), `'2'`],
  [() => math.replacer(`x`, ``), `''`],
  [() => math.replacer(`x`, undefined), `undefined`],
  [() => math.replacer(`x`, null), `null`],
  [() => math.replacer(`x`, true), `true`],
  [() => math.replacer(`x`, Symbol(`s`)), `Symbol(s)`]
]

// missing arguments: a lone NaN is the key, not the value
const missingArguments = [
  [() => math.replacer(), `undefined`],
  [() => math.replacer(NaN), `undefined`]
]

// objects and functions, including those that convert to NaN or refuse to convert
const objects = [
  [() => math.replacer(`x`, Object(NaN)), `[Number: NaN]`],
  [() => math.replacer(`x`, new Date(NaN)), `Invalid Date`],
  [() => math.replacer(`x`, [NaN]), `[ NaN ]`],
  [() => math.replacer(`x`, {}), `{}`],
  [() => math.replacer(`x`, { valueOf: () => NaN }), `{ valueOf: [Function: valueOf] }`],
  [() => math.replacer(`x`, Object.create(null)), `[Object: null prototype] {}`],
  [() => math.replacer(`x`, Math.sqrt), `[Function: sqrt]`],
  [() => math.replacer(`x`, math.bignumber(NaN)), `NaN`],
  [() => math.replacer(`x`, math.complex(NaN, 1)), `Complex { re: NaN, im: 1 }`],
  [() => math.replacer(`x`, math.fraction(1, 3)), `Fraction { s: 1n, n: 1n, d: 3n }`]
]

// JSON.stringify of a single value
const stringifiedValues = [
  [() => JSON.stringify(NaN, math.replacer), `'{"mathjs":"number","value":"NaN"}'`],
  [() => JSON.stringify(-Infinity, math.replacer), `'{"mathjs":"number","value":"-Infinity"}'`],
  [() => JSON.stringify(-0, math.replacer), `'0'`],
  [() => JSON.stringify(1e21, math.replacer), `'1e+21'`],
  [() => JSON.stringify(5n, math.replacer), `'{"mathjs":"bigint","value":"5"}'`],
  [() => JSON.stringify(`NaN`, math.replacer), `'"NaN"'`],
  [() => JSON.stringify(undefined, math.replacer), `undefined`],
  [() => JSON.stringify(Symbol(`s`), math.replacer), `undefined`]
]

// JSON.stringify of plain containers: array items, properties, and what toJSON returns
const stringifiedContainers = [
  [() => JSON.stringify([2, Infinity, NaN, 3n, `NaN`, null, undefined], math.replacer), `'[2,{"mathjs":"number","value":"Infinity"},{"mathjs":"number","value":"NaN"},{"mathjs":"bigint","value":"3"},"NaN",null,null]'`],
  [() => JSON.stringify(new Array(1), math.replacer), `'[null]'`],
  [() => JSON.stringify({ a: NaN, b: { c: [Infinity] }, d: undefined }, math.replacer), `'{"a":{"mathjs":"number","value":"NaN"},"b":{"c":[{"mathjs":"number","value":"Infinity"}]}}'`],
  [() => JSON.stringify({ mathjs: `number`, value: NaN }, math.replacer), `'{"mathjs":"number","value":{"mathjs":"number","value":"NaN"}}'`],
  [() => JSON.stringify({ toJSON: () => NaN }, math.replacer), `'{"mathjs":"number","value":"NaN"}'`],
  [() => JSON.stringify([Object(NaN), Object(2)], math.replacer), `'[null,2]'`],
  [() => JSON.stringify(Object(1n), math.replacer), `throws TypeError: Do not know how to serialize a BigInt`],
  [() => JSON.stringify(new Date(NaN), math.replacer), `'null'`],
  [() => JSON.stringify(new Float64Array([1, NaN]), math.replacer), `'{"0":1,"1":{"mathjs":"number","value":"NaN"}}'`],
  [() => JSON.stringify([NaN], math.replacer, 1), String.raw`'[\n {\n  "mathjs": "number",\n  "value": "NaN"\n }\n]'`]
]

// JSON.stringify of math.js types that hold numbers
const stringifiedTypes = [
  [() => JSON.stringify(math.complex(NaN, -Infinity), math.replacer), `'{"mathjs":"Complex","re":{"mathjs":"number","value":"NaN"},"im":{"mathjs":"number","value":"-Infinity"}}'`],
  [() => JSON.stringify(math.complex(2, 3), math.replacer), `'{"mathjs":"Complex","re":2,"im":3}'`],
  [() => JSON.stringify(math.bignumber(NaN), math.replacer), `'{"mathjs":"BigNumber","value":"NaN"}'`],
  [() => JSON.stringify(math.bignumber(`1e500`), math.replacer), `'{"mathjs":"BigNumber","value":"1e+500"}'`],
  [() => JSON.stringify(math.fraction(-1, 3), math.replacer), `'{"mathjs":"Fraction","n":"-1","d":"3"}'`],
  [() => JSON.stringify(math.unit(Infinity, `cm`), math.replacer), `'{"mathjs":"Unit","value":{"mathjs":"number","value":"Infinity"},"unit":"cm","fixPrefix":false,"skipSimp":true}'`],
  [() => JSON.stringify(math.unit(`cm`), math.replacer), `'{"mathjs":"Unit","value":null,"unit":"cm","fixPrefix":false,"skipSimp":true}'`],
  [() => JSON.stringify(math.matrix([[1, NaN], [Infinity, 2n]]), math.replacer), `'{"mathjs":"DenseMatrix","data":[[1,{"mathjs":"number","value":"NaN"}],[{"mathjs":"number","value":"Infinity"},{"mathjs":"bigint","value":"2"}]],"size":[2,2]}'`],
  [() => JSON.stringify(math.sparse([[0, NaN], [-Infinity, 0]]), math.replacer), `'{"mathjs":"SparseMatrix","values":[{"mathjs":"number","value":"-Infinity"},{"mathjs":"number","value":"NaN"}],"index":[1,0],"ptr":[0,1,2],"size":[2,2]}'`],
  [() => JSON.stringify(new math.Range(0, Infinity), math.replacer), `'{"mathjs":"Range","start":0,"end":{"mathjs":"number","value":"Infinity"},"step":1}'`],
  [() => JSON.stringify(math.index(new math.Range(0, 3), 1), math.replacer), `'{"mathjs":"Index","dimensions":[{"mathjs":"Range","start":0,"end":3,"step":1},1]}'`],
  [() => JSON.stringify(math.evaluate(`0 / 0; 1 / 0\n-1 / 0`), math.replacer), `'{"mathjs":"ResultSet","entries":[{"mathjs":"number","value":"Infinity"},{"mathjs":"number","value":"-Infinity"}]}'`],
  [() => JSON.stringify(math.chain(-Infinity), math.replacer), `'{"mathjs":"Chain","value":{"mathjs":"number","value":"-Infinity"}}'`],
  [() => JSON.stringify(new math.Help({ name: `n`, examples: [NaN] }), math.replacer), `'{"name":"n","examples":[{"mathjs":"number","value":"NaN"}],"mathjs":"Help"}'`],
  [() => JSON.stringify(parserAfter(`a = 0 / 0; b = -1 / 0; c = 3`), math.replacer), `'{"mathjs":"Parser","variables":{"a":{"mathjs":"number","value":"NaN"},"b":{"mathjs":"number","value":"-Infinity"},"c":3},"functions":{}}'`]
]

// JSON.stringify of expression trees, whose constants can be of any numeric type
const stringifiedNodes = [
  [() => JSON.stringify(math.parse(`NaN`), math.replacer), `'{"mathjs":"ConstantNode","value":{"mathjs":"number","value":"NaN"}}'`],
  [() => JSON.stringify(math.parse(`-Infinity`), math.replacer), `'{"mathjs":"OperatorNode","op":"-","fn":"unaryMinus","args":[{"mathjs":"ConstantNode","value":{"mathjs":"number","value":"Infinity"}}],"implicit":false,"isPercentage":false}'`],
  [() => JSON.stringify(math.parse(`[1e999, 1]`), math.replacer), `'{"mathjs":"ArrayNode","items":[{"mathjs":"ConstantNode","value":{"mathjs":"number","value":"Infinity"}},{"mathjs":"ConstantNode","value":1}]}'`],
  [() => JSON.stringify(new math.ConstantNode(7n), math.replacer), `'{"mathjs":"ConstantNode","value":{"mathjs":"bigint","value":"7"}}'`],
  [() => JSON.stringify(new math.ConstantNode(math.bignumber(Infinity)), math.replacer), `'{"mathjs":"ConstantNode","value":{"mathjs":"BigNumber","value":"Infinity"}}'`]
]

// there and back again with the reviver
const revived = [
  [() => JSON.parse(JSON.stringify([NaN, Infinity, -Infinity, -0, 1.5, 3n], math.replacer), math.reviver), `[ NaN, Infinity, -Infinity, 0, 1.5, 3n ]`],
  [() => JSON.parse(JSON.stringify(math.complex(NaN, 1), math.replacer), math.reviver), `Complex { re: NaN, im: 1 }`],
  [() => JSON.parse(JSON.stringify(math.unit(Infinity, `cm`), math.replacer), math.reviver).toString(), `'Infinity m'`],
  [() => JSON.parse(JSON.stringify(math.parse(`x + Infinity`), math.replacer), math.reviver).toString(), `'x + Infinity'`]
]

// the replacer as a function of the expression parser and of a chain
const fromExpressions = [
  [() => math.evaluate(`replacer("x", 0 / 0)`), `{ mathjs: 'number', value: 'NaN' }`],
  [() => math.evaluate(`replacer("x", 3)`), `3`],
  [() => math.chain(`x`).replacer(-Infinity).done(), `{ mathjs: 'number', value: '-Infinity' }`]
]

// simplify, which uses the replacer to drop duplicate matches of a rule
const simplified = [
  [() => math.simplify(`2 * x + 3 * x`).toString(), `'5 * x'`],
  [() => math.simplify(`x + NaN`).toString(), `'x + NaN'`],
  [() => math.simplify(`x + Infinity + x`).toString(), `'2 * x + Infinity'`],
  [() => math.simplify(`Infinity * x - Infinity * x`).toString(), `'NaN * x'`],
  [() => math.simplify(`3 + 4 + y`, [`c + n -> f(n, c)`]).toString(), `'f(f(y, 4), 3)'`],
  [() => math.simplify(`Infinity + NaN + y`, [`c + n -> f(n, c)`]).toString(), `'f(f(y, NaN), Infinity)'`],
  [() => math.simplify(`Infinity + Infinity`, [`n + n -> 2 * n`]).toString(), `'2 * Infinity'`],
  [() => math.simplify(`NaN + NaN`, [`n + n -> 2 * n`]).toString(), `'NaN + NaN'`],
  [() => math.simplify(`x + y`, [`c + n -> f(n, c)`], { x: 3n }).toString(), `'f(y, 3)'`],
  [() => math.simplify(`x + y`, [`c + n -> f(n, c)`], { x: math.bignumber(NaN) }).toString(), `'f(y, NaN)'`]
]

const rows = [
  ...nonFinite,
  ...finite,
  ...bigints,
  ...otherPrimitives,
  ...missingArguments,
  ...objects,
  ...stringifiedValues,
  ...stringifiedContainers,
  ...stringifiedTypes,
  ...stringifiedNodes,
  ...revived,
  ...fromExpressions,
  ...simplified
]

for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
