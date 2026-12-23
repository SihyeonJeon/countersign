// Records what the tab completion of the command line (completer in bin/cli.js) does:
// it completes the word at the end of the text, and returns [completions, word].
//
// bin/cli.js exports nothing and starts reading stdin when it is loaded. It hands its completer
// to readline, so a stand-in for readline catches it there. The lib folder is only there after a
// build, so what the file loads from lib comes from src instead. The stand-ins have to be there
// before bin/cli.js is loaded, so they are a module of their own, imported just before it. They
// stay in place: the completer loads math.js again on every call.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { caught } from 'data:text/javascript,\
  import Module from "node:module";\
  export const caught = { argv: process.argv };\
  process.argv = caught.argv.slice(0, 2);\
  const load = Module._load;\
  Module._load = function (request, parent, ...rest) {\
    const src = (file) => load.call(this, "../src/" + file, parent);\
    if (/bin.cli.js$/.test(parent && parent.filename)) {\
      if (request === "../lib/cjs/utils/map.js") return src("utils/map.js");\
      if (request === "../lib/browser/math.js") {\
        return { create: src("core/create.js").create, all: src("factoriesAny.js") };\
      }\
      if (request === "readline") {\
        return {\
          createInterface (options) {\
            caught.completer = options.completer;\
            return { output: {}, on () {} };\
          }\
        };\
      }\
    }\
    return load.call(this, request, parent, ...rest);\
  };'
import '../../bin/cli.js'

// without script files, bin/cli.js opened the interactive prompt; now the arguments can go back
process.argv = caught.argv

function complete (...args) {
  return caught.completer(...args)
}

function outcome (call) {
  try {
    return inspect(call())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// the text is one word: each kind of character it can hold, alone and mixed
const words = [
  [() => complete(`qui`), `[ [ 'quit' ], 'qui' ]`],
  [() => complete(`exit`), `[ [ 'exit' ], 'exit' ]`],
  [() => complete(`SQ`), `[ [ 'SQRT1_2', 'SQRT2' ], 'SQ' ]`],
  [() => complete(`Qui`), `[ [], 'Qui' ]`],
  [() => complete(`atan2`), `[ [ 'atan2' ], 'atan2' ]`],
  [() => complete(`SQRT1_`), `[ [ 'SQRT1_2' ], 'SQRT1_' ]`],
  [() => complete(`SQRT1_2`), `[ [ 'SQRT1_2' ], 'SQRT1_2' ]`],
  [() => complete(`_`), `[ [], '_' ]`],
  [() => complete(`_qui`), `[ [], '_qui' ]`],
  [() => complete(`qui_`), `[ [], 'qui_' ]`],
  [() => complete(`0`), `[ [], '0' ]`],
  [() => complete(`9`), `[ [], '9' ]`],
  [() => complete(`2qui`), `[ [], '2qui' ]`],
  [() => complete(`_9zZ_0aA`), `[ [], '_9zZ_0aA' ]`],
  [() => complete(`expr`), `[ [], 'expr' ]`],
  [() => complete(`kilome`), `[ [ 'kilometer', 'kilometers' ], 'kilome' ]`],
  [() => complete(`nosuchname`), `[ [], 'nosuchname' ]`]
]

// the first and last letter of both ranges
const rangeEnds = [
  [() => complete(`+az`), `[ [], 'az' ]`],
  [() => complete(`+za`), `[ [], 'za' ]`],
  [() => complete(`+AZ`), `[ [], 'AZ' ]`],
  [() => complete(`+ZA`), `[ [ 'ZA', 'ZAh' ], 'ZA' ]`]
]

// other text before the word: only the last word counts
const lastWord = [
  [() => complete(`2 + sqr`), `[ [ 'sqrt', 'sqrtm', 'sqrd' ], 'sqr' ]`],
  [() => complete(`sqrt(cle`), `[ [ 'clear' ], 'cle' ]`],
  [() => complete(`x=qui`), `[ [ 'quit' ], 'qui' ]`],
  [() => complete(`x.qui`), `[ [ 'quit' ], 'qui' ]`],
  [() => complete(`exit quit clea`), `[ [ 'clear' ], 'clea' ]`],
  [() => complete(`1.25`), `[ [], '25' ]`],
  [() => complete(`2e-3`), `[ [], '3' ]`],
  [() => complete(`  qui`), `[ [ 'quit' ], 'qui' ]`],
  [() => complete(`\tqui`), `[ [ 'quit' ], 'qui' ]`],
  [() => complete(`exi\nqui`), `[ [ 'quit' ], 'qui' ]`]
]

// no word at the end: nothing to complete
const noWord = [
  [() => complete(``), `[ [], undefined ]`],
  [() => complete(` `), `[ [], undefined ]`],
  [() => complete(`qui `), `[ [], undefined ]`],
  [() => complete(`qui\n`), `[ [], undefined ]`],
  [() => complete(`qui\r\n`), `[ [], undefined ]`],
  [() => complete(`sqrt(`), `[ [], undefined ]`],
  [() => complete(`5!`), `[ [], undefined ]`],
  [() => complete(`+`), `[ [], undefined ]`]
]

// characters that are not in a word, most of them just outside 0-9, A-Z and a-z: before the word and at the end
const neighbours = [
  [() => complete(`exi/qui`), `[ [ 'quit' ], 'qui' ]`],
  [() => complete(`exi:qui`), `[ [ 'quit' ], 'qui' ]`],
  [() => complete(`exi@qui`), `[ [ 'quit' ], 'qui' ]`],
  [() => complete(`exi[qui`), `[ [ 'quit' ], 'qui' ]`],
  [() => complete(`exi^qui`), `[ [ 'quit' ], 'qui' ]`],
  [() => complete('exi`qui'), `[ [ 'quit' ], 'qui' ]`],
  [() => complete(`exi{qui`), `[ [ 'quit' ], 'qui' ]`],
  [() => complete(`exi-qui`), `[ [ 'quit' ], 'qui' ]`],
  [() => complete(`exi\\qui`), `[ [ 'quit' ], 'qui' ]`],
  [() => complete(`exi$qui`), `[ [ 'quit' ], 'qui' ]`],
  [() => complete(`qui/`), `[ [], undefined ]`],
  [() => complete(`qui:`), `[ [], undefined ]`],
  [() => complete(`qui@`), `[ [], undefined ]`],
  [() => complete(`qui[`), `[ [], undefined ]`],
  [() => complete(`qui^`), `[ [], undefined ]`],
  [() => complete('qui`'), `[ [], undefined ]`],
  [() => complete(`qui{`), `[ [], undefined ]`],
  [() => complete(`qui-`), `[ [], undefined ]`],
  [() => complete(`qui\\`), `[ [], undefined ]`],
  [() => complete(`qui$`), `[ [], undefined ]`]
]

// characters outside ASCII end a word, also letters and digits
const outsideAscii = [
  [() => complete(`équi`), `[ [ 'quit' ], 'qui' ]`],
  [() => complete(`quié`), `[ [], undefined ]`],
  [() => complete(`α`), `[ [], undefined ]`],
  [() => complete(`µ`), `[ [], undefined ]`],
  [() => complete(`\u212A`), `[ [], undefined ]`], // Kelvin sign, a k when case is ignored
  [() => complete(`\u017F`), `[ [], undefined ]`], // long s, an s when case is ignored
  [() => complete(`２`), `[ [], undefined ]`],
  [() => complete(`😀qui`), `[ [ 'quit' ], 'qui' ]`],
  [() => complete(`𝛼`), `[ [], undefined ]`],
  [() => complete(`qui\0`), `[ [], undefined ]`]
]

// not a string: readline never passes this, the regular expression turns it into text
const notStrings = [
  [() => complete(), `[ [], 'undefined' ]`],
  [() => complete(undefined), `[ [], 'undefined' ]`],
  [() => complete(null), `[ [ 'null', 'nullish' ], 'null' ]`],
  [() => complete(true), `[ [ 'true' ], 'true' ]`],
  [() => complete(12), `[ [], '12' ]`],
  [() => complete(-1.5), `[ [], '5' ]`],
  [() => complete(12n), `[ [], '12' ]`],
  [() => complete([`exi`, `qui`]), `[ [ 'quit' ], 'qui' ]`],
  [() => complete([]), `[ [], undefined ]`],
  [() => complete({}), `[ [], undefined ]`],
  [() => complete({ toString: () => `x + qui` }), `[ [ 'quit' ], 'qui' ]`],
  [() => complete({ toString () { throw new RangeError(`no text`) } }), `throws RangeError: no text`],
  [() => complete(Object.create(null)), `throws TypeError: Cannot convert object to primitive value`],
  [() => complete(Symbol(`qui`)), `throws TypeError: Cannot convert a Symbol value to a string`]
]

// a call does not influence the next one, and a long word is taken whole
const repeated = [
  [() => [complete(`qui`), complete(`qui`)], `[ [ [ 'quit' ], 'qui' ], [ [ 'quit' ], 'qui' ] ]`],
  [() => complete(`+` + `z9_Z`.repeat(5000))[1].length, `20000`]
]

const rows = [
  ...words, ...rangeEnds, ...lastWord, ...noWord, ...neighbours, ...outsideAscii, ...notStrings, ...repeated
]
for (const [call, expected] of rows) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
