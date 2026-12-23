// Records what the number at the start of a unit string becomes (Unit.parse),
// seen through the default math.js instance.
import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// an instance with another `number` setting, made on first use inside a test
const instances = new Map()
function using (number) {
  if (!instances.has(number)) instances.set(number, math.create({ number }))
  return instances.get(number)
}

// an instance that starts with numbers and is switched afterwards
function switchedTo (number) {
  const instance = math.create()
  instance.config({ number })
  return instance
}

// config number: every way to write the leading number; without a unit, .value is the parsed number itself
const notations = [
  [() => math.unit(`5`).value, `5`],
  [() => math.unit(`0`).value, `0`],
  [() => math.unit(`-0`).value, `-0`],
  [() => math.unit(`-5`).value, `-5`],
  [() => math.unit(`+5`).value, `5`],
  [() => math.unit(`2.75`).value, `2.75`],
  [() => math.unit(`.5`).value, `0.5`],
  [() => math.unit(`-.5`).value, `-0.5`],
  [() => math.unit(`5.`).value, `5`],
  [() => math.unit(`00012`).value, `12`],
  [() => math.unit(`1e5`).value, `100000`],
  [() => math.unit(`1E+5`).value, `100000`],
  [() => math.unit(`-2.5e-3`).value, `-0.0025`],
  [() => math.unit(`5.e3`).value, `5000`],
  [() => math.unit(` \t5\t `).value, `5`]
]

// config number: the limits of what a number can hold
const limits = [
  [() => math.unit(`9007199254740993`).value, `9007199254740992`],
  [() => math.unit(`0.1234567890123456789`).value, `0.12345678901234568`],
  [() => math.unit(`1e21`).value, `1e+21`],
  [() => math.unit(`1.7976931348623157e308`).value, `1.7976931348623157e+308`],
  [() => math.unit(`1.7976931348623159e308`).value, `Infinity`],
  [() => math.unit(`-1e309`).value, `-Infinity`],
  [() => math.unit(`9`.repeat(400)).value, `Infinity`],
  [() => math.unit(`5e-324`).value, `5e-324`],
  [() => math.unit(`2e-324`).value, `0`],
  [() => math.unit(`-1e-400`).value, `-0`]
]

// config number: what follows the number, including units that start with an e
const followedByUnit = [
  [() => math.unit(`5 cm`).value, `0.05`],
  [() => math.unit(`5cm`).toString(), `'5 cm'`],
  [() => math.unit(`5 cm`).toJSON().value, `5`],
  [() => math.unit(`20 degC`).toString(), `'20 degC'`],
  [() => math.unit(`5/s`).toString(), `'5 s^-1'`],
  [() => math.unit(`5 * m`).toString(), `'5 m'`],
  [() => math.unit(`2m^2kg/s^2`).toString(), `'2 (m^2 kg) / s^2'`],
  [() => math.unit(`4exabytes`).toString(), `'4 exabytes'`],
  [() => math.unit(`4erg`).toString(), `'4 erg'`],
  [() => math.unit(`4e2erg`).toString(), `'400 erg'`],
  [() => math.unit(`1e400 m`).toString(), `'Infinity m'`],
  [() => math.unit(`-0 m`).value, `-0`]
]

// no leading number, so there is nothing to convert
const withoutNumber = [
  [() => math.unit(``).value, `null`],
  [() => math.unit(`cm`).value, `null`],
  [() => math.unit(`kg m`).value, `null`],
  [() => math.unit(`Infinity m`), `throws SyntaxError: Unit "Infinity" not found.`],
  [() => math.unit(`NaN`), `throws SyntaxError: Unit "NaN" not found.`],
  [() => math.unit(`. m`), `throws SyntaxError: Unexpected "." in ". m" at index 0`],
  [() => math.unit(`- 5 m`), `throws SyntaxError: Unexpected "-" in "- 5 m" at index 0`],
  [() => math.unit(`٣ m`), `throws SyntaxError: Unexpected "٣" in "٣ m" at index 0`]
]

// a number is read first, the rest of the string is then refused
const refusedAfterNumber = [
  [() => math.unit(`4e`), `throws SyntaxError: Unit "e" not found.`],
  [() => math.unit(`0x10 m`), `throws SyntaxError: Unit "x10" not found.`],
  [() => math.unit(`1.5.5 m`), `throws SyntaxError: Unexpected "." in "1.5.5 m" at index 3`],
  [() => math.unit(`1,000 m`), `throws SyntaxError: Unexpected "," in "1,000 m" at index 1`],
  [() => math.unit(`1_000 m`), `throws SyntaxError: Unexpected "_" in "1_000 m" at index 1`],
  [() => math.unit(`1/2 m`), `throws SyntaxError: Unexpected "2" in "1/2 m" at index 3`],
  [() => math.unit(`5\n`), `throws SyntaxError: Unexpected "\n" in "5\n" at index 1`],
  [() => math.unit(`5 /`), `throws SyntaxError: Trailing characters: "5 /"`]
]

// config Fraction: plain decimals become a Fraction and do not need the fallback
const fractions = [
  [() => using(`Fraction`).unit(`5`).value, `Fraction { s: 1n, n: 5n, d: 1n }`],
  [() => using(`Fraction`).unit(`-.5`).value, `Fraction { s: -1n, n: 1n, d: 2n }`],
  [() => using(`Fraction`).unit(`5.`).value, `Fraction { s: 1n, n: 5n, d: 1n }`],
  [() => using(`Fraction`).unit(`-0`).value, `Fraction { s: 1n, n: 0n, d: 1n }`],
  [() => using(`Fraction`).unit(`9007199254740993`).value, `Fraction { s: 1n, n: 9007199254740993n, d: 1n }`],
  [() => using(`Fraction`).unit(`5 cm`).value, `Fraction { s: 1n, n: 1n, d: 20n }`],
  [() => using(`Fraction`).unit(`4exabytes`).toString(), `'4/1 exabytes'`]
]

// config Fraction: Fraction refuses every exponent, so the value falls back to a number
const fractionFallback = [
  [() => using(`Fraction`).unit(`1e5`).value, `100000`],
  [() => using(`Fraction`).unit(`1E+5`).value, `100000`],
  [() => using(`Fraction`).unit(`-.5e-2`).value, `-0.005`],
  [() => using(`Fraction`).unit(`5.e3`).value, `5000`],
  [() => using(`Fraction`).unit(`3e0`).value, `3`],
  [() => using(`Fraction`).unit(`-0e0`).value, `-0`],
  [() => using(`Fraction`).unit(`9007199254740993e0`).value, `9007199254740992`],
  [() => using(`Fraction`).unit(`1e400`).value, `Infinity`],
  [() => using(`Fraction`).unit(`-1e400`).value, `-Infinity`],
  [() => using(`Fraction`).unit(`5e-324`).value, `5e-324`],
  [() => using(`Fraction`).unit(`1e-400`).value, `0`],
  [() => using(`Fraction`).unit(`1e2 cm`).value, `1`],
  [() => using(`Fraction`).unit(`1e2 cm`).toString(), `'100 cm'`],
  [() => using(`Fraction`).unit(`4e2erg`).toString(), `'400 erg'`],
  [() => using(`Fraction`).unit(`1e5 foo`), `throws SyntaxError: Unit "foo" not found.`]
]

// the other number settings: bigint also gives a number, BigNumber has its own branch
const otherSettings = [
  [() => using(`bigint`).unit(`5`).value, `5`],
  [() => using(`bigint`).unit(`9007199254740993`).value, `9007199254740992`],
  [() => using(`bigint`).unit(`2.5e-3 m`).value, `0.0025`],
  [() => using(`BigNumber`).unit(`1e-400`).value.toString(), `'1e-400'`],
  [() => switchedTo(`Fraction`).unit(`5`).value, `Fraction { s: 1n, n: 5n, d: 1n }`],
  [() => switchedTo(`Fraction`).unit(`1e5`).value, `100000`]
]

// Unit.parse itself, which wants a string and at least one unit
const parse = [
  [() => math.Unit.parse(`5.2 inch`).toString(), `'5.2 inch'`],
  [() => math.Unit.parse(`5`), `throws SyntaxError: "5" contains no units`],
  [() => math.Unit.parse(`5`, { allowNoUnits: true }).value, `5`],
  [() => math.Unit.parse(5), `throws TypeError: Invalid argument in Unit.parse, string expected`],
  [() => using(`Fraction`).Unit.parse(`1e5`), `throws SyntaxError: "1e5" contains no units`]
]

// the other functions that hand a string to Unit.parse
const callers = [
  [() => math.unit([`5 cm`, `1e3 m`]).map(String), `[ '5 cm', '1000 m' ]`],
  [() => math.evaluate(`unit("2.5e3 mm")`).toString(), `'2.5 m'`],
  [() => math.unit(3, `5 cm`).toString(), `'3 cm'`],
  [() => math.unit(3, `5`).toString(), `throws SyntaxError: "5" contains no units`],
  [() => math.to(math.unit(`1 m`), `5 cm`), `throws Error: Cannot convert to a unit with a value`],
  [() => math.to(math.unit(`1 m`), `0 cm`), `throws Error: Cannot convert to a unit with a value`],
  [() => math.number(math.unit(`1 m`), `5 cm`), `throws Error: Cannot convert to a unit with a value`],
  [() => math.splitUnit(math.unit(`1 m`), [`5 ft`, `in`]), `throws Error: Cannot convert to a unit with a value`],
  [() => math.create().toBest(math.unit(`1500 m`), `5 km`).toString(), `'1.5 km'`],
  [() => math.Unit.fromJSON({ value: 2, unit: `5 cm` }).toString(), `'2 cm'`]
]

// createUnit defines a unit by such a string; each row has its own instance
const definitions = [
  [() => math.create().createUnit(`knot`, `0.514444444 m/s`).to(`m/s`).toString(), `'0.514444444 m / s'`],
  [() => math.create().createUnit(`foo`, { definition: `1e3 m` }).to(`m`).toString(), `'1000 m'`],
  [() => math.create().createUnit(`dozen`, `12`).value, `null`],
  [() => math.create().createUnit(`foo`, `5 bar baz`), `throws SyntaxError: Could not create unit "foo" from "5 bar baz": Unit "baz" not found.`],
  [() => math.create({ number: `Fraction` }).createUnit(`foo`, `1e3 m`).to(`m`).toString(), `'1000 m'`],
  [() => math.create({ number: `Fraction` }).createUnit(`foo`, `1.5 m`).to(`m`).toString(), `'1.5 m'`]
]

for (const [call, expected] of [
  ...notations, ...limits, ...followedByUnit, ...withoutNumber, ...refusedAfterNumber,
  ...fractions, ...fractionFallback, ...otherSettings, ...parse, ...callers, ...definitions
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
