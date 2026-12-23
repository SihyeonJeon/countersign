Your work on lines and files is committed and its pull request is being checked. One more step for the faults, with a hard end: you have 35 minutes, and what isn't green then stays out. So keep to the smallest version that does this.

An independent check found "kept" for behaviour changes whenever the accepted tests lacked the one revealing input, because no planted fault asks for that input. Three kinds:

1. **A comparison used as a value**, wherever it stands (`+ (n > 1000)`, an index, a callback's predicate): each comparison (`<`, `<=`, `>`, `>=`, `==`, `===`, `!=`, `!==`) that a changed line brings in or changes gets `true` and `false` in its place, like the condition of `? :` today. This includes a comparison inside a callback on the changed line. A side that decided no result gives "cannot tell".
2. **A moved limit:** `>` and `>=` swapped, `<` and `<=` swapped, so that a test at the limit is required.
3. **A number raised by one** (`100` becomes `101`; inside `Math.min(…, 1000)`, `% 1000`, `.slice(0, 30)`, a constant's declaration), so that a test at or just past the number is required. Only number literals a change brings in or whose own expression changed, not every number on the line. BigInt literals too (`5n` becomes `6n`). A number in a type or as a property's name doesn't count.

They go beside the others in `src/branches.ts`, with a reason in words like the ones there ("no test at the limit of `n > 1000`"). What can't be noticed by any test and is certain from the syntax in a line or two stays out. No fault twice; the time of a review matters, so where 1 is already covered by a condition's own `true` and `false`, nothing is added.

The Pinner's instructions: one sentence, the value at each limit and just past each number.

Conditions:
- The plug test and `npm run practice` end with the same verdicts as today. Where a new fault asks for an input, extend the prepared tests in `plug-test/`, never the rule.
- `reproduce` on every folder in `runs/` still gives the recorded result.
- Tests from the cause, small: each kind through `analyze`, and one per kind through the evidence step, "cannot tell" without the input and "changed" or "kept" with it.
- `docs/how-it-works.md`: one or two sentences.
- Tell me early, as the first line of your answer, if one of the three can't be done safely in this time; then leave that one out and finish the others.

Run at the end, two at a time: `source`, `evidence`, `workflow`, `shift`, `standins`, `reproduce`, `report`, `infrastructure`; the type check; `npm run plug-test` and `npm run practice` once each. Uncommitted. End with what is planted now, how many more faults the recorded mathjs reviews in `runs/` would get, what can't be noticed by any test, and the results.
