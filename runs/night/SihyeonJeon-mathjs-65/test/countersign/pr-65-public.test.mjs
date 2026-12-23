// Records which arguments map passes to an untyped callback when it is given two
// or more collections. The changed lines look in the callback's source text for
// a rest parameter: if they see one, the callback gets the values, the index and
// the full collections, otherwise its length decides what it gets.
// A callback shows the decision by returning a rest parameter or an optional one.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// rest parameters on one line, in each way to write a function
const restParameters = [
  [() => math.map([1], [2], (...args) => args), `[ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ]`],
  [() => math.map([1], [2], (a, ...rest) => rest), `[ [ 2, [ 0 ], [ 1 ], [ 2 ] ] ]`],
  [() => math.map([1], [2], (a, b, ...rest) => rest), `[ [ [ 0 ], [ 1 ], [ 2 ] ] ]`],
  [() => math.map([1], [2], (a, b, i, ...rest) => rest), `[ [ [ 1 ], [ 2 ] ] ]`],
  [() => math.map([1], [2], function (...args) { return args }), `[ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ]`],
  [() => math.map([1], [2], { list (...args) { return args } }.list), `[ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ]`],
  [() => [...math.map([1], [2], function * (...args) { yield args.length })[0]], `[ 5 ]`],
  [() => math.map([1], [2], (...[a, b, i]) => [a, b, i]), `[ [ 1, 2, [ 0 ] ] ]`],
  [() => math.map([1], [2], ({ x } = {}, ...rest) => rest), `[ [ 2, [ 0 ], [ 1 ], [ 2 ] ] ]`]
]

// no rest parameter: the length decides, and an optional parameter is not counted
const plainParameters = [
  [() => math.map([1], [2], () => 7), `[ 7 ]`],
  [() => math.map([1], [2], a => a), `[ 1 ]`],
  [() => math.map([1], [2], (a, b) => [a, b]), `[ [ 1, 2 ] ]`],
  [() => math.map([1], [2], (a, b, i) => [a, b, i]), `[ [ 1, 2, [ 0 ] ] ]`],
  [() => math.map([1], [2], (a, b, i, A) => [i, A]), `[ [ [ 0 ], [ 1 ] ] ]`],
  [() => math.map([1], [2], (a, b, i, A, B) => [i, A, B]), `[ [ [ 0 ], [ 1 ], [ 2 ] ] ]`],
  [() => math.map([1], [2], (a, b, i = 9) => [a, b, i]), `[ [ 1, 2, 9 ] ]`],
  [() => math.map([1], [2], (a, b, i, A = 9) => [i, A]), `[ [ [ 0 ], 9 ] ]`],
  [() => math.map([1], [2], (a, b, i = 9) => Math.max(...[a, b, i])), `[ 9 ]`]
]

// parentheses inside the parameters, before a rest parameter
const parenthesesBeforeRest = [
  [() => math.map([1], [2], (a, b = (5), ...rest) => rest), `[ [] ]`],
  [() => math.map([1], [2], (a, b = Number(), ...rest) => rest), `[ [] ]`],
  [() => math.map([1], [2], (a, b = Math.abs(Number(5)), ...rest) => rest), `[ [] ]`],
  [() => math.map([1], [2], (a, b = () => 5, ...rest) => rest), `[ [] ]`],
  [() => math.map([1], [2], (a, b = Math.max(...[5]), ...rest) => rest), `[ [ [ 0 ], [ 1 ], [ 2 ] ] ]`],
  [() => math.map([1], [2], (a, b, i = Number(5), ...rest) => [i, rest]), `[ [ 5, [] ] ]`],
  [() => math.map([1], [2], (a, b, i, A = Number(5), ...rest) => [i, A, rest]), `[ [ [ 0 ], 5, [] ] ]`]
]

// three dots inside the parameters, before a later or enclosing parenthesis
const dotsBeforeParentheses = [
  [() => math.map([1], [2], (...[a, b, i = Number(5)]) => [a, b, i]), `[ [ 1, 2, [ 0 ] ] ]`],
  [() => math.map([1], [2], (...[a, b, i = (5)]) => [a, b, i]), `[ [ 1, 2, [ 0 ] ] ]`],
  [() => math.map([1], [2], (a = [...[5]], b = Number(5), i = 9) => [a, b, i]), `[ [ 1, 2, [ 0 ] ] ]`],
  [() => math.map([1], [2], (a, b = [...Array(2)], i = 9) => [a, b, i]), `[ [ 1, 2, [ 0 ] ] ]`],
  [() => math.map([1], [2], ({ ...a }, b = Number(5), i = 9) => [a, b, i]), `[ [ {}, 2, [ 0 ] ] ]`]
]

// three dots that are no rest parameter of the callback itself
const otherDots = [
  [() => math.map([1], [2], ({ ...a }, b, i = 9) => [a, b, i]), `[ [ {}, 2, [ 0 ] ] ]`],
  [() => math.map([1], [2], (a, b = [...[5]], i = 9) => [a, b, i]), `[ [ 1, 2, [ 0 ] ] ]`],
  [() => math.map([1], [2], (a, b = Math.max(...[5]), i = 9) => [a, b, i]), `[ [ 1, 2, [ 0 ] ] ]`],
  [() => math.map([1], [2], (a, b = (...c) => c, i = 9) => [a, b, i]), `[ [ 1, 2, [ 0 ] ] ]`],
  [() => math.map([1], [2], (a, b, i = `...`) => [a, b, i]), `[ [ 1, 2, [ 0 ] ] ]`]
]

// parentheses in strings and comments, which the changed lines do not tell apart
const stringsAndComments = [
  [() => math.map([1], [2], (a, b = `(`, ...rest) => rest), `[ [ [ 0 ], [ 1 ], [ 2 ] ] ]`],
  [() => math.map([1], [2], (a, b = `)`, ...rest) => rest), `[ [] ]`],
  [() => math.map([1], [2], (a, b = `()`, ...rest) => rest), `[ [] ]`],
  [() => math.map([1], [2], (a, b, i = `...()`) => i), `[ [ 0 ] ]`],
  [() => math.map([1], [2], (...args /* all (five) */) => args), `[ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ]`],
  [() => math.map([1], [2], (/* all (five) */ ...args) => args), `[ [ 1, 2 ] ]`],
  [() => math.map([1], [2], (a, b /* ... */, i = 9) => i), `[ [ 0 ] ]`],
  [() => math.map([1], [2], function /* list() */ (...args) { return args }), `[ [ 1, 2 ] ]`],
  [() => math.map([1], [2], { [`list()`] (...args) { return args } }[`list()`]), `[ [ 1, 2 ] ]`],
  [() => math.map([1], [2], { [`list(`] (...args) { return args } }[`list(`]), `[ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ]`]
]

// parameters over more than one line; where the parameters give no match on one
// line, a parenthesis in the body can
const severalLines = [
  [() => math.map([1], [2], (
    ...args
  ) => args), `[ [ 1, 2 ] ]`],
  [() => math.map([1], [2], (a,
    ...rest) => rest), `[ [ 2 ] ]`],
  [() => math.map([1], [2], (
    a,
    b,
    i,
    ...rest
  ) => [i, rest]), `[ [ [ 0 ], [] ] ]`],
  [() => math.map([1], [2], (
    ...args
  ) => Array.of(...args)), `[ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ]`],
  [() => math.map([1], [2], (
    ...args
  ) => Array.from(args)), `[ [ 1, 2 ] ]`],
  [() => math.map([1], [2], (
    a,
    b,
    i = 9
  ) => Array.of(...[a, b, i])), `[ [ 1, 2, [ 0 ] ] ]`],
  [() => math.map([1], [2], (
    a,
    b,
    i = 9
  ) => [a, b, i]), `[ [ 1, 2, 9 ] ]`],
  [() => math.map([1], [2], (
    a,
    b,
    i
  ) => [a, b, i]), `[ [ 1, 2, [ 0 ] ] ]`],
  [() => math.map([1], [2], (
    a, b = Number(5), ...rest
  ) => rest), `[ [] ]`],
  [() => math.map([1], [2], (...args) => {
    return args
  }), `[ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ]`]
]

// functions made from text: the engine puts a line break after the parameters;
// the last two hold the other line terminators
const fromText = [
  [() => math.map([1], [2], Function(`...args`, `return args`)), `[ [ 1, 2 ] ]`],
  [() => math.map([1], [2], Function(`...args`, `return Array.of(...args)`)), `[ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ]`],
  [() => math.map([1], [2], Function(`a`, `b`, `i`, `return [a, b, i]`)), `[ [ 1, 2, [ 0 ] ] ]`],
  [() => math.map([1], [2], Function(`return (\r...args) => args`)()), `[ [ 1, 2 ] ]`],
  [() => math.map([1], [2], Function(`return (\u2028...args) => args`)()), `[ [ 1, 2 ] ]`]
]

// functions whose text does not show their parameters, or is not their source
const otherText = [
  [() => math.map([1], [2], Array.of), `[ [ 1, 2 ] ]`],
  [() => math.map([5], [2], Math.pow), `[ 25 ]`],
  [() => math.map([1], [2], ((...args) => args).bind(null)), `[ [ 1, 2 ] ]`],
  [() => math.map([1], [2], ((a, b, i) => [a, b, i]).bind(null)), `[ [ 1, 2, [ 0 ] ] ]`],
  [() => math.map([1], [2], new Proxy((...args) => args, {})), `[ [ 1, 2 ] ]`],
  [() => math.map([1], [2], Object.assign((...args) => args, { toString: () => `list` })), `[ [ 1, 2 ] ]`],
  [() => math.map([1], [2], Object.assign((a, b, i = 9) => i, { toString: () => `(...args)` })), `[ [ 0 ] ]`],
  [() => math.map([1], [2], Object.assign((...args) => args, { toString: () => 5 })), `throws TypeError: callbackStr.match is not a function`],
  [() => math.map([1], [2], class { constructor (...args) { this.args = args } }), `throws TypeError: Class constructors cannot be invoked without 'new'`],
  [() => math.map([1], [2], class {}), `throws TypeError: Class constructors cannot be invoked without 'new'`]
]

// the collections: more of them, of other sizes and of other types
const collections = [
  [() => math.map([1], [2], [3], (...args) => args.slice(3)), `[ [ [ 0 ], [ 1 ], [ 2 ], [ 3 ] ] ]`],
  [() => math.map([1], [2], [3], (a, b, c = Number(5), ...rest) => rest), `[ [] ]`],
  [() => math.map([1, 2], [[3], [4]], (...args) => args.length), `[ [ 5, 5 ], [ 5, 5 ] ]`],
  [() => math.map([1, 2], [[3], [4]], (a, b = Number(5), ...rest) => rest.length), `[ [ 0, 0 ], [ 0, 0 ] ]`],
  [() => math.map([], [], (...args) => args), `throws IndexError: Index out of range (0 > -1)`],
  [() => math.map([1, 2], [1, 2, 3], (...args) => args), `throws Error: shape mismatch: mismatch is found in arg with shape (2) not possible to broadcast dimension 1 with size 2 to size 3`],
  [() => math.map([1], math.matrix([2]), (...args) => args), `[ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ]`],
  [() => math.map(math.matrix([1]), [2], (...args) => args.slice(3).map(x => math.typeOf(x))).toArray(), `[ [ 'DenseMatrix', 'DenseMatrix' ] ]`],
  [() => math.map(math.matrix([1]), [2], (a, b = Number(5), ...rest) => rest.length).toArray(), `[ 0 ]`],
  [() => math.map(math.matrix([1]), [2], (a, b, i = [...Array(2)]) => i).toArray(), `[ [ 0 ] ]`]
]

// sparse matrices: the result itself shows which way was taken, also for a
// callback that ignores the extra arguments (without them, the values get lost)
const sparse = [
  [() => math.map(math.sparse([[1]]), math.sparse([[2]]), (a, b) => a + b).toJSON().values, `[]`],
  [() => math.map(math.sparse([[1]]), math.sparse([[2]]), (...args) => args.length).toJSON().values, `[ 5 ]`],
  [() => math.map(math.sparse([[1]]), math.sparse([[2]]), a => Math.max(...[a])).toJSON().values, `[ 1 ]`],
  [() => math.map(math.sparse([[1]]), math.sparse([[2]]), (a, b = [...Array(2)]) => a + b).toJSON().values, `[ 3 ]`]
]

// callers that hand their callback on: chains, and the parser, which wraps a
// callback that takes the index and counts that index from one
const callers = [
  [() => math.chain([1]).map([2], (...args) => args).done(), `[ [ 1, 2, [ 0 ], [ 1 ], [ 2 ] ] ]`],
  [() => math.chain([1]).map([2], (a, b = Number(5), ...rest) => rest).done(), `[ [] ]`],
  [() => math.evaluate(`map([1], [2], f)`, { f: (...args) => args.length }).toArray(), `[ 5 ]`],
  [() => math.evaluate(`map([1], [2], f)`, { f: (a, b = Number(5), ...rest) => rest.length }).toArray(), `[ 0 ]`],
  [() => math.evaluate(`map([1], [2], f)`, { f: (...[a, b, i = Number(5)]) => i }).toArray(), `[ [ 0 ] ]`],
  [() => math.evaluate(`map([1], [2], f)`, { f: (a, b, i) => i }).toArray(), `[ [ 1 ] ]`],
  [() => math.evaluate(`map([1], [2], f)`, { f: (a, b, i, A, B) => B.toArray() }).toArray(), `[ [ 2 ] ]`],
  [() => math.evaluate(`map([1], [2], x + 1)`).toArray(), `[ 2 ]`]
]

for (const [call, expected] of [
  ...restParameters, ...plainParameters, ...parenthesesBeforeRest, ...dotsBeforeParentheses,
  ...otherDots, ...stringsAndComments, ...severalLines, ...fromText, ...otherText,
  ...collections, ...sparse, ...callers
]) {
  // a call over several lines keeps a mark for each line break in its name
  const name = String(call).replace('() => ', '').replace(/\n\s*/g, ' ⏎ ')
  test(name, () => assert.equal(outcome(call), expected))
}
