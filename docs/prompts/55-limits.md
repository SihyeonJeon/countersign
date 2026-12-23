Write `docs/limits.md`: when a verdict of this crew can be wrong or unhelpful. The reader is a maintainer who decides whether to let it merge at night. Link it from the README's sentence on what a "kept" verdict covers, and from "What a verdict means" in `docs/how-it-works.md`.

**1. When "kept" can be wrong.** One short example per kind, which you make up and have run yourself in this checkout: the change, the tests that were accepted, the verdict, and the input that would have shown the difference. Candidates, each only if you can show it with today's code:
- a line of only brackets, commas or semicolons, such as a `}`, that moves past an unchanged line, beside another harmless change;
- a file that's documentation by its ending and still read by code that puts the name together or reads the whole folder;
- conditions reordered or combined where every side was tested and the combination wasn't;
- other kinds of input: text where a number is expected, `null` against `undefined`, BigInt, fractions, unusual white space, `.sort()` without a compare function;
- an effect besides the result, written inside the returned expression: a global, a caller's list changed in place;
- a `try` on one line, a loop without a round, a default that callers may pass.
- **three kinds that another session may close tonight:** a comparison used as a value or in a callback (`list.filter(n => n < 0)`), a moved limit (`>` to `>=`), a changed number (`Math.min(…, 100)` to `1000`, `% 1000`, `.slice(0, 30)`). Give each an example of its own under one heading of their own, last in this section, so that heading, examples and test lines come out in one cut or stay.
If one of them ends as "changed" or "cannot tell" today, leave it out and tell me.

**2. When a harmless change ends as "cannot tell".** The same way: a renamed parameter, `var` to `const`, `catch (e)` to `catch`, `else` removed after `return`, an `if` chain to `switch`, `let` with `if` and `else` to `? :`; redundant code taken away or added (a redundant `&&` or `?.`, an operand that can't decide, an unused variable), where the Pinner is asked three times for a test that no test can meet; a changed file the crew can't check. Say what it costs: a person looks, and nothing is merged wrongly.

**3. What the plug test shows and doesn't.** When a reader changes a practice pull request, the stand-in for Tirion copies the tests prepared for the original change. The verdict then rests on those tests and the Referee's faults.

Examples have to be repeatable by a reader: put them as small files under `examples/limits/` with one command that runs them all and prints a line per example with its verdict, so the page's claims can be checked, and one test in the suite that runs the same command and compares its output with the page. They run without Tirion, network or accounts, in under a minute. If that's too much machinery for what's there, say how you'd do it smaller.

Check "every changed line that holds code ran" and the sentences around it in `docs/how-it-works.md` against today's code, and correct them only if they're untrue.

Plain, short sentences, contractions, no apologies and no praise. A table where it helps. No local paths. The README gets no longer. Run the type check, the new test and `test/evidence.test.ts`. Uncommitted. End with the list of examples and their verdicts, and what you left out.


You have 40 minutes. Another session is changing `src/branches.ts`, `src/source.ts`, `test/source.test.ts` and `test/evidence.test.ts` at the same time in another checkout, so change nothing under `src/` and add no tests to those files.
