// Records what range() does with a string when it is created without its optional
// dependencies; the public entry always provides bignumber and matrix.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'
import { createRange } from '../../src/function/matrix/range.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

function withoutBignumber (str) {
  return createRange({ ...math, bignumber: undefined, config: { number: 'BigNumber', matrix: 'Array' } })(str)
}

function withoutMatrix (str) {
  return createRange({ ...math, matrix: undefined, config: { number: 'number', matrix: 'Matrix' } })(str)
}

// configured for BigNumber without bignumber: the string is checked first
const noBignumber = [
  [() => withoutBignumber(`1:3`), `throws Error: No "bignumber" implementation available`],
  [() => withoutBignumber(`1:0:3`), `throws Error: No "bignumber" implementation available`],
  [() => withoutBignumber(`1`), `throws SyntaxError: String "1" is no valid range`],
  [() => withoutBignumber(`1:a`), `throws SyntaxError: String "1:a" is no valid range`]
]

// configured for Matrix without matrix: the string and the step are checked first
const noMatrix = [
  [() => withoutMatrix(`1:3`), `throws Error: No "matrix" implementation available`],
  [() => withoutMatrix(`1:0:3`), `throws Error: Step must be non-zero`],
  [() => withoutMatrix(`1`), `throws SyntaxError: String "1" is no valid range`],
  [() => withoutMatrix(`1:a`), `throws SyntaxError: String "1:a" is no valid range`]
]

for (const [call, expected] of [...noBignumber, ...noMatrix]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
