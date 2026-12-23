// Records what ${args[0]} in a LaTeX template does for a FunctionNode that is
// created with other dependencies than those of the default instance: a math
// object without functions, or with an entry that import() does not accept.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { createFunctionNode } from '../../src/expression/node/FunctionNode.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// the least that FunctionNode needs from the other node classes
class Node {
  get isNode () { return true }
  toTex (options) { return this._toTex(options) }
}
class SymbolNode extends Node {
  constructor (name) {
    super()
    this.name = name
  }

  _toTex (options) { return this.name + inspect(options) }
}

// the LaTeX of a call of the function with the given name
function tex (math, name, args, options) {
  const FunctionNode = createFunctionNode({ math, Node, SymbolNode })
  return new FunctionNode(name, args).toTex(options)
}

// math has no such function: the template of math.js itself is used
const withoutFunctions = [
  [() => tex({}, `sqrt`, [new SymbolNode(`x`)]), String.raw`'\\sqrt{xundefined}'`],
  [() => tex({}, `sqrt`, [new SymbolNode(`x`)], { a: 1 }), String.raw`'\\sqrt{x{ a: 1 }}'`],
  [() => tex({}, `log2`, []), `throws TypeError: Template: args[0] is not a Node.`]
]

// the template belongs to a plain object instead of a function
const plainEntry = [
  [() => tex({ k: { toTex: `<\${args[0]}>` } }, `k`, [new SymbolNode(`x`)]), `'<xundefined>'`],
  [() => tex({ k: { toTex: `<\${args[1]}>` } }, `k`, [new SymbolNode(`x`)]), `throws TypeError: Template: args[1] is not a Node.`]
]

for (const [call, expected] of [...withoutFunctions, ...plainEntry]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
