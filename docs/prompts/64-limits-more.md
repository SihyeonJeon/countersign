An independent check of main ran 62 changes of behaviour through the crew; 18 still end as "kept", none against what the page says, but some of a kind the page names only in its general sentence. Changes to `docs/limits.md` (and `examples/limits/run.ts` only if an example needs another file). You have 18 minutes. Another session is changing `src/`, `docs/how-it-works.md` and tests at the same time; leave those alone.

1. The opening reads like a complete list ("this page has the cases they don't catch"). Say that these are the kinds found so far.
2. New examples of "kept", one per kind, made up by you and run. The candidates, each only if it really ends as "kept" with today's code:
   - a regular expression that accepts more or less: the planted fault makes it match nothing or everything, any test notices that, and the line then counts as checked;
   - a call put into a chain that changes only some inputs (`.trim()`, `.toLowerCase()`, `.filter(Boolean)`);
   - an entry added to or changed in a table written on one line: on a line of its own an entry gets a fault, on one line the whole object does;
   - a function replaced by a nearly equal one: two ways of cutting a number to an integer that part above 2 ** 31;
   - `continue` for `break`, or the other way round;
   - `await` taken out of `return await` inside a `try` of several lines, so that `catch` no longer catches.
   If two fit one heading, put them under one. If a candidate ends as "changed" or "cannot tell", tell me and leave it out. The command must be able to run an async example; if today's `run.ts` can't, extend it in a line or two.
3. One line in the text: a comment in a source file that other code reads as text (a file loaded with `readFile`, a function's `toString()`) is treated as no executable change.
4. Harmless changes that end as "cannot tell", beyond those listed, each with an example: an import renamed to its `node:` form, an unused import removed, a calculation moved into a helper, a chain spread over several lines.
5. "At or just past the number" is being corrected in the code: beside `>` a test at the number itself can't notice one more, only the value just past it can. If the page says something of the kind, make it true. The printed reason in the row "buffer larger than it has to be" will change with that work; I'll tell you the new text, so leave that row.

The same form as now: bold name, diff, table row, all read by the command. Plain, short sentences, contractions, no apologies, no praise. Run `node examples/limits/run.ts`, `test/limits.test.ts` and the type check, one after the other. An unattended run is working on this machine, so nothing that keeps the processors busy on purpose. Uncommitted. End with the new examples and verdicts, and what you left out and why.
