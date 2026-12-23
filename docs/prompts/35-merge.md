Your work is committed here. Two branches from the other sessions have to come in; merge them one after the other with `git merge --no-commit`, and commit nothing yourself.

First `wip-refusals`: refusals of the restricted run are recorded, relative links become plain words, and a step that goes on after a kill says so. What matters for you:

- a continued step still has the event `start`, but its message is `<step> continued` and its data has `continued: true`; the Pinner's also has `left`. A check that counts `pinner started` finds one after a kill, not two. Adapt the plug test's checks and records, so that "taken up again" is read from that mark, and the README's excerpt if it no longer matches what the crew prints. A step that starts again after its `done` must still fail the check.
- its changes to `README.md` belong into `docs/how-it-works.md` now.
- its `withoutPaths`, `runner.ts` and your Mac changes touch neighbouring lines; both have to survive.

After the merge: type check, then `plug-checks`, `mac`, `workflow`, `evidence`, `intake`, `restart`, `shift`, one file at a time with `env -u TMPDIR`, then `npm run plug-test` once. End with what you had to decide and the results.
