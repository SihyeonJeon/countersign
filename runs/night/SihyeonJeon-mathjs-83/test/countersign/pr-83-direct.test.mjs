// tools/update-authors.js is a script: it reads the output of `git log` when it
// is loaded and writes the file AUTHORS. Here `git log` and the file are replaced
// by streams in memory, so no process is started and nothing is written.
import assert from 'node:assert/strict'
import childProcess from 'node:child_process'
import fs from 'node:fs'
import { registerHooks, syncBuiltinESMExports } from 'node:module'
import { Readable } from 'node:stream'
import { mock, test } from 'node:test'
import { inspect } from 'node:util'
// Imports run in this order: this inline module makes `git log` empty and drops
// what is written, so that the import of the script below it does nothing
import 'data:text/javascript,\
  import childProcess from "node:child_process";\
  import fs from "node:fs";\
  import { syncBuiltinESMExports } from "node:module";\
  import { Readable } from "node:stream";\
  import { mock } from "node:test";\
  mock.method(childProcess, "spawn", () => ({ stdout: Readable.from([]) }));\
  mock.method(fs, "createWriteStream", () => ({ write () {}, end () {} }));\
  syncBuiltinESMExports();'
import * as script from '../../tools/update-authors.js'

mock.restoreAll()
syncBuiltinESMExports()

async function outcome (call) {
  try {
    return inspect(await call(), { breakLength: Infinity })
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// A module runs only once per URL: number the URL of the script, so that every
// import of it runs it again
let runs = 0
registerHooks({
  resolve (specifier, context, nextResolve) {
    const resolved = nextResolve(specifier, context)
    return resolved.url.endsWith('/tools/update-authors.js')
      ? { ...resolved, url: `${resolved.url}?run=${++runs}` }
      : resolved
  }
})

// Run the script on this output of `git log`, return the full text for AUTHORS
async function authorsFile (gitLog) {
  let written = ''
  let finish
  const finished = new Promise(resolve => { finish = resolve })
  const output = {
    write: text => { written += text },
    end: text => { finish(written + text) }
  }
  const mocks = [
    mock.method(childProcess, 'spawn', () => ({ stdout: Readable.from([Buffer.from(gitLog)]) })),
    mock.method(fs, 'createWriteStream', () => output)
  ]
  syncBuiltinESMExports()
  try {
    await import('../../tools/update-authors.js')
    return await finished
  } finally {
    mocks.forEach(method => method.mock.restore())
    syncBuiltinESMExports()
  }
}

// Only the lines with authors, without the header and footer of the file
async function authors (gitLog) {
  return (await authorsFile(gitLog)).split('\n').slice(2, -3)
}

// the script exports nothing: all it does is done while it is loaded
const exported = [
  [() => script, `[Module: null prototype] {  }`]
]

// the "Author:" header that git log prints for each commit, with usual names
const headers = [
  [() => authors(`Author: Ann <a@b.c>`), `[ 'Ann <a@b.c>' ]`],
  [() => authors(`Author: Ann van der Lee <a@b.c>`), `[ 'Ann van der Lee <a@b.c>' ]`],
  [() => authors(`Author: Zoë 李 (dev) "Z" <a@b.c>`), `[ 'Zoë 李 (dev) "Z" <a@b.c>' ]`],
  [() => authors(`Author: dependabot[bot] <1+bot@users.noreply.github.com>`), `[ 'dependabot[bot] <1+bot@users.noreply.github.com>' ]`],
  [() => authors(`author: Ann <a@b.c>`), `[ 'Ann <a@b.c>' ]`],
  [() => authors(`Author: Ann <a@b.c>\r\nDate: today\r\n`), `[ 'Ann <a@b.c>' ]`]
]

// "Co-authored-by:" trailers, which git log indents
const trailers = [
  [() => authors(`    Co-authored-by: Bob <b@b.c>`), `[ 'Bob <b@b.c>' ]`],
  [() => authors(`Co-authored-by: Bob <b@b.c>`), `[ 'Bob <b@b.c>' ]`],
  [() => authors(`\tCO-AUTHORED-BY:\tBob\t<b@b.c>`), `[ 'Bob <b@b.c>' ]`],
  [() => authors(`    Co-authored-by: Bob <b@b.c> and Cas <c@b.c>`), `[ 'Bob <b@b.c>' ]`],
  [() => authors(`    Co-authored-by: Bob  <b@b.c>`), `[ 'Bob  <b@b.c>' ]`],
  [() => authors(`    Co-authored-by:  <b@b.c>`), `[]`],
  [() => authors(`    Co-authored-by: B<b <b@b.c>`), `[]`]
]

// the label is not at the start, is another one, or is incomplete
const labels = [
  [() => authors(`    Author: Ann <a@b.c>`), `[]`],
  [() => authors(`Original Author: Ann <a@b.c>`), `[]`],
  [() => authors(`    * Co-authored-by: Bob <b@b.c>`), `[]`],
  [() => authors(`    Signed-off-by: Bob <b@b.c>`), `[]`],
  [() => authors(`Author Ann <a@b.c>`), `[]`],
  [() => authors(`Author:Ann <a@b.c>`), `[]`],
  [() => authors(`    Co-authored-by:Bob <b@b.c>`), `[]`],
  [() => authors(`Author: Co-authored-by: Bob <b@b.c>`), `[ 'Co-authored-by: Bob <b@b.c>' ]`]
]

// more or other white space around the name
const spaces = [
  [() => authors(`Author:     Ann <a@b.c>`), `[ 'Ann <a@b.c>' ]`],
  [() => authors(`Author: Ann  <a@b.c>`), `[ 'Ann  <a@b.c>' ]`],
  [() => authors(`Author: Ann    <a@b.c>`), `[ 'Ann    <a@b.c>' ]`],
  [() => authors(`Author: Ann \t<a@b.c>`), `[ 'Ann  <a@b.c>' ]`],
  [() => authors(`Author: Ann\u00a0<a@b.c>`), `[ 'Ann <a@b.c>' ]`],
  [() => authors(`Author: Ann\u00a0 <a@b.c>`), `[ 'Ann\u00a0 <a@b.c>' ]`],
  [() => authors(`Author: Ann  Lee <a@b.c>`), `[ 'Ann  Lee <a@b.c>' ]`],
  [() => authors(`Author: Ann<a@b.c>`), `[]`]
]

// no name: git log prints two spaces when the name of the author is empty
const emptyNames = [
  [() => authors(`Author: <a@b.c>`), `[]`],
  [() => authors(`Author:  <a@b.c>`), `[]`],
  [() => authors(`Author:   <a@b.c>`), `[ '  <a@b.c>' ]`],
  [() => authors(`Author:     <a@b.c>`), `[ '  <a@b.c>' ]`],
  [() => authors(`Author:\t\t\t<a@b.c>`), String.raw`[ '\t <a@b.c>' ]`],
  [() => authors(`Author:<a@b.c>`), `[]`]
]

// a "<" in or before the name, or more than one part between "<" and ">"
const brackets = [
  [() => authors(`Author: I<3math <a@b.c>`), `[]`],
  [() => authors(`Author: I <3 math <a@b.c>`), `[ 'I <3 math <a@b.c>' ]`],
  [() => authors(`Author: Ann > Lee <a@b.c>`), `[ 'Ann > Lee <a@b.c>' ]`],
  [() => authors(`Author: Ann <nick> Lee <a@b.c>`), `[ 'Ann <nick>' ]`],
  [() => authors(`Author: Ann<nick> <a@b.c>`), `[]`],
  [() => authors(`Author: Ann <> <a@b.c>`), `[]`],
  [() => authors(`Author: <Ann> <a@b.c>`), `[]`],
  [() => authors(`Author:  <Ann> <a@b.c>`), `[]`],
  [() => authors(`Author:   <Ann> <a@b.c>`), `[ '  <Ann>' ]`],
  [() => authors(`Author: <Ann Lee <a@b.c>`), `[]`]
]

// the email is empty, not closed, missing, or not an address
const emails = [
  [() => authors(`Author: Ann <>`), `[]`],
  [() => authors(`Author: Ann < >`), `[ 'Ann < >' ]`],
  [() => authors(`Author: Ann <a@b.c`), `[]`],
  [() => authors(`Author: Ann a@b.c`), `[]`],
  [() => authors(`Author: Ann`), `[]`],
  [() => authors(`Author:`), `[]`],
  [() => authors(`Author: Ann <none>`), `[ 'Ann <none>' ]`],
  [() => authors(`Author: Ann <<a@b.c>>`), `[ 'Ann <<a@b.c>' ]`],
  [() => authors(`Author: Ann <a@b.c> (work)`), `[ 'Ann <a@b.c>' ]`]
]

// a line break of any kind ends the line, also inside a name; a vertical tab does not
const lineBreaks = [
  [() => authors(`Author: Ann\nLee <a@b.c>`), `[]`],
  [() => authors(`Author: Ann\rAuthor: Lee <a@b.c>`), `[ 'Lee <a@b.c>' ]`],
  [() => authors(`Author: Ann\u2028Lee <a@b.c>`), `[]`],
  [() => authors(`Author: Ann\vLee <a@b.c>`), String.raw`[ 'Ann\x0BLee <a@b.c>' ]`]
]

// what is done with the match: replaced, left out, or listed once per email
const matches = [
  [() => authors(`Author: Someone <24110399@iitgn.ac.in>`), `[ 'Yash Goyal <yashgoyal17305@gmail.com>' ]`],
  [() => authors(`Author: Some<one <24110399@iitgn.ac.in>`), `[]`],
  [() => authors(`Author:  <24110399@iitgn.ac.in>`), `[]`],
  [() => authors(`Author: Ann <a@chromium.org>`), `[]`],
  [() => authors(`Author: Ann <erik.corry@gmail.com>`), `[]`],
  [() => authors(`Author: Bot <greenkeeper[bot]@b.c>`), `[]`],
  [() => authors(`Author: Ann <a@b.c>\nAuthor: Ann Lee <a@b.c>`), `[ 'Ann <a@b.c>' ]`],
  [() => authors(`Author: Ann <a@b.c>\nAuthor: Ann <A@b.c>`), `[ 'Ann <a@b.c>', 'Ann <A@b.c>' ]`],
  [() => authors(`Author: Ann  <a@b.c>\nAuthor: Ann <a@b.c>`), `[ 'Ann  <a@b.c>' ]`],
  [() => authors(`Author:  <a@b.c>\nAuthor: Ann <a@b.c>`), `[ 'Ann <a@b.c>' ]`],
  [() => authors(`Author: A<nn <a@b.c>\nAuthor: Ann <a@b.c>`), `[ 'Ann <a@b.c>' ]`]
]

// whole logs: a commit with a co-author, an ignored commit, and the full file
const logs = [
  [() => authors(`commit 12\nAuthor: Ann <a@b.c>\n\n    fix: x\n\n    Co-authored-by: Bob <b@b.c>\n`), `[ 'Ann <a@b.c>', 'Bob <b@b.c>' ]`],
  [() => authors(`commit 43d4551e7c19f51d30e71b35009437c7ec6491f0\nAuthor: Ann <a@b.c>\ncommit 12\nAuthor: Bob <b@b.c>`), `[ 'Bob <b@b.c>' ]`],
  [() => authorsFile(`Author: Ann <a@b.c>`), String.raw`'# Authors ordered by first contribution.\n\nAnn <a@b.c>\n\n# Generated by tools/update-authors.js\n'`],
  [() => authorsFile(``), String.raw`'# Authors ordered by first contribution.\n\n\n# Generated by tools/update-authors.js\n'`]
]

for (const [call, expected] of [
  ...exported, ...headers, ...trailers, ...labels, ...spaces, ...emptyNames, ...brackets,
  ...emails, ...lineBreaks, ...matches, ...logs
]) {
  test(String(call).replace('() => ', ''), async () => assert.equal(await outcome(call), expected))
}
