import assert from 'node:assert/strict'
import test from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'
import { createBitAndTransform } from '../../src/expression/transform/bitAnd.transform.js'

function outcome (run) {
  try {
    return inspect(run())
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

const { typed, matrix, zeros, add, equalScalar, isZero, not, concat } = math
const bitAndTransform = createBitAndTransform({
  typed, matrix, zeros, add, equalScalar, isZero, not, concat
})

// The transform receives unevaluated expression nodes; this makes one that
// evaluates to the given value.
function node (value) {
  return new math.ConstantNode(value)
}

test('bitAndTransform([node(NaN), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(NaN), node(3)])), 'NaN')
})

test('bitAndTransform([node(-NaN), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(-NaN), node(3)])), 'NaN')
})

test('bitAndTransform([node(0), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(0), node(3)])), '0')
})

test('bitAndTransform([node(-0), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(-0), node(3)])), '0')
})

test('bitAndTransform([node(6), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(6), node(3)])), '2')
})

test('bitAndTransform([node(-1), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(-1), node(3)])), '3')
})

test('bitAndTransform([node(1.5), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(1.5), node(3)])), 'throws Error: Integers expected in function bitAnd')
})

test('bitAndTransform([node(Infinity), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(Infinity), node(3)])), 'throws Error: Integers expected in function bitAnd')
})

test('bitAndTransform([node(-Infinity), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(-Infinity), node(3)])), 'throws Error: Integers expected in function bitAnd')
})

test('bitAndTransform([node(2 ** 31), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(2 ** 31), node(3)])), '0')
})

test('bitAndTransform([node(2 ** 53), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(2 ** 53), node(3)])), '0')
})

test('bitAndTransform([node(true), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(true), node(3)])), '1')
})

test('bitAndTransform([node(false), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(false), node(3)])), '0')
})

test('bitAndTransform([node(null), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(null), node(3)])), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)')
})

test('bitAndTransform([node(undefined), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(undefined), node(3)])), 'NaN')
})

test('bitAndTransform([node(6n), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(6n), node(3)])), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('bitAndTransform([node(0n), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(0n), node(3)])), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('bitAndTransform([node(-1n), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(-1n), node(3)])), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('bitAndTransform([node(2n ** 70n), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(2n ** 70n), node(3)])), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("bitAndTransform([node(''), node(3)])", () => {
  assert.equal(outcome(() => bitAndTransform([node(''), node(3)])), '0')
})

test("bitAndTransform([node(' '), node(3)])", () => {
  assert.equal(outcome(() => bitAndTransform([node(' '), node(3)])), '0')
})

test("bitAndTransform([node('6'), node(3)])", () => {
  assert.equal(outcome(() => bitAndTransform([node('6'), node(3)])), '2')
})

test("bitAndTransform([node('0'), node(3)])", () => {
  assert.equal(outcome(() => bitAndTransform([node('0'), node(3)])), '0')
})

test("bitAndTransform([node('1.5'), node(3)])", () => {
  assert.equal(outcome(() => bitAndTransform([node('1.5'), node(3)])), 'throws Error: Integers expected in function bitAnd')
})

test("bitAndTransform([node('abc'), node(3)])", () => {
  assert.equal(outcome(() => bitAndTransform([node('abc'), node(3)])), 'NaN')
})

test("bitAndTransform([node('NaN'), node(3)])", () => {
  assert.equal(outcome(() => bitAndTransform([node('NaN'), node(3)])), 'NaN')
})

test("bitAndTransform([node('6n'), node(3)])", () => {
  assert.equal(outcome(() => bitAndTransform([node('6n'), node(3)])), 'NaN')
})

test('bitAndTransform([node(math.bignumber(6)), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(math.bignumber(6)), node(3)])), '2')
})

test('bitAndTransform([node(math.bignumber(0)), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(math.bignumber(0)), node(3)])), '0')
})

test('bitAndTransform([node(math.bignumber(NaN)), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(math.bignumber(NaN)), node(3)])), 'NaN')
})

test('bitAndTransform([node(math.bignumber(Infinity)), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(math.bignumber(Infinity)), node(3)])), '3')
})

test('bitAndTransform([node(math.fraction(6)), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(math.fraction(6)), node(3)])), 'throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.')
})

test('bitAndTransform([node(math.fraction(1, 2)), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(math.fraction(1, 2)), node(3)])), 'throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.')
})

test('bitAndTransform([node(math.complex(2, 3)), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(math.complex(2, 3)), node(3)])), 'NaN')
})

test('bitAndTransform([node(math.complex(6, 0)), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(math.complex(6, 0)), node(3)])), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)')
})

test('bitAndTransform([node(math.complex(NaN, 0)), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(math.complex(NaN, 0)), node(3)])), 'NaN')
})

test("bitAndTransform([node(math.unit('2 cm')), node(3)])", () => {
  assert.equal(outcome(() => bitAndTransform([node(math.unit('2 cm')), node(3)])), 'NaN')
})

test("bitAndTransform([node(math.unit('cm')), node(3)])", () => {
  assert.equal(outcome(() => bitAndTransform([node(math.unit('cm')), node(3)])), 'NaN')
})

test('bitAndTransform([node({}), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node({}), node(3)])), 'NaN')
})

test('bitAndTransform([node({ valueOf: () => 6 }), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node({ valueOf: () => 6 }), node(3)])), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)')
})

test('bitAndTransform([node({ valueOf: () => NaN }), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node({ valueOf: () => NaN }), node(3)])), 'NaN')
})

test("bitAndTransform([node({ valueOf () { throw new RangeError('valueOf called') } }), node(3)])", () => {
  assert.equal(outcome(() => bitAndTransform([node({ valueOf () { throw new RangeError('valueOf called') } }), node(3)])), 'throws RangeError: valueOf called')
})

test('bitAndTransform([node(Object.create(null)), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(Object.create(null)), node(3)])), "throws TypeError: Cannot read properties of undefined (reading 'prototype')")
})

test("bitAndTransform([node(Symbol('s')), node(3)])", () => {
  assert.equal(outcome(() => bitAndTransform([node(Symbol('s')), node(3)])), 'throws TypeError: Cannot convert a Symbol value to a number')
})

test('bitAndTransform([node(new Date(0)), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(new Date(0)), node(3)])), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)')
})

test('bitAndTransform([node(new Date(NaN)), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(new Date(NaN)), node(3)])), 'NaN')
})

test('bitAndTransform([node(() => 6), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(() => 6), node(3)])), 'NaN')
})

test('bitAndTransform([node(Object(NaN)), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(Object(NaN)), node(3)])), 'NaN')
})

test('bitAndTransform([node(Object(6)), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(Object(6)), node(3)])), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)')
})

test('bitAndTransform([node(Object(6n)), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(Object(6n)), node(3)])), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('bitAndTransform([node(new Map()), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(new Map()), node(3)])), 'NaN')
})

test('bitAndTransform([node(new math.Range(0, 3)), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(new math.Range(0, 3)), node(3)])), 'NaN')
})

test("bitAndTransform([node(math.parse('x')), node(3)])", () => {
  assert.equal(outcome(() => bitAndTransform([node(math.parse('x')), node(3)])), 'NaN')
})

test('bitAndTransform([node([]), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node([]), node(3)])), '[]')
})

test('bitAndTransform([node([NaN, 6]), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node([NaN, 6]), node(3)])), 'throws Error: Integers expected in function bitAnd')
})

test('bitAndTransform([node([6n]), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node([6n]), node(3)])), '[ 2 ]')
})

test('bitAndTransform([node(math.matrix([6, NaN])), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(math.matrix([6, NaN])), node(3)])), 'throws Error: Integers expected in function bitAnd')
})

test('bitAndTransform([node(math.sparse([6, 0])), node(3)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(math.sparse([6, 0])), node(3)])), "SparseMatrix {\n  _values: [ 2 ],\n  _index: [ 0 ],\n  _ptr: [ 0, 1 ],\n  _size: [ 2, 1 ],\n  _datatype: undefined,\n  zero: 0,\n  isZero: [Function: isZero] {\n    signatures: {\n      number: [Function: number | BigNumber | Complex | Fraction],\n      BigNumber: [Function: number | BigNumber | Complex | Fraction],\n      Complex: [Function: number | BigNumber | Complex | Fraction],\n      Fraction: [Function: number | BigNumber | Complex | Fraction],\n      bigint: [Function: bigint],\n      Unit: [Function],\n      Array: [Function],\n      Matrix: [Function]\n    },\n    _typedFunctionData: { signatures: [Array], signatureMap: [Map] }\n  },\n  isZero_Full: [Function: isZero] {\n    signatures: {\n      number: [Function: number | BigNumber | Complex | Fraction],\n      BigNumber: [Function: number | BigNumber | Complex | Fraction],\n      Complex: [Function: number | BigNumber | Complex | Fraction],\n      Fraction: [Function: number | BigNumber | Complex | Fraction],\n      bigint: [Function: bigint],\n      Unit: [Function],\n      Array: [Function],\n      Matrix: [Function]\n    },\n    _typedFunctionData: { signatures: [Array], signatureMap: [Map] }\n  }\n}")
})

test('bitAndTransform([node(6n), node(3n)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(6n), node(3n)])), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('bitAndTransform([node(0n), node(3n)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(0n), node(3n)])), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('bitAndTransform([node(-1n), node(3n)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(-1n), node(3n)])), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('bitAndTransform([node(2n ** 70n), node(2n ** 70n + 1n)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(2n ** 70n), node(2n ** 70n + 1n)])), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('bitAndTransform([node(6n), node(NaN)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(6n), node(NaN)])), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("bitAndTransform([node(6n), node('3')])", () => {
  assert.equal(outcome(() => bitAndTransform([node(6n), node('3')])), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("bitAndTransform([node(6n), node('abc')])", () => {
  assert.equal(outcome(() => bitAndTransform([node(6n), node('abc')])), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('bitAndTransform([node(6n), node(undefined)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(6n), node(undefined)])), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('bitAndTransform([node(6n), node(math.bignumber(3))])', () => {
  assert.equal(outcome(() => bitAndTransform([node(6n), node(math.bignumber(3))])), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('bitAndTransform([node(6n), node([3n, 5n])])', () => {
  assert.equal(outcome(() => bitAndTransform([node(6n), node([3n, 5n])])), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("bitAndTransform([node(NaN), node('abc')])", () => {
  assert.equal(outcome(() => bitAndTransform([node(NaN), node('abc')])), 'NaN')
})

test('bitAndTransform([node(NaN), node(undefined)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(NaN), node(undefined)])), 'NaN')
})

test('bitAndTransform([node(NaN), node([1, 2])])', () => {
  assert.equal(outcome(() => bitAndTransform([node(NaN), node([1, 2])])), 'NaN')
})

test("bitAndTransform([node('abc'), node('def')])", () => {
  assert.equal(outcome(() => bitAndTransform([node('abc'), node('def')])), 'NaN')
})

test('bitAndTransform([node(undefined), node(undefined)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(undefined), node(undefined)])), 'NaN')
})

test('bitAndTransform([node(math.bignumber(NaN)), node(math.bignumber(3))])', () => {
  assert.equal(outcome(() => bitAndTransform([node(math.bignumber(NaN)), node(math.bignumber(3))])), 'NaN')
})

test('bitAndTransform([node(math.bignumber(NaN)), node(1.5)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(math.bignumber(NaN)), node(1.5)])), 'NaN')
})

test("bitAndTransform([node(math.unit('2 cm')), node([1, 2])])", () => {
  assert.equal(outcome(() => bitAndTransform([node(math.unit('2 cm')), node([1, 2])])), 'NaN')
})

test('bitAndTransform([node(6), node(NaN)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(6), node(NaN)])), 'throws Error: Integers expected in function bitAnd')
})

test('bitAndTransform([node(6), node(3n)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(6), node(3n)])), '2')
})

test("bitAndTransform([node(6), node('abc')])", () => {
  assert.equal(outcome(() => bitAndTransform([node(6), node('abc')])), 'throws Error: Cannot convert "abc" to a number')
})

test('bitAndTransform([node(NaN)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(NaN)])), 'NaN')
})

test("bitAndTransform([node(NaN), math.parse('missing')], math, new Map())", () => {
  assert.equal(outcome(() => bitAndTransform([node(NaN), math.parse('missing')], math, new Map())), 'NaN')
})

test("bitAndTransform([node('abc')])", () => {
  assert.equal(outcome(() => bitAndTransform([node('abc')])), 'NaN')
})

test("bitAndTransform([node('abc'), math.parse('missing')], math, new Map())", () => {
  assert.equal(outcome(() => bitAndTransform([node('abc'), math.parse('missing')], math, new Map())), 'NaN')
})

test('bitAndTransform([node(undefined)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(undefined)])), 'NaN')
})

test("bitAndTransform([node(undefined), math.parse('missing')], math, new Map())", () => {
  assert.equal(outcome(() => bitAndTransform([node(undefined), math.parse('missing')], math, new Map())), 'NaN')
})

test('bitAndTransform([node(6n)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(6n)])), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("bitAndTransform([node(6n), math.parse('missing')], math, new Map())", () => {
  assert.equal(outcome(() => bitAndTransform([node(6n), math.parse('missing')], math, new Map())), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('bitAndTransform([node(6)])', () => {
  assert.equal(outcome(() => bitAndTransform([node(6)])), "throws TypeError: Cannot read properties of undefined (reading 'compile')")
})

test("bitAndTransform([node(6), math.parse('missing')], math, new Map())", () => {
  assert.equal(outcome(() => bitAndTransform([node(6), math.parse('missing')], math, new Map())), 'throws Error: Undefined symbol missing')
})

test('bitAndTransform([node(math.bignumber(NaN))])', () => {
  assert.equal(outcome(() => bitAndTransform([node(math.bignumber(NaN))])), 'NaN')
})

test("bitAndTransform([node(math.bignumber(NaN)), math.parse('missing')], math, new Map())", () => {
  assert.equal(outcome(() => bitAndTransform([node(math.bignumber(NaN)), math.parse('missing')], math, new Map())), 'NaN')
})

test("bitAndTransform([node(math.unit('2 cm'))])", () => {
  assert.equal(outcome(() => bitAndTransform([node(math.unit('2 cm'))])), 'NaN')
})

test("bitAndTransform([node(math.unit('2 cm')), math.parse('missing')], math, new Map())", () => {
  assert.equal(outcome(() => bitAndTransform([node(math.unit('2 cm')), math.parse('missing')], math, new Map())), 'NaN')
})

test("bitAndTransform([math.parse('x'), math.parse('y')], math, new Map([['x', 6n], ['y', 3]]))", () => {
  assert.equal(outcome(() => bitAndTransform([math.parse('x'), math.parse('y')], math, new Map([['x', 6n], ['y', 3]]))), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("bitAndTransform([math.parse('x'), math.parse('y')], math, new Map([['x', NaN], ['y', 3]]))", () => {
  assert.equal(outcome(() => bitAndTransform([math.parse('x'), math.parse('y')], math, new Map([['x', NaN], ['y', 3]]))), 'NaN')
})

test("bitAndTransform([math.parse('x'), math.parse('y')], math, new Map([['x', 'abc'], ['y', 3]]))", () => {
  assert.equal(outcome(() => bitAndTransform([math.parse('x'), math.parse('y')], math, new Map([['x', 'abc'], ['y', 3]]))), 'NaN')
})

test("bitAndTransform([math.parse('x'), math.parse('y')], math, new Map([['x', 6], ['y', 3]]))", () => {
  assert.equal(outcome(() => bitAndTransform([math.parse('x'), math.parse('y')], math, new Map([['x', 6], ['y', 3]]))), '2')
})

test('bitAndTransform([])', () => {
  assert.equal(outcome(() => bitAndTransform([])), "throws TypeError: Cannot read properties of undefined (reading 'compile')")
})

test("bitAndTransform([math.parse('missing'), node(3)], math, new Map())", () => {
  assert.equal(outcome(() => bitAndTransform([math.parse('missing'), node(3)], math, new Map())), 'throws Error: Undefined symbol missing')
})

test('math.typeOf(bitAndTransform([node(math.bignumber(NaN)), node(3)]))', () => {
  assert.equal(outcome(() => math.typeOf(bitAndTransform([node(math.bignumber(NaN)), node(3)]))), "'number'")
})

test('math.typeOf(bitAndTransform([node(math.bignumber(NaN)), node(math.bignumber(3))]))', () => {
  assert.equal(outcome(() => math.typeOf(bitAndTransform([node(math.bignumber(NaN)), node(math.bignumber(3))]))), "'number'")
})

test('math.typeOf(bitAndTransform([node(NaN), node(math.bignumber(3))]))', () => {
  assert.equal(outcome(() => math.typeOf(bitAndTransform([node(NaN), node(math.bignumber(3))]))), "'number'")
})
