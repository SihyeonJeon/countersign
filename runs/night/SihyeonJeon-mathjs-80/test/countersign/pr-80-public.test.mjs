// Records which arguments map, forEach and filter pass to a plain callback with
// one required parameter, as seen through the public entry. The changed line
// looks for the parameter list in the callback's source: when it finds `...`
// there the callback gets (value, index, array), otherwise only the value.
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

// rest parameters, the whole parameter list on one line
const restOnOneLine = [
  [() => math.map([7, 8], (a, ...rest) => rest), `[ [ [ 0 ], [ 7, 8 ] ], [ [ 1 ], [ 7, 8 ] ] ]`],
  [() => math.map([7, 8], function (a, ...rest) { return rest.length }), `[ 2, 2 ]`],
  [() => math.map([7, 8], (a, ...[index]) => index[0]), `[ 0, 1 ]`],
  [() => math.map([7, 8], (a, b = 5, ...rest) => rest.length), `[ 1, 1 ]`]
]

// rest parameters, the parameter list spread over lines
const restOverLines = [
  [() => math.map([7, 8], (
    a,
    ...rest
  ) => rest), `[ [], [] ]`],
  [() => math.map([7, 8], function (a,
    ...rest) { return rest.length }), `[ 0, 0 ]`],
  [() => math.map([7, 8], (a, ...rest
  ) => rest.length), `[ 0, 0 ]`],
  [() => math.map([7, 8], (
    a, ...rest) => rest.length), `[ 0, 0 ]`],
  [() => math.map([7, 8], {
    pick (
      a,
      ...rest
    ) { return rest.length }
  }.pick), `[ 0, 0 ]`],
  [() => math.map([7, 8], (
    a,
    ...[index]
  ) => index[0]), `throws TypeError: Cannot read properties of undefined (reading '0')`],
  [() => math.map([7, 8], (
    a,
    b = 5,
    ...rest
  ) => [b, rest.length]), `[ [ 5, 0 ], [ 5, 0 ] ]`]
]

// parameter list over lines with rest parameters, and parentheses on one line
// in the body: without and with `...` between them
const restOverLinesAndBody = [
  [() => math.map([7, 8], (
    a,
    ...rest
  ) => String(rest.length)), `[ '0', '0' ]`],
  [() => math.map([7, 8], (
    a,
    ...rest
  ) => [].concat(...rest)), `[ [ 0, 7, 8 ], [ 1, 7, 8 ] ]`],
  [() => math.map([7, 8], (
    a,
    ...rest
  ) => [Number(a), Math.max(...rest[0])]), `throws TypeError: rest[0] is not iterable (cannot read property undefined)`]
]

// no rest parameters, but an optional second one that shows whether the index
// was passed; `...` only in the body, on one line or over lines
const optionalParameter = [
  [() => math.map([7, 8], (a, index = `none`) => index), `[ 'none', 'none' ]`],
  [() => math.map([7, 8], (a, index = `none`) => [Math.max(...[a]), index]), `[ [ 7, 'none' ], [ 8, 'none' ] ]`],
  [() => math.map([7, 8], (
    a,
    index = `none`
  ) => index), `[ 'none', 'none' ]`],
  [() => math.map([7, 8], (
    a,
    index = `none`
  ) => [Math.max(...[a]), index]), `[ [ 7, [ 0 ] ], [ 8, [ 1 ] ] ]`],
  [() => math.map([7, 8], (
    a,
    index = `none`
  ) => [Math.abs(a), Math.max(...[a]), index]), `[ [ 7, 7, 'none' ], [ 8, 8, 'none' ] ]`],
  [() => math.map([7, 8], (
    a,
    index = `none`
  ) => [Math.max(
    ...[a]
  ), index]), `[ [ 7, 'none' ], [ 8, 'none' ] ]`],
  [() => math.map([7, 8], (a, index = [...`no`]) => index), `[ [ 0 ], [ 1 ] ]`],
  [() => math.map([7, 8], (
    a,
    index = [...`no`]
  ) => index), `[ [ 'n', 'o' ], [ 'n', 'o' ] ]`]
]

// a closing parenthesis inside the parameter list, before the rest parameters
const parenthesisInParameters = [
  [() => math.map([7, 8], (a, b = Math.abs(-1), ...rest) => [b, rest.length]), `[ [ 1, 0 ], [ 1, 0 ] ]`],
  [() => math.map([7, 8], (
    a,
    b = Math.abs(-1),
    ...rest
  ) => [b, rest.length]), `[ [ 1, 0 ], [ 1, 0 ] ]`],
  [() => math.map([7, 8], (
    a,
    b = Math.max(...[1, 2]),
    c = `none`
  ) => [b, c]), `[ [ [ 0 ], [ 7, 8 ] ], [ [ 1 ], [ 7, 8 ] ] ]`],
  [() => math.map([7, 8], (a, b = `)`, ...rest) => [b, rest.length]), `[ [ ')', 0 ], [ ')', 0 ] ]`],
  [() => math.map([7, 8], (a /* the value :) */, ...rest) => rest.length), `[ 0, 0 ]`],
  [() => math.map([7, 8], (
    a, // the value (a number)
    ...rest
  ) => rest.length), `[ 0, 0 ]`]
]

// `...` that is only in a comment or a destructured parameter
const otherDots = [
  [() => math.map([7, 8], (a, index = `none` /* ... */) => index), `[ [ 0 ], [ 1 ] ]`],
  [() => math.map([7, 8], (
    a, // and so on...
    index = `none`
  ) => index), `[ 'none', 'none' ]`],
  [() => math.map([7, 8], ({ ...a }, index = `none`) => index), `[ [ 0 ], [ 1 ] ]`],
  [() => math.map([7, 8], (
    { ...a },
    index = `none`
  ) => index), `[ 'none', 'none' ]`]
]

// parentheses before the parameter list
const parenthesisBeforeParameters = [
  [() => math.map([7, 8], function /* (x) */ (a, ...rest) { return rest.length }), `[ 0, 0 ]`],
  [() => math.map([7, 8], function /* (...x) */ (a, index = `none`) { return index }), `[ [ 0 ], [ 1 ] ]`],
  [() => math.map([7, 8], { [`f(x)`] (a, ...rest) { return rest.length } }[`f(x)`]), `[ 0, 0 ]`],
  [() => math.map([7, 8], function /* (
    ...x) */ (a, index = `none`) { return index }), `[ 'none', 'none' ]`]
]

// functions made from strings: Function() puts a line break after the last
// parameter; the others hold each character that ends a line, and a tab
const fromStrings = [
  [() => math.map([7, 8], Function(`a`, `...rest`, `return rest.length`)), `[ 0, 0 ]`],
  [() => math.map([7, 8], Function(`a, index = 5`, `return index`)), `[ 5, 5 ]`],
  [() => math.map([7, 8], Function(`a, index = 5`, `return [Math.max(...[a]), index]`)), `[ [ 7, [ 0 ] ], [ 8, [ 1 ] ] ]`],
  [() => math.map([7, 8], Function(`return (a,\r...rest) => rest.length`)()), `[ 0, 0 ]`],
  [() => math.map([7, 8], Function(`return (a,\r\n...rest) => rest.length`)()), `[ 0, 0 ]`],
  [() => math.map([7, 8], Function(`return (a,\u2028...rest) => rest.length`)()), `[ 0, 0 ]`],
  [() => math.map([7, 8], Function(`return (a,\u2029...rest) => rest.length`)()), `[ 0, 0 ]`],
  [() => math.map([7, 8], Function(`return (a,\t...rest) => rest.length`)()), `[ 2, 2 ]`]
]

// functions without readable source: built in, bound, behind a proxy; and a class
const withoutSource = [
  [() => math.map([65, 66], String.fromCharCode), `[ 'A', 'B' ]`],
  [() => math.map([1, 2], Array), `[ [ <1 empty item> ], [ <2 empty items> ] ]`],
  [() => math.map([7, 8], ((a, ...rest) => rest.length).bind(null)), `[ 0, 0 ]`],
  [() => math.map([7, 8], new Proxy((a, ...rest) => rest.length, {})), `[ 0, 0 ]`],
  [() => math.map([7, 8], class { constructor (a) { this.a = a } }), `throws TypeError: Class constructors cannot be invoked without 'new'`]
]

// a toString or length of the callback's own
const ownProperties = [
  [() => math.map([7, 8], Object.assign((a, ...rest) => rest.length, { toString: () => `a => a` })), `[ 0, 0 ]`],
  [() => math.map([7, 8], Object.assign((a, index = 5) => index, { toString: () => `(\n...` })), `[ 5, 5 ]`],
  [() => math.map([7, 8], Object.assign(a => a, { toString: () => undefined })), `throws TypeError: Cannot read properties of undefined (reading 'match')`],
  [() => math.map([7, 8], Object.defineProperty((...all) => all.length, `length`, { value: 1 })), `[ 3, 3 ]`],
  [() => math.map([7, 8], Object.defineProperty((
    ...all
  ) => all.length, `length`, { value: 1 })), `[ 1, 1 ]`]
]

// callbacks that are decided before the changed line: another number of
// required parameters, the word arguments, a typed function
const decidedBefore = [
  [() => math.map([7, 8], (
    ...all
  ) => all.length), `[ 3, 3 ]`],
  [() => math.map([7, 8], (
    a,
    index,
    ...rest
  ) => rest.length), `[ 1, 1 ]`],
  [() => math.map([7, 8], function (
    a
  ) { return arguments.length }), `[ 3, 3 ]`],
  [() => math.map([7, 8], math.typed({
    number: (
      a,
      ...rest
    ) => rest.length
  })), `[ 0, 0 ]`]
]

// the same callback through the other functions, collections and entries;
// filter hands a unary callback to the array's own filter, which passes the
// index as a number instead of an array
const callers = [
  [() => math.map([[7, 8], [9]], (
    a,
    ...rest
  ) => rest[0]), `[ [ undefined, undefined ], [ undefined ] ]`],
  [() => math.map([], (
    a,
    ...rest
  ) => rest.length), `[]`],
  [() => math.map(math.matrix([7, 8]), (
    a,
    ...rest
  ) => rest.length).toArray(), `[ 0, 0 ]`],
  [() => math.matrix([[7, 8]]).map((
    a,
    ...rest
  ) => rest.length).toArray(), `[ [ 0, 0 ] ]`],
  [() => math.matrix([7, 8]).map((a, ...rest) => rest.length, false, true).toArray(), `[ 0, 0 ]`],
  [() => math.map(math.sparse([[7, 0]]), (
    a,
    ...rest
  ) => rest.length).toArray(), `[ [ 2, 2 ] ]`],
  [() => math.map([7, 8], [1, 2], (
    a,
    ...rest
  ) => rest.length), `[ 1, 1 ]`],
  [() => {
    const seen = []
    math.forEach([7, 8], (
      a,
      ...rest
    ) => { seen.push([a, rest.length]) })
    return seen
  }, `[ [ 7, 0 ], [ 8, 0 ] ]`],
  [() => {
    const seen = []
    math.forEach([7, 8], async (a, ...rest) => { seen.push([a, rest.length]) })
    return seen
  }, `[ [ 7, 2 ], [ 8, 2 ] ]`],
  [() => {
    const seen = []
    math.forEach(math.matrix([[7, 8]]), (
      a,
      ...rest
    ) => { seen.push([a, rest.length]) })
    return seen
  }, `[ [ 7, 0 ], [ 8, 0 ] ]`],
  [() => math.filter([7, 8], (
    a,
    ...rest
  ) => Array.isArray(rest[0])), `[]`],
  [() => math.filter([7, 8], (a, ...rest) => Array.isArray(rest[0])), `[ 7, 8 ]`],
  [() => math.filter([7, 8], (
    a,
    ...[index]
  ) => index > 0), `[ 8 ]`],
  [() => math.filter(math.matrix([7, 8]), (
    a,
    ...rest
  ) => Array.isArray(rest[0])).toArray(), `[]`],
  [() => math.chain([7, 8]).map((
    a,
    ...rest
  ) => rest.length).done(), `[ 0, 0 ]`]
]

// callbacks handed to expressions, through the scope or import
const expressions = [
  [() => math.evaluate(`map([7, 8], f)`, {
    f: (
      a,
      ...rest
    ) => rest.length
  }).toArray(), `[ 0, 0 ]`],
  [() => math.evaluate(`map([7, 8], f)`, { f: (a, ...rest) => rest[0][0] }).toArray(), `[ 0, 1 ]`],
  [() => math.evaluate(`filter([7, 8], f)`, {
    f: (
      a,
      ...rest
    ) => Array.isArray(rest[0])
  }).toArray(), `[]`],
  [() => {
    const own = math.create({})
    own.import({
      f: (
        a,
        ...rest
      ) => rest.length
    })
    return own.evaluate(`map([7, 8], f)`).toArray()
  }, `[ 0, 0 ]`]
]

for (const [call, expected] of [
  ...restOnOneLine, ...restOverLines, ...restOverLinesAndBody, ...optionalParameter,
  ...parenthesisInParameters, ...otherDots, ...parenthesisBeforeParameters,
  ...fromStrings, ...withoutSource, ...ownProperties, ...decidedBefore, ...callers,
  ...expressions
]) {
  // line breaks matter here: the name shows each as \n
  const name = String(call).replace('() => ', '').replace(/\n */g, String.raw`\n`)
  test(name, () => assert.equal(outcome(call), expected))
}
