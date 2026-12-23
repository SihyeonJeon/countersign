This folder is at main now, with your faults for each side of a branch. An independent check found two places where the Referee's own accounting is untrue. Both let a behaviour change through as "kept", and both must be closed. You have about 25 minutes for the two together, tests included.

# A. Lines dropped as "no code" although their text counts

`changes` in `src/source.ts` cuts the two versions of a changed line down to the characters that differ, and drops the line when those characters alone hold no token. When the difference sits inside a string, a template literal or a regular expression and is only white space, or begins with `//`, it is taken for white space or a comment. The line then gets no test requirement and no fault, the Pinner never hears of it, and the report still says "Every required line reached". A pull request of only such a change ends as "out of scope: source changes contain no executable code".

Wanted: whether a changed line holds changed code is decided from the tokens of the whole line in both versions. The text of a string, a template (also a piece of one over several lines, a blank line in it included), a regular expression and JSX text counts as code. Only these stay "no executable code": differences in comments, white space between tokens, and syntax that is only types. The parsed tree knows this better than a scan of one line on its own (`changedTokens` in `src/branches.ts`): one line inside a long template or a block comment looks like something else when it's scanned alone. Base and head each have their tree.

Such a line needs the same as any other: execution on both sides, a fault that a test notices, and a place in the Pinner's list. Check that the faults planted there are sensible, for a template with a changed blank as well.

Tests from the cause: each kind of literal, with a difference of one blank, with one that begins with `//` or `/*`, a template over several lines, a regular expression with a changed blank; the real cases that stay out of scope: a comment changed, added, removed, inside and after code, indentation, blanks between tokens, a type annotation. And one through the whole evidence step: a changed blank in a string on a line no test reaches, beside a harmless rewrite, must not end as "kept".

# B. Changed files nobody looked at

`inventory` in `src/clerk.ts` takes `.js`, `.ts` and similar files, minus the target's `excluded`. A pull request that rewrites a source file harmlessly and also changes a JSON file which that source imports was "kept" and merged; the report counts the source lines and doesn't mention the other file.

Wanted:
- Every changed file of a pull request appears in its report and in `verdict.json` with what the crew did with it: checked, no executable change, excluded by the settings, documentation, or not checkable. The crew's own earlier tests aren't part of the change, as today.
- A changed file that is neither checked, nor `excluded`, nor plain documentation, makes "kept" impossible: the verdict is "cannot tell" and names the file. "changed" stays "changed" with the file listed, because that finding is true either way. "out of scope" stays what it is; it's never merged.
- My proposal for the rule, change it if you find a better one and say why: documentation is `.md`, `.markdown`, `.rst`, `.txt`, and files named LICENSE, AUTHORS, CHANGELOG, HISTORY, NOTICE and the like, case ignored, unless a source file of the checkout names it in an import or in a string (then it can matter). Everything else outside `excluded` isn't checkable: JSON, YAML, `package.json`, lock files, `.wasm`, shell scripts, binary files, a file with only its mode changed if that's executable code. Deleted and renamed files count under both names.
- No Tirion time is wasted where the end is settled: decide where it stops. If the Pinner still runs, it must be because "changed" is possible.
- The morning report and the comment on the pull request name the file in the reason, in words like the other reasons.
- Records of older runs have no such list: reports and `reproduce` over them stay exactly as they are.

Tests: the JSON case through the whole evidence step; each status once; the plain documentation case still "kept"; an old record.

# Both

- `docs/how-it-works.md`: correct what these two change, in "What a verdict means" and where the files of a run are listed. `README.md` stays.
- The verdicts of the plug test and the practice shift stay the same, and so do those of the recorded runs. If one would change, tell me which and why instead of adapting it.
- `src/evidence`-like code is in `src/referee.ts` and `src/verdict.ts`. SonarQube: functions under a cognitive complexity of 15, no nested conditional expressions, no slow regular expressions.
- Run at the end, two at a time: `source`, `evidence`, `workflow`, `report`, `reproduce`, `shift`, `standins`, `infrastructure`, `intake`; the type check; `npm run plug-test` once. If something needs network or a local `git push`, run it outside the sandbox as before.

Uncommitted. At the end: the exact rule for files, what you decided where I left it open, the results, and anything you found wrong, also in this text.
