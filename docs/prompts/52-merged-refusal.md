This checkout now has the new faults for each side of a branch (`src/branches.ts`, `docs/how-it-works.md`). On GitHub one test fails because of them, on both Node versions: `test/shift.test.ts`, "a merged result that asks for what the restriction refuses, and catches it, is not merged":

    fault not noticed: head h.js:2: "x < 0 && process.getBuiltinModule('fs').promises.readFile('/etc/hostname').catch(() => 0)" -> "x < 0": `process.getBuiltinModule('fs').promises.readFile('/etc/host…` never decided a result

The rule is right there: the pull request's own tests never show the new operand deciding. The test wants to reach something else, the refusal that shows only in the merged result. Change the made-up pull request in the test so that it gets as far as the merge check under the new rule, and still tests exactly that: the pull request alone passes with no refusal, the merged result asks for something refused and catches it, and it isn't merged. Don't weaken the rule or what the test asserts.

Then run the whole of `test/shift.test.ts` and `test/infrastructure.test.ts` once each. Uncommitted, a few lines at the end.
