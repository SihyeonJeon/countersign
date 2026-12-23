// Records what a \uXXXX escape inside a string of an expression turns into,
// and which escapes are refused, as seen through the public entry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

const raw = String.raw

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// four hexadecimal digits: digits only, letters in either case, leading zeros,
// and the lowest and highest code
const codes = [
  [() => math.evaluate(raw`"\u0041"`), `'A'`],
  [() => math.evaluate(raw`"\u221B"`), `'∛'`],
  [() => math.evaluate(raw`"\u221b"`), `'∛'`],
  [() => math.evaluate(raw`"\uAbCd"`), `'ꯍ'`],
  [() => math.evaluate(raw`"\u00e9"`), `'é'`],
  [() => math.evaluate(raw`"\u0100"`), `'Ā'`],
  [() => math.evaluate(raw`"\u1000"`), `'က'`],
  [() => math.evaluate(raw`"\u0000"`), raw`'\x00'`],
  [() => math.evaluate(raw`"\uffff"`).charCodeAt(0), `65535`]
]

// digits that would mean something else in another base or notation
const lookalikes = [
  [() => math.evaluate(raw`"\u0010"`), raw`'\x10'`],
  [() => math.evaluate(raw`"\u0b11"`), `'଑'`],
  [() => math.evaluate(raw`"\u1e10"`), `'Ḑ'`]
]

// characters that have a meaning in the syntax are plain text once escaped
const syntaxCharacters = [
  [() => math.evaluate(raw`"a\u0022b"`), `'a"b'`],
  [() => math.evaluate(raw`'a\u0027b'`), `"a'b"`],
  [() => math.evaluate(raw`"\u005cn"`), raw`'\\n'`],
  [() => math.evaluate(raw`"\u005cu0041"`), raw`'\\u0041'`],
  [() => math.evaluate(raw`"a\u000ab"`), raw`'a\nb'`],
  [() => math.evaluate(raw`"\u0023 1"`), `'# 1'`]
]

// surrogates: a pair makes one character, a lone or swapped half is kept
const surrogates = [
  [() => math.evaluate(raw`"\ud83d\ude00"`), `'😀'`],
  [() => math.evaluate(raw`"\ud83d"`), raw`'\ud83d'`],
  [() => math.evaluate(raw`"\ude00"`), raw`'\ude00'`],
  [() => math.evaluate(raw`"\ude00\ud83d"`), raw`'\ude00\ud83d'`]
]

// what stands around the escape: a fifth digit, text, other escapes, the
// other quote, spaces
const surroundings = [
  [() => math.evaluate(raw`"\u00412"`), `'A2'`],
  [() => math.evaluate(raw`"x\u0041y\u0042z"`), `'xAyBz'`],
  [() => math.evaluate(raw`"\t\u0041\\\u0042"`), raw`'\tA\\B'`],
  [() => math.evaluate(raw`'\u0041'`), `'A'`],
  [() => math.evaluate(raw`" \u0020 "`), `'   '`],
  [() => math.evaluate(raw`"\\u0041"`), raw`'\\u0041'`]
]

// fewer than four digits before the quote or the end of the expression
const tooShort = [
  [() => math.evaluate(raw`"\u"`), raw`throws SyntaxError: Invalid unicode character \u" (char 2)`],
  [() => math.evaluate(raw`"\u041"`), raw`throws SyntaxError: Invalid unicode character \u041" (char 2)`],
  [() => math.evaluate(raw`"\u041`), raw`throws SyntaxError: Invalid unicode character \u041 (char 2)`],
  [() => math.evaluate(raw`"\u`), raw`throws SyntaxError: Invalid unicode character \u (char 2)`]
]

// four characters that are not all hexadecimal digits, among them texts that
// parseInt itself would accept
const notHexadecimal = [
  [() => math.evaluate(raw`"\u004G"`), raw`throws SyntaxError: Invalid unicode character \u004G (char 2)`],
  [() => math.evaluate(raw`"\uG041"`), raw`throws SyntaxError: Invalid unicode character \uG041 (char 2)`],
  [() => math.evaluate(raw`"\u0x41"`), raw`throws SyntaxError: Invalid unicode character \u0x41 (char 2)`],
  [() => math.evaluate(raw`"\u 041"`), raw`throws SyntaxError: Invalid unicode character \u 041 (char 2)`],
  [() => math.evaluate(raw`"\u-041"`), raw`throws SyntaxError: Invalid unicode character \u-041 (char 2)`],
  [() => math.evaluate(raw`"\u00.1"`), raw`throws SyntaxError: Invalid unicode character \u00.1 (char 2)`],
  [() => math.evaluate(raw`"\u{41}"`), raw`throws SyntaxError: Invalid unicode character \u{41} (char 2)`],
  [() => math.evaluate(raw`"\u００４１"`), raw`throws SyntaxError: Invalid unicode character \u００４１ (char 2)`],
  [() => math.evaluate(raw`"\u041` + `\n"`), raw`throws SyntaxError: Invalid unicode character \u041` + `\n (char 2)`]
]

// other failures next to a good escape
const otherFailures = [
  [() => math.evaluate(raw`"\U0041"`), raw`throws SyntaxError: Bad escape character \U (char 2)`],
  [() => math.evaluate(raw`"\u0041\x41"`), raw`throws SyntaxError: Bad escape character \x (char 8)`],
  [() => math.evaluate(raw`"\u0041\u00"`), raw`throws SyntaxError: Invalid unicode character \u00" (char 8)`],
  [() => math.evaluate(raw`"\u0041`), `throws SyntaxError: End of string " expected (char 8)`],
  [() => math.evaluate(raw`"\u0041'`), `throws SyntaxError: End of string " expected (char 9)`],
  [() => math.evaluate(raw`\u0041`), raw`throws SyntaxError: Syntax error in part "\u0041" (char 1)`]
]

// strings used as object keys and as an index
const keys = [
  [() => math.evaluate(raw`{"\u0061": 1}`), `{ a: 1 }`],
  [() => math.evaluate(raw`{'\u0061b': "\u0062"}`), `{ ab: 'b' }`],
  [() => math.evaluate(raw`{"a": 1, "\u0061": 2}`), `{ a: 2 }`],
  [() => math.evaluate(raw`{"\u0022": 1}`), `{ '"': 1 }`],
  [() => math.evaluate(raw`{"\u00": 1}`), raw`throws SyntaxError: Invalid unicode character \u00": (char 3)`],
  [() => math.evaluate(raw`{"\u0063onstructor": 1}`), `throws Error: No access to property "constructor"`],
  [() => math.evaluate(raw`{a: 3}["\u0061"]`), `3`],
  [() => math.evaluate(raw`{a: 3}["\u0063onstructor"]`), `throws Error: No access to property "constructor"`]
]

// strings as operands, arguments and elements
const operands = [
  [() => math.evaluate(raw`"\u0031" + 1`), `2`],
  [() => math.evaluate(raw`"\u0041" + 1`), `throws Error: Cannot convert "A" to a number`],
  [() => math.evaluate(raw`size("\ud83d\ude00")`), `[ 2 ]`],
  [() => math.evaluate(raw`concat("\u0041", '\u0042')`), `'AB'`],
  [() => math.evaluate(raw`["\u0041", "\u0042"]`).toArray(), `[ 'A', 'B' ]`],
  [() => math.evaluate(raw`"\u0041bc"[1]`), `'A'`]
]

// the other functions that parse an expression
const callers = [
  [() => math.parse(raw`"\u0041"`).value, `'A'`],
  [() => math.parse(raw`"\u0041\u0022"`).toString(), raw`'"A\\""'`],
  [() => math.parse(raw`"\u0041"`, { nodes: {} }).value, `'A'`],
  [() => math.parse([raw`"\u0041"`, raw`"\u0042"`]).map(node => node.value), `[ 'A', 'B' ]`],
  [() => math.compile(raw`"\u0041"`).evaluate(), `'A'`],
  [() => math.evaluate([raw`"\u0041"`, raw`"\u0042"`]), `[ 'A', 'B' ]`],
  [() => math.evaluate(math.matrix([raw`"\u0041"`])).toArray(), `[ 'A' ]`],
  [() => math.evaluate([raw`"\u0041"`, raw`"\u00"`]), raw`throws SyntaxError: Invalid unicode character \u00" (char 2)`],
  [() => math.parser().evaluate(raw`s = "\u0041"`), `'A'`],
  [() => math.evaluate(raw`evaluate("\u0031 + 1")`), `2`],
  [() => math.simplify(raw`"\u0041"`).toString(), `'"A"'`]
]

for (const [call, expected] of [
  ...codes, ...lookalikes, ...syntaxCharacters, ...surrogates, ...surroundings,
  ...tooShort, ...notHexadecimal, ...otherFailures, ...keys, ...operands, ...callers
]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
