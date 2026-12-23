// Records what a LaTeX template does with a parameter in square brackets, like
// ${args[0]} (expandTemplate in src/expression/node/FunctionNode.js), reached
// through toTex() of the function nodes of the default instance.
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

// the LaTeX of an expression, with the templates that math.js has itself
const tex = (expression, options) => math.parse(expression).toTex(options)

// the LaTeX of an expression in which the function f has the given template;
// props are set on the parsed node before it is converted
function custom (template, expression, props = {}) {
  const instance = math.create()
  instance.import({ f: Object.assign(() => 0, { toTex: template }) })
  return Object.assign(instance.parse(expression), props).toTex()
}

// the LaTeX of ${extra[0]} where the property extra holds the given value
const extra = value => custom(`<\${extra[0]}>`, `f(1)`, { extra: [value] })

// an object that passes for a node: isNode is true on the prototype of its class
function duck (props) {
  class Duck {}
  Duck.prototype.isNode = true
  return Object.assign(new Duck(), props)
}

// a node class of the user, with or without its own LaTeX
class PlainNode extends math.Node {
  get type () { return 'PlainNode' }
}
class TexNode extends PlainNode {
  _toTex () { return 'own' }
}

// templates of math.js: one per number of arguments, or one for any number
const builtIn = [
  [() => tex(`sqrt(x)`), String.raw`'\\sqrt{ x}'`],
  [() => tex(`log(x)`), String.raw`'\\ln\\left( x\\right)'`],
  [() => tex(`log(x, 10)`), String.raw`'\\log_{10}\\left( x\\right)'`],
  [() => tex(`fix(2.5)`), String.raw`'\\mathrm{fix}\\left(2.5\\right)'`],
  [() => tex(`matrix([1], "dense")`), String.raw`'\\left(\\begin{bmatrix}1\\end{bmatrix}\\right)'`],
  [() => tex(`log2(8)`), String.raw`'\\log_{2}\\left(8\\right)'`],
  [() => tex(`log2(8, 3)`), String.raw`'\\log_{2}\\left(8\\right)'`],
  [() => tex(`log2()`), `throws TypeError: Template: args[0] is not a Node.`],
  [() => tex(`1 + expm1()`), `throws TypeError: Template: args[0] is not a Node.`]
]

// every kind of node as the argument
const nodeKinds = [
  [() => tex(`sqrt("a")`), String.raw`'\\sqrt{\\mathtt{"a"}}'`],
  [() => tex(`sqrt(0)`), String.raw`'\\sqrt{0}'`],
  [() => tex(`sqrt(null)`), String.raw`'\\sqrt{null}'`],
  [() => tex(`sqrt(false)`), String.raw`'\\sqrt{false}'`],
  [() => tex(`sqrt(x + 1)`), String.raw`'\\sqrt{ x+1}'`],
  [() => tex(`sqrt((x))`), String.raw`'\\sqrt{\\left( x\\right)}'`],
  [() => tex(`sqrt(abs(x))`), String.raw`'\\sqrt{\\left| x\\right|}'`],
  [() => tex(`sqrt([1, 2])`), String.raw`'\\sqrt{\\begin{bmatrix}1\\\\2\\end{bmatrix}}'`],
  [() => tex(`sqrt(1:3)`), String.raw`'\\sqrt{1:3}'`],
  [() => tex(`sqrt(a[2])`), String.raw`'\\sqrt{ a_{2}}'`],
  [() => tex(`sqrt({a: 1})`), String.raw`'\\sqrt{\\left\\{\\begin{array}{ll}\\mathbf{a:} & 1\\\\\\end{array}\\right\\}}'`],
  [() => tex(`sqrt(x ? 1 : 2)`), String.raw`'\\sqrt{\\begin{cases} {1}, &\\quad{\\text{if }\\; x}\\\\{2}, &\\quad{\\text{otherwise}}\\end{cases}}'`],
  [() => tex(`sqrt(1 < x < 3)`), String.raw`'\\sqrt{1< x<3}'`],
  [() => tex(`sqrt(x = 2)`), String.raw`'\\sqrt{ x=2}'`],
  [() => tex(`sqrt(g(x) = x)`), String.raw`'\\sqrt{\\mathrm{g}\\left(x\\right)= x}'`],
  [() => new math.FunctionNode(`sqrt`, [math.parse(`1; 2`)]).toTex(), String.raw`'\\sqrt{1;\\;\\;\n2}'`],
  [() => new math.FunctionNode(`sqrt`, [math.parse(`a[1, 2]`).index]).toTex(), String.raw`'\\sqrt{_{1,2}}'`]
]

// function nodes that the algebra functions build
const algebra = [
  [() => math.derivative(`sin(x)`, `x`).toTex(), String.raw`'\\cos\\left( x\\right)'`],
  [() => math.simplify(`sqrt(x + x)`).toTex(), String.raw`'\\sqrt{2\\cdot x}'`]
]

// options are handed on to the argument, a handler can return anything
const withOptions = [
  [() => tex(`sqrt((x))`, { parenthesis: `auto` }), String.raw`'\\sqrt{ x}'`],
  [() => tex(`sqrt(1 + 2 + 3)`, { parenthesis: `all` }), String.raw`'\\sqrt{\\left(1+2\\right)+3}'`],
  [() => tex(`sqrt(x)`, { handler: node => node.isSymbolNode ? `X` : undefined }), String.raw`'\\sqrt{X}'`],
  [() => tex(`sqrt(x)`, { handler: node => node.isSymbolNode ? 5 : undefined }), String.raw`'\\sqrt{5}'`],
  [() => tex(`sqrt(x)`, { handler: node => node.isSymbolNode ? null : undefined }), String.raw`'\\sqrt{null}'`],
  [() => tex(`sqrt(abs(x))`, { handler: { abs: () => `A` } }), String.raw`'\\sqrt{A}'`]
]

// the index in a template of the user: in range, past the end, and as text
const indices = [
  [() => custom(`\${args[1]} f \${args[0]}`, `f(1, 2)`), `'2 f 1'`],
  [() => custom(`\${args[0]}\${args[0]}$$`, `f(1)`), `'11$$'`],
  [() => custom({ 2: `\${args[2]}` }, `f(1, 2)`), `throws TypeError: Template: args[2] is not a Node.`],
  [() => custom(`\${args[0]}`, `f()`), `throws TypeError: Template: args[0] is not a Node.`],
  [() => custom(`\${args[10]}`, `f(0,1,2,3,4,5,6,7,8,9,x)`), `' x'`],
  [() => custom(`\${args[00]}`, `f(1)`), `throws TypeError: Template: args[00] is not a Node.`],
  [() => custom(`\${args[99999999999999999999]}`, `f(1)`), `throws TypeError: Template: args[99999999999999999999] is not a Node.`],
  [() => custom(`\${args[5]} \${args[6]}`, `f(1)`), `throws TypeError: Template: args[5] is not a Node.`],
  [() => custom(`\${args[-1]} \${args[]} \${args[ 0 ]}`, `f(1)`), `'\${args[-1]} \${args[]} \${args[ 0 ]}'`]
]

// an index on another property of the node than args
const properties = [
  [() => custom(`\${name[0]}`, `f(1)`), `throws TypeError: Template: name[0] is not a Node.`],
  [() => custom(`\${name[9]}`, `f(1)`), `throws TypeError: Template: name[9] is not a Node.`],
  [() => custom(`\${fn[0]}`, `f(1)`), `throws TypeError: Template: fn[0] is not a Node.`],
  [() => custom(`\${isNode[0]}`, `f(1)`), `throws TypeError: Template: isNode[0] is not a Node.`],
  [() => custom(`\${toTex[0]}`, `f(1)`), `throws TypeError: Template: toTex[0] is not a Node.`],
  [() => custom(`\${optional[0]}`, `f(1)`), `throws ReferenceError: Template: Property optional does not exist.`],
  [() => custom(`\${missing[0]}`, `f(1)`), `throws ReferenceError: Template: Property missing does not exist.`],
  [() => custom(`\${ARGS[0]}`, `f(1)`), `throws ReferenceError: Template: Property ARGS does not exist.`],
  [() => custom(`\${extra[7]}`, `f(1)`, { extra: { 7: math.parse(`x`) } }), `' x'`],
  [() => custom(`\${extra[0]}`, `f(1)`, { extra: Object.create([math.parse(`x`)]) }), `' x'`],
  [() => custom(`\${extra[0]}`, `f(1)`, { extra: { get 0 () { return math.parse(`x`) } } }), `' x'`],
  [() => custom(`\${extra[0]}`, `f(1)`, { extra: new Map([[0, math.parse(`x`)]]) }), `throws TypeError: Template: extra[0] is not a Node.`]
]

// arguments that are no node: a hole passes the constructor, the others are
// put in place later and have a toTex of their own
const badArguments = [
  [() => new math.FunctionNode(`sqrt`, new Array(1)).toTex(), `throws TypeError: Template: args[0] is not a Node.`],
  [() => custom(`\${args[0]}`, `f(1)`, { args: [] }), `throws TypeError: Template: args[0] is not a Node.`],
  [() => custom(`\${args[0]}`, `f(1)`, { args: [{ toTex: () => `t` }] }), `throws TypeError: Template: args[0] is not a Node.`],
  [() => custom(`\${args[0]}`, `f(1)`, { args: [{ isNode: true, toTex: () => `t` }] }), `throws TypeError: Template: args[0] is not a Node.`]
]

// falsy values, for which the check stops early
const falsy = [
  [() => extra(undefined), `throws TypeError: Template: extra[0] is not a Node.`],
  [() => extra(null), `throws TypeError: Template: extra[0] is not a Node.`],
  [() => extra(false), `throws TypeError: Template: extra[0] is not a Node.`],
  [() => extra(0), `throws TypeError: Template: extra[0] is not a Node.`],
  [() => extra(NaN), `throws TypeError: Template: extra[0] is not a Node.`],
  [() => extra(0n), `throws TypeError: Template: extra[0] is not a Node.`],
  [() => extra(``), `throws TypeError: Template: extra[0] is not a Node.`]
]

// truthy values that are no node
const truthy = [
  [() => extra(true), `throws TypeError: Template: extra[0] is not a Node.`],
  [() => extra(1), `throws TypeError: Template: extra[0] is not a Node.`],
  [() => extra(`x`), `throws TypeError: Template: extra[0] is not a Node.`],
  [() => extra(Symbol(`x`)), `throws TypeError: Template: extra[0] is not a Node.`],
  [() => extra([math.parse(`x`)]), `throws TypeError: Template: extra[0] is not a Node.`],
  [() => extra(math.SymbolNode), `throws TypeError: Template: extra[0] is not a Node.`],
  [() => extra(math.bignumber(2)), `throws TypeError: Template: extra[0] is not a Node.`],
  [() => extra(Object.create(null)), `throws TypeError: Template: extra[0] is not a Node.`],
  [() => extra(Object.assign(Object.create(null), { isNode: true })), `throws TypeError: Cannot read properties of undefined (reading 'prototype')`]
]

// nodes of the user, and objects that pass for a node
const otherNodes = [
  [() => extra(math.create().parse(`x`)), `'< x>'`],
  [() => extra(new TexNode()), `'<own>'`],
  [() => extra(new PlainNode()), `throws Error: _toTex not implemented for PlainNode`],
  [() => extra(duck({ toTex: () => `d` })), `'<d>'`],
  [() => extra(duck({ toTex: () => undefined })), `'<undefined>'`],
  [() => extra(duck({ toTex: () => { throw new RangeError(`no`) } })), `throws RangeError: no`],
  [() => extra(duck({})), `throws TypeError: property[match[2]].toTex is not a function`],
  [() => extra(duck({ isNode: 1, toTex: () => `d` })), `throws TypeError: Template: extra[0] is not a Node.`]
]

for (const [call, expected] of [
  ...builtIn, ...nodeKinds, ...algebra, ...withOptions, ...indices, ...properties,
  ...badArguments, ...falsy, ...truthy, ...otherNodes
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
