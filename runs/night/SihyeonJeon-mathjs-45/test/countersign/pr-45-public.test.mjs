// Records what gamma does with a BigNumber that is not finite (src/function/probability/gamma.js),
// and with the inputs next to it that take another path. factorial and permutations
// hand their BigNumbers to gamma, so they are here too.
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

const big = (value) => math.bignumber(value)

// a BigNumber prints like a number, so record its type next to it
const typed = (value) => [math.typeOf(value), value]

// a new instance that reads numbers in expressions as BigNumbers
const bigMath = () => math.create({ number: 'BigNumber' })

// BigNumbers that are not finite; NaN is not negative, so it gives Infinity
const nonFinite = [
  [() => typed(math.gamma(big(-Infinity))), `[ 'BigNumber', NaN ]`],
  [() => typed(math.gamma(big(Infinity))), `[ 'BigNumber', Infinity ]`],
  [() => typed(math.gamma(big(NaN))), `[ 'BigNumber', Infinity ]`],
  [() => typed(math.gamma(big(NaN).neg())), `[ 'BigNumber', Infinity ]`],
  [() => typed(math.gamma(big(`-Infinity`))), `[ 'BigNumber', NaN ]`]
]

// BigNumbers that became non-finite by a calculation or by exceeding the largest exponent
const overflown = [
  [() => typed(math.gamma(math.divide(big(-1), big(0)))), `[ 'BigNumber', NaN ]`],
  [() => typed(math.gamma(math.divide(big(0), big(0)))), `[ 'BigNumber', Infinity ]`],
  [() => typed(math.gamma(math.log(big(0)))), `[ 'BigNumber', NaN ]`],
  [() => typed(math.gamma(big(`-1e9000000000000001`))), `[ 'BigNumber', NaN ]`],
  [() => typed(math.gamma(big(`1e9000000000000001`))), `[ 'BigNumber', Infinity ]`]
]

// what the result is made of and how it behaves afterwards
const results = [
  [() => { const { s, e, d } = math.gamma(big(-Infinity)); return { s, e, d } }, `{ s: NaN, e: NaN, d: null }`],
  [() => { const { s, e, d } = math.gamma(big(Infinity)); return { s, e, d } }, `{ s: 1, e: NaN, d: null }`],
  [() => math.gamma(big(-Infinity)) instanceof math.BigNumber, `true`],
  [() => JSON.stringify(math.gamma(big(-Infinity))), `'{"mathjs":"BigNumber","value":"NaN"}'`],
  [() => math.format(math.gamma(big(-Infinity))), `'NaN'`],
  [() => math.number(math.gamma(big(-Infinity))), `NaN`],
  [() => typed(math.add(math.gamma(big(-Infinity)), 1)), `[ 'BigNumber', NaN ]`],
  [() => math.isNaN(math.gamma(big(-Infinity))), `true`],
  [() => { const n = big(-Infinity); math.gamma(n); return n }, `-Infinity`]
]

// BigNumbers that are finite: integers return before the changed line, others throw after it
const finite = [
  [() => typed(math.gamma(big(0))), `[ 'BigNumber', Infinity ]`],
  [() => typed(math.gamma(big(-0))), `[ 'BigNumber', Infinity ]`],
  [() => typed(math.gamma(big(-1))), `[ 'BigNumber', Infinity ]`],
  [() => typed(math.gamma(big(`-1e400`))), `[ 'BigNumber', Infinity ]`],
  [() => typed(math.gamma(big(1))), `[ 'BigNumber', 1 ]`],
  [() => typed(math.gamma(big(9))), `[ 'BigNumber', 40320 ]`],
  [() => math.gamma(big(0.5)), `throws Error: Integer BigNumber expected`],
  [() => math.gamma(big(-0.5)), `throws Error: Integer BigNumber expected`],
  [() => math.gamma(big(`1e-400`)), `throws Error: Integer BigNumber expected`]
]

// the same values as another type, which do not become a BigNumber
const otherTypes = [
  [() => typed(math.gamma(-Infinity)), `[ 'number', NaN ]`],
  [() => typed(math.gamma(Infinity)), `[ 'number', Infinity ]`],
  [() => typed(math.gamma(NaN)), `[ 'number', NaN ]`],
  [() => typed(math.gamma(math.complex(-Infinity, 0))), `[ 'number', NaN ]`],
  [() => typed(math.gamma(`-Infinity`)), `[ 'number', NaN ]`],
  [() => typed(bigMath().gamma(`-Infinity`)), `[ 'number', NaN ]`],
  [() => math.gamma(`NaN`), `throws Error: Cannot convert "NaN" to a number`],
  [() => math.gamma(math.unit(big(-Infinity), `cm`)), `throws TypeError: Unexpected type of argument in function gamma (expected: number or Complex or BigNumber or bigint or Fraction or string or boolean, actual: Unit, index: 0)`],
  [() => math.gamma(big(-Infinity), big(1)), `throws TypeError: Too many arguments in function gamma (expected: 1, actual: 2)`]
]

// arrays and matrices: gamma refuses them, map calls it for each element
const collections = [
  [() => math.gamma([big(-Infinity)]), `throws TypeError: Function 'gamma' doesn't apply to matrices. To call it elementwise on a matrix 'M', try 'map(M, gamma)'.`],
  [() => math.map([big(-Infinity), big(Infinity), big(NaN), big(4)], math.gamma), `[ NaN, Infinity, Infinity, 6 ]`],
  [() => math.map(math.matrix([big(-Infinity)]), math.gamma).toArray().map(typed), `[ [ 'BigNumber', NaN ] ]`]
]

// functions that call gamma with n + 1, after refusing a negative n
const callers = [
  [() => typed(math.factorial(big(Infinity))), `[ 'BigNumber', Infinity ]`],
  [() => typed(math.factorial(big(NaN))), `[ 'BigNumber', Infinity ]`],
  [() => math.factorial(big(-Infinity)), `throws Error: Value must be non-negative`],
  [() => math.factorial([big(Infinity), big(NaN), big(3)]), `[ Infinity, Infinity, 6 ]`],
  [() => typed(math.permutations(big(Infinity))), `[ 'BigNumber', Infinity ]`],
  [() => typed(math.permutations(big(NaN))), `[ 'BigNumber', Infinity ]`],
  [() => math.permutations(big(-Infinity)), `throws Error: Value must be non-negative`]
]

// expressions and chains; the parser reads Infinity and NaN as numbers, also when the
// config asks for BigNumbers, while a division by zero does give a BigNumber
const expressions = [
  [() => typed(math.evaluate(`gamma(x)`, { x: big(-Infinity) })), `[ 'BigNumber', NaN ]`],
  [() => typed(math.evaluate(`gamma(bignumber(-Infinity))`)), `[ 'BigNumber', NaN ]`],
  [() => typed(bigMath().evaluate(`gamma(-Infinity)`)), `[ 'number', NaN ]`],
  [() => typed(bigMath().evaluate(`gamma(NaN)`)), `[ 'number', NaN ]`],
  [() => typed(bigMath().evaluate(`gamma(-1 / 0)`)), `[ 'BigNumber', NaN ]`],
  [() => typed(bigMath().evaluate(`gamma(1 / 0)`)), `[ 'BigNumber', Infinity ]`],
  [() => typed(bigMath().evaluate(`gamma(0 / 0)`)), `[ 'BigNumber', Infinity ]`],
  [() => typed(bigMath().evaluate(`(1 / 0)!`)), `[ 'BigNumber', Infinity ]`],
  [() => bigMath().evaluate(`(-Infinity)!`), `throws Error: Value must be non-negative`],
  [() => bigMath().simplify(`gamma(-Infinity)`).toString(), `'NaN'`],
  [() => typed(math.chain(big(-Infinity)).gamma().done()), `[ 'BigNumber', NaN ]`]
]

// instances with another precision, and a BigNumber that comes from another instance
const instances = [
  [() => { const low = math.create({ precision: 3 }); return typed(low.gamma(low.bignumber(-Infinity))) }, `[ 'BigNumber', NaN ]`],
  [() => { const low = math.create({ precision: 3 }); return low.gamma(big(-Infinity)).constructor.precision }, `3`],
  [() => { const low = math.create({ precision: 3 }); return math.gamma(low.bignumber(-Infinity)).constructor.precision }, `64`]
]

for (const [call, expected] of [...nonFinite, ...overflown, ...results, ...finite, ...otherTypes, ...collections, ...callers, ...expressions, ...instances]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
