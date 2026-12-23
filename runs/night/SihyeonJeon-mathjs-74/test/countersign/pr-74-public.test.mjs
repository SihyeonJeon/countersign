// Records what lgamma returns for a complex number that is NaN, and for the
// inputs next to it that do not count as NaN, as seen through the public entry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const { lgamma, complex, Complex, evaluate } = math

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// NaN in one part or both: the other part is dropped, also where it would pick
// one of the later branches (im 0, re or |im| from 7, reflection, conjugate)
const nanParts = [
  [() => lgamma(complex(NaN, NaN)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(NaN, 0)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(NaN, 8)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(NaN, -1)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(0, NaN)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(8, NaN)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(-1.5, NaN)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(NaN, Infinity)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex(-Infinity, NaN)), `Complex { re: NaN, im: NaN }`]
]

// other ways to make a complex NaN; polar form with r NaN becomes infinite
const nanSources = [
  [() => lgamma(Complex.NAN), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(new Complex(NaN, 1)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex({ re: NaN, im: 1 })), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex({ abs: 1, arg: NaN })), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(complex({ r: NaN, phi: 1 })), `Complex { re: Infinity, im: Infinity }`],
  [() => lgamma(complex(math.bignumber(NaN), 1)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(Complex.fromJSON({ mathjs: 'Complex', re: NaN, im: 1 })), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(math.divide(complex(0, 0), 0)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(lgamma(complex(NaN, 1))), `Complex { re: NaN, im: NaN }`]
]

// parts that are not numbers but count as NaN
const oddParts = [
  [() => lgamma(new Complex(`x`, 1)), `Complex { re: NaN, im: NaN }`],
  [() => lgamma(new Complex({ re: 1, im: undefined })), `Complex { re: NaN, im: NaN }`],
  [() => { const z = complex(1, 1); z.re = undefined; return lgamma(z) }, `Complex { re: NaN, im: NaN }`]
]

// the callers: expressions, elementwise map, chain and other configurations
const callers = [
  [() => evaluate(`lgamma(complex(NaN, 1))`), `Complex { re: NaN, im: NaN }`],
  [() => evaluate(`lgamma(0i / 0)`), `Complex { re: NaN, im: NaN }`],
  [() => evaluate(`lgamma(NaN + i)`), `Complex { re: Infinity, im: Infinity }`],
  [() => evaluate(`lgamma(z)`, { z: complex(1, NaN) }), `Complex { re: NaN, im: NaN }`],
  [() => math.map([complex(NaN, 1), complex(Infinity, 0)], lgamma), `[ Complex { re: NaN, im: NaN }, Complex { re: Infinity, im: 0 } ]`],
  [() => math.chain(complex(NaN, 1)).lgamma().done(), `Complex { re: NaN, im: NaN }`],
  [() => math.create({ number: 'BigNumber' }).evaluate(`lgamma(complex(NaN, 1))`), `Complex { re: NaN, im: NaN }`],
  [() => math.create({ predictable: true }).evaluate(`lgamma(complex(NaN, 1))`), `Complex { re: NaN, im: NaN }`]
]

// the result: a new Complex that can be changed, the argument left as it was
const result = [
  [() => { const z = complex(NaN, 1); return [lgamma(z) === z, z] }, `[ false, Complex { re: NaN, im: 1 } ]`],
  [() => lgamma(Complex.NAN) === Complex.NAN, `false`],
  [() => lgamma(complex(NaN, 1)) === lgamma(complex(NaN, 1)), `false`],
  [() => { const z = lgamma(complex(NaN, 1)); z.re = 2; return z }, `Complex { re: 2, im: NaN }`],
  [() => lgamma(complex(NaN, 1)) instanceof Complex, `true`],
  [() => math.typeOf(lgamma(complex(NaN, 1))), `'Complex'`],
  [() => math.isNaN(lgamma(complex(NaN, 1))), `true`],
  [() => lgamma(complex(NaN, 1)).toString(), `'NaN'`],
  [() => JSON.stringify(lgamma(complex(NaN, 1))), `'{"mathjs":"Complex","re":null,"im":null}'`]
]

// complex numbers that are not NaN go past the changed line, also where the
// later branches still end in NaN
const notNan = [
  [() => lgamma(complex(0, 0)), `Complex { re: Infinity, im: 0 }`],
  [() => lgamma(complex(-1, 0)), `Complex { re: NaN, im: 0 }`],
  [() => lgamma(complex(5, 0)), `Complex { re: 3.178053830347945, im: 0 }`],
  [() => lgamma(complex(0, 1)), `Complex { re: -0.6509231993018536, im: -1.8724366472624294 }`],
  [() => lgamma(complex(Infinity, Infinity)), `Complex { re: Infinity, im: Infinity }`],
  [() => lgamma(complex(0, -Infinity)), `Complex { re: Infinity, im: Infinity }`],
  [() => lgamma(complex(-Infinity, 0)), `Complex { re: NaN, im: 0 }`],
  [() => lgamma(complex(-Infinity, 1)), `Complex { re: NaN, im: NaN }`]
]

// NaN in other types has its own signature, is converted or is refused
const otherTypes = [
  [() => lgamma(NaN), `NaN`],
  [() => lgamma(math.bignumber(NaN)), `throws Error: mathjs doesn't yet provide an implementation of the algorithm lgamma for BigNumber`],
  [() => lgamma(`NaN`), `throws Error: Cannot convert "NaN" to a number`],
  [() => lgamma({ re: NaN, im: NaN }), `throws TypeError: Unexpected type of argument in function lgamma (expected: number or Complex or BigNumber or bigint or Fraction or string or boolean, actual: Object, index: 0)`],
  [() => lgamma([complex(NaN, NaN)]), `throws TypeError: Function 'lgamma' doesn't apply to matrices. To call it elementwise on a matrix 'M', try 'map(M, lgamma)'.`],
  [() => lgamma(complex(NaN, 1), 2), `throws TypeError: Too many arguments in function lgamma (expected: 1, actual: 2)`]
]

for (const [call, expected] of [...nanParts, ...nanSources, ...oddParts, ...callers, ...result, ...notNan, ...otherTypes]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
