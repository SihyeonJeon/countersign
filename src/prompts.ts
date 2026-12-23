import type { ClerkResult, Context, Evidence } from './contracts.ts'
import { quote } from './runner.ts'

export function pinnerPrompt(ctx: Context, clerk: ClerkResult, feedback?: Evidence, attempt = 1): string {
  return `A pull request against this repository changes the lines in the diff below. This checkout is the code before that change.

Write tests that record what this code does today at the changed lines. They will be run again on the changed version to show whether its behaviour is still the same, so what matters is the range of inputs: work out who calls this code and which kinds of input reach these lines, including the kinds the surrounding code and its callers accept, and record what happens for each, whether a value or an error. Take the expected outcomes from running this checkout, also where its behaviour looks odd.

Two files, using node:test, node:assert/strict and node:util:
- ${ctx.target.publicTest}: through the package's public entry, ${ctx.target.publicEntry}. It imports nothing else from the project.
- ${ctx.target.directTest}: calling the changed module directly.
If the changed lines cannot be reached one of these ways, leave that file out and say why.

One test per input, named as the call a person would type, comparing outcome(() => call) with the recorded text. outcome() is a small function at the top of the file that returns util.inspect(value) or "throws Name: message"; each failing test becomes one line in a report with the input, the outcome before and the outcome after.

The tests run restricted. They may read only this checkout; they may not read anything else (no home folder, no other process's environment), write files, or start processes or workers. A test that needs more fails with ERR_ACCESS_DENIED. Do not use the network either.

Run them the same way, from the root of this checkout: node --permission --allow-fs-read="$PWD" --test --experimental-test-isolation=none ${[ctx.target.publicTest, ctx.target.directTest].map(quote).join(' ')} (omit the path of a file you leave out). They have to pass here. Add only these two files.

Changed lines the tests have to execute and check: ${JSON.stringify(clerk.lines)}

${clerk.diff}
${feedback ? `\nRepair ${attempt - 1} of 2. The Referee measured:\n${feedback.feedback}\nExtend or correct the tests to address this feedback. Keep the expected outcomes from this base checkout; do not adapt them to head.` : ''}`
}
export function claimPrompt(clerk: ClerkResult): string {
  return `In one or two sentences, state what this change claims to do and which functions it touches. Do not decide whether it is correct or whether behaviour is kept. Use only this commit message and diff.\n\n${clerk.message}\n\n${clerk.diff}`
}
