Your work is committed as `wip-refused`, the branch of this folder. The main line has moved: `wip-stage2` holds the plug test (`npm run plug-test`, `docs/how-it-works.md`, the crew ready for a Mac) and `wip-refusals` (refusals of the restricted run recorded, relative links, steps that go on after a kill marked with `continued: true`). Merge `wip-stage2` into this branch with `git merge --no-commit`, and commit nothing yourself. Your side: GitHub's refusals are waited on, a verdict or merge that was reached stays, a pull request carries one `countersign: ` label, and SonarQube's NONE, WARN or an unreadable answer is waited on.

`README.md` is taken as it is on `wip-stage2`; your texts belong into `docs/how-it-works.md`. These are the sentences:

## Sentences for `docs/how-it-works.md`
That file, as it is in the main checkout now, also lacks last turn's sentences, so they're included here.

**Tools and services that don't work**
- Old: "The second time it is set aside without a verdict, tried again when the queue has been empty for a while, and otherwise by a later start of the same shift."
- New: "The second time it is set aside, tried again when the queue has been empty for a while, and otherwise by a later start of the same shift. A refusal by GitHub (404 and 422 too, and a fetch that it refuses) is waited for in the same way; only a pull request that GitHub doesn't have is an error in the crew. A verdict or a merge that was reached stays in the records, which name what is missing; the later start does only that."

**Errors in the crew**
- Old: "…recorded as "cannot tell: the crew failed on this one"."
- New: "…recorded as "cannot tell: the crew failed on this one". After a verdict, the verdict stays and the reason names the step that failed."

**Step 2**
- Old: "…and only accepts a result for exactly that commit."
- New: "…and only accepts a result for exactly that commit. Only OK merges and only ERROR is a refusal; any other status, such as NONE, and an answer that can't be read are no result."

**Step 5**
- Old: "Every pull request gets one label, `countersign: <verdict>`."
- New: "Every pull request gets one label, `countersign: <verdict>`; those of earlier reviews come off once it is on, and labels of others stay."

**Every action outside**
- Old: "…a comment with the action's ID, a merged pull request."
- New: "…a comment with the action's ID, the labels, a merged pull request."


`plug-test/gh.mjs` can't remove a label yet (`DELETE …/labels/<name>`); add that the way it does its other calls.

The marks (`continued`) and your `workflow.ts` touch the same step function; both have to survive, also for a last word after an error in the crew (`forcedReason`).

After the merge: type check, then `refused`, `workflow`, `infrastructure`, `restart`, `shift`, `report`, `standins`, `plug-checks`, one file at a time with `env -u TMPDIR`, then `npm run plug-test` once. End with what you had to decide and the results.
