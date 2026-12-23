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

// four hexadecimal digits: letter case, leading zeros, both ends of the range
const codes = [
  [() => math.evaluate(String.raw`"\u0041"`), `'A'`],
  [() => math.evaluate(String.raw`'\u0041'`), `'A'`],
  [() => math.evaluate(String.raw`"\u221B"`), `'∛'`],
  [() => math.evaluate(String.raw`"\u221b"`), `'∛'`],
  [() => math.evaluate(String.raw`"\uAbCd"`), `'\uabcd'`],
  [() => math.evaluate(String.raw`"\u0000"`), String.raw`'\x00'`],
  [() => math.evaluate(String.raw`"\u0009"`), String.raw`'\t'`],
  [() => math.evaluate(String.raw`"\u0010"`), String.raw`'\x10'`],
  [() => math.evaluate(String.raw`"\u007f"`), String.raw`'\x7F'`],
  [() => math.evaluate(String.raw`"\u00e9"`), `'é'`],
  [() => math.evaluate(String.raw`"\u0100"`), `'Ā'`],
  [() => math.evaluate(String.raw`"\u1000"`), `'\u1000'`],
  [() => math.evaluate(String.raw`"\u2028"`), `'\u2028'`],
  [() => math.evaluate(String.raw`"\uFEFF"`), `'\ufeff'`],
  [() => math.evaluate(String.raw`"\uffff"`), `'\uffff'`]
]

// digits that would read differently in another base or as a number literal
const digits = [
  [() => math.evaluate(String.raw`"\u0077"`), `'w'`],
  [() => math.evaluate(String.raw`"\u0b11"`), `'\u0b11'`],
  [() => math.evaluate(String.raw`"\u1e10"`), `'\u1e10'`]
]

// surrogates: a pair, a lone half, and halves in the wrong order
const surrogates = [
  [() => math.evaluate(String.raw`"\ud83d\ude00"`), `'😀'`],
  [() => math.evaluate(String.raw`"\ud83d"`), String.raw`'\ud83d'`],
  [() => math.evaluate(String.raw`"\ude00"`), String.raw`'\ude00'`],
  [() => math.evaluate(String.raw`"\ude00\ud83d"`), String.raw`'\ude00\ud83d'`]
]

// characters that are syntax when typed, but plain text when escaped
const syntax = [
  [() => math.evaluate(String.raw`"\u0022"`), `'"'`],
  [() => math.evaluate(String.raw`'\u0027'`), `"'"`],
  [() => math.evaluate(String.raw`"\u005c"`), String.raw`'\\'`],
  [() => math.evaluate(String.raw`"\u005cn"`), String.raw`'\\n'`],
  [() => math.evaluate(String.raw`"\u005cu0041"`), String.raw`'\\u0041'`],
  [() => math.evaluate(String.raw`"\u000a"`), String.raw`'\n'`]
]

// what stands before and after the escape
const neighbours = [
  [() => math.evaluate(String.raw`"a\u0041b"`), `'aAb'`],
  [() => math.evaluate(String.raw`"\u00411"`), `'A1'`],
  [() => math.evaluate(String.raw`"\u0041\u0042"`), `'AB'`],
  [() => math.evaluate(String.raw`"\n\u0041\t"`), String.raw`'\nA\t'`],
  [() => math.evaluate(String.raw`"\\u0041"`), String.raw`'\\u0041'`],
  [() => math.evaluate(String.raw`"\\\u0041"`), String.raw`'\\A'`],
  [() => math.evaluate(String.raw`"\u0041`), `throws SyntaxError: End of string " expected (char 8)`],
  [() => math.evaluate(String.raw`"\u0041'`), `throws SyntaxError: End of string " expected (char 9)`],
  [() => math.evaluate(String.raw`"\u0041\u00"`), String.raw`throws SyntaxError: Invalid unicode character \u00" (char 8)`]
]

// not four hexadecimal digits, including text that parseInt itself would accept
const invalid = [
  [() => math.evaluate(String.raw`"\u`), String.raw`throws SyntaxError: Invalid unicode character \u (char 2)`],
  [() => math.evaluate(String.raw`"\u"`), String.raw`throws SyntaxError: Invalid unicode character \u" (char 2)`],
  [() => math.evaluate(String.raw`"\u041"`), String.raw`throws SyntaxError: Invalid unicode character \u041" (char 2)`],
  [() => math.evaluate(String.raw`"\u041`), String.raw`throws SyntaxError: Invalid unicode character \u041 (char 2)`],
  [() => math.evaluate(String.raw`"\u004G"`), String.raw`throws SyntaxError: Invalid unicode character \u004G (char 2)`],
  [() => math.evaluate(String.raw`"\uG041"`), String.raw`throws SyntaxError: Invalid unicode character \uG041 (char 2)`],
  [() => math.evaluate(String.raw`"\u0x41"`), String.raw`throws SyntaxError: Invalid unicode character \u0x41 (char 2)`],
  [() => math.evaluate(String.raw`"\u 041"`), String.raw`throws SyntaxError: Invalid unicode character \u 041 (char 2)`],
  [() => math.evaluate(String.raw`"\u+041"`), String.raw`throws SyntaxError: Invalid unicode character \u+041 (char 2)`],
  [() => math.evaluate(String.raw`"\u-041"`), String.raw`throws SyntaxError: Invalid unicode character \u-041 (char 2)`],
  [() => math.evaluate(String.raw`"\u4.10"`), String.raw`throws SyntaxError: Invalid unicode character \u4.10 (char 2)`],
  [() => math.evaluate(String.raw`"\u{41}"`), String.raw`throws SyntaxError: Invalid unicode character \u{41} (char 2)`],
  [() => math.evaluate(String.raw`"\u００４１"`), String.raw`throws SyntaxError: Invalid unicode character \u００４１ (char 2)`],
  [() => math.evaluate(`"\\u041\n"`), `throws SyntaxError: Invalid unicode character \\u041\n (char 2)`],
  [() => math.evaluate(String.raw`"\U0041"`), String.raw`throws SyntaxError: Bad escape character \U (char 2)`],
  [() => math.evaluate(String.raw`\u0041`), String.raw`throws SyntaxError: Syntax error in part "\u0041" (char 1)`]
]

// object keys and property names, including __proto__ and a name that is refused
const keys = [
  [() => math.evaluate(String.raw`{"\u0041": 1}`), `{ A: 1 }`],
  [() => math.evaluate(String.raw`{'\u0041': 1}`), `{ A: 1 }`],
  [() => math.evaluate(String.raw`{"\u0041": 1, "A": 2}`), `{ A: 2 }`],
  [() => math.evaluate(String.raw`{"\u004": 1}`), String.raw`throws SyntaxError: Invalid unicode character \u004" (char 3)`],
  [() => math.evaluate(String.raw`{"\u005f_proto__": 1}`), `{}`],
  [() => math.evaluate(String.raw`a["\u0062"]`, { a: { b: 3 } }), `3`],
  [() => math.evaluate(String.raw`a["\u0062"] = 4`, { a: { b: 3 } }), `4`],
  [() => math.evaluate(String.raw`a["\u0063onstructor"]`, { a: {} }), `throws Error: No access to property "constructor"`],
  [() => math.evaluate(String.raw`"\u0041bc"[1]`), `'A'`],
  [() => math.evaluate(String.raw`"\ud83d\ude00"[1]`), String.raw`'\ud83d'`]
]

// the string used inside a larger expression
const expressions = [
  [() => math.evaluate(String.raw`"\u0034" + 1`), `5`],
  [() => math.evaluate(String.raw`"\u0041" + 1`), `throws Error: Cannot convert "A" to a number`],
  [() => math.evaluate(String.raw`concat("\u0041", "b")`), `'Ab'`],
  [() => math.evaluate(String.raw`"\u0041" == "A"`), `throws Error: Cannot convert "A" to a number`],
  [() => math.evaluate(String.raw`equalText("\u0041", "A")`), `true`],
  [() => math.evaluate(String.raw`["\u0041", "\u0042"]`).toArray(), `[ 'A', 'B' ]`],
  [() => math.evaluate(String.raw`f(x) = concat(x, "\u0041"); f("b")`).entries, `[ 'bA' ]`],
  [() => math.evaluate(String.raw`unit("5 \u0063m")`).toString(), `'5 cm'`]
]

// the other public functions that parse an expression, and lists of expressions
const callers = [
  [() => math.parse(String.raw`"\u0041"`).value, `'A'`],
  [() => math.parse(String.raw`"\u0041"`).toString(), `'"A"'`],
  [() => math.parse(String.raw`"\u0022"`).toString(), String.raw`'"\\""'`],
  [() => math.parse(String.raw`"\u0000"`).toString(), String.raw`'"\x00"'`],
  [() => math.parse(String.raw`"\u0041"`).toTex(), String.raw`'\\mathtt{"A"}'`],
  [() => math.parse(String.raw`"\u003c"`).toHTML(), `'<span class="math-string">"<"</span>'`],
  [() => math.parse(String.raw`"\u0041"`, { nodes: {} }).value, `'A'`],
  [() => math.parse([String.raw`"\u0041"`, String.raw`"\u0042"`]).map(node => node.value), `[ 'A', 'B' ]`],
  [() => math.parse([String.raw`"\u0041"`, String.raw`"\u004"`]), String.raw`throws SyntaxError: Invalid unicode character \u004" (char 2)`],
  [() => math.parse(math.matrix([String.raw`"\u0041"`])).toArray()[0].value, `'A'`],
  [() => math.compile(String.raw`"\u0041"`).evaluate(), `'A'`],
  [() => math.compile(String.raw`"\u004"`), String.raw`throws SyntaxError: Invalid unicode character \u004" (char 2)`],
  [() => math.evaluate([String.raw`"\u0041"`, String.raw`'\u0042'`]), `[ 'A', 'B' ]`],
  [() => math.parser().evaluate(String.raw`"\u0041"`), `'A'`],
  [() => math.chain(String.raw`"\u0041"`).evaluate().done(), `'A'`],
  [() => math.simplify(String.raw`"\u0041"`).toString(), `'"A"'`],
  [() => math.simplify(String.raw`size("\u0041")`).toString(), `'[1]'`]
]

for (const [call, expected] of [
  ...codes, ...digits, ...surrogates, ...syntax, ...neighbours,
  ...invalid, ...keys, ...expressions, ...callers
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
