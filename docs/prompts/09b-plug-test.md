`main` is ff48c4c now, and the crew works on the real services from it: a real pull request was reviewed, its tests refused by SonarQube, rewritten, accepted and merged. This folder is ahead of it by contractions in all generated texts and one closed hole. The machine is short of memory for your sessions: one test file at a time, `env -u TMPDIR`, no whole suites; those run on GitHub now, on Node 22.18.0 and 24, through `.github/workflows/test.yml`. SonarQube checks everything: no program by bare name (S4036), no path straight from the command line (S8707), no regular expression that can backtrack over outside text (S8786), no world-writable folder used directly (S5443), `Number.NaN` and friends (S7773). Texts for people use contractions.

The bundled repository and its stand-ins have arrived in `plug-test/`; read them. Now the two commands a judge will use.

# `npm ci && npm run plug-test`

A stranger who knows nothing about us clones the repository, runs this, and after about two minutes can say for themselves whether the crew survives having its plug pulled. No accounts, no keys, no network. Everything except the three stand-ins is the code the night runs, started the way the night starts it: `node src/cli.ts shift`.

It builds the practice repository in a fresh folder `plug-test/run/` (ignored by Git, emptied at each start, left there afterwards for reading), starts the SonarQube stand-in on a free port, and starts a shift over pull requests 1, 2, 3, 4 and 7. Then it pulls the plug with SIGKILL on the crew process, four times, each at a moment it can prove it was in:

1. while Tirion is writing the test files (one written, the second not);
2. after the push reached GitHub and before the crew heard back;
3. after a comment was posted and before the crew heard back;
4. after a merge was done and before the crew heard back.

Kill only the crew itself, so that whatever it leaves running is really left over. After each kill start the same command again. Once, while the crew is running, start a second one on the same state and show that it refuses.

While it runs, show the crew's own log lines as they come, and between them, clearly set apart, what the test does: `── pulled the plug (kill -9 4711) while Tirion was writing the tests for 1 ──`. At the end, the checks, one line each with what was seen, not only a tick:

- every pull request has the expected verdict and outcome;
- no step that had finished was started again (from the JSON events: for each pull request, step and attempt, no `start` after its `done`);
- each finished Tirion call was made once (from Tirion's own call log, not ours); the interrupted one was continued;
- on GitHub each push, comment, label and merge exists once (from GitHub's own record and from the repository itself);
- the leftover Tirion was ended before a new one started, and nothing of ours is still running at the end;
- each of the four kills shows in the log with where it went on;
- nothing was merged without a gate that was OK on exactly the merged commit;
- the second crew was refused.

Then `PASS` or `FAIL`, the time it took, and the paths of the three files worth reading: the crew's log, GitHub's record, one report. Exit code 1 on any failure, and also when a kill didn't land where it was meant to: a check that didn't test anything must not pass. The checks are functions over the records in a file of their own; test in `npm test` that each of them fails on a record with that one thing wrong (a second push, a repeated step, a merge without a gate, a leftover process, a missing kill).

If the run shows a fault in the crew, fix the crew, not the check.

# `npm run practice`

The same practice repository with all eight pull requests and slower stand-ins, so that the shift lasts four to five minutes and the judge can kill it whenever they like. It prints the crew's process ID and the exact `kill -9` line, then the crew's log as it happens. Running `npm run practice` again continues; `npm run practice -- --fresh` starts over. The judge may just as well kill everything at once, the SonarQube stand-in and this script included, and the same command must still continue; the stand-in then comes back on the same port. When a shift is finished, say so and where to look. Folder `plug-test/practice-run/`.

# README

Put "Pull the plug yourself" near the top: the two commands, what is real and what stands in for what, what to look for in the log (a short real excerpt from your own run, with a kill in it), and where GitHub's record is. A judge reads this section first, so write it for someone with five minutes. Then read the whole README as that person would and cut or reorder what gets in the way; the details of the design can move to `docs/how-it-works.md`.

Run `npm run plug-test` three times in a row; it has to pass each time in under two and a half minutes on this machine. If it is slower, find out where the time goes before shortening anything: the stand-ins' waits only need to be long enough for a kill to land. Run the type check and all tests. End with the timings, what you left out, and anything in this text you found wrong.

Changes to the text above: for the tests don't run `npm run plug-test` three times in a row if the machine is so busy that it can't be under two and a half minutes; say what you measured and at what load. "Pull the plug yourself" in the README also says in one sentence what the crew has done on the real services so far, with the links: https://github.com/SihyeonJeon/mathjs/pull/1 (behaviour changed: `math.evaluate('sqrt(-4) & 3')` gave NaN, now throws) and https://github.com/SihyeonJeon/mathjs/pull/2 (SonarQube refused our tests, a second shift with the corrected test writer replaced them, the gate was OK, merged). Leave everything uncommitted.
