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

// invmod made by its factory, with some of its dependencies replaced
function invmodWith (replaced) {
  return createInvmod({ ...dependencies(), ...replaced })
}

function dependencies () {
  const { typed, config, BigNumber, xgcd, equalScalar, mod, isInteger, isZero } = math
  return { typed, config, BigNumber, xgcd, equalScalar, mod, isInteger, isZero }
}

// the dependencies that a call of invmod uses, in order, and then its result
function steps (a, b) {
  const seen = []
  const traced = {}
  for (const name of [`isInteger`, `isZero`, `mod`, `xgcd`, `equalScalar`]) {
    traced[name] = (...args) => {
      seen.push(`${name}(${args.map(arg => inspect(arg)).join(`, `)})`)
      return math[name](...args)
    }
  }
  const result = invmodWith(traced)(a, b)
  return [...seen, inspect(result)].join(` > `)
}

// what is called before each answer: NaN is returned at once
const order = [
  [() => steps(3, 0), `'isInteger(3) > isInteger(0) > isZero(0) > NaN'`],
  [() => steps(3n, 0n), `'isZero(0n) > NaN'`],
  [() => steps(3, 0n), `'isInteger(3) > isInteger(0n) > isZero(0n) > NaN'`],
  [() => steps(8, 12), `'isInteger(8) > isInteger(12) > isZero(12) > mod(8, 12) > xgcd(8, 12) > equalScalar(4, 1) > NaN'`],
  [() => steps(8n, 12n), `'isZero(12n) > mod(8n, 12n) > xgcd(8n, 12n) > equalScalar(4n, 1) > NaN'`],
  [() => steps(5, 12), `'isInteger(5) > isInteger(12) > isZero(12) > mod(5, 12) > xgcd(5, 12) > equalScalar(1, 1) > mod(5, 12) > 5'`],
  [() => steps(5n, 12n), `'isZero(12n) > mod(5n, 12n) > xgcd(5n, 12n) > equalScalar(1n, 1) > mod(5n, 12n) > 5n'`]
]

// answers of isZero that the package's own isZero does not give for a scalar
const zeroAnswers = [
  [() => invmodWith({ isZero: () => 1 })(5, 12), `NaN`],
  [() => invmodWith({ isZero: () => undefined })(5, 12), `5`],
  [() => invmodWith({ isZero: () => false })(5, 0), `NaN`],
  [() => invmodWith({ isZero: () => false })(1, 0), `1`],
  [() => invmodWith({ isZero: () => { throw new RangeError(`isZero`) } })(5, 12), `throws RangeError: isZero`]
]

// divisors that the package's own xgcd does not give, and answers of equalScalar
const divisors = [
  [() => invmodWith({ xgcd: () => [-1, 5, 0] })(5, 12), `NaN`],
  [() => invmodWith({ xgcd: () => [NaN, 5, 0] })(5, 12), `NaN`],
  [() => invmodWith({ xgcd: () => [1 + 1e-13, 5, 0] })(5, 12), `5`],
  [() => invmodWith({ xgcd: () => [1 + 1e-11, 5, 0] })(5, 12), `NaN`],
  [() => invmodWith({ xgcd: () => [] })(5, 12), `throws TypeError: Unexpected type of argument in function equalScalar (expected: number or Complex or BigNumber or bigint or Fraction or Unit or boolean or string, actual: identifier | undefined, index: 0)`],
  [() => invmodWith({ equalScalar: () => 0 })(5, 12), `NaN`],
  [() => invmodWith({ equalScalar: () => 1 })(8, 12), `11`]
]

for (const [call, expected] of [...order, ...zeroAnswers, ...divisors]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
