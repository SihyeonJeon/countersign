// Records what lgamma does today for complex numbers with a NaN part, and for the
// inputs next to them that take another path, through the public entry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const { lgamma, complex } = math

function outcome (call) {
  try {
    return inspect(call(), { breakLength: Infinity })
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

// complex numbers with NaN in one part or both, next to a finite, zero or infinite part
const nanParts = [
  [() => lgamma(complex(NaN, NaN)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(NaN, 1)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(1, NaN)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(NaN, 0)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(0, NaN)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(Infinity, NaN)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(NaN, -Infinity)), `Complex { re: NaN, im: NaN }`]
]

// other ways to make a complex number from NaN; some end up infinite or are refused
const nanSources = [
  [() => lgamma(complex(NaN)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex({ re: NaN, im: 1 })), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex({ r: NaN, phi: 1 })), `Complex { re: Infinity, im: Infinity }`],
  [() => lgamma(complex({ r: 1, phi: Infinity })), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex({ abs: 1, arg: NaN })), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(math.bignumber(NaN), math.bignumber(1))), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(`NaN`)), `throws SyntaxError: Invalid Param`],
  [() => lgamma(new math.Complex(NaN, 2)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(math.Complex.NAN), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(math.Complex.fromJSON({ re: NaN, im: 3 })), `Complex { re: NaN, im: NaN }`]
]

// results of other functions passed on to lgamma
const computed = [
  [() => lgamma(lgamma(complex(NaN, 1))), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(math.divide(complex(0, 0), 0)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(math.divide(complex(1, 1), 0)), `Complex { re: Infinity, im: Infinity }`],
  [() => lgamma(math.subtract(complex(Infinity, 1), complex(Infinity, 1))), `Complex { re: NaN, im: NaN }`]
]

// complex numbers whose parts were overwritten with something that is not a number
const overwrittenParts = [
  [() => lgamma(Object.assign(complex(1, 1), { re: undefined })), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(Object.assign(complex(1, 1), { im: undefined })), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(Object.assign(complex(1, 1), { re: `x` })), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(Object.assign(complex(1, 1), { re: `2` })), `Complex { re: -1546953051886722800, im: 1339886811774978000 }`],
  [() => lgamma(Object.assign(complex(1, 1), { re: null })), `Complex { re: -0.6509231993018536, im: -1.8724366472624294 }`],
  [() => lgamma(Object.assign(complex(1, 1), { re: 1n })), `throws TypeError: Cannot convert a BigInt value to a number`],
  [() => lgamma(Object.assign(complex(1, 1), { re: Symbol(`a`) })), `throws TypeError: Cannot convert a Symbol value to a number`]
]

// complex numbers without NaN: infinite parts, a real value, and each finite branch
const withoutNaN = [
  [() => lgamma(complex(Infinity, 1)), `Complex { re: Infinity, im: Infinity }`],
  [() => lgamma(complex(-Infinity, 1)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(1, Infinity)), `Complex { re: Infinity, im: Infinity }`],
  [() => lgamma(complex(-Infinity, 0)), `Complex { re: NaN, im: 0 }`],
  [() => lgamma(complex(-1.5, 0)), `Complex { re: NaN, im: 0 }`],
  [() => lgamma(complex(0, 0)), `Complex { re: Infinity, im: 0 }`],
  [() => lgamma(complex(5, 0)), `Complex { re: 3.178053830347945, im: 0 }`],
  [() => lgamma(complex(7, 1)), `Complex { re: 6.502775791053152, im: 1.8766789067187355 }`],
  [() => lgamma(complex(-1, -1)), `Complex { re: -0.9974967895818272, im: 4.228631137454775 }`],
  [() => lgamma(complex(1, 1)), `Complex { re: -0.6509231993018592, im: -0.30164032046753286 }`],
  [() => lgamma(complex(1, -1)), `Complex { re: -0.6509231993018592, im: 0.30164032046753286 }`]
]

// NaN that is not a Complex: another signature, or refused
const otherTypes = [
  [() => lgamma(NaN), `NaN`],
  [() => lgamma(math.bignumber(NaN)), `throws Error: mathjs doesn't yet provide an implementation of the algorithm lgamma for BigNumber`],
  [() => lgamma(`NaN`), `throws Error: Cannot convert "NaN" to a number`],
  [() => lgamma(`NaN + i`), `throws Error: Cannot convert "NaN + i" to a number`],
  [() => lgamma({ re: NaN, im: 1 }), `throws TypeError: Unexpected type of argument in function lgamma (expected: number or Complex or BigNumber or bigint or Fraction or string or boolean, actual: Object, index: 0)`],
  [() => lgamma([complex(NaN, 1)]), `throws TypeError: Function 'lgamma' doesn't apply to matrices. To call it elementwise on a matrix 'M', try 'map(M, lgamma)'.`],
  [() => lgamma(complex(NaN, 1), 1), `throws TypeError: Too many arguments in function lgamma (expected: 1, actual: 2)`]
]

// through the expression parser, a chain and map
const callers = [
  [() => math.evaluate(`lgamma(complex(1, NaN))`), `Complex { re: NaN, im: NaN }`],
  [() => math.evaluate(`lgamma(z)`, { z: complex(NaN, 1) }), `Complex { re: NaN, im: NaN }`],
  [() => math.evaluate(`lgamma(NaN + i)`), `Complex { re: Infinity, im: Infinity }`],
  [() => math.evaluate(`lgamma(NaN)`), `NaN`],
  [() => math.chain(complex(NaN, 1)).lgamma().done(), `Complex { re: NaN, im: NaN }`],
  [() => math.map([complex(NaN, 1), complex(5, 0)], lgamma), `[ Complex { re: NaN, im: NaN }, Complex { re: 3.178053830347945, im: 0 } ]`],
  [() => math.map(math.matrix([complex(NaN, 1)]), lgamma), `DenseMatrix { _data: [ Complex { re: NaN, im: NaN } ], _size: [ 1 ], _datatype: undefined }`]
]

// what the NaN result is: a new, writable Complex, and how other functions take it
const nanResult = [
  [() => lgamma(complex(NaN, 1)) instanceof math.Complex, `true`],
  [() => lgamma(math.Complex.NAN) === math.Complex.NAN, `false`],
  [() => { const z = complex(NaN, 1); lgamma(z); return z }, `Complex { re: NaN, im: 1 }`],
  [() => Object.getOwnPropertyDescriptors(lgamma(complex(NaN, 1))), `{ re: { value: NaN, writable: true, enumerable: true, configurable: true }, im: { value: NaN, writable: true, enumerable: true, configurable: true } }`],
  [() => JSON.stringify(lgamma(complex(NaN, 1))), `'{"mathjs":"Complex","re":null,"im":null}'`],
  [() => lgamma(complex(NaN, 1)).toString(), `'NaN'`],
  [() => math.format(lgamma(complex(NaN, 1))), `'NaN + NaNi'`],
  [() => math.isNaN(lgamma(complex(NaN, 1))), `true`],
  [() => math.add(lgamma(complex(NaN, 1)), 1), `Complex { re: Infinity, im: Infinity }`]
]

for (const [call, expected] of [
  ...nanParts, ...nanSources, ...computed, ...overwrittenParts, ...withoutNaN, ...otherTypes, ...callers, ...nanResult
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
