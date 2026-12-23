// Records what math.derivative does with its third argument, options: left out,
// given as an object, given as something else, and given directly to one of the
// signatures, where typed-function does not check the arguments first.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const { chain, derivative, evaluate, parse } = math

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// one signature of derivative, as typed-function exposes it
const signature = (types) => derivative.signatures[types]

// options left out: the result is simplified
const withoutOptions = [
  [() => derivative(`x^2`, `x`).toString(), `'2 * x'`],
  [() => derivative(`x^2`, parse(`x`)).toString(), `'2 * x'`],
  [() => derivative(parse(`x^2`), `x`).toString(), `'2 * x'`],
  [() => derivative(parse(`x^2`), parse(`x`)).toString(), `'2 * x'`],
  [() => derivative(`2x`, `x`), `ConstantNode { value: 2 }`],
  [() => derivative(`x + y`, `x`).toString(), `'1'`],
  [() => derivative(`(x)`, `x`).toString(), `'1'`],
  [() => derivative(`f(x) = 5x + x + 2`, `x`).toString(), `'6'`],
  [() => derivative(``, `x`).toString(), `'0'`],
  [() => chain(`x^2`).derivative(`x`).done().toString(), `'2 * x'`],
  [() => evaluate(`derivative("x^2", "x")`).toString(), `'2 * x'`]
]

// an options object: only a truthy simplify gives a simplified result
const optionObjects = [
  [() => derivative(`x^2`, `x`, { simplify: true }).toString(), `'2 * x'`],
  [() => derivative(`x^2`, `x`, { simplify: false }).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => derivative(parse(`x^2`), parse(`x`), { simplify: true }).toString(), `'2 * x'`],
  [() => derivative(parse(`x^2`), parse(`x`), { simplify: false }).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => derivative(`x^2`, `x`, {}).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => derivative(parse(`x^2`), parse(`x`), {}).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => derivative(`x^2`, `x`, { other: true }).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => derivative(`x^2`, `x`, { simplify: undefined }).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => derivative(`x^2`, `x`, { simplify: null }).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => derivative(`x^2`, `x`, { simplify: 0 }).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => derivative(`x^2`, `x`, { simplify: 1 }).toString(), `'2 * x'`],
  [() => derivative(`x^2`, `x`, { simplify: `false` }).toString(), `'2 * x'`],
  [() => derivative(`x^2`, `x`, Object.create({ simplify: true })).toString(), `'2 * x'`],
  [() => derivative(`(x)`, `x`, { simplify: false }).toString(), `'(1)'`],
  [() => chain(`x^2`).derivative(`x`, { simplify: false }).done().toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => evaluate(`derivative("x^2", "x", {simplify: false})`).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => evaluate(`derivative("x^2", "x", {})`).toString(), `'2 * 1 * x ^ (2 - 1)'`]
]

// a third argument that is not a plain object is refused before the function runs
const refusedOptions = [
  [() => derivative(`x^2`, `x`, undefined), `throws TypeError: Unexpected type of argument in function derivative (expected: Object, actual: identifier | undefined, index: 2)`],
  [() => derivative(`x^2`, `x`, null), `throws TypeError: Unexpected type of argument in function derivative (expected: Object, actual: identifier | null, index: 2)`],
  [() => derivative(parse(`x^2`), parse(`x`), undefined), `throws TypeError: Unexpected type of argument in function derivative (expected: Object, actual: identifier | undefined, index: 2)`],
  [() => derivative(parse(`x^2`), parse(`x`), null), `throws TypeError: Unexpected type of argument in function derivative (expected: Object, actual: identifier | null, index: 2)`],
  [() => derivative(`x^2`, `x`, false), `throws TypeError: Unexpected type of argument in function derivative (expected: Object, actual: identifier | boolean, index: 2)`],
  [() => derivative(`x^2`, `x`, 0), `throws TypeError: Unexpected type of argument in function derivative (expected: Object, actual: number, index: 2)`],
  [() => derivative(`x^2`, `x`, ``), `throws TypeError: Unexpected type of argument in function derivative (expected: Object, actual: string, index: 2)`],
  [() => derivative(`x^2`, `x`, []), `throws TypeError: Unexpected type of argument in function derivative (expected: Object, actual: Array, index: 2)`],
  [() => derivative(`x^2`, `x`, new Map([[`simplify`, true]])), `throws TypeError: Unexpected type of argument in function derivative (expected: Object, actual: Map, index: 2)`],
  [() => derivative(`x^2`, `x`, Object.create(null)), `throws TypeError: Cannot read properties of null (reading 'isComplex')`],
  [() => evaluate(`derivative("x^2", "x", null)`), `throws TypeError: Unexpected type of argument in function derivative (expected: Object, actual: identifier | null, index: 2)`],
  [() => evaluate(`derivative("x^2", "x", undefined)`), `throws TypeError: Unexpected type of argument in function derivative (expected: Object, actual: identifier | undefined, index: 2)`]
]

// called through a signature, options left out or undefined: the default applies
const signatureDefault = [
  [() => signature(`Node,SymbolNode`)(parse(`x^2`), parse(`x`)).toString(), `'2 * x'`],
  [() => signature(`Node,SymbolNode`)(parse(`x^2`), parse(`x`), undefined).toString(), `'2 * x'`],
  [() => signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`)).toString(), `'2 * x'`],
  [() => signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), undefined).toString(), `'2 * x'`],
  [() => signature(`Node,string,Object`)(parse(`x^2`), `x`).toString(), `'2 * x'`],
  [() => signature(`Node,string,Object`)(parse(`x^2`), `x`, undefined).toString(), `'2 * x'`]
]

// called through a signature with null: there is no simplify to read
const signatureNull = [
  [() => signature(`Node,SymbolNode`)(parse(`x^2`), parse(`x`), null).toString(), `throws TypeError: Cannot read properties of null (reading 'simplify')`],
  [() => signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), null).toString(), `throws TypeError: Cannot read properties of null (reading 'simplify')`],
  [() => signature(`Node,string,Object`)(parse(`x^2`), `x`, null).toString(), `throws TypeError: Cannot read properties of null (reading 'simplify')`],
  // this signature does not pass on a third argument
  [() => signature(`Node,string`)(parse(`x^2`), `x`, null).toString(), `'2 * x'`]
]

// called through a signature with another falsy value
const signatureFalsy = [
  [() => signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), false).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), 0).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), NaN).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), 0n).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), ``).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => signature(`Node,string,Object`)(parse(`x^2`), `x`, false).toString(), `'2 * 1 * x ^ (2 - 1)'`]
]

// called through a signature with a truthy value that derivative itself refuses
const signatureTruthy = [
  [() => signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), true).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), `simplify`).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), []).toString(), `'2 * 1 * x ^ (2 - 1)'`],
  [() => signature(`Node,SymbolNode,Object`)(parse(`x^2`), parse(`x`), Object.assign(Object.create(null), { simplify: true })).toString(), `'2 * x'`]
]

// more than one thing wrong: which error comes first
const errorOrder = [
  [() => derivative(`foo(x)`, `x`), `throws Error: Cannot process function "foo" in derivative: the function is not supported, undefined, or the number of arguments passed to it are not supported`],
  [() => derivative(`foo(x)`, `x`, { get simplify () { throw new Error(`simplify was read`) } }), `throws Error: Cannot process function "foo" in derivative: the function is not supported, undefined, or the number of arguments passed to it are not supported`],
  [() => derivative(`x^2`, `x`, { get simplify () { throw new Error(`simplify was read`) } }), `throws Error: simplify was read`],
  [() => derivative(`x^2`, `2x`, { simplify: false }), `throws TypeError: Invalid variable. Cannot parse "2x" into a variable in function derivative`],
  [() => signature(`Node,SymbolNode`)(parse(`foo(x)`), parse(`x`), null), `throws Error: Cannot process function "foo" in derivative: the function is not supported, undefined, or the number of arguments passed to it are not supported`],
  [() => signature(`Node,SymbolNode`)(parse(`x^2`), undefined, null), `throws TypeError: Cannot read properties of undefined (reading 'name')`],
  [() => signature(`Node,string,Object`)(parse(`x^2`), `2x`, null), `throws TypeError: Invalid variable. Cannot parse "2x" into a variable in function derivative`]
]

// the number of arguments
const argumentCount = [
  [() => derivative(`x^2`), `throws TypeError: Too few arguments in function derivative (expected: string or SymbolNode or boolean, index: 1)`],
  [() => derivative(`x^2`, `x`, {}, 1), `throws TypeError: Too many arguments in function derivative (expected: 3, actual: 4)`]
]

for (const [call, expected] of [
  ...withoutOptions,
  ...optionObjects,
  ...refusedOptions,
  ...signatureDefault,
  ...signatureNull,
  ...signatureFalsy,
  ...signatureTruthy,
  ...errorOrder,
  ...argumentCount
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
