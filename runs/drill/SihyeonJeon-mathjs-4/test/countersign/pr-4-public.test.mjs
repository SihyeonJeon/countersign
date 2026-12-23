// Records what log, log2 and log10 do with a bigint, and what their callers
// make of it, as seen through the public entry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const predictable = math.create({ predictable: true })
const bigints = math.create({ number: 'bigint' })
const predictableBigints = math.create({ number: 'bigint', predictable: true })

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// predictable: zero and negative bigints, and the edge at zero
const predictableNotPositive = [
  [() => predictable.log(0n), `NaN`],
  [() => predictable.log(-1n), `NaN`],
  [() => predictable.log(-(2n ** 1100n)), `NaN`],
  [() => predictable.log2(0n), `NaN`],
  [() => predictable.log2(-1n), `NaN`],
  [() => predictable.log2(-(2n ** 1100n)), `NaN`],
  [() => predictable.log10(0n), `NaN`],
  [() => predictable.log10(-1n), `NaN`],
  [() => predictable.log10(-(2n ** 1100n)), `NaN`]
]

// predictable: positive bigints pass the changed line; 15 hex digits is the
// most that is converted in one piece
const predictablePositive = [
  [() => predictable.log(1n), `0`],
  [() => predictable.log(2n ** 1100n), `762.4618986159398`],
  [() => predictable.log2(1n), `0`],
  [() => predictable.log2(8n), `3`],
  [() => predictable.log2(2n ** 60n - 1n), `60`],
  [() => predictable.log2(2n ** 60n), `60`],
  [() => predictable.log10(1000n), `3`],
  [() => predictable.log10(10n ** 400n), `400`]
]

// default configuration: positive bigints give a number, the others go to the
// complex logarithm instead of the changed return
const defaultConfig = [
  [() => math.log(1n), `0`],
  [() => math.log2(2n ** 60n), `60`],
  [() => math.log10(10n ** 400n), `400`],
  [() => math.log(0n), `throws TypeError: b.toNumber is not a function`],
  [() => math.log(-1n), `throws TypeError: b.toNumber is not a function`],
  [() => math.log2(0n), `throws TypeError: b.toNumber is not a function`],
  [() => math.log2(-8n), `throws TypeError: b.toNumber is not a function`],
  [() => math.log10(0n), `throws TypeError: b.toNumber is not a function`],
  [() => math.log10(-8n), `throws TypeError: b.toNumber is not a function`]
]

// the option is read at each call, and any truthy value turns it on
const configChanges = [
  [() => { const m = math.create({}); m.config({ predictable: true }); return m.log(-8n) }, `NaN`],
  [() => { const m = math.create({ predictable: true }); m.config({ predictable: false }); return m.log(-8n) }, `throws TypeError: b.toNumber is not a function`],
  [() => math.create({ predictable: 1 }).log2(0n), `NaN`]
]

// neighbouring types that hold the same values but have their own signature or
// are converted to another one
const otherTypes = [
  [() => predictable.log(0), `-Infinity`],
  [() => predictable.log(-8), `NaN`],
  [() => predictable.log(predictable.bignumber(-8)), `NaN`],
  [() => predictable.log2(`-8`), `NaN`],
  [() => predictable.log2(false), `-Infinity`],
  [() => predictable.log(predictable.bigint(`-8`)), `NaN`],
  [() => predictable.log2(Object(-8n)), `throws TypeError: Unexpected type of argument in function log2 (expected: number or Complex or BigNumber or bigint or Array or Matrix or Fraction or string or boolean, actual: any, index: 0)`]
]

// log(x, base): a bigint that is not positive as the value, the base or both,
// divided by or into each other type
const withBase = [
  [() => predictable.log(-8n, 2n), `NaN`],
  [() => predictable.log(8n, -2n), `NaN`],
  [() => predictable.log(8n, 0n), `NaN`],
  [() => predictable.log(0n, 0n), `NaN`],
  [() => predictable.log(8n, 2n), `3`],
  [() => predictable.log(8n, 1n), `Infinity`],
  [() => predictable.log(-8n, 2), `NaN`],
  [() => predictable.log(8, -2n), `NaN`],
  [() => predictable.log(-8n, predictable.bignumber(2)), `NaN`],
  [() => predictable.log(predictable.bignumber(8), -2n), `NaN`],
  [() => predictable.log(-8n, predictable.complex(1, 1)), `Complex { re: Infinity, im: Infinity }`],
  [() => predictable.log(predictable.complex(1, 1), -2n), `Complex { re: 0, im: 0 }`],
  [() => predictable.log(-8n, predictable.fraction(2)), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => predictable.log(-8n, `x`), `throws Error: Cannot convert "x" to a number`],
  [() => math.log(-8n, 2n), `throws TypeError: b.toNumber is not a function`],
  [() => math.log(8, -2n), `throws TypeError: b.toNumber is not a function`]
]

// arrays and matrices, element by element
const collections = [
  [() => predictable.log2([-8n, 0n, 8n]), `[ NaN, NaN, 3 ]`],
  [() => predictable.log2([[-8n], [[0n]]]), `[ [ NaN ], [ [ NaN ] ] ]`],
  [() => predictable.log2([-8n, 0, predictable.bignumber(8)]), `[ NaN, -Infinity, 3 ]`],
  [() => predictable.log10(predictable.matrix([[-8n, 1000n]])).toArray(), `[ [ NaN, 3 ] ]`],
  [() => predictable.log2(predictable.sparse([[-8n, 0n], [8n, 0n]])).toArray(), `[ [ NaN, -Infinity ], [ 3, -Infinity ] ]`],
  [() => predictable.map([-8n, 8n], x => predictable.log(x, 2)), `[ NaN, 3 ]`],
  [() => predictable.map([-8n, 8n], [2n, -2n], predictable.log), `[ NaN, NaN ]`],
  [() => math.log2([8n, -8n]), `throws TypeError: b.toNumber is not a function`]
]

// functions that take a logarithm of their own arguments
const callers = [
  [() => predictable.log1p(8, -2n), `NaN`],
  [() => predictable.log1p(8n, 0n), `NaN`],
  [() => math.log1p(8, -2n), `throws TypeError: b.toNumber is not a function`],
  [() => math.create({ predictable: true, randomSeed: `a` }).randomInt(2n ** 70n), `427366746174588884064n`],
  [() => predictable.kldivergence([2n, -1n], [-1n, 2n]), `NaN`],
  [() => math.kldivergence([2n, -1n], [-1n, 2n]), `throws TypeError: b.toNumber is not a function`],
  [() => predictable.chain(-8n).log2().done(), `NaN`]
]

// expressions: bigints from the scope, and literals when numbers are bigints
const expressions = [
  [() => predictable.evaluate(`log(x)`, { x: -8n }), `NaN`],
  [() => math.evaluate(`log(x)`, { x: -8n }), `throws TypeError: b.toNumber is not a function`],
  [() => predictableBigints.evaluate(`log(0)`), `NaN`],
  [() => predictableBigints.evaluate(`log2(-8)`), `NaN`],
  [() => predictableBigints.evaluate(`log10(5 - 5)`), `NaN`],
  [() => predictableBigints.evaluate(`log(8, -2)`), `NaN`],
  [() => predictableBigints.evaluate(`log2(-1:1)`).toArray(), `[ NaN, NaN, 0 ]`],
  [() => predictableBigints.evaluate(`log(0) == log(0)`), `false`],
  [() => predictableBigints.evaluate(`log(-8.5)`), `NaN`],
  [() => bigints.evaluate(`log(8, 2)`), `3`],
  [() => bigints.evaluate(`log(-8)`), `throws TypeError: b.toNumber is not a function`]
]

// constant folding in the algebra functions
const algebra = [
  [() => predictableBigints.simplify(`log(-8) + y`).toString(), `'y + NaN'`],
  [() => predictableBigints.simplifyConstant(`log2(0) + x`).toString(), `'NaN + x'`],
  [() => predictableBigints.rationalize(`log(0) * x`).toString(), `'NaN * x'`],
  [() => predictableBigints.derivative(`(-2)^x`, `x`).toString(), `'NaN * (-2) ^ x'`],
  [() => predictableBigints.derivative(`log(x, -2)`, `x`).evaluate({ x: 3n }), `NaN`],
  [() => bigints.simplify(`log(-8) + y`).toString(), `'y + log(-8)'`]
]

for (const [call, expected] of [
  ...predictableNotPositive, ...predictablePositive, ...defaultConfig, ...configChanges, ...otherTypes,
  ...withBase, ...collections, ...callers, ...expressions, ...algebra
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
