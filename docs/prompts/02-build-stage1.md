Good plan. Build stage 1 now, with these changes. The aim is code a judge can read in one sitting, so choose the smaller version wherever the plan offers machinery; around 1,500 lines in src/ would be a good size.

Evidence
- No diagnostics inside the tests. The generated files may be merged into other people's projects and should look like tests a careful colleague wrote: imports, a small outcome() helper, one test per input with `assert.equal(outcome(() => …), "recorded text")`. Our reporter takes before and after from the assertion error's expected and actual.
- Faults: put them on the expression the pull request changes on that line, since that is the behaviour in question. For a condition plant two, forced true and forced false. For any other expression, replace its value with undefined. For a line whose changed part is a statement without a value, remove the statement. All planted faults must be noticed by a failing assertion. Record a line that holds code but offers no place for a fault; it does not block "kept" when the line was executed, and the report names it.
- Both levels where both exist. If the Pinner writes no direct file, or no public file, record that and what it said about it; coverage counts over what is there.

Running
- Judges use macOS as well as Linux, so process identity comes from `ps` (pid, start time, command), with no dependency on /proc. Resolve git, node, tirion and ps to absolute paths once, in one module, from configuration or known locations, and spawn those: SonarQube flags commands started through PATH.
- Child processes that run target code get a minimal environment (no tokens, a temporary HOME). Tirion gets HOME, PATH and TIRION_HOME.
- Use SqliteWorkflowRunStore for the workflow history if it works with the checkpointer: one file, and safe under kill -9. If not, the file store.
- The log people read is `runs/<run>/crew.log`: one line per step, UTC timestamp first, then the pull request, the role, what happened with its numbers, and who gets it next. The same events go to `runs/<run>/events.jsonl`. Each pull request gets `runs/<run>/<pr>/` with verdict.json, report.md, the test files, the diff and the failing output. `--run NAME` picks the folder; the default is today's date. The working state (checkouts, Omega stores) stays in `.countersign/`, ignored by git. runs/ is committed.
- Record per step: duration; for Tirion: wall time, requests, tokens in, cached and out, and the model name; and peak resident memory of the Tirion process tree if it is cheap to sample with ps.
- The product name appears in one place in the code (src/name.ts or package.json); it may change.
- License Apache-2.0, with LICENSE file and package metadata. README stays short for now: what it does, how to run a review, how to run the tests.

The Pinner's prompt: shorter, giving the material and the purpose and leaving the method to it. Use this, filled in:

  A pull request against this repository changes the lines in the diff below. This checkout is the code before that change.

  Write tests that record what this code does today at the changed lines. They will be run again on the changed version to show whether its behaviour is still the same, so what matters is the range of inputs: work out who calls this code and which kinds of input reach these lines, including the kinds the surrounding code and its callers accept, and record what happens for each, whether a value or an error. Take the expected outcomes from running this checkout, also where its behaviour looks odd.

  Two files, using node:test, node:assert/strict and node:util:
  - {publicTest}: through the package's public entry, {publicEntry}. It imports nothing else from the project.
  - {directTest}: calling the changed module directly.
  If the changed lines cannot be reached one of these ways, leave that file out and say why.

  One test per input, named as the call a person would type, comparing outcome(() => call) with the recorded text. outcome() is a small function at the top of the file that returns util.inspect(value) or "throws Name: message"; each failing test becomes one line in a report with the input, the outcome before and the outcome after.

  Run them with: {testCommand}. They have to pass here. Add only these two files.

  Changed lines that need to be executed and noticed: {lines}

  {diff}

A repair message says what the Referee measured (the failing output, the lines not executed, or the exact fault that no test noticed) and asks for the tests to be extended or corrected.

Tests: node:test, small bundled fixtures made in temporary git repositories, with a scripted `tirion` stand-in executable that goes through the real provider. Cover: a behaviour change found through the public entry; one visible only on a direct call; a kept change; a surviving fault that gets repaired; out of scope; `kill -9` during the Tirion step with a leftover Tirion process, then a restart that does not repeat finished steps; `kill -9` in the middle of the faults.

You can use the network for npm and GitHub. `Atharva2026/mathjs` is public: fetch `refs/pull/N/head`. Leave the real Tirion review of a mathjs pull request to me; check the Clerk part of it (fetch, diff, changed lines) yourself. Run `npx tsc --noEmit` and the tests, and finish when they pass. Do not commit; I will.
