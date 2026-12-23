// Records what optimizeCallback decides for callbacks where the public entry
// does not show it: a callback that uses only its value gives the same results
// whether or not it is taken as unary.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { optimizeCallback } from '../../src/utils/optimizeCallback.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// one parameter in parentheses, on one line and over lines, with and without
// `...` in the body
const parentheses = [
  [() => optimizeCallback((a) => a, [7], `map`).isUnary, `true`],
  [() => optimizeCallback((a) => Math.max(...[a]), [7], `map`).isUnary, `true`],
  [() => optimizeCallback((
    a
  ) => a, [7], `map`).isUnary, `true`],
  [() => optimizeCallback((
    a
  ) => Math.max(...[a]), [7], `map`).isUnary, `false`],
  [() => optimizeCallback(function (
    a
  ) { return Math.max(...[a]) }, [7], `map`).isUnary, `false`]
]

// an arrow function without parentheses: the first ones are in the body
const noParentheses = [
  [() => optimizeCallback(a => a, [7], `map`).isUnary, `true`],
  [() => optimizeCallback(a => Math.abs(a), [7], `map`).isUnary, `true`],
  [() => optimizeCallback(a => Math.max(...[a]), [7], `map`).isUnary, `false`],
  [() => optimizeCallback(a => Math.max(
    ...[a]
  ), [7], `map`).isUnary, `true`],
  [() => optimizeCallback(a => Math.max(
    a, Math.min(...[a])
  ), [7], `map`).isUnary, `false`],
  [() => optimizeCallback(a => [...[a]], [7], `map`).isUnary, `true`]
]

// a destructured parameter with `...`
const destructured = [
  [() => optimizeCallback(({ re, ...others }) => re, [7], `map`).isUnary, `false`],
  [() => optimizeCallback(({
    re,
    ...others
  }) => re, [7], `map`).isUnary, `true`],
  [() => optimizeCallback(([
    first,
    ...others
  ]) => first, [7], `map`).isUnary, `true`]
]

// classes: the first parentheses are the constructor's
const classes = [
  [() => optimizeCallback(class { constructor (a) { this.a = a } }, [7], `map`).isUnary, `true`],
  [() => optimizeCallback(class {
    constructor (
      a,
      ...rest
    ) { this.rest = rest }
  }, [7], `map`).isUnary, `true`]
]

// source texts that no function has by itself: empty, never closed, closed
// first, nested, a second pair, not a string
const sourceTexts = [
  [() => optimizeCallback(Object.assign(a => a, { toString: () => `` }), [7], `map`).isUnary, `true`],
  [() => optimizeCallback(Object.assign(a => a, { toString: () => `(...a` }), [7], `map`).isUnary, `true`],
  [() => optimizeCallback(Object.assign(a => a, { toString: () => `)(...a)` }), [7], `map`).isUnary, `false`],
  [() => optimizeCallback(Object.assign(a => a, { toString: () => `(\n(...a)` }), [7], `map`).isUnary, `false`],
  [() => optimizeCallback(Object.assign(a => a, { toString: () => `()(...a)` }), [7], `map`).isUnary, `true`],
  [() => optimizeCallback(Object.assign(a => a, { toString: () => 5 }), [7], `map`).isUnary, `throws TypeError: callbackStr.match is not a function`]
]

// the fourth argument: true skips the changed line, false does not; and a call
// without a collection
const isUnaryArgument = [
  [() => optimizeCallback((a, ...rest) => a, [7], `map`, true).isUnary, `true`],
  [() => optimizeCallback((
    a,
    ...rest
  ) => a, [7], `map`, false), `{ isUnary: true, fn: [Function (anonymous)] }`],
  [() => optimizeCallback((a, ...rest) => a), `{ isUnary: false, fn: [Function (anonymous)] }`]
]

for (const [call, expected] of [
  ...parentheses, ...noParentheses, ...destructured, ...classes, ...sourceTexts,
  ...isUnaryArgument
]) {
  // line breaks matter here: the name shows each as \n
  const name = String(call).replace('() => ', '').replace(/\n */g, String.raw`\n`)
  test(name, () => assert.equal(outcome(call), expected))
}
