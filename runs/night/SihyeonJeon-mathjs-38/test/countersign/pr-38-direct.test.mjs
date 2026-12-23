// Records what the parser itself hands to the node classes for a string with a
// \uXXXX escape. The public entry only shows what the real classes make of it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { createParse } from '../../src/expression/parse.js'

const raw = String.raw

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// node classes that only keep their first argument
class ConstantNode { constructor (value) { this.value = value } }
class ObjectNode { constructor (properties) { this.properties = properties } }

// the parser with these classes, called with a string
function parse (expression) {
  const typed = (name, signatures) => signatures.string
  typed.addConversion = () => {}
  const unused = class {}
  return createParse({
    typed,
    numeric: Number,
    config: { number: 'number' },
    ConstantNode,
    ObjectNode,
    AccessorNode: unused,
    ArrayNode: unused,
    AssignmentNode: unused,
    BlockNode: unused,
    ConditionalNode: unused,
    FunctionAssignmentNode: unused,
    FunctionNode: unused,
    IndexNode: unused,
    OperatorNode: unused,
    ParenthesisNode: unused,
    RangeNode: unused,
    RelationalNode: unused,
    SymbolNode: unused
  })(expression)
}

// the object of properties before ObjectNode checks its keys; an escaped
// __proto__ sets the prototype and leaves no key
const properties = [
  [() => parse(raw`{"\u0061": "\u0062"}`).properties, `{ a: ConstantNode { value: 'b' } }`],
  [() => parse(raw`{"\u0063onstructor": "\u0062"}`).properties.constructor, `ConstantNode { value: 'b' }`],
  [() => Object.keys(parse(raw`{"\u005f_proto__": "\u0062"}`).properties), `[]`],
  [() => Object.getPrototypeOf(parse(raw`{"\u005f_proto__": "\u0062"}`).properties), `ConstantNode { value: 'b' }`]
]

for (const [call, expected] of properties) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
