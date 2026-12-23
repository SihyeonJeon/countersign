// Records what log, log2 and log10 do with a bigint (promoteLogarithm in
// src/utils/bigint.js). Its answer for zero and negative values depends on the
// option predictable, so most rows use an instance that has it switched on.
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

const predictable = math.create({ predictable: true })

// the parser of this one reads whole numbers as bigint
const bigints = math.create({ predictable: true, number: 'bigint' })

// a new instance on which log was used before the config is changed
function reconfigured (before, change) {
  const instance = math.create(before)
  instance.log(8n)
  instance.config(change)
  return instance
}

// predictable: zero and negative values, up to ones that do not fit in a number
const notPositive = [
  [() => predictable.log(0n), `NaN`],
  [() => predictable.log(-1n), `NaN`],
  [() => predictable.log(-(2n ** 70n)), `NaN`],
  [() => predictable.log(-(10n ** 400n)), `NaN`],
  [() => predictable.log2(0n), `NaN`],
  [() => predictable.log2(-1n), `NaN`],
  [() => predictable.log2(-(2n ** 70n)), `NaN`],
  [() => predictable.log10(0n), `NaN`],
  [() => predictable.log10(-1n), `NaN`],
  [() => predictable.log10(-(10n ** 400n)), `NaN`]
]

// predictable: positive values, with the edge between 15 and 16 hexadecimal digits
const positive = [
  [() => predictable.log(1n), `0`],
  [() => predictable.log(8n), `2.0794415416798357`],
  [() => predictable.log(10n ** 400n), `921.0340371976183`],
  [() => predictable.log2(1n), `0`],
  [() => predictable.log2(16n ** 14n), `56`],
  [() => predictable.log2(16n ** 15n), `60`],
  [() => predictable.log2(2n ** 2000n), `2000`],
  [() => predictable.log10(1n), `0`],
  [() => predictable.log10(1000n), `3`]
]

// not predictable, the default: zero and negative values take the complex branch
const notPredictable = [
  [() => math.log(0n), `throws TypeError: b.toNumber is not a function`],
  [() => math.log(-1n), `throws TypeError: b.toNumber is not a function`],
  [() => math.log2(0n), `throws TypeError: b.toNumber is not a function`],
  [() => math.log2(-8n), `throws TypeError: b.toNumber is not a function`],
  [() => math.log10(0n), `throws TypeError: b.toNumber is not a function`],
  [() => math.log10(-(10n ** 400n)), `throws TypeError: b.toNumber is not a function`],
  [() => math.log(1n), `0`],
  [() => math.log2(8n), `3`]
]

// the option is read at each call, and any truthy value switches it on
const options = [
  [() => reconfigured({}, { predictable: true }).log(-1n), `NaN`],
  [() => reconfigured({ predictable: true }, { predictable: false }).log(-1n), `throws TypeError: b.toNumber is not a function`],
  [() => reconfigured({ predictable: true }, { number: `BigNumber` }).log2(0n), `NaN`],
  [() => math.create({ predictable: `false` }).log(-1n), `NaN`],
  [() => math.create({ predictable: 1 }).log10(0n), `NaN`],
  [() => math.create({ predictable: 0 }).log(-1n), `throws TypeError: b.toNumber is not a function`],
  [() => math.create({ predictable: null }).log(-1n), `throws TypeError: b.toNumber is not a function`],
  [() => math.create({ predictable: undefined }).log(-1n), `throws TypeError: b.toNumber is not a function`]
]

// log(x, base): the value, the base or both are a bigint without a real logarithm
const withBase = [
  [() => predictable.log(-8n, 2n), `NaN`],
  [() => predictable.log(8n, -2n), `NaN`],
  [() => predictable.log(-8n, -2n), `NaN`],
  [() => predictable.log(0n, 0n), `NaN`],
  [() => predictable.log(8n, 0n), `NaN`],
  [() => predictable.log(8n, 2n), `3`],
  [() => predictable.log(8n, 1n), `Infinity`],
  [() => predictable.log(-8n, 1n), `NaN`],
  [() => predictable.log(-8n, 2), `NaN`],
  [() => predictable.log(8, -2n), `NaN`],
  [() => predictable.log(-8n, predictable.bignumber(2)), `NaN`],
  [() => predictable.log(predictable.bignumber(8), 0n), `NaN`],
  [() => predictable.log(-8n, predictable.fraction(2)), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => predictable.log(-8n, predictable.complex(2, 1)), `Complex { re: Infinity, im: Infinity }`],
  [() => predictable.log(predictable.complex(2, 1), -8n), `Complex { re: 0, im: 0 }`],
  [() => predictable.log(-8n, `2`), `NaN`],
  [() => predictable.log(-8n, null), `throws TypeError: Too few arguments in function log (expected: any, index: 1)`],
  [() => math.log(8n, -2n), `throws TypeError: b.toNumber is not a function`]
]

// log1p has no code for bigint: only its base gets to log as one
const log1p = [
  [() => predictable.log1p(-8n), `NaN`],
  [() => predictable.log1p(7, -2n), `NaN`],
  [() => predictable.log1p(7n, 0n), `NaN`],
  [() => predictable.log1p([7, 0], -2n), `throws TypeError: Unexpected type of argument in function divideScalar (expected: number or Complex or BigNumber or bigint or Fraction or Unit or string or boolean, actual: Array, index: 0)`],
  [() => math.log1p(7, -2n), `throws TypeError: b.toNumber is not a function`]
]

// arrays and matrices: log2 and log10 go through them, log needs map
const collections = [
  [() => predictable.log2([4n, 0n, -4n]), `[ 2, NaN, NaN ]`],
  [() => predictable.log2([[1n, -1n], [0n, 2]]), `[ [ 0, NaN ], [ NaN, 1 ] ]`],
  [() => predictable.log10(predictable.matrix([100n, -100n])).toArray(), `[ 2, NaN ]`],
  [() => predictable.log10(predictable.sparse([[0n, 1n], [-1n, 0n]])).toArray(), `[ [ -Infinity, 0 ], [ NaN, -Infinity ] ]`],
  [() => predictable.map([1n, 0n, -1n], x => predictable.log(x)), `[ 0, NaN, NaN ]`],
  [() => predictable.log([-1n]), `throws TypeError: Too few arguments in function log (expected: any, index: 1)`],
  [() => math.log2([4n, -4n]), `throws TypeError: b.toNumber is not a function`]
]

// expressions, where a bigint comes from the config, from a function or from the scope
const expressions = [
  [() => bigints.evaluate(`log(-8)`), `NaN`],
  [() => bigints.evaluate(`log(0)`), `NaN`],
  [() => bigints.evaluate(`log(-8, 2)`), `NaN`],
  [() => bigints.evaluate(`log2([4, 0, -4])`).toArray(), `[ 2, NaN, NaN ]`],
  [() => bigints.evaluate(`map([1, -1], log)`).toArray(), `throws TypeError: Function map cannot apply callback arguments to function log: Too few arguments in function log (expected: any, index: 1)`],
  [() => bigints.evaluate(`log10(-8.5)`), `NaN`],
  [() => predictable.evaluate(`log(bigint(-8))`), `NaN`],
  [() => predictable.evaluate(`log10(x)`, { x: -8n }), `NaN`],
  [() => bigints.simplify(`log(-8) + x`).toString(), `'x + NaN'`],
  [() => math.evaluate(`log(x)`, { x: -8n }), `throws TypeError: b.toNumber is not a function`]
]

// other ways to call the function, and the result as other functions see it
const otherWays = [
  [() => predictable.chain(-8n).log2().done(), `NaN`],
  [() => predictable.log.signatures.bigint(-8n), `NaN`],
  [() => predictable.typeOf(predictable.log(-8n)), `'number'`],
  [() => predictable.isNaN(predictable.log(0n)), `true`],
  [() => predictable.format(predictable.log(-8n)), `'NaN'`],
  [() => predictable.add(predictable.log(-8n), 1), `NaN`]
]

const rows = [
  ...notPositive, ...positive, ...notPredictable, ...options, ...withBase,
  ...log1p, ...collections, ...expressions, ...otherWays
]

for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
