// Records what gamma does with BigNumbers that are not finite, through the public entry.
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

// a second instance, where the parser reads numbers as BigNumbers
const bigMath = () => math.create({ number: 'BigNumber' })

// a BigNumber prints like a number, so this shows the type and the parts it is made of
const parts = (value) => [math.typeOf(value), value.s, value.e, value.d]

// BigNumbers that are not finite: the changed line
const notFinite = [
  [() => math.gamma(big(-Infinity)), `NaN`],
  [() => math.gamma(big(Infinity)), `Infinity`],
  [() => math.gamma(big(NaN)), `Infinity`],
  [() => math.gamma(big(NaN).neg()), `Infinity`],
  [() => math.gamma(big(`-Infinity`)), `NaN`],
  [() => math.gamma(big(`-1e9000000000000001`)), `NaN`],
  [() => math.gamma(big(`1e9000000000000001`)), `Infinity`],
  [() => math.gamma(big(-1).div(0)), `NaN`],
  [() => math.gamma(big(1).div(-0)), `NaN`],
  [() => math.gamma(big(0).div(0)), `Infinity`],
  [() => math.gamma(bigMath().bignumber(-Infinity)), `NaN`]
]

// what kind of object comes back
const resultObject = [
  [() => parts(math.gamma(big(-Infinity))), `[ 'BigNumber', NaN, NaN, null ]`],
  [() => parts(math.gamma(big(Infinity))), `[ 'BigNumber', 1, NaN, null ]`],
  [() => parts(math.gamma(big(NaN))), `[ 'BigNumber', 1, NaN, null ]`],
  [() => math.gamma(big(-Infinity)) instanceof math.BigNumber, `true`],
  [() => math.gamma(bigMath().bignumber(-Infinity)) instanceof math.BigNumber, `true`],
  [() => JSON.stringify(math.gamma(big(-Infinity))), `'{"mathjs":"BigNumber","value":"NaN"}'`],
  [() => math.gamma(big(-Infinity)).plus(1), `NaN`]
]

// BigNumbers next to the changed line: whole numbers return before it, fractions throw after it
const finite = [
  [() => math.gamma(big(0)), `Infinity`],
  [() => math.gamma(big(-0)), `Infinity`],
  [() => math.gamma(big(-1)), `Infinity`],
  [() => math.gamma(big(`-9e9000000000000000`)), `Infinity`],
  [() => math.gamma(big(1)), `1`],
  [() => math.gamma(big(9)), `40320`],
  [() => math.gamma(big(0.5)), `throws Error: Integer BigNumber expected`],
  [() => math.gamma(big(-0.5)), `throws Error: Integer BigNumber expected`]
]

// the same values in other types, which gamma does not turn into a BigNumber
const otherTypes = [
  [() => math.gamma(-Infinity), `NaN`],
  [() => math.gamma(Infinity), `Infinity`],
  [() => math.gamma(NaN), `NaN`],
  [() => math.gamma(`-Infinity`), `NaN`],
  [() => math.typeOf(math.gamma(`-Infinity`)), `'number'`],
  [() => math.gamma(math.complex(-Infinity, 0)), `NaN`],
  [() => math.gamma(-5n), `Infinity`],
  [() => math.gamma(math.fraction(1, 2)), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`]
]

// lists, and a wrong number of arguments
const listsAndArguments = [
  [() => math.gamma([big(-Infinity)]), `throws TypeError: Function 'gamma' doesn't apply to matrices. To call it elementwise on a matrix 'M', try 'map(M, gamma)'.`],
  [() => math.map([big(-Infinity), big(Infinity), big(NaN)], math.gamma), `[ NaN, Infinity, Infinity ]`],
  [() => math.gamma(big(-Infinity), 1), `throws TypeError: Too many arguments in function gamma (expected: 1, actual: 2)`]
]

// functions that call gamma, or that answer for these values themselves
const callers = [
  [() => math.factorial(big(Infinity)), `Infinity`],
  [() => math.factorial(big(NaN)), `Infinity`],
  [() => math.factorial(big(-Infinity)), `throws Error: Value must be non-negative`],
  [() => math.factorial([big(Infinity), big(3)]), `[ Infinity, 6 ]`],
  [() => math.permutations(big(Infinity)), `Infinity`],
  [() => math.permutations(big(NaN)), `Infinity`],
  [() => math.zeta(big(-Infinity)), `NaN`],
  [() => math.zeta(big(Infinity)), `1`],
  [() => math.chain(big(-Infinity)).gamma().done(), `NaN`]
]

// expressions; the names Infinity and NaN stay plain numbers, also where 1 and 0 are read as BigNumbers
const expressions = [
  [() => math.evaluate(`gamma(bignumber(-Infinity))`), `NaN`],
  [() => math.evaluate(`gamma(x)`, { x: big(-Infinity) }), `NaN`],
  [() => parts(bigMath().evaluate(`gamma(-Infinity)`)), `[ 'number', undefined, undefined, undefined ]`],
  [() => parts(bigMath().evaluate(`gamma(-1/0)`)), `[ 'BigNumber', NaN, NaN, null ]`],
  [() => parts(bigMath().evaluate(`gamma(NaN)`)), `[ 'number', undefined, undefined, undefined ]`],
  [() => bigMath().evaluate(`(1/0)!`), `Infinity`],
  [() => bigMath().simplify(`gamma(-Infinity)`).toString(), `'NaN'`]
]

const rows = [
  ...notFinite, ...resultObject, ...finite, ...otherTypes,
  ...listsAndArguments, ...callers, ...expressions
]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
