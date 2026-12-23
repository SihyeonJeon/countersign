// Records how solveODE picks between number and BigNumber coefficients, as seen
// through the public entry: the choice shows in the type and digits of the result.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const { solveODE, bignumber, unit, matrix } = math
const big = math.create({ number: 'BigNumber', precision: 20 })
const arrays = math.create({ matrix: 'Array' })

function outcome (call) {
  try {
    return inspect(call(), { depth: null, breakLength: Infinity })
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// y' = y, without and with a time unit
const grow = (t, y) => y
const growPerSecond = (t, y) => math.divide(y, unit(1, 's'))

// inspect prints a number and a BigNumber alike, so name the type of each value
function typed (value) {
  if (math.isMatrix(value)) return { [value.type]: typed(value.toArray()) }
  return Array.isArray(value) ? value.map(typed) : `${math.typeOf(value)} ${math.format(value)}`
}

// the number of points and the last one
function end ({ t, y }) {
  const last = (list) => typed(list.toArray ? list.toArray().at(-1) : list.at(-1))
  return { points: t.toArray ? t.size()[0] : t.length, t: last(t), y: last(y) }
}

// no BigNumber anywhere
const plainNumbers = [
  [() => solveODE(grow, [0, 1], [1]), `{ t: [ 0, 0.6029029729200805, 1 ], y: [ [ 1 ], [ 1.8274231789164799 ], [ 2.7182938335113778 ] ] }`],
  [() => typed(solveODE(grow, [0, 1], [1]).y), `[ [ 'number 1' ], [ 'number 1.8274231789164799' ], [ 'number 2.7182938335113778' ] ]`],
  [() => end(solveODE(grow, [0, 1], 1)), `{ points: 3, t: 'number 1', y: 'number 2.7182938335113778' }`],
  [() => end(solveODE(grow, [0, 1], [1, -2, 0])), `{ points: 4, t: 'number 1', y: [ 'number 2.7182898373685798', 'number -5.4365796747371595', 'number 0' ] }`],
  [() => end(solveODE(grow, [1, 0], [1])), `{ points: 4, t: 'number 0', y: [ 'number 0.36788579700682766' ] }`],
  [() => end(solveODE(grow, [0, 1], [1], { method: 'RK23', tol: 0.01 })), `{ points: 4, t: 'number 1', y: [ 'number 2.7105398885904592' ] }`],
  [() => end(solveODE(grow, [0, 1], [1], { maxStep: 0.25, minStep: 0.125, firstStep: 0.5 })), `{ points: 4, t: 'number 1', y: [ 'number 2.718286493831622' ] }`]
]

// a BigNumber in one of the places that are looked at
const oneBigNumber = [
  [() => typed(solveODE(grow, [bignumber(0), 1], [1]).t), `[ 'BigNumber 0', 'BigNumber 0.6029029729200467', 'BigNumber 1' ]`],
  [() => end(solveODE(grow, [bignumber(0), 1], [1])), `{ points: 3, t: 'BigNumber 1', y: [ 'BigNumber 2.718293833511378556584529821511833012240037114087611799476041595' ] }`],
  [() => end(solveODE(grow, [0, bignumber(1)], [1])), `{ points: 3, t: 'BigNumber 1', y: [ 'BigNumber 2.718293833511378556584529821511833012240037114087611799476041595' ] }`],
  [() => end(solveODE(grow, [0, 1], bignumber(1))), `{ points: 3, t: 'BigNumber 1', y: 'BigNumber 2.718293833511378556584529821511833012240037114087611799476041595' }`],
  [() => end(solveODE(grow, [0, 1], [bignumber(1), 2])), `{ points: 4, t: 'BigNumber 1', y: [ 'BigNumber 2.718289837368579830724039386871673777385579357152678598733699225', 'BigNumber 5.436579674737159661448078773743347554771158714305357197467398446' ] }`],
  [() => end(solveODE(grow, [0, 1], [1, 2, bignumber(3)])), `{ points: 4, t: 'BigNumber 1', y: [ 'BigNumber 2.718284471669443730287188120591958397817226372083563368620926432', 'BigNumber 5.436568943338887460574376241183916795634452744167126737241852862', 'BigNumber 8.154853415008331190861564361775875193451679116250690105862779293' ] }`],
  [() => end(solveODE(grow, [0, 1], [1], { maxStep: bignumber(0.5) })), `{ points: 3, t: 'BigNumber 1', y: [ 'BigNumber 2.718290690782334586515069798059761241257104103071721387431164617' ] }`],
  [() => end(solveODE(grow, [0, 1], [1], { maxStep: bignumber(100) })), `{ points: 3, t: 'BigNumber 1', y: [ 'BigNumber 2.718293833511378556584529821511833012240037114087611799476041595' ] }`],
  [() => end(solveODE(grow, [0, 1], [1], { minStep: bignumber(0.5) })), `{ points: 3, t: 'BigNumber 1', y: [ 'BigNumber 2.718293833511378556584529821511833012240037114087611799476041595' ] }`],
  [() => end(solveODE(grow, [0, 1], [1], { minStep: bignumber(0) })), `{ points: 3, t: 'BigNumber 1', y: [ 'BigNumber 2.718293833511378556584529821511833012240037114087611799476041595' ] }`]
]

// only firstStep is a BigNumber, which is not looked at
const firstStep = [
  [() => end(solveODE(grow, [0, 1], [1], { firstStep: bignumber(0.5) })), `throws TypeError: Cannot implicitly convert a number with >15 significant digits to BigNumber (value: 0.9777777777777777). Use function bignumber(x) to convert to BigNumber.`],
  [() => end(solveODE(grow, [0, 1], [bignumber(1)], { firstStep: bignumber(0.5) })), `{ points: 3, t: 'BigNumber 1', y: [ 'BigNumber 2.718290690782334586515069798059761241257104103071721387431164617' ] }`]
]

// BigNumbers throughout, other directions and methods, and BigNumbers of another instance
const allBigNumbers = [
  [() => typed(solveODE(grow, bignumber([0, 1]), bignumber([1])).y), `[ [ 'BigNumber 1' ], [ 'BigNumber 1.827423178916418750236708349573097740299660348238022966543689629' ], [ 'BigNumber 2.718293833511378556584529821511833012240037114087611799476041595' ] ]`],
  [() => end(solveODE(grow, bignumber([1, 0]), bignumber([1]))), `{ points: 4, t: 'BigNumber 0', y: [ 'BigNumber 0.3678857970068276505997532607670496259959851125498758048299394169' ] }`],
  [() => end(solveODE(grow, bignumber([0, 1]), bignumber([1]), { method: 'RK23', tol: 0.01 })), `{ points: 4, t: 'BigNumber 1', y: [ 'BigNumber 2.71053988859045949175931115991242336753368778346075600973228001' ] }`],
  [() => end(solveODE(grow, [0, 1], [big.bignumber(1)])), `{ points: 3, t: 'BigNumber 1', y: [ 'BigNumber 2.7182938335113785565' ] }`],
  [() => end(big.solveODE(grow, [0, 1], [big.bignumber(1)])), `{ points: 3, t: 'BigNumber 1', y: [ 'BigNumber 2.7182938335113785567' ] }`],
  [() => end(big.solveODE(grow, [0, 1], [1])), `{ points: 3, t: 'number 1', y: [ 'number 2.7182938335113778' ] }`]
]

// numbers that do not convert to BigNumber, next to a BigNumber
const manyDigits = [
  [() => end(solveODE(grow, [0, 1], [1 / 3])), `{ points: 3, t: 'number 1', y: [ 'number 0.9061026915504152' ] }`],
  [() => end(solveODE(grow, [0, 1], [1 / 3, bignumber(1)])), `throws TypeError: Cannot implicitly convert a number with >15 significant digits to BigNumber (value: 0.3333333333333333). Use function bignumber(x) to convert to BigNumber.`],
  [() => end(solveODE(grow, [1 / 3, bignumber(1)], [1])), `throws TypeError: Cannot implicitly convert a number with >15 significant digits to BigNumber (value: 0.3333333333333333). Use function bignumber(x) to convert to BigNumber.`]
]

// NaN and Infinity as number and as BigNumber
const notFinite = [
  [() => end(solveODE(grow, [0, 1], [NaN], { maxIter: 5 })), `throws Error: Maximum number of iterations reached, try changing options`],
  [() => end(solveODE(grow, [0, 1], [bignumber(NaN)], { maxIter: 5 })), `throws Error: Maximum number of iterations reached, try changing options`],
  [() => end(solveODE(grow, [0, 1], [Infinity], { maxIter: 5 })), `throws Error: Maximum number of iterations reached, try changing options`],
  [() => end(solveODE(grow, [0, 1], [bignumber(Infinity)], { maxIter: 5 })), `throws Error: Maximum number of iterations reached, try changing options`],
  [() => end(solveODE(grow, [bignumber(NaN), 1], [1])), `{ points: 1, t: 'BigNumber NaN', y: [ 'number 1' ] }`]
]

// a time span without length, or no state at all
const emptyRanges = [
  [() => typed(solveODE(grow, [2, 2], [1]).y), `[ [ 'number 1' ] ]`],
  [() => typed(solveODE(grow, [2, 2], [bignumber(1)]).y), `[ [ 'BigNumber 1' ] ]`],
  [() => solveODE(grow, [0, 1], []), `throws Error: Cannot calculate max of an empty array`],
  [() => solveODE(grow, [0, bignumber(1)], []), `throws Error: Cannot calculate max of an empty array`],
  [() => solveODE(grow, [2, 2], []), `{ t: [ 2 ], y: [ [] ] }`]
]

// matrices
const matrices = [
  [() => typed(solveODE(grow, matrix([0, 1]), matrix([1])).y), `{ DenseMatrix: [ [ 'number 1' ], [ 'number 1.8274231789164799' ], [ 'number 2.7182938335113778' ] ] }`],
  [() => end(solveODE(grow, matrix([0, 1]), matrix([1, bignumber(2)]))), `{ points: 4, t: 'BigNumber 1', y: [ 'BigNumber 2.718289837368579830724039386871673777385579357152678598733699225', 'BigNumber 5.436579674737159661448078773743347554771158714305357197467398446' ] }`],
  [() => end(solveODE(grow, matrix([0, bignumber(1)]), 1)), `{ points: 3, t: 'BigNumber 1', y: 'BigNumber 2.718293833511378556584529821511833012240037114087611799476041595' }`],
  [() => end(solveODE(grow, matrix([0, 1]), bignumber(1), { maxStep: 0.5 })), `{ points: 3, t: 'number 1', y: 'BigNumber 2.718290690782334586515069798059761241257104103071721387431164617' }`],
  [() => end(solveODE(grow, matrix([0, 1]), matrix([[1, 2]]))), `throws Error: Can only multiply a 1 or 2 dimensional matrix (Matrix B has 3 dimensions)`],
  [() => solveODE(grow, matrix([0, 1]), math.sparse([[1], [2]])), `throws Error: Can only multiply a 1 or 2 dimensional matrix (Matrix B has 3 dimensions)`],
  [() => solveODE(grow, matrix([0, 1]), [bignumber(1)]), `{ t: DenseMatrix { _data: [ 0, 0.6029029729200467, 1 ], _size: [ 3 ], _datatype: undefined }, y: DenseMatrix { _data: [ [ 1 ], [ 1.827423178916418750236708349573097740299660348238022966543689629 ], [ 2.718293833511378556584529821511833012240037114087611799476041595 ] ], _size: [ 3, 1 ], _datatype: undefined } }`]
]

// units: a BigNumber inside a unit is not looked at
const units = [
  [() => end(solveODE(growPerSecond, [unit(0, `s`), unit(1, `s`)], [unit(1, `m`)])), `{ points: 3, t: 'Unit 1 s', y: [ 'Unit 2.7182938335113778 m' ] }`],
  [() => end(solveODE(growPerSecond, [unit(0, `s`), unit(1, `s`)], unit(1, `m`))), `{ points: 3, t: 'Unit 1 s', y: 'Unit 2.7182938335113778 m' }`],
  [() => end(solveODE(growPerSecond, [unit(0, `s`), unit(1, `s`)], [2])), `throws Error: Parameter x contains a unit with undefined value`],
  [() => end(solveODE(growPerSecond, [unit(0, `s`), unit(1, `s`)], [bignumber(2)])), `throws Error: Parameter x contains a unit with undefined value`],
  [() => end(solveODE(growPerSecond, [unit(0, `s`), unit(1, `s`)], [unit(1, `m`), bignumber(2)])), `throws Error: Parameter x contains a unit with undefined value`],
  [() => end(solveODE(growPerSecond, [unit(bignumber(0), `s`), unit(bignumber(1), `s`)], [unit(bignumber(1), `m`)])), `throws TypeError: Cannot implicitly convert a number with >15 significant digits to BigNumber (value: 0.9777777777777777). Use function bignumber(x) to convert to BigNumber.`],
  [() => end(solveODE(growPerSecond, [unit(0, `s`), unit(1, `s`)], [unit(1, `m`)], { maxStep: unit(bignumber(0.5), `s`) })), `throws TypeError: Cannot implicitly convert a number with >15 significant digits to BigNumber (value: 0.6029029729200805). Use function bignumber(x) to convert to BigNumber.`],
  [() => end(solveODE(grow, [0, 1], [unit(1, `m`)])), `{ points: 3, t: 'number 1', y: [ 'Unit 2.7182938335113778 m' ] }`],
  [() => end(solveODE(grow, [0, bignumber(1)], [unit(1, `m`)])), `{ points: 3, t: 'BigNumber 1', y: [ 'Unit 2.718293833511378556584529821511833012240037114087611799476041595 m' ] }`]
]

// other values in the state, alone and next to a BigNumber
const otherStates = [
  [() => end(solveODE(grow, [0, 1], [math.complex(1, 2)])), `{ points: 4, t: 'number 1', y: [ 'Complex 2.718285627061245 + 5.43657125412249i' ] }`],
  [() => end(solveODE(grow, [0, bignumber(1)], [math.complex(1, 2)])), `{ points: 4, t: 'BigNumber 1', y: [ 'Complex 2.7182856270612454 + 5.436571254122491i' ] }`],
  [() => end(solveODE(grow, [0, 1], [math.fraction(1, 2)])), `throws TypeError: Cannot implicitly convert a number to a Fraction when there will be a loss of precision (value: 0.0012326388888888873). Use function fraction(x) to convert to Fraction.`],
  [() => end(solveODE(grow, [0, bignumber(1)], [math.fraction(1, 2)])), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => end(solveODE(grow, [0, 1], [1n])), `{ points: 3, t: 'number 1', y: [ 'number 2.7182938335113778' ] }`],
  [() => end(solveODE(grow, [0, bignumber(1)], [1n])), `{ points: 3, t: 'BigNumber 1', y: [ 'BigNumber 2.718293833511378556584529821511833012240037114087611799476041595' ] }`],
  [() => end(solveODE(grow, [0, 1], [true])), `{ points: 3, t: 'number 1', y: [ 'number 2.7182938335113778' ] }`],
  [() => end(solveODE(grow, [0, bignumber(1)], [true])), `{ points: 3, t: 'BigNumber 1', y: [ 'BigNumber 2.718293833511378556584529821511833012240037114087611799476041595' ] }`],
  [() => end(solveODE(grow, [0, 1], [`3`])), `{ points: 4, t: 'number 1', y: [ 'number 8.154853415008331' ] }`],
  [() => end(solveODE(grow, [0, bignumber(1)], [`3`])), `{ points: 4, t: 'BigNumber 1', y: [ 'BigNumber 8.154853415008331190861564361775875193451679116250690105862779293' ] }`],
  [() => solveODE(grow, [0, 1], [`three`]), `throws Error: Cannot convert "three" to a number`],
  [() => solveODE(grow, [0, 1], [null]), `throws TypeError: Signature not found (signature: multiplyScalar(number, null))`],
  [() => solveODE(grow, [0, bignumber(1)], [null]), `throws TypeError: Signature not found (signature: multiplyScalar(BigNumber, null))`],
  [() => solveODE(grow, [0, 1], [undefined]), `throws TypeError: Signature not found (signature: multiplyScalar(number, undefined))`],
  [() => solveODE(grow, [0, 1], new Array(1)), `throws TypeError: Signature not found (signature: multiplyScalar(number, undefined))`],
  [() => solveODE(grow, [0, 1], [{ isBigNumber: true }]), `throws TypeError: Signature not found (signature: multiplyScalar(number, Object))`],
  [() => solveODE(grow, [0, bignumber(1)], [{}]), `throws TypeError: Signature not found (signature: multiplyScalar(BigNumber, Object))`]
]

// BigNumbers one level deeper are not looked at
const nested = [
  [() => end(solveODE(grow, [0, 1], [[1, 2]])), `throws Error: Can only multiply a 1 or 2 dimensional matrix (Matrix B has 3 dimensions)`],
  [() => end(solveODE(grow, [0, 1], [[bignumber(1), bignumber(2)]])), `throws Error: Can only multiply a 1 or 2 dimensional matrix (Matrix B has 3 dimensions)`],
  [() => end(solveODE(grow, [0, bignumber(1)], [[1, 2]])), `throws Error: Can only multiply a 1 or 2 dimensional matrix (Matrix B has 3 dimensions)`],
  [() => solveODE(grow, [0, 1], [matrix([bignumber(1)])]), `throws Error: Can only multiply a 1 or 2 dimensional matrix (Matrix B has 3 dimensions)`]
]

// a scalar state that is first converted, or refused
const scalars = [
  [() => end(solveODE(grow, [0, 1], 5n)), `{ points: 5, t: 'number 1', y: 'number 13.591417582549497' }`],
  [() => end(solveODE(grow, [0, 1], `5`)), `{ points: 5, t: 'number 1', y: 'number 13.591417582549497' }`],
  [() => end(solveODE(grow, [0, bignumber(1)], false)), `{ points: 2, t: 'BigNumber 1', y: 'BigNumber 0' }`],
  [() => solveODE(grow, [0, 1], math.complex(1, 2)), `throws TypeError: Unexpected type of argument in function solveODE (expected: number or BigNumber or Unit or Array or bigint or Fraction or string or boolean or Matrix, actual: Complex, index: 2)`],
  [() => solveODE(grow, [0, 1], math.fraction(1, 2)), `throws TypeError: Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.`],
  [() => solveODE(grow, [0, 1], null), `throws TypeError: Unexpected type of argument in function solveODE (expected: number or BigNumber or Unit or Array or bigint or Fraction or string or boolean or Matrix, actual: identifier | null, index: 2)`]
]

// BigNumbers that only come out of the forcing function
const forcing = [
  [() => end(solveODE(() => [bignumber(1)], [0, 1], [1])), `throws TypeError: Cannot implicitly convert a number with >15 significant digits to BigNumber (value: 0.9777777777777777). Use function bignumber(x) to convert to BigNumber.`],
  [() => end(solveODE(() => [1], [0, 1], [bignumber(1)])), `{ points: 2, t: 'number 1', y: [ 'BigNumber 1.99999999999999996' ] }`],
  [() => end(solveODE((t, y) => [math.typeOf(t) === `BigNumber` ? 2 : 1], [0, 1], [bignumber(1)])), `throws Error: Maximum number of iterations reached, try changing options`]
]

// refused before the types are looked at, also with a BigNumber present
const refused = [
  [() => solveODE(grow, [0n, 1n], [bignumber(1)]), `throws Error: "tspan" must be an Array of two numeric values or two units [tStart, tEnd]`],
  [() => solveODE(grow, [bignumber(0), unit(1, `s`)], [1]), `throws Error: "tspan" must be an Array of two numeric values or two units [tStart, tEnd]`],
  [() => solveODE(grow, [0, 1], [1], { maxStep: bignumber(-1) }), `throws Error: "maxStep" must be positive`],
  [() => solveODE(grow, [0, 1], [1], { minStep: bignumber(-1) }), `throws Error: "minStep" must be positive or zero`],
  [() => solveODE(grow, [0, 1], [bignumber(1)], { minStep: null }), `throws Error: Inconsistent type of "t" dependant variables`],
  [() => solveODE(grow, [0, 1], [bignumber(1)], { maxStep: `0.5` }), `throws Error: Inconsistent type of "t" dependant variables`],
  [() => solveODE(grow, [0, 1], [bignumber(1)], { maxIter: 1 }), `throws Error: Maximum number of iterations reached, try changing options`]
]

// from an expression, and through a chain
const callers = [
  [() => end(math.evaluate(`f(t, y) = y; solveODE(f, [0, 1], [1])`).entries[0]), `{ points: 3, t: 'number 1', y: [ 'number 2.7182938335113778' ] }`],
  [() => end(math.evaluate(`f(t, y) = y; solveODE(f, [0, 1], [1, bignumber(2)])`).entries[0]), `{ points: 4, t: 'BigNumber 1', y: [ 'BigNumber 2.718289837368579830724039386871673777385579357152678598733699225', 'BigNumber 5.436579674737159661448078773743347554771158714305357197467398446' ] }`],
  [() => end(math.evaluate(`f(t, y) = y; solveODE(f, [0, 1], 1, { maxStep: bignumber(0.5) })`).entries[0]), `{ points: 3, t: 'BigNumber 1', y: 'BigNumber 2.718290690782334586515069798059761241257104103071721387431164617' }`],
  [() => end(big.evaluate(`f(t, y) = y; solveODE(f, [0, 1], 1)`).entries[0]), `{ points: 3, t: 'BigNumber 1', y: 'BigNumber 2.7182938335113785567' }`],
  [() => end(arrays.evaluate(`f(t, y) = y; solveODE(f, [0, bignumber(1)], [1])`).entries[0]), `{ points: 3, t: 'BigNumber 1', y: [ 'BigNumber 2.718293833511378556584529821511833012240037114087611799476041595' ] }`],
  [() => end(math.chain(grow).solveODE([0, 1], bignumber(1)).done()), `{ points: 3, t: 'BigNumber 1', y: 'BigNumber 2.718293833511378556584529821511833012240037114087611799476041595' }`]
]

const rows = [
  ...plainNumbers, ...oneBigNumber, ...firstStep, ...allBigNumbers, ...manyDigits, ...notFinite, ...emptyRanges,
  ...matrices, ...units, ...otherStates, ...nested, ...scalars, ...forcing, ...refused, ...callers
]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
