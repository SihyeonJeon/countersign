// Records which number a unit gets from the text in front of it, and what the
// callers of Unit.parse make of that, as seen through the public entry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const fractions = math.create({ number: 'Fraction' })
const bignumbers = math.create({ number: 'BigNumber' })
const bigints = math.create({ number: 'bigint' })

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// default configuration: each way to write a number
const notations = [
  [() => math.unit(`5`).toNumeric(), `5`],
  [() => math.unit(`5.`).toNumeric(), `5`],
  [() => math.unit(`-.5`).toNumeric(), `-0.5`],
  [() => math.unit(`+.5`).toNumeric(), `0.5`],
  [() => math.unit(`007`).toNumeric(), `7`],
  [() => math.unit(`5E+3`).toNumeric(), `5000`],
  [() => math.unit(`5e-3 m`).toNumeric(`m`), `0.005`],
  [() => math.unit(` \t5 \t`).toNumeric(), `5`]
]

// the limits of a number: sign of zero, rounding, overflow and underflow
const limits = [
  [() => math.unit(`0`).toNumeric(), `0`],
  [() => math.unit(`-0 m`).toNumeric(`m`), `-0`],
  [() => math.unit(`9007199254740993`).toNumeric(), `9007199254740992`],
  [() => math.unit(`0.1234567890123456789`).toNumeric(), `0.12345678901234568`],
  [() => math.unit(`1.7976931348623157e308`).toNumeric(), `1.7976931348623157e+308`],
  [() => math.unit(`1.7976931348623159e308`).toNumeric(), `Infinity`],
  [() => math.unit(`-1e400 m`).toString(), `'-Infinity m'`],
  [() => math.unit(`3e-324`).toNumeric(), `5e-324`],
  [() => math.unit(`2e-324`).toNumeric(), `0`],
  [() => math.unit(`-1e-400`).toNumeric(), `-0`],
  [() => math.unit(`1`.repeat(308)).toNumeric(), `1.1111111111111111e+307`],
  [() => math.unit(`1`.repeat(400)).toNumeric(), `Infinity`]
]

// what follows the number: a unit that starts with e, an operator, a
// parenthesis, a unit with an offset or a power
const followedBy = [
  [() => math.unit(`5exabytes`).toNumeric(), `5`],
  [() => math.unit(`4erg`).toString(), `'4 erg'`],
  [() => math.unit(`1/s`).toString(), `'1 s^-1'`],
  [() => math.unit(`2 * (m / s)`).toString(), `'2 m / s'`],
  [() => math.unit(`2(m)`).toString(), `'2 m'`],
  [() => math.unit(`20 degC`).toNumeric(`K`), `293.15`],
  [() => math.unit(`1e2 m^2`).toNumeric(`cm^2`), `1000000`]
]

// a number is read, but the rest of the text is refused
const refusedAfterNumber = [
  [() => math.unit(`5e`), `throws SyntaxError: Unit "e" not found.`],
  [() => math.unit(`5e+m`), `throws SyntaxError: Unit "e" not found.`],
  [() => math.unit(`1e5.5`), `throws SyntaxError: Unexpected "." in "1e5.5" at index 3`],
  [() => math.unit(`1.2.3`), `throws SyntaxError: Unexpected "." in "1.2.3" at index 3`],
  [() => math.unit(`0x10`), `throws SyntaxError: Unit "x10" not found.`],
  [() => math.unit(`1_000`), `throws SyntaxError: Unexpected "_" in "1_000" at index 1`],
  [() => math.unit(`5\n`), `throws SyntaxError: Unexpected "\n" in "5\n" at index 1`],
  [() => math.unit(`5*`), `throws SyntaxError: Trailing characters: "5*"`],
  [() => math.unit(`5(`), `throws SyntaxError: Unmatched "(" in "5("`]
]

// no number is found, so the changed lines are passed by
const withoutNumber = [
  [() => math.unit(`m`).value, `null`],
  [() => math.unit(``).value, `null`],
  [() => math.unit(`.`), `throws SyntaxError: Unexpected "." in "." at index 0`],
  [() => math.unit(`-m`), `throws SyntaxError: Unexpected "-" in "-m" at index 0`],
  [() => math.unit(`+-5`), `throws SyntaxError: Unexpected "+" in "+-5" at index 0`],
  [() => math.unit(`Infinity`), `throws SyntaxError: Unit "Infinity" not found.`],
  [() => math.unit(`NaN`), `throws SyntaxError: Unit "NaN" not found.`],
  [() => math.unit(`٥`), `throws SyntaxError: Unexpected "٥" in "٥" at index 0`]
]

// Unit.parse itself, which wants a unit and takes only strings
const parse = [
  [() => math.Unit.parse(`5 m`).toString(), `'5 m'`],
  [() => math.Unit.parse(`5`), `throws SyntaxError: "5" contains no units`],
  [() => math.Unit.parse(`5`, { allowNoUnits: true }).toNumeric(), `5`],
  [() => math.Unit.parse(5), `throws TypeError: Invalid argument in Unit.parse, string expected`],
  [() => math.Unit.parse(new String(`5 m`)), `throws TypeError: Invalid argument in Unit.parse, string expected`] // eslint-disable-line no-new-wrappers
]

// callers that expect a unit without a value, and get text with one: some drop
// the number, others refuse it, also when it is zero
const valueNotExpected = [
  [() => math.unit(5, `2 cm`).toString(), `'5 cm'`],
  [() => math.unit(5, `2`), `throws SyntaxError: "2" contains no units`],
  [() => math.Unit.fromJSON({ value: 3, unit: `2 m` }).toString(), `'3 m'`],
  [() => math.unit(`5 cm`).to(`2 mm`), `throws Error: Cannot convert to a unit with a value`],
  [() => math.to(math.unit(`5 cm`), `0 mm`), `throws Error: Cannot convert to a unit with a value`],
  [() => math.unit(`5 cm`).to(`2 s`), `throws Error: Units do not match ('2 s' != '5 cm')`],
  [() => math.unit(`5 cm`).toNumber(`2 mm`), `throws Error: Cannot convert to a unit with a value`],
  [() => math.unit(`5 cm`).splitUnit([`2 mm`]), `throws Error: Cannot convert to a unit with a value`],
  [() => math.toBest(math.unit(`5000 m`), [`2 km`]).toString(), `'5 km'`]
]

// definitions of new units
const definitions = [
  [() => { math.createUnit(`aa`, `2.5 m`); return math.unit(`2 aa`).toNumeric(`m`) }, `5`],
  [() => { math.createUnit(`ab`, { definition: `.5 m`, prefixes: `long` }); return math.unit(`3 kiloab`).toNumeric(`m`) }, `1500`],
  [() => { math.createUnit(`ac`, `1e400 m`); return math.unit(`2 ac`).toNumeric(`m`) }, `Infinity`],
  [() => { math.createUnit(`ad`, `5`); return math.unit(`2 ad`).toNumeric() }, `2`],
  [() => math.createUnit(`ae`, `5 foo`), `throws SyntaxError: Could not create unit "ae" from "5 foo": Unit "foo" not found.`],
  [() => { fractions.createUnit(`af`, `2e-1 m`); return fractions.unit(`3 af`).toNumeric(`m`) }, `Fraction { s: 1n, n: 3n, d: 5n }`]
]

// collections, chains and expressions
const wrapped = [
  [() => math.unit([`5 cm`, [`1e400`, `m`]]).toString(), `'5 cm,Infinity,m'`],
  [() => math.unit(math.matrix([`5 cm`, `-.5`])).toString(), `'[5 cm, -0.5]'`],
  [() => math.chain(`5 cm`).unit().toString(), `'5 cm'`],
  [() => math.evaluate(`unit("5.5 cm")`).toString(), `'5.5 cm'`],
  [() => math.evaluate(`5.5 cm to "2 mm"`), `throws Error: Cannot convert to a unit with a value`],
  [() => math.add(math.unit(`5 cm`), math.unit(`1e-3 m`)).toString(), `'5.1000000000000005 cm'`]
]

// number: 'Fraction', text with an exponent: Fraction refuses all of these, so
// the value becomes a number
const fractionRefuses = [
  [() => fractions.unit(`1e0`).toNumeric(), `1`],
  [() => fractions.unit(`5E-3`).toNumeric(), `0.005`],
  [() => fractions.unit(`-5.e+3`).toNumeric(), `-5000`],
  [() => fractions.unit(`.5e1`).toNumeric(), `5`],
  [() => fractions.unit(`9007199254740993e0`).toNumeric(), `9007199254740992`],
  [() => fractions.unit(`-0e0`).toNumeric(), `-0`],
  [() => fractions.unit(`1e-400`).toNumeric(), `0`],
  [() => fractions.unit(`-1e400`).toNumeric(), `-Infinity`],
  [() => fractions.unit(`1e2 inch`).toNumeric(`m`), `2.54`],
  [() => fractions.unit(`1e2 degC`).toNumeric(`K`), `373.15`],
  [() => fractions.unit(`1e2 foo`), `throws SyntaxError: Unit "foo" not found.`],
  [() => fractions.unit(`1e2 m`).to(`1e2 cm`), `throws Error: Cannot convert to a unit with a value`],
  [() => fractions.unit([`1e2`, `1.5`]).map(u => u.valueType()), `[ 'number', 'Fraction' ]`],
  [() => fractions.add(fractions.unit(`1e2 m`), fractions.unit(`1.5 m`)).toString(), `'203/2 m'`],
  [() => fractions.evaluate(`unit("1e-3 m")`).toString(), `'1 mm'`]
]

// number: 'Fraction', text without an exponent: the value stays a Fraction
const fractionAccepts = [
  [() => fractions.unit(`0.1`).toNumeric(), `Fraction { s: 1n, n: 1n, d: 10n }`],
  [() => fractions.unit(`5.`).toNumeric(), `Fraction { s: 1n, n: 5n, d: 1n }`],
  [() => fractions.unit(`-0`).toNumeric(), `Fraction { s: 1n, n: 0n, d: 1n }`],
  [() => fractions.unit(`5exabytes`).toString(), `'5/1 exabytes'`]
]

// the other values of the option: BigNumber has its own branch, everything else
// gives a number, and a change of the option counts from the next call
const configurations = [
  [() => bignumbers.unit(`0.1`).valueType(), `'BigNumber'`],
  [() => bignumbers.unit(`1e400 m`).toString(), `'1e+400 m'`],
  [() => bigints.unit(`5 m`).valueType(), `'number'`],
  [() => bigints.unit(`9007199254740993`).toNumeric(), `9007199254740992`],
  [() => math.create({ number: `decimal` }).unit(`2.5`).valueType(), `'number'`],
  [() => math.create({ number: undefined }).unit(`2.5`).valueType(), `'number'`],
  [() => { const m = math.create({}); m.config({ number: `Fraction` }); return [m.unit(`5`).valueType(), m.unit(`5e0`).valueType()] }, `[ 'Fraction', 'number' ]`],
  [() => { const m = math.create({ number: `BigNumber` }); m.config({ number: `number` }); return m.unit(`5`).valueType() }, `'number'`]
]

for (const [call, expected] of [
  ...notations, ...limits, ...followedBy, ...refusedAfterNumber, ...withoutNumber, ...parse, ...valueNotExpected,
  ...definitions, ...wrapped, ...fractionRefuses, ...fractionAccepts, ...configurations
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
