// Records what print does in the expression parser, where placeholders are one-based.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

// The function the expression parser calls for print(...)
const print = (...args) => math.expression.transform.print(...args)
const evaluate = (...args) => math.evaluate(...args)

// A placeholder without a value is printed after its conversion, so an empty
// object shows the zero-based template itself.

// whole decimal numbers, and the sizes where numbers lose digits or change notation
const decimals = [
  [() => print(`$1`, {}), `'$0'`],
  [() => print(`$0`, {}), `'$-1'`],
  [() => print(`$10`, {}), `'$9'`],
  [() => print(`$007`, {}), `'$6'`],
  [() => print(`$00`, {}), `'$-1'`],
  [() => print(`$9007199254740993`, {}), `'$9007199254740991'`],
  [() => print(`$1000000000000000000000`, {}), `'$1e+21'`],
  [() => print('$' + '9'.repeat(400), {}), `'$Infinity'`]
]

// other notations that Number accepts, but parseInt reads differently or in part
const notations = [
  [() => print(`$0x1F`, {}), `'$30'`],
  [() => print(`$0X1f`, {}), `'$30'`],
  [() => print(`$0b11`, {}), `'$-1'`],
  [() => print(`$0o17`, {}), `'$-1'`],
  [() => print(`$2e3`, {}), `'$1'`],
  [() => print(`$2E3`, {}), `'$1'`],
  [() => print(`$2e400`, {}), `'$1'`],
  [() => print(`$Infinity`, {}), `'$NaN'`]
]

// parts that are no number, among them some that start or look like one
const names = [
  [() => print(`$name`, {}), `'$name'`],
  [() => print(`$NaN`, {}), `'$NaN'`],
  [() => print(`$infinity`, {}), `'$infinity'`],
  [() => print(`$2nd`, {}), `'$2nd'`],
  [() => print(`$x2`, {}), `'$x2'`],
  [() => print(`$_1`, {}), `'$_1'`],
  [() => print(`$1_000`, {}), `'$1_000'`],
  [() => print(`$5n`, {}), `'$5n'`],
  [() => print(`$2e`, {}), `'$2e'`],
  [() => print(`$0x`, {}), `'$0x'`],
  [() => print(`$0b2`, {}), `'$0b2'`],
  [() => print(`$0xfg`, {}), `'$0xfg'`]
]

// paths: every part is converted by itself, empty parts stay empty
const paths = [
  [() => print(`$1.2`, {}), `'$0.1'`],
  [() => print(`$3.2.1`, {}), `'$2.1.0'`],
  [() => print(`$user.2.name`, {}), `'$user.1.name'`],
  [() => print(`$2.name`, {}), `'$1.name'`],
  [() => print(`$1.`, {}), `'$0.'`],
  [() => print(`$.1`, {}), `'$.0'`],
  [() => print(`$1..2`, {}), `'$0..1'`],
  [() => print(`$.`, {}), `'$.'`],
  [() => print(`$...`, {}), `'$...'`]
]

// where a placeholder starts and ends in the text around it
const surroundings = [
  [() => print(``, {}), `''`],
  [() => print(`1 and 2`, {}), `'1 and 2'`],
  [() => print(`$`, {}), `'$'`],
  [() => print(`$ 1`, {}), `'$ 1'`],
  [() => print(`$-1`, {}), `'$-1'`],
  [() => print(`$+1`, {}), `'$+1'`],
  [() => print(`$2e-3`, {}), `'$2e-3'`],
  [() => print(`$1,5`, {}), `'$0,5'`],
  [() => print(`$$1`, {}), `'$$0'`],
  [() => print(`$1$2`, {}), `'$0$1'`],
  [() => print(`$1\n$2`, {}), String.raw`'$0\n$1'`],
  [() => print(`$٣`, {}), `'$٣'`],
  [() => print(`$2٣`, {}), `'$1٣'`]
]

// values found in an array, at its edges and through odd notations
const arrays = [
  [() => print(`$1 and $2`, [`a`, `b`]), `'a and b'`],
  [() => print(`$3`, [`a`, `b`]), `'$2'`],
  [() => print(`$0`, [`a`, `b`]), `'$-1'`],
  [() => print(`$1`, []), `'$0'`],
  [() => print(`$0x2`, [`a`, `b`]), `'b'`],
  [() => print(`$2e3`, [`a`, `b`]), `'b'`],
  [() => print(`$2.1`, [`a`, [`b`, `c`]]), `'b'`],
  [() => print(`$1.0`, [`a`, `b`]), `'a.-1'`],
  [() => print(`$1.`, [`a`, `b`]), `'a.'`],
  [() => print(`$1.2`, [`abc`]), `'b'`],
  [() => print(`$length`, [`a`, `b`]), `'2'`],
  [() => print(`$1`, [undefined]), `'$0'`],
  [() => print(`$1`, [null]), `throws TypeError: Cannot read properties of null (reading 'isMatrix')`]
]

// values found in an object, whose numeric keys are shifted as well
const objects = [
  [() => print(`$name is $age`, { name: `Lucy`, age: 5 }), `'Lucy is 5'`],
  [() => print(`$1`, { 0: `zero`, 1: `one` }), `'zero'`],
  [() => print(`$1`, { 1: `one` }), `'$0'`],
  [() => print(`$0`, { '-1': `minus one` }), `'$-1'`],
  [() => print(`$Infinity`, { NaN: `nan`, Infinity: `inf` }), `'nan'`],
  [() => print(`$1_0`, { '1_0': `kept` }), `'kept'`],
  [() => print(`$list.2`, { list: [`a`, `b`] }), `'b'`],
  [() => print(`$list.2`, { list: math.matrix([7, 8]) }), `'8'`],
  [() => print(`$x.1.y`, { x: [{ y: `deep` }] }), `'deep'`]
]

// matrices as values, and the signature with a precision or options
const matricesAndOptions = [
  [() => print(`$2`, math.matrix([7, 8])), `'8'`],
  [() => print(`$2.1`, math.matrix([[1, 2], [3, 4]])), `'3'`],
  [() => print(`$1`, math.matrix([[1, 2], [3, 4]])), `'[1, 2]'`],
  [() => print(`$1`, [1 / 3], 3), `'0.333'`],
  [() => print(`$1`, [1 / 3], { notation: `fixed`, precision: 2 }), `'0.33'`],
  [() => print(`$3 $x`, [1 / 3], 3), `'$2 $x'`]
]

// arguments of other types: a boolean becomes a string, the rest is refused before the template is read
const types = [
  [() => print(true, [`a`]), `'true'`],
  [() => print(1, [`a`]), `throws TypeError: Unexpected type of argument in function print (expected: string or boolean, actual: number, index: 0)`],
  [() => print(null, [`a`]), `throws TypeError: Unexpected type of argument in function print (expected: string or boolean, actual: identifier | null, index: 0)`],
  [() => print([`$1`], [`a`]), `throws TypeError: Unexpected type of argument in function print (expected: string or boolean, actual: Array, index: 0)`],
  [() => print(Object(`$1`), [`a`]), `throws TypeError: Unexpected type of argument in function print (expected: string or boolean, actual: any, index: 0)`],
  [() => print(`$1`, `a`), `throws TypeError: Unexpected type of argument in function print (expected: Array or Object or Matrix, actual: identifier | string, index: 1)`],
  [() => print(`$1`), `throws TypeError: Too few arguments in function print (expected: Array or Object or Matrix, index: 1)`]
]

// the same function as people reach it, from an expression
const expressions = [
  [() => evaluate(`print("$1 and $2", ["a", "b"])`), `'a and b'`],
  [() => evaluate(`print("$0", [7, 8])`), `'$-1'`],
  [() => evaluate(`print("$2.1", [1, 2; 3, 4])`), `'3'`],
  [() => evaluate(`print("$user.name $list.1", {user: {name: "Mary"}, list: [5, 6]})`), `'Mary 5'`],
  [() => evaluate(`print("$1", [1 / 3], 3)`), `'0.333'`],
  [() => evaluate(`print(t, v)`, { t: `$0x2 $Infinity`, v: [7, 8] }), `'8 $NaN'`],
  [() => math.parser().evaluate(`print("$2", [7, 8])`), `'8'`],
  // outside expressions print is zero-based and does not convert
  [() => math.print(`$1`, [`a`, `b`]), `'b'`]
]

for (const [call, expected] of [
  ...decimals, ...notations, ...names, ...paths, ...surroundings, ...arrays,
  ...objects, ...matricesAndOptions, ...types, ...expressions
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
