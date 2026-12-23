import assert from 'node:assert/strict'
import test from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

function outcome (run) {
  try {
    return inspect(run())
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

// Runs with another configuration of the instance and restores the old one.
function withConfig (config, run) {
  const previous = math.config()
  math.config(config)
  try {
    return run()
  } finally {
    math.config(previous)
  }
}

test("math.evaluate('NaN & 3')", () => {
  assert.equal(outcome(() => math.evaluate('NaN & 3')), 'NaN')
})

test("math.evaluate('0 & 3')", () => {
  assert.equal(outcome(() => math.evaluate('0 & 3')), '0')
})

test("math.evaluate('-0 & 3')", () => {
  assert.equal(outcome(() => math.evaluate('-0 & 3')), '0')
})

test("math.evaluate('1 & 3')", () => {
  assert.equal(outcome(() => math.evaluate('1 & 3')), '1')
})

test("math.evaluate('6 & 3')", () => {
  assert.equal(outcome(() => math.evaluate('6 & 3')), '2')
})

test("math.evaluate('-1 & 3')", () => {
  assert.equal(outcome(() => math.evaluate('-1 & 3')), '3')
})

test("math.evaluate('1.5 & 3')", () => {
  assert.equal(outcome(() => math.evaluate('1.5 & 3')), 'throws Error: Integers expected in function bitAnd')
})

test("math.evaluate('Infinity & 3')", () => {
  assert.equal(outcome(() => math.evaluate('Infinity & 3')), 'throws Error: Integers expected in function bitAnd')
})

test("math.evaluate('-Infinity & 3')", () => {
  assert.equal(outcome(() => math.evaluate('-Infinity & 3')), 'throws Error: Integers expected in function bitAnd')
})

test("math.evaluate('2147483648 & 3')", () => {
  assert.equal(outcome(() => math.evaluate('2147483648 & 3')), '0')
})

test("math.evaluate('4294967297 & 3')", () => {
  assert.equal(outcome(() => math.evaluate('4294967297 & 3')), '1')
})

test("math.evaluate('9007199254740993 & 3')", () => {
  assert.equal(outcome(() => math.evaluate('9007199254740993 & 3')), '0')
})

test("math.evaluate('0 / 0 & 3')", () => {
  assert.equal(outcome(() => math.evaluate('0 / 0 & 3')), 'NaN')
})

test("math.evaluate('sqrt(-4) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('sqrt(-4) & 3')), 'NaN')
})

test('math.evaluate(\'number("NaN") & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('number("NaN") & 3')), 'NaN')
})

test("math.evaluate('true & 3')", () => {
  assert.equal(outcome(() => math.evaluate('true & 3')), '1')
})

test("math.evaluate('false & 3')", () => {
  assert.equal(outcome(() => math.evaluate('false & 3')), '0')
})

test("math.evaluate('null & 3')", () => {
  assert.equal(outcome(() => math.evaluate('null & 3')), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)')
})

test("math.evaluate('undefined & 3')", () => {
  assert.equal(outcome(() => math.evaluate('undefined & 3')), 'NaN')
})

test("math.evaluate('bigint(6) & bigint(3)')", () => {
  assert.equal(outcome(() => math.evaluate('bigint(6) & bigint(3)')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('bigint(6) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('bigint(6) & 3')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('bigint(0) & bigint(3)')", () => {
  assert.equal(outcome(() => math.evaluate('bigint(0) & bigint(3)')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('bigint(0) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('bigint(0) & 3')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('bigint(-1) & bigint(3)')", () => {
  assert.equal(outcome(() => math.evaluate('bigint(-1) & bigint(3)')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('bigint(-1) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('bigint(-1) & 3')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('math.evaluate(\'bigint("123456789012345678901234567890") & bigint(3)\')', () => {
  assert.equal(outcome(() => math.evaluate('bigint("123456789012345678901234567890") & bigint(3)')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('math.evaluate(\'bigint("123456789012345678901234567890") & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('bigint("123456789012345678901234567890") & 3')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('bigint(6) & bignumber(3)')", () => {
  assert.equal(outcome(() => math.evaluate('bigint(6) & bignumber(3)')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('bigint(6) & true')", () => {
  assert.equal(outcome(() => math.evaluate('bigint(6) & true')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('math.evaluate(\'bigint(6) & "3"\')', () => {
  assert.equal(outcome(() => math.evaluate('bigint(6) & "3"')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('bigint(6) & NaN')", () => {
  assert.equal(outcome(() => math.evaluate('bigint(6) & NaN')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('bigint(6) & [3, 5]')", () => {
  assert.equal(outcome(() => math.evaluate('bigint(6) & [3, 5]')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('bigint(6) & 1.5')", () => {
  assert.equal(outcome(() => math.evaluate('bigint(6) & 1.5')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('bignumber(NaN) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('bignumber(NaN) & 3')), 'NaN')
})

test("math.evaluate('bignumber(6) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('bignumber(6) & 3')), '2')
})

test("math.evaluate('bignumber(0) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('bignumber(0) & 3')), '0')
})

test("math.evaluate('bignumber(-1) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('bignumber(-1) & 3')), '3')
})

test("math.evaluate('bignumber(1.5) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('bignumber(1.5) & 3')), 'throws Error: Integers expected in function bitAnd')
})

test("math.evaluate('bignumber(Infinity) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('bignumber(Infinity) & 3')), '3')
})

test('math.evaluate(\'bignumber("123456789012345678901234567890") & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('bignumber("123456789012345678901234567890") & 3')), '2')
})

test("math.evaluate('bignumber(NaN) & bignumber(3)')", () => {
  assert.equal(outcome(() => math.evaluate('bignumber(NaN) & bignumber(3)')), 'NaN')
})

test("math.evaluate('bignumber(NaN) & 1.5')", () => {
  assert.equal(outcome(() => math.evaluate('bignumber(NaN) & 1.5')), 'NaN')
})

test("math.evaluate('bignumber(NaN) & 0')", () => {
  assert.equal(outcome(() => math.evaluate('bignumber(NaN) & 0')), 'NaN')
})

test("math.evaluate('bignumber(NaN) & [1, 2]')", () => {
  assert.equal(outcome(() => math.evaluate('bignumber(NaN) & [1, 2]')), 'NaN')
})

test('math.evaluate(\'bignumber(NaN) & "abc"\')', () => {
  assert.equal(outcome(() => math.evaluate('bignumber(NaN) & "abc"')), 'NaN')
})

test("math.evaluate('bignumber(NaN) & missing')", () => {
  assert.equal(outcome(() => math.evaluate('bignumber(NaN) & missing')), 'NaN')
})

test("math.evaluate('fraction(6) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('fraction(6) & 3')), 'throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.')
})

test("math.evaluate('fraction(1, 2) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('fraction(1, 2) & 3')), 'throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.')
})

test("math.evaluate('fraction(0) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('fraction(0) & 3')), 'throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.')
})

test("math.evaluate('complex(2, 3) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('complex(2, 3) & 3')), 'NaN')
})

test("math.evaluate('complex(6, 0) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('complex(6, 0) & 3')), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)')
})

test("math.evaluate('complex(0, 0) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('complex(0, 0) & 3')), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)')
})

test("math.evaluate('complex(NaN, NaN) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('complex(NaN, NaN) & 3')), 'NaN')
})

test("math.evaluate('i & 3')", () => {
  assert.equal(outcome(() => math.evaluate('i & 3')), 'NaN')
})

test("math.evaluate('2 cm & 3')", () => {
  assert.equal(outcome(() => math.evaluate('2 cm & 3')), 'NaN')
})

test("math.evaluate('0 cm & 3')", () => {
  assert.equal(outcome(() => math.evaluate('0 cm & 3')), 'NaN')
})

test("math.evaluate('cm & 3')", () => {
  assert.equal(outcome(() => math.evaluate('cm & 3')), 'NaN')
})

test('math.evaluate(\'unit("5") & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('unit("5") & 3')), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)')
})

test('math.evaluate(\'unit(NaN, "cm") & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('unit(NaN, "cm") & 3')), 'NaN')
})

test('math.evaluate(\'"abc" & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('"abc" & 3')), 'NaN')
})

test('math.evaluate(\'"" & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('"" & 3')), '0')
})

test('math.evaluate(\'" " & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('" " & 3')), '0')
})

test('math.evaluate(\'"6" & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('"6" & 3')), '2')
})

test('math.evaluate(\'"0" & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('"0" & 3')), '0')
})

test('math.evaluate(\'"1.5" & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('"1.5" & 3')), 'throws Error: Integers expected in function bitAnd')
})

test('math.evaluate(\'"0x1F" & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('"0x1F" & 3')), '3')
})

test('math.evaluate(\'"1e3" & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('"1e3" & 3')), '0')
})

test('math.evaluate(\'"NaN" & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('"NaN" & 3')), 'NaN')
})

test('math.evaluate(\'"Infinity" & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('"Infinity" & 3')), 'throws Error: Integers expected in function bitAnd')
})

test('math.evaluate(\'"6n" & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('"6n" & 3')), 'NaN')
})

test('math.evaluate(\'"2 cm" & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('"2 cm" & 3')), 'NaN')
})

test('math.evaluate(\'"true" & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('"true" & 3')), 'NaN')
})

test("math.evaluate('{} & 3')", () => {
  assert.equal(outcome(() => math.evaluate('{} & 3')), 'NaN')
})

test("math.evaluate('{a: 1} & 3')", () => {
  assert.equal(outcome(() => math.evaluate('{a: 1} & 3')), 'NaN')
})

test("math.evaluate('sin & 3')", () => {
  assert.equal(outcome(() => math.evaluate('sin & 3')), 'NaN')
})

test("math.evaluate('(f(x) = x) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('(f(x) = x) & 3')), 'NaN')
})

test("math.evaluate('index(1) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('index(1) & 3')), 'NaN')
})

test('math.evaluate(\'parse("x") & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('parse("x") & 3')), 'NaN')
})

test("math.evaluate('parser() & 3')", () => {
  assert.equal(outcome(() => math.evaluate('parser() & 3')), 'NaN')
})

test('math.evaluate(\'help("sin") & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('help("sin") & 3')), 'NaN')
})

test("math.evaluate('[] & 3')", () => {
  assert.equal(outcome(() => math.evaluate('[] & 3')), 'DenseMatrix { _data: [], _size: [ 0 ], _datatype: undefined }')
})

test("math.evaluate('[NaN, 6] & 3')", () => {
  assert.equal(outcome(() => math.evaluate('[NaN, 6] & 3')), 'throws Error: Integers expected in function bitAnd')
})

test("math.evaluate('[6, 7] & 3')", () => {
  assert.equal(outcome(() => math.evaluate('[6, 7] & 3')), 'DenseMatrix { _data: [ 2, 3 ], _size: [ 2 ], _datatype: undefined }')
})

test('math.evaluate(\'["abc"] & 3\')', () => {
  assert.equal(outcome(() => math.evaluate('["abc"] & 3')), 'throws Error: Cannot convert "abc" to a number')
})

test("math.evaluate('[bigint(6), bigint(7)] & 3')", () => {
  assert.equal(outcome(() => math.evaluate('[bigint(6), bigint(7)] & 3')), 'DenseMatrix { _data: [ 2, 3 ], _size: [ 2 ], _datatype: undefined }')
})

test("math.evaluate('sparse([6, 0]) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('sparse([6, 0]) & 3')), "SparseMatrix {\n  _values: [ 2 ],\n  _index: [ 0 ],\n  _ptr: [ 0, 1 ],\n  _size: [ 2, 1 ],\n  _datatype: undefined,\n  zero: 0,\n  isZero: [Function: isZero] {\n    signatures: {\n      number: [Function: number | BigNumber | Complex | Fraction],\n      BigNumber: [Function: number | BigNumber | Complex | Fraction],\n      Complex: [Function: number | BigNumber | Complex | Fraction],\n      Fraction: [Function: number | BigNumber | Complex | Fraction],\n      bigint: [Function: bigint],\n      Unit: [Function],\n      Array: [Function],\n      Matrix: [Function]\n    },\n    _typedFunctionData: { signatures: [Array], signatureMap: [Map] }\n  },\n  isZero_Full: [Function: isZero] {\n    signatures: {\n      number: [Function: number | BigNumber | Complex | Fraction],\n      BigNumber: [Function: number | BigNumber | Complex | Fraction],\n      Complex: [Function: number | BigNumber | Complex | Fraction],\n      Fraction: [Function: number | BigNumber | Complex | Fraction],\n      bigint: [Function: bigint],\n      Unit: [Function],\n      Array: [Function],\n      Matrix: [Function]\n    },\n    _typedFunctionData: { signatures: [Array], signatureMap: [Map] }\n  }\n}")
})

test("math.evaluate('(1:3) & 3')", () => {
  assert.equal(outcome(() => math.evaluate('(1:3) & 3')), 'DenseMatrix { _data: [ 1, 2, 3 ], _size: [ 3 ], _datatype: undefined }')
})

test("math.evaluate('NaN & missing')", () => {
  assert.equal(outcome(() => math.evaluate('NaN & missing')), 'NaN')
})

test('math.evaluate(\'NaN & "abc"\')', () => {
  assert.equal(outcome(() => math.evaluate('NaN & "abc"')), 'NaN')
})

test("math.evaluate('NaN & 2 cm')", () => {
  assert.equal(outcome(() => math.evaluate('NaN & 2 cm')), 'NaN')
})

test("math.evaluate('NaN & [1, 2]')", () => {
  assert.equal(outcome(() => math.evaluate('NaN & [1, 2]')), 'NaN')
})

test("math.evaluate('NaN & undefined')", () => {
  assert.equal(outcome(() => math.evaluate('NaN & undefined')), 'NaN')
})

test("math.evaluate('NaN & bigint(3)')", () => {
  assert.equal(outcome(() => math.evaluate('NaN & bigint(3)')), 'NaN')
})

test("math.evaluate('6 & missing')", () => {
  assert.equal(outcome(() => math.evaluate('6 & missing')), 'throws Error: Undefined symbol missing')
})

test("math.evaluate('6 & NaN')", () => {
  assert.equal(outcome(() => math.evaluate('6 & NaN')), 'throws Error: Integers expected in function bitAnd')
})

test('math.evaluate(\'6 & "abc"\')', () => {
  assert.equal(outcome(() => math.evaluate('6 & "abc"')), 'throws Error: Cannot convert "abc" to a number')
})

test("math.evaluate('6 & 2 cm')", () => {
  assert.equal(outcome(() => math.evaluate('6 & 2 cm')), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: number or bigint or string or boolean or BigNumber or Fraction or Array or DenseMatrix or SparseMatrix or Matrix, actual: Unit, index: 1)')
})

test("math.evaluate('6 & undefined')", () => {
  assert.equal(outcome(() => math.evaluate('6 & undefined')), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: number or bigint or string or boolean or BigNumber or Fraction or Array or DenseMatrix or SparseMatrix or Matrix, actual: identifier | undefined, index: 1)')
})

test("math.evaluate('6 & null')", () => {
  assert.equal(outcome(() => math.evaluate('6 & null')), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: number or bigint or string or boolean or BigNumber or Fraction or Array or DenseMatrix or SparseMatrix or Matrix, actual: identifier | null, index: 1)')
})

test("math.evaluate('6 & complex(2, 3)')", () => {
  assert.equal(outcome(() => math.evaluate('6 & complex(2, 3)')), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: number or bigint or string or boolean or BigNumber or Fraction or Array or DenseMatrix or SparseMatrix or Matrix, actual: Complex, index: 1)')
})

test("math.evaluate('6 & bignumber(3)')", () => {
  assert.equal(outcome(() => math.evaluate('6 & bignumber(3)')), '2')
})

test("math.evaluate('6 & bigint(3)')", () => {
  assert.equal(outcome(() => math.evaluate('6 & bigint(3)')), '2')
})

test("math.evaluate('6 & fraction(3)')", () => {
  assert.equal(outcome(() => math.evaluate('6 & fraction(3)')), 'throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.')
})

test("math.evaluate('6 & [1, NaN]')", () => {
  assert.equal(outcome(() => math.evaluate('6 & [1, NaN]')), 'throws Error: Integers expected in function bitAnd')
})

test('math.evaluate(\'"abc" & missing\')', () => {
  assert.equal(outcome(() => math.evaluate('"abc" & missing')), 'NaN')
})

test("math.evaluate('2 cm & missing')", () => {
  assert.equal(outcome(() => math.evaluate('2 cm & missing')), 'NaN')
})

test("math.evaluate('undefined & missing')", () => {
  assert.equal(outcome(() => math.evaluate('undefined & missing')), 'NaN')
})

test("math.evaluate('complex(2, 3) & missing')", () => {
  assert.equal(outcome(() => math.evaluate('complex(2, 3) & missing')), 'NaN')
})

test("math.evaluate('bigint(6) & missing')", () => {
  assert.equal(outcome(() => math.evaluate('bigint(6) & missing')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('0 & missing')", () => {
  assert.equal(outcome(() => math.evaluate('0 & missing')), '0')
})

test("math.evaluate('missing & 3')", () => {
  assert.equal(outcome(() => math.evaluate('missing & 3')), 'throws Error: Undefined symbol missing')
})

test('math.evaluate(\'"abc" & "def"\')', () => {
  assert.equal(outcome(() => math.evaluate('"abc" & "def"')), 'NaN')
})

test("math.evaluate('2 cm & 3 cm')", () => {
  assert.equal(outcome(() => math.evaluate('2 cm & 3 cm')), 'NaN')
})

test("math.evaluate('undefined & undefined')", () => {
  assert.equal(outcome(() => math.evaluate('undefined & undefined')), 'NaN')
})

test("math.evaluate('complex(2, 3) & complex(1, 1)')", () => {
  assert.equal(outcome(() => math.evaluate('complex(2, 3) & complex(1, 1)')), 'NaN')
})

test("math.evaluate('bitAnd(NaN, 3)')", () => {
  assert.equal(outcome(() => math.evaluate('bitAnd(NaN, 3)')), 'NaN')
})

test("math.evaluate('bitAnd(6, 3)')", () => {
  assert.equal(outcome(() => math.evaluate('bitAnd(6, 3)')), '2')
})

test('math.evaluate(\'bitAnd("abc", 3)\')', () => {
  assert.equal(outcome(() => math.evaluate('bitAnd("abc", 3)')), 'NaN')
})

test("math.evaluate('bitAnd(bigint(6), bigint(3))')", () => {
  assert.equal(outcome(() => math.evaluate('bitAnd(bigint(6), bigint(3))')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('bitAnd(bignumber(NaN), 3)')", () => {
  assert.equal(outcome(() => math.evaluate('bitAnd(bignumber(NaN), 3)')), 'NaN')
})

test("math.evaluate('bitAnd(2 cm, 3)')", () => {
  assert.equal(outcome(() => math.evaluate('bitAnd(2 cm, 3)')), 'NaN')
})

test("math.evaluate('bitAnd(undefined, 3)')", () => {
  assert.equal(outcome(() => math.evaluate('bitAnd(undefined, 3)')), 'NaN')
})

test("math.evaluate('bitAnd()')", () => {
  assert.equal(outcome(() => math.evaluate('bitAnd()')), "throws TypeError: Cannot read properties of undefined (reading 'compile')")
})

test("math.evaluate('bitAnd(6)')", () => {
  assert.equal(outcome(() => math.evaluate('bitAnd(6)')), "throws TypeError: Cannot read properties of undefined (reading 'compile')")
})

test("math.evaluate('bitAnd(NaN)')", () => {
  assert.equal(outcome(() => math.evaluate('bitAnd(NaN)')), 'NaN')
})

test('math.evaluate(\'bitAnd("abc")\')', () => {
  assert.equal(outcome(() => math.evaluate('bitAnd("abc")')), 'NaN')
})

test("math.evaluate('bitAnd(bigint(6))')", () => {
  assert.equal(outcome(() => math.evaluate('bitAnd(bigint(6))')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('bitAnd(6, 3, 1)')", () => {
  assert.equal(outcome(() => math.evaluate('bitAnd(6, 3, 1)')), '2')
})

test("math.evaluate('bitAnd(bigint(7), bigint(6), bigint(1))')", () => {
  assert.equal(outcome(() => math.evaluate('bitAnd(bigint(7), bigint(6), bigint(1))')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('NaN & 6 & 3')", () => {
  assert.equal(outcome(() => math.evaluate('NaN & 6 & 3')), 'NaN')
})

test("math.evaluate('7 & 6 & 3')", () => {
  assert.equal(outcome(() => math.evaluate('7 & 6 & 3')), '2')
})

test("math.evaluate('bigint(7) & bigint(6) & bigint(3)')", () => {
  assert.equal(outcome(() => math.evaluate('bigint(7) & bigint(6) & bigint(3)')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('math.evaluate(\'"abc" & 6 | 1\')', () => {
  assert.equal(outcome(() => math.evaluate('"abc" & 6 | 1')), 'NaN')
})

test("math.evaluate('bigint(6) & bigint(3) | bigint(1)')", () => {
  assert.equal(outcome(() => math.evaluate('bigint(6) & bigint(3) | bigint(1)')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('(2 cm & 1) + 1')", () => {
  assert.equal(outcome(() => math.evaluate('(2 cm & 1) + 1')), 'NaN')
})

test("math.evaluate('typeOf(bignumber(NaN) & 3)')", () => {
  assert.equal(outcome(() => math.evaluate('typeOf(bignumber(NaN) & 3)')), "'number'")
})

test("math.evaluate('map([6, NaN, 7], f(x) = x & 3)')", () => {
  assert.equal(outcome(() => math.evaluate('map([6, NaN, 7], f(x) = x & 3)')), "DenseMatrix {\n  _data: [ 2, NaN, 3 ],\n  _size: [ 3 ],\n  _datatype: undefined\n}")
})

test("math.evaluate('map([bigint(6), bigint(7)], f(x) = x & bigint(3))')", () => {
  assert.equal(outcome(() => math.evaluate('map([bigint(6), bigint(7)], f(x) = x & bigint(3))')), 'throws TypeError: Function map cannot apply callback arguments to function f: Cannot convert a BigInt value to a number')
})

test('math.evaluate(\'map(["abc", "6"], f(x) = x & 3)\')', () => {
  assert.equal(outcome(() => math.evaluate('map(["abc", "6"], f(x) = x & 3)')), 'DenseMatrix { _data: [ NaN, 2 ], _size: [ 2 ], _datatype: undefined }')
})

test("math.evaluate('f(x, y) = x & y; f(bigint(6), bigint(3))')", () => {
  assert.equal(outcome(() => math.evaluate('f(x, y) = x & y; f(bigint(6), bigint(3))')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('math.evaluate(\'f(x, y) = x & y; f("abc", 3)\')', () => {
  assert.equal(outcome(() => math.evaluate('f(x, y) = x & y; f("abc", 3)')), 'ResultSet { entries: [ NaN ] }')
})

test("math.evaluate('filter([1, 2, 3], (x & 1) == 1)')", () => {
  assert.equal(outcome(() => math.evaluate('filter([1, 2, 3], (x & 1) == 1)')), 'DenseMatrix { _data: [ 1, 3 ], _size: [ 2 ], _datatype: undefined }')
})

test("math.evaluate('x & 3', { x: 6n })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: 6n })), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('x & 3', { x: 0n })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: 0n })), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('x & 3', { x: -6n })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: -6n })), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('x & 3', { x: NaN })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: NaN })), 'NaN')
})

test("math.evaluate('x & 3', { x: undefined })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: undefined })), 'NaN')
})

test("math.evaluate('x & 3', { x: null })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: null })), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)')
})

test("math.evaluate('x & 3', { x: 'abc' })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: 'abc' })), 'NaN')
})

test("math.evaluate('x & 3', { x: [] })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: [] })), '[]')
})

test("math.evaluate('x & 3', { x: [NaN] })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: [NaN] })), 'throws Error: Integers expected in function bitAnd')
})

test("math.evaluate('x & 3', { x: { valueOf: () => 6 } })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: { valueOf: () => 6 } })), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)')
})

test("math.evaluate('x & 3', { x: { valueOf: () => 0 } })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: { valueOf: () => 0 } })), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)')
})

test("math.evaluate('x & 3', { x: Object.create(null) })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: Object.create(null) })), "throws TypeError: Cannot read properties of undefined (reading 'prototype')")
})

test("math.evaluate('x & 3', { x: Symbol('s') })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: Symbol('s') })), 'throws TypeError: Cannot convert a Symbol value to a number')
})

test("math.evaluate('x & 3', { x: new Date(0) })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: new Date(0) })), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)')
})

test("math.evaluate('x & 3', { x: new Date(NaN) })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: new Date(NaN) })), 'NaN')
})

test("math.evaluate('x & 3', { x: new Map() })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: new Map() })), 'NaN')
})

test("math.evaluate('x & 3', { x: () => 6 })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: () => 6 })), 'NaN')
})

test("math.evaluate('x & 3', { x: /6/ })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: /6/ })), 'NaN')
})

test("math.evaluate('x & 3', { x: Object(NaN) })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: Object(NaN) })), 'NaN')
})

test("math.evaluate('x & 3', { x: Object(6) })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: Object(6) })), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)')
})

test("math.evaluate('x & 3', { x: new Error('e') })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: new Error('e') })), 'NaN')
})

test("math.evaluate('x & 3', { x: new Uint8Array([6]) })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: new Uint8Array([6]) })), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)')
})

test("math.evaluate('x & 3', { x: new Uint8Array([6, 7]) })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: new Uint8Array([6, 7]) })), 'NaN')
})

test("math.evaluate('x & 3', { x: math.bignumber(NaN) })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: math.bignumber(NaN) })), 'NaN')
})

test("math.evaluate('x & 3', { x: math.fraction(1, 2) })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: math.fraction(1, 2) })), 'throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.')
})

test("math.evaluate('x & 3', { x: math.unit('2 cm') })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: math.unit('2 cm') })), 'NaN')
})

test("math.evaluate('x & 3', { x: math.complex(2, 3) })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: math.complex(2, 3) })), 'NaN')
})

test("math.evaluate('x & 3', { x: math.chain(6) })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: math.chain(6) })), 'throws TypeError: Unexpected type of argument in function bitAnd (expected: Array or DenseMatrix or SparseMatrix or Matrix, actual: number, index: 1)')
})

test("math.evaluate('x & 3', { x: new math.Range(0, 3) })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: new math.Range(0, 3) })), 'NaN')
})

test("math.evaluate('x & 3', { x: math.evaluate('1; 2') })", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', { x: math.evaluate('1; 2') })), 'NaN')
})

test("math.evaluate('x & y', { x: 6n, y: 3n })", () => {
  assert.equal(outcome(() => math.evaluate('x & y', { x: 6n, y: 3n })), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('x & y', { x: 6n, y: 3 })", () => {
  assert.equal(outcome(() => math.evaluate('x & y', { x: 6n, y: 3 })), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('x & 3', new Map([['x', 6n]]))", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', new Map([['x', 6n]]))), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.evaluate('x & 3', new Map([['x', 'abc']]))", () => {
  assert.equal(outcome(() => math.evaluate('x & 3', new Map([['x', 'abc']]))), 'NaN')
})

test("(() => { const scope = { x: NaN }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })()", () => {
  assert.equal(outcome(() => (() => { const scope = { x: NaN }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })()), 'false')
})

test("(() => { const scope = { x: 'abc' }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })()", () => {
  assert.equal(outcome(() => (() => { const scope = { x: 'abc' }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })()), 'false')
})

test("(() => { const scope = { x: undefined }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })()", () => {
  assert.equal(outcome(() => (() => { const scope = { x: undefined }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })()), 'false')
})

test("(() => { const scope = { x: 6n }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })()", () => {
  assert.equal(outcome(() => (() => { const scope = { x: 6n }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })()), 'false')
})

test("(() => { const scope = { x: math.bignumber(NaN) }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })()", () => {
  assert.equal(outcome(() => (() => { const scope = { x: math.bignumber(NaN) }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })()), 'false')
})

test("(() => { const scope = { x: math.unit('2 cm') }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })()", () => {
  assert.equal(outcome(() => (() => { const scope = { x: math.unit('2 cm') }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })()), 'false')
})

test("(() => { const scope = { x: 6 }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })()", () => {
  assert.equal(outcome(() => (() => { const scope = { x: 6 }; try { math.evaluate('x & (y = 3)', scope) } catch {} return 'y' in scope })()), 'true')
})

test('math.evaluate([\'NaN & 3\', \'"abc" & 3\', \'6 & 3\'])', () => {
  assert.equal(outcome(() => math.evaluate(['NaN & 3', '"abc" & 3', '6 & 3'])), '[ NaN, NaN, 2 ]')
})

test("math.compile('x & 3').evaluate({ x: 6n })", () => {
  assert.equal(outcome(() => math.compile('x & 3').evaluate({ x: 6n })), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.compile('x & 3').evaluate({ x: 'abc' })", () => {
  assert.equal(outcome(() => math.compile('x & 3').evaluate({ x: 'abc' })), 'NaN')
})

test("math.parse('x & y').evaluate({ x: 6n, y: 3n })", () => {
  assert.equal(outcome(() => math.parse('x & y').evaluate({ x: 6n, y: 3n })), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.parser().evaluate('NaN & 3')", () => {
  assert.equal(outcome(() => math.parser().evaluate('NaN & 3')), 'NaN')
})

test("math.parser().evaluate('bigint(6) & bigint(3)')", () => {
  assert.equal(outcome(() => math.parser().evaluate('bigint(6) & bigint(3)')), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("math.chain('bigint(6) & bigint(3)').evaluate().done()", () => {
  assert.equal(outcome(() => math.chain('bigint(6) & bigint(3)').evaluate().done()), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("withConfig({ number: 'bigint' }, () => math.evaluate('6 & 3'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'bigint' }, () => math.evaluate('6 & 3'))), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("withConfig({ number: 'bigint' }, () => math.evaluate('0 & 3'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'bigint' }, () => math.evaluate('0 & 3'))), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("withConfig({ number: 'bigint' }, () => math.evaluate('-1 & 3'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'bigint' }, () => math.evaluate('-1 & 3'))), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("withConfig({ number: 'bigint' }, () => math.evaluate('NaN & 3'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'bigint' }, () => math.evaluate('NaN & 3'))), 'NaN')
})

test("withConfig({ number: 'bigint' }, () => math.evaluate('6 & 1.5'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'bigint' }, () => math.evaluate('6 & 1.5'))), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("withConfig({ number: 'bigint' }, () => math.evaluate('1.5 & 3'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'bigint' }, () => math.evaluate('1.5 & 3'))), 'throws Error: Integers expected in function bitAnd')
})

test("withConfig({ number: 'bigint' }, () => math.evaluate('6 & missing'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'bigint' }, () => math.evaluate('6 & missing'))), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("withConfig({ number: 'bigint' }, () => math.evaluate('bitAnd(6, 3)'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'bigint' }, () => math.evaluate('bitAnd(6, 3)'))), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test("withConfig({ number: 'bigint' }, () => math.evaluate('[6, 7] & 3'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'bigint' }, () => math.evaluate('[6, 7] & 3'))), 'DenseMatrix { _data: [ 2n, 3n ], _size: [ 2 ], _datatype: undefined }')
})

test("withConfig({ number: 'BigNumber' }, () => math.evaluate('6 & 3'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'BigNumber' }, () => math.evaluate('6 & 3'))), '2')
})

test("withConfig({ number: 'BigNumber' }, () => math.evaluate('0 & 3'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'BigNumber' }, () => math.evaluate('0 & 3'))), '0')
})

test("withConfig({ number: 'BigNumber' }, () => math.evaluate('NaN & 3'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'BigNumber' }, () => math.evaluate('NaN & 3'))), 'NaN')
})

test("withConfig({ number: 'BigNumber' }, () => math.evaluate('NaN & missing'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'BigNumber' }, () => math.evaluate('NaN & missing'))), 'NaN')
})

test("withConfig({ number: 'BigNumber' }, () => math.evaluate('0 / 0 & 3'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'BigNumber' }, () => math.evaluate('0 / 0 & 3'))), 'NaN')
})

test("withConfig({ number: 'BigNumber' }, () => math.evaluate('1.5 & 3'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'BigNumber' }, () => math.evaluate('1.5 & 3'))), 'throws Error: Integers expected in function bitAnd')
})

test("withConfig({ number: 'Fraction' }, () => math.evaluate('6 & 3'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'Fraction' }, () => math.evaluate('6 & 3'))), 'throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.')
})

test("withConfig({ number: 'Fraction' }, () => math.evaluate('0 & 3'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'Fraction' }, () => math.evaluate('0 & 3'))), 'throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.')
})

test("withConfig({ number: 'Fraction' }, () => math.evaluate('NaN & 3'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'Fraction' }, () => math.evaluate('NaN & 3'))), 'NaN')
})

test("withConfig({ number: 'Fraction' }, () => math.evaluate('1/2 & 3'))", () => {
  assert.equal(outcome(() => withConfig({ number: 'Fraction' }, () => math.evaluate('1/2 & 3'))), 'throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.')
})

test("math.typeOf(math.evaluate('bignumber(NaN) & bignumber(3)'))", () => {
  assert.equal(outcome(() => math.typeOf(math.evaluate('bignumber(NaN) & bignumber(3)'))), "'number'")
})

test("math.typeOf(math.evaluate('x & 3', { x: math.bignumber(NaN) }))", () => {
  assert.equal(outcome(() => math.typeOf(math.evaluate('x & 3', { x: math.bignumber(NaN) }))), "'number'")
})

test("math.typeOf(math.evaluate('bignumber(6) & 3'))", () => {
  assert.equal(outcome(() => math.typeOf(math.evaluate('bignumber(6) & 3'))), "'BigNumber'")
})

test("math.typeOf(math.evaluate('NaN & 3'))", () => {
  assert.equal(outcome(() => math.typeOf(math.evaluate('NaN & 3'))), "'number'")
})

test("withConfig({ number: 'BigNumber' }, () => math.typeOf(math.evaluate('NaN & 3')))", () => {
  assert.equal(outcome(() => withConfig({ number: 'BigNumber' }, () => math.typeOf(math.evaluate('NaN & 3')))), "'number'")
})

test("withConfig({ number: 'BigNumber' }, () => math.typeOf(math.evaluate('0 / 0 & 3')))", () => {
  assert.equal(outcome(() => withConfig({ number: 'BigNumber' }, () => math.typeOf(math.evaluate('0 / 0 & 3')))), "'number'")
})
