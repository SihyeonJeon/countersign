/* eslint-disable quotes -- recorded texts are template literals on purpose */
// What the invmod factory does today with helpers other than the built-in ones,
// which the public entry cannot show.
import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'
import { createInvmod } from '../../src/function/arithmetic/invmod.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// invmod with some of its helpers replaced
function build (helpers) {
  const { typed, BigNumber, xgcd, equalScalar, mod, isInteger, isZero } = math
  return createInvmod({ typed, config: math.config(), BigNumber, xgcd, equalScalar, mod, isInteger, isZero, ...helpers })
}

// the names of the helpers that one call uses, in order, and its result
function trace (a, b) {
  const used = []
  const spy = name => [name, (...args) => {
    used.push(name)
    return math[name](...args)
  }]
  const invmod = build(Object.fromEntries([`isInteger`, `isZero`, `mod`, `xgcd`, `equalScalar`].map(spy)))
  const result = invmod(a, b)
  return [used.join(` `), result]
}

// where each kind of call stops
const order = [
  [() => trace(3, 0), `[ 'isInteger isInteger isZero', NaN ]`],
  [() => trace(6, 9), `[ 'isInteger isInteger isZero mod xgcd equalScalar', NaN ]`],
  [() => trace(3, 7), `[ 'isInteger isInteger isZero mod xgcd equalScalar mod', 5 ]`],
  [() => trace(3n, 0n), `[ 'isZero', NaN ]`],
  [() => trace(6n, 9n), `[ 'isZero mod xgcd equalScalar', NaN ]`]
]

// divisors that the built-in xgcd does not return
const divisors = [
  [() => build({ xgcd: () => [-1, 5, 0] })(3, 7), `NaN`],
  [() => build({ xgcd: () => [NaN, 5, 0] })(3, 7), `NaN`],
  [() => build({ xgcd: () => [1 + 1e-13, 5, 0] })(3, 7), `5`],
  [() => build({ xgcd: () => [] })(3, 7), `throws TypeError: Unexpected type of argument in function equalScalar (expected: number or Complex or BigNumber or bigint or Fraction or Unit or boolean or string, actual: identifier | undefined, index: 0)`]
]

// a zero check that answers with something other than a boolean
const zeroChecks = [
  [() => build({ isZero: () => 1 })(3, 7), `NaN`],
  [() => build({ isZero: () => undefined })(3, 7), `5`]
]

for (const [call, expected] of [...order, ...divisors, ...zeroChecks]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
