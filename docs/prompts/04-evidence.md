This repository is Countersign, a code review tool: for each pull request it answers, with tests that were executed, whether the change keeps the behaviour of the code it touches. A plan from an earlier session is in [local path cut]; src/contracts.ts, src/source.ts, src/clerk.ts, targets/mathjs.json and package.json are the start of the build. Where the plan and this message differ, this message wins. Keep the code small enough to read in one sitting.

In this session build the evidence half: everything that takes a prepared checkout and test files and produces a verdict. The workflow, the command line and restart come next, in the same session.

How a review works
1. The Clerk finds the changed lines that hold code, on base and on head, and one or more small faults to plant on each (source.ts does this).
2. A test author (the Pinner, later) writes up to two test files against base: a public one that imports only the package's public entry, and a direct one that imports the changed module. They are ordinary node:test files: imports, a small outcome() helper, one test per input, `assert.equal(outcome(() => math.evaluate('1 + 1')), '2')`. outcome() returns util.inspect(value) or "throws Name: message".
3. The Referee, plain code, checks in this order and stops at the first problem with feedback a test author can act on:
   - only those files were added, nothing else changed;
   - the public file imports only node:test, node:assert (also /strict), node:util and the public entry, with no dynamic import, require or createRequire; the direct file imports a changed module;
   - the tests pass on base, twice;
   - they execute every listed base line;
   - every fault planted on base is noticed;
   - then the same files run on head. If an assertion fails there, the verdict is "changed".
   - If all pass on head: they execute every listed head line, and every fault planted on head is noticed. Then the verdict is "kept".
   A problem that remains after the repairs is "cannot tell", with the reason. Losing one level is allowed and recorded.

Faults
- A fault is noticed when a failing assertion shows a changed value. If a value was recorded and the code now merely throws, that says little, since a test without assertions would fail too. So: if a fault's only failures are of that kind, try its next alternative replacement; if it passes all tests, it is a miss and is reported with its exact location and text; if no replacement gives a changed value, record the line as "no value-changing fault possible", which counts against "kept".
- For a condition, forced true and forced false are two separate faults and both have to be noticed. The same rule on throwing applies, except that a recorded error turning into a value is a changed value.

Head outcomes
- Report every failing test: level (from which file it is in), name (the input), before, after. Before and after are the assertion error's expected and actual.
- A file that does not load on head: "the file no longer loads", the import that failed, and whether that was the public entry or an internal path. A file that exceeds the time limit: "hangs". These count as public only when the public entry itself failed.
- Every run has a time limit, and a run that exceeds it is ended together with its child processes.

In what is there already
- src/source.ts misses a base line when the change only inserts text into it: for `if (isNaN(x)) {` becoming `if (Number.isNaN(x)) {` the narrowed range on base is empty and touches no token. The line belongs in the list, with the fault on the expression at the insertion point. The same goes for a pure deletion on head.
- src/source.ts takes a removed line whose own text starts with `--` for a file header.
- src/clerk.ts reinstalls the dependencies on every checkout. Faults reset the checkout dozens of times, so install only when package.json or the lockfile differs from what was last installed in that folder, and let a reset for a fault restore just the source.

Write src/runner.ts (run tests, structured results from a small custom reporter, coverage), src/policy.ts (added files, imports), src/referee.ts (the sequence above, resumable per fault through ctx.activity), src/verdict.ts (the verdict and its Markdown report: verdict first, then what the change claims, then each difference with input, before and after and the command to reproduce it, then what was executed and which faults were planted, with their results). Change contracts.ts as you need.

Tests in test/, with node:test, on small repositories created in a temporary folder and hand-written test files: a difference visible through the public entry; one visible only on a direct call; a kept change; a line that was not executed; a fault nobody noticed; a fault that only throws; insertion-only and deletion-only lines; a pull request that only adds lines, reached and not reached; a file that no longer loads on head because of an internal path, and because of the public entry; a hang; an extra file; a public file with a second import.

`npx tsc --noEmit` and `npm test` pass at the end. Do not commit.
