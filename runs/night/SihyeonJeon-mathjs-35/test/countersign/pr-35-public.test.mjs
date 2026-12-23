// Records what sqrt does with NaN, numbers and everything that is turned into a number,
// through the public entry of the package.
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

const predictable = math.create({ predictable: true })
const big = math.create({ number: 'BigNumber' })
const bigPredictable = math.create({ number: 'BigNumber', predictable: true })

// The published signatures of sqrt run without the type check and conversions of math.sqrt
const number = x => math.sqrt.signatures.number(x)
const predictableNumber = x => predictable.sqrt.signatures.number(x)
const bigNumber = x => math.sqrt.signatures.BigNumber(x)

// numbers: NaN, both signs, both zeros and the ends of the range
const numbers = [
  [() => math.sqrt(NaN), `NaN`],
  [() => math.sqrt(4), `2`],
  [() => math.sqrt(2), `1.4142135623730951`],
  [() => math.sqrt(0), `0`],
  [() => math.sqrt(-0), `-0`],
  [() => math.sqrt(-4), `Complex { re: 0, im: 2 }`],
  [() => math.sqrt(-2), `Complex { re: 0, im: 1.4142135623730951 }`],
  [() => math.sqrt(Infinity), `Infinity`],
  [() => math.sqrt(-Infinity), `Complex { re: 0, im: Infinity }`],
  [() => math.sqrt(Number.MIN_VALUE), `2.2227587494850775e-162`],
  [() => math.sqrt(-Number.MIN_VALUE), `Complex { re: 0, im: 2.2227587494850775e-162 }`],
  [() => math.sqrt(-Number.MAX_VALUE), `Complex { re: 0, im: 1.3407807929942596e+154 }`]
]

// predictable: true, where a negative value gives NaN instead of a Complex
const predictables = [
  [() => predictable.sqrt(NaN), `NaN`],
  [() => predictable.sqrt(4), `2`],
  [() => predictable.sqrt(-4), `NaN`],
  [() => predictable.sqrt(-0), `-0`],
  [() => predictable.sqrt(-Infinity), `NaN`],
  [() => predictable.sqrt(`-16`), `NaN`],
  [() => predictable.sqrt(-9n), `NaN`],
  [() => predictable.sqrt(predictable.bignumber(-4)), `NaN`]
]

// strings, booleans and bigints that math.sqrt converts to a number first
const converted = [
  [() => math.sqrt(`16`), `4`],
  [() => math.sqrt(`-16`), `Complex { re: 0, im: 4 }`],
  [() => math.sqrt(``), `0`],
  [() => math.sqrt(` 9\n`), `3`],
  [() => math.sqrt(`0x10`), `4`],
  [() => math.sqrt(`-0`), `-0`],
  [() => math.sqrt(`-Infinity`), `Complex { re: 0, im: Infinity }`],
  [() => math.sqrt(true), `1`],
  [() => math.sqrt(false), `0`],
  [() => math.sqrt(9n), `3`],
  [() => math.sqrt(-9n), `Complex { re: 0, im: 3 }`]
]

// values that math.sqrt refuses before they become a number
const refused = [
  [() => math.sqrt(`NaN`), `throws Error: Cannot convert "NaN" to a number`],
  [() => math.sqrt(`abc`), `throws Error: Cannot convert "abc" to a number`],
  [() => math.sqrt(2n ** 53n), `throws TypeError: Cannot implicitly convert bigint to number: value exceeds the max safe integer value (value: 9007199254740992)`],
  [() => math.sqrt(undefined), `throws TypeError: Unexpected type of argument in function sqrt (expected: number or Complex or BigNumber or Unit or bigint or Fraction or string or boolean, actual: identifier | undefined, index: 0)`],
  [() => math.sqrt({}), `throws TypeError: Unexpected type of argument in function sqrt (expected: number or Complex or BigNumber or Unit or bigint or Fraction or string or boolean, actual: Object, index: 0)`],
  [() => math.sqrt([4]), `throws TypeError: Function 'sqrt' doesn't apply to matrices. To call it elementwise on a matrix 'M', try 'map(M, sqrt)'.`]
]

// BigNumbers: the negative ones are turned into a number, the others are not
const bigNumbers = [
  [() => math.sqrt(math.bignumber(-4)), `Complex { re: 0, im: 2 }`],
  [() => math.sqrt(math.bignumber(`-0`)), `-0`],
  [() => math.sqrt(math.bignumber(`-1e-400`)), `-0`],
  [() => math.sqrt(math.bignumber(`-1e400`)), `Complex { re: 0, im: Infinity }`],
  [() => math.sqrt(math.bignumber(-Infinity)), `Complex { re: 0, im: Infinity }`],
  [() => math.sqrt(math.bignumber(4)), `2`],
  [() => math.sqrt(math.bignumber(NaN)), `NaN`]
]

// number signature with primitives, which reach the NaN check unconverted
const signaturePrimitives = [
  [() => number(NaN), `NaN`],
  [() => number(-4), `Complex { re: 0, im: 2 }`],
  [() => number(`4`), `2`],
  [() => number(`-4`), `Complex { re: 0, im: 2 }`],
  [() => number(``), `0`],
  [() => number(`NaN`), `NaN`],
  [() => number(`abc`), `NaN`],
  [() => number(`2i`), `NaN`],
  [() => number(`4 m`), `NaN`],
  [() => number(undefined), `NaN`],
  [() => number(null), `0`],
  [() => number(true), `1`],
  [() => number(4n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => number(-4n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => number(Symbol(`x`)), `throws TypeError: Cannot convert a Symbol value to a number`]
]

// number signature with arrays, plain objects, wrapped numbers, dates and functions
const signatureObjects = [
  [() => number([]), `0`],
  [() => number([4]), `2`],
  [() => number([-4]), `Complex { re: 0, im: 2 }`],
  [() => number([`abc`]), `NaN`],
  [() => number([4, 9]), `NaN`],
  [() => number({}), `NaN`],
  [() => number({ re: 4, im: 0 }), `NaN`],
  [() => number({ re: 0, im: 2 }), `NaN`],
  [() => number({ valueOf: () => 4 }), `2`],
  [() => number({ valueOf: () => -4 }), `Complex { re: 0, im: 2 }`],
  [() => number({ valueOf: () => NaN }), `NaN`],
  [() => number({ valueOf: () => { throw new RangeError(`no value`) } }), `throws RangeError: no value`],
  [() => number(Object.create(null)), `throws TypeError: Cannot convert object to primitive value`],
  [() => number(Object(4)), `2`],
  [() => number(Object(-4)), `Complex { re: 0, im: 2 }`],
  [() => number(Object(NaN)), `NaN`],
  [() => number(new Date(4)), `2`],
  [() => number(new Date(NaN)), `NaN`],
  [() => number(() => 4), `NaN`]
]

// number signature with the package's own types
const signatureMathTypes = [
  [() => number(math.bignumber(4)), `2`],
  [() => number(math.bignumber(-4)), `Complex { re: 0, im: 2 }`],
  [() => number(math.bignumber(NaN)), `NaN`],
  [() => number(math.fraction(1, 4)), `0.5`],
  [() => number(math.fraction(-1, 4)), `Complex { re: 0, im: 0.5 }`],
  [() => number(math.complex(4, 0)), `2`],
  [() => number(math.complex(-4, 0)), `Complex { re: 0, im: 2 }`],
  [() => number(math.complex(0, 2)), `NaN`],
  [() => number(math.complex(NaN, 0)), `NaN`],
  [() => number(math.unit(`4`)), `2`],
  [() => number(math.unit(`4 m`)), `NaN`],
  [() => number(math.matrix([4])), `NaN`]
]

// number signature with predictable: true
const signaturePredictable = [
  [() => predictableNumber(`abc`), `NaN`],
  [() => predictableNumber(`-4`), `NaN`],
  [() => predictableNumber(undefined), `NaN`],
  [() => predictableNumber({}), `NaN`],
  [() => predictableNumber(-4n), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => predictableNumber(math.complex(0, 2)), `NaN`]
]

// BigNumber signature with a look-alike whose toNumber gives something that is not a negative number
const signatureBigNumber = [
  [() => bigNumber({ isNegative: () => true, toNumber: () => NaN }), `NaN`],
  [() => bigNumber({ isNegative: () => true, toNumber: () => `abc` }), `NaN`],
  [() => bigNumber({ isNegative: () => true, toNumber: () => undefined }), `NaN`]
]

// expressions, chains and element by element
const expressions = [
  [() => math.evaluate(`sqrt(-4)`), `Complex { re: 0, im: 2 }`],
  [() => math.evaluate(`sqrt(0/0)`), `NaN`],
  [() => big.evaluate(`sqrt(-4)`), `Complex { re: 0, im: 2 }`],
  [() => big.evaluate(`sqrt(NaN)`), `NaN`],
  [() => bigPredictable.evaluate(`sqrt(-4)`), `NaN`],
  [() => math.simplify(`sqrt(NaN)`).toString(), `'NaN'`],
  [() => math.simplify(`sqrt(-4)`).toString(), `throws Error: Cannot convert Complex number to Node`],
  [() => math.chain(NaN).sqrt().done(), `NaN`],
  [() => math.map([4, -4, NaN, `9`, true], math.sqrt), `[ 2, Complex { re: 0, im: 2 }, NaN, 3, 1 ]`],
  [() => math.map(math.matrix([4, NaN, -4]), math.sqrt).toArray(), `[ 2, NaN, Complex { re: 0, im: 2 } ]`],
  [() => math.map(math.sparse([[4, 0], [NaN, -4]]), math.sqrt).toArray(), `[ [ 2, 0 ], [ NaN, Complex { re: 0, im: 2 } ] ]`],
  [() => math.map([4, NaN, `abc`], math.sqrt.signatures.number), `[ 2, NaN, NaN ]`]
]

// functions of the package that take a square root on the way
const callers = [
  [() => math.std([2, 4, 6]), `2`],
  [() => math.std([NaN, 1]), `NaN`],
  [() => math.std([[1, 2], [NaN, 4]], 0), `[ NaN, 1.4142135623730951 ]`],
  [() => math.hypot(3, 4), `5`],
  [() => math.hypot(3, NaN), `NaN`],
  [() => math.hypot(Infinity, Infinity), `NaN`],
  [() => math.norm([3, NaN]), `Complex { re: NaN, im: NaN }`],
  [() => math.norm([[1, NaN], [3, 4]], `fro`), `NaN`],
  [() => math.distance([0, 0], [3, 4]), `5`],
  [() => math.distance([0, 0], [NaN, 4]), `NaN`],
  [() => math.corr([1, 2, 3], [2, 4, 7]), `0.9933992677987828`],
  [() => math.corr([1, NaN], [2, 3]), `NaN`],
  [() => math.polynomialRoot(4, 0, 1), `[ Complex { re: 0, im: 2 }, Complex { re: -0, im: -2 } ]`],
  [() => math.polynomialRoot(NaN, 0, 1), `[ NaN, NaN ]`],
  [() => math.sqrtm([[NaN]]), `[ [ NaN ] ]`],
  [() => math.qr([[NaN]]), `{ Q: [ [ NaN ] ], R: [ [ NaN ] ] }`],
  [() => math.eigs([[0, 1], [-1, 0]]).values, `[ Complex { re: 0, im: 1 }, Complex { re: 0, im: -1 } ]`]
]

for (const [call, expected] of [
  ...numbers, ...predictables, ...converted, ...refused, ...bigNumbers,
  ...signaturePrimitives, ...signatureObjects, ...signatureMathTypes,
  ...signaturePredictable, ...signatureBigNumber, ...expressions, ...callers
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
