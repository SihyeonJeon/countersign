// Records which values make createSolveODE convert its coefficients to BigNumber.
// Over a time span without length the solver takes no step, so the public result
// does not show the choice; a bignumber dependency that keeps its arguments does.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'
import { createSolveODE } from '../../src/function/numeric/solveODE.js'

const { bignumber, unit } = math

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// the lengths of the coefficient lists that were converted: none without a BigNumber
function converted (tspan, y0, options = {}) {
  const lengths = []
  const { typed, add, subtract, multiply, divide, max, map, abs, isPositive, isNegative, larger, smaller, matrix, unaryMinus } = math
  const solveODE = createSolveODE({
    typed, add, subtract, multiply, divide, max, map, abs, isPositive, isNegative, larger, smaller, matrix, unaryMinus,
    bignumber: (list) => {
      lengths.push(list.length)
      return bignumber(list)
    }
  })
  solveODE((t, y) => y, tspan, y0, options)
  return lengths
}

// classes that look like a BigNumber in one of the ways that are accepted, or almost
class Marked {}
Marked.prototype.isBigNumber = true
class Checked { static isDecimal () { return true } }
class Truthy { static isDecimal () { return 1 } }
class Failing { static isDecimal () { throw new RangeError('cannot tell') } }

// where the BigNumber is
const places = [
  [() => converted([1, 1], [2]), `[]`],
  [() => converted([bignumber(1), 1], [2]), `[ 7, 7, 7, 7 ]`],
  [() => converted([1, bignumber(1)], [2]), `[ 7, 7, 7, 7 ]`],
  [() => converted([1, 1], [2, bignumber(3)]), `[ 7, 7, 7, 7 ]`],
  [() => converted([1, 1], [2], { maxStep: bignumber(4) }), `[ 7, 7, 7, 7 ]`],
  [() => converted([1, 1], [2], { minStep: bignumber(5) }), `[ 7, 7, 7, 7 ]`],
  [() => converted([1, 1], [2], { firstStep: bignumber(6) }), `[]`],
  [() => converted([1, 1], [bignumber(2)], { method: `RK23` }), `[ 4, 4, 4, 4 ]`]
]

// states that are not a BigNumber but may hold one
const holders = [
  [() => converted([1, 1], [[bignumber(1)]]), `[]`],
  [() => converted([1, 1], [unit(bignumber(1), `m`)]), `[]`],
  [() => converted([1, 1], [null, undefined, `1`, 1n, true, Symbol(`1`)]), `[]`],
  [() => converted([1, 1], new Array(2)), `[]`]
]

// states that look like a BigNumber
const lookalikes = [
  [() => converted([1, 1], [new Marked()]), `[ 7, 7, 7, 7 ]`],
  [() => converted([1, 1], [new Checked()]), `[ 7, 7, 7, 7 ]`],
  [() => converted([1, 1], [new Truthy()]), `[]`],
  [() => converted([1, 1], [{ isBigNumber: true }]), `[]`],
  [() => converted([1, 1], [Object.create(null)]), `[]`],
  [() => converted([1, 1], [new Failing()]), `throws RangeError: cannot tell`],
  [() => converted([1, 1], [bignumber(1), new Failing()]), `[ 7, 7, 7, 7 ]`]
]

for (const [call, expected] of [...places, ...holders, ...lookalikes]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
