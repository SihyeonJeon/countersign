// Records what the 'Array, number | BigNumber' signature in
// src/function/statistics/cumsum.js does with other dependencies than those of
// the default instance: without type checks, and with the number-only functions.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { create } from '../../src/core/create.js'
import * as numberFactories from '../../src/factoriesNumber.js'
import { createCumSum } from '../../src/function/statistics/cumsum.js'

function outcome (call) {
  try {
    return inspect(call(), { depth: null, breakLength: Infinity, compact: true })
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// the function registered for the signature, with a typed() that checks and converts nothing;
// add and unaryPlus write down how they are called
const cumsumDim = (...args) => createCumSum({
  typed: (name, signatures) => signatures,
  add: (a, b) => `(${a} + ${b})`,
  unaryPlus: a => `+${a}`
})['Array, number | BigNumber'](...args)

// cumsum of an instance with only the number implementations
const numberCumsum = (...args) => create(numberFactories).cumsum(...args)

// which additions are made, and in which order
const additions = [
  [() => cumsumDim([[1, 2], [3, 4], [5, 6]], 0), `[ '+1,2', '(+1,2 + 3,4)', '((+1,2 + 3,4) + 5,6)' ]`],
  [() => cumsumDim([[1, 2, 3], [4, 5, 6]], 1), `[ [ '+1', '(+1 + 2)', '((+1 + 2) + 3)' ], [ '+4', '(+4 + 5)', '((+4 + 5) + 6)' ] ]`]
]

// argument lists and dimensions that typed-function would refuse or convert
const uncheckedDimensions = [
  [() => cumsumDim([[1, 2], [3, 4]], 1, 0), `[ [ '+1', '(+1 + 2)' ], [ '+3', '(+3 + 4)' ] ]`],
  [() => cumsumDim([[1, 2], [3, 4]], null), `[ '+1,2', '(+1,2 + 3,4)' ]`],
  [() => cumsumDim([[1, 2], [3, 4]], `1`), `[ [ '+1', '(+1 + 2)' ], [ '+3', '(+3 + 4)' ] ]`],
  [() => cumsumDim([[1, 2], [3, 4]], `x`), `[ [ [], [] ], [ [], [] ] ]`],
  [() => cumsumDim([[1, 2], [3, 4]], 1n), `throws TypeError: Cannot mix BigInt and other types, use explicit conversions`]
]

// a first argument that is not an array
const uncheckedArrays = [
  [() => cumsumDim(5, 0), `throws IndexError: Index out of range (0 > -1)`],
  [() => cumsumDim(), `throws TypeError: Cannot read properties of undefined (reading 'length')`]
]

// number-only functions: rows cannot be added, and bigint elements become numbers
const numberOnly = [
  [() => numberCumsum([1, 2, 3], 0), `[ 1, 3, 6 ]`],
  [() => numberCumsum([[1, 2], [3, 4]], 0), `throws TypeError: Function 'unaryPlusNumber' doesn't apply to matrices. To call it elementwise on a matrix 'M', try 'map(M, unaryPlusNumber)'.`],
  [() => numberCumsum([[1, 2], [3, 4]], 1), `[ [ 1, 3 ], [ 3, 7 ] ]`],
  [() => numberCumsum([1, [2, 3]], 0), `throws TypeError: Cannot calculate cumsum, unexpected type of argument (type: Array)`],
  [() => numberCumsum([[1n, 2n]], 1), `[ [ 1, 3 ] ]`]
]

for (const [call, expected] of [...additions, ...uncheckedDimensions, ...uncheckedArrays, ...numberOnly]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
