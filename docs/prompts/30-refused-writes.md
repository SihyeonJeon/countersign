This worktree is on the crew's newest version. Another session is working on `plug-test/`, `package.json`, `README.md` and small places in `src/log.ts`, `src/state.ts` and `src/workflow.ts` in a different folder; keep your changes there small, so that both merge.

# What was observed

With a GitHub stand-in that answers 404 or 422 **every time** on one kind of call (a separate checker measured it on the shift, pull request 2 changes behaviour, pull request 12 keeps it):

- label refused: pull request 12 was tested, accepted by SonarQube and **merged**, and then the shift recorded "cannot tell: the crew failed on this one" for it and posted the comment "The tests couldn't establish whether this change keeps behaviour" under a merged pull request. Pull request 2, with a finished verdict "changed", also ended as "cannot tell".
- comment refused: pull request 2 ended as "cannot tell", with that label, although its verdict was "changed".
- the pull request itself unreadable: both ended as "cannot tell" with that comment.
- a later start, when GitHub worked again, left all of these as they were.

With 403 or a 502 page every time, the same shift behaved well: no verdict is rewritten, the pull request is set aside, a later start finishes it.

Where it comes from: `Forge.api` turns 404, 410 and 422 into a plain error (and `ourComments` does it for NOT_FOUND). In `shift.ts` a plain error counts as an error in the crew; after the second one `failureReason` starts a new review with `forcedReason`, whose verdict is "cannot tell". Check this yourself before you change it.

# What has to hold

1. A refusal by GitHub, whatever its status, is a state to wait in, and the crew says so. It uses the existing path: a few tries, then to the end of the queue, then set aside and tried again later or by a later start. A refusal that may be this request's own doing isn't waited for as long as a service that is away; the code has that distinction already (`unclear`). GitHub's 405 and 409 on a merge stay what they are.
2. A verdict that has been reached is never replaced. That also covers a real error in the crew after the verdict (test it by making a gate step throw): the last word is then said with the verdict that was reached, and the reason names which step failed. "cannot tell: the crew failed on this one" is only for a pull request without a verdict.
3. What is recorded and what is written on GitHub never contradicts the pull request: a merged one is recorded as merged, with its merge commit, even when its label or comment is missing; no comment is posted that says something else. A pull request that is set aside records what is true so far: its verdict if there is one, `merged` if it was merged, and what is still missing with GitHub's own words. Today `outcome.json` says `verdict: null` there.
4. A later start finishes what is missing (the label, the comment) once, repeats no finished step, no push, no merge and no Tirion call, and then records the pull request as finished.
5. The shift's log, its last lines and the morning report say it in plain words, for example "merged; the label is still missing: GitHub: Not Found". Look at how `report.ts` counts a pull request that is set aside, so that a merged one counts as merged there.

Don't add a second waiting mechanism or a new state if an existing one carries it. Prefer less code to more.

# Tests

Use the existing GitHub stand-in in the tests. Cover: label refused always with 404 and with 422 for a merged and for a changed pull request; comment refused always; the pull request unreadable always; each followed by a later start with GitHub working, checking the effects on GitHub (each once) and the recorded outcome; one crew error after the verdict. The machine is short of memory: one test file at a time, `env -u TMPDIR`, no whole suite.

SonarQube checks all code here: no program by bare name (S4036), no regular expression that can backtrack over outside text (S8786), no nested ternaries beyond what's there, no duplicated blocks in tests (write them as tables).

Leave everything uncommitted. End with: what caused each observation, what you changed and why there, test results, and anything above that you found wrong.
