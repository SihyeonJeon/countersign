import type { ClerkResult, Context, Evidence } from './contracts.ts'
import { closed, quote } from './runner.ts'

export const copiesHelp = `What helps against duplicated lines: put the calls into rows of a table with one loop, as described above, and write the recorded texts, and the strings inside the calls, as template literals instead of quoted strings.`

export function pinnerPrompt(ctx: Context, clerk: ClerkResult, feedback?: Evidence, attempt = 1): string {
  return `A pull request against this repository changes the lines in the diff below. This checkout is the code before that change.

Write tests that record what this code does today at the changed lines. They will be run again on the changed version to show whether its behaviour is still the same, so what matters is the range of inputs: work out who calls this code and which kinds of input reach these lines, including the kinds the surrounding code and its callers accept, and record what happens for each, whether a value or an error. Take the expected outcomes from running this checkout, also where its behaviour looks odd.

Two files, using node:test, node:assert/strict and node:util:
- ${ctx.target.publicTest}: through the package's public entry, ${ctx.target.publicEntry}. It imports nothing else from the project.
- ${ctx.target.directTest}: calling the changed module directly.
If the changed lines cannot be reached one of these ways, leave that file out and say why.

At most 150 inputs in the two files together: one for each kind of input that can take another path or give another kind of result at the changed lines, plus the edges between kinds. Not ten numbers that behave alike, and no generated product of all combinations. For each ? :, &&, ||, ?? and ?. in a changed line, include inputs for each side: some where every condition or operand decides the result, and some where what stands before ?? or ?. is null or undefined and where it isn't. For a default value, include a call that leaves the value out. For each comparison in a changed line, include the value exactly at the limit and the ones just below and just above it; for each other number there, an input whose result would differ if the number were one more. ${ctx.target.directTest} only holds what the public entry cannot reach or does not show.

Write the inputs as rows of one or a few arrays, with a comment that says what each group is. A row is the call, as an arrow function, and its recorded text. One short loop makes a test per row and takes its name from the call's own source, so that the call is written once, as a person would type it:

// strings that hold a number
const strings = [
  [() => f(\`2\`), \`3\`],
  [() => f(\`2\\n\`), String.raw\`'2\\n1'\`]
]
for (const [call, expected] of [...numbers, ...strings]) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}

outcome() is a small function at the top of the file that returns util.inspect(value) or "throws Name: message"; each failing test becomes one line in a report with the input, the outcome before and the outcome after. Keep whatever runs the changed code inside the arrow functions: a file that fails while loading records nothing.

SonarQube's duplicate detection reads every '…' or "…" string as the same token, so ten or more neighbouring rows that differ only in such strings count as copies; template literals and numbers keep their text. Write recorded texts as template literals (String.raw where there are backslashes), and in a group of more than a few rows also the strings inside the calls.

The tests run restricted. They may read only this checkout; they may not read anything else (no home folder, no other process's environment), write files, or start processes or workers. What needs more gets ERR_ACCESS_DENIED. Every such refusal is recorded, also when the code or the test catches the error, and tests with one are not accepted. Do not use the network either.

Run them the same way, from the root of this checkout: node --permission ${closed.join(' ')} --allow-fs-read="$PWD" --test --experimental-test-isolation=none ${[ctx.target.publicTest, ctx.target.directTest].map(quote).join(' ')} (omit the path of a file you leave out). They have to pass here. Add only these two files.

Changed lines the tests have to execute and check: ${JSON.stringify(clerk.lines.filter(l => !l.unrunnable))}

${clerk.diff}
${feedback ? `\nRepair ${attempt - 1} of 2. The Referee measured:\n${feedback.feedback}\nExtend or correct the tests to address this feedback. Keep the expected outcomes from this base checkout; do not adapt them to head.` : ''}`
}
export function claimPrompt(clerk: ClerkResult): string {
  return `In one or two sentences, state what this change claims to do and which functions it names. Use only this commit message and diff. Write only what they do say: leave out anything you could not see or determine, and do not describe the diff itself. Do not decide whether the change is correct or whether behaviour is kept.\n\n${clerk.message}\n\n${clerk.diff}`
}
