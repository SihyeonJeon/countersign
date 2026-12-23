The crew's public comments print a command, for example on https://github.com/SihyeonJeon/mathjs/pull/1 and /2:

    node src/cli.ts reproduce 'runs/second-real/SihyeonJeon-mathjs-2'

The run folders of the two first shifts and of a restart drill are coming into the repository, unchanged: `runs/first-real/` (pull requests 1 and 2), `runs/second-real/` (2), `runs/drill/` (3 and 4), later `runs/night/`. Copies of the first three are in this checkout under `runs/` now, not yet known to Git; `runs/` is in `.gitignore`. Read them, never change them.

# 1. `reproduce` from a fresh clone

A judge who clones the repository and types that command has the run folder but not the state folder (`.countersign/` with the Git objects and the frozen settings), so it stops with an error. Make it work there: with Node, Git, npm and a network, without Tirion, `gh`, SonarQube or any account.

- When the state is there, everything stays as it is.
- When it isn't, take what the run folder records (base, head, the tests with their hashes, the pull request's repository and number, the saved verdict) and the rest from the target file in `targets/`. Fetch base and head from the public repository by the pull request's ref, or by commit where that is allowed; check that they are exactly the recorded commits. Install, run the recorded tests on both restricted as always, and print what `reproduce` prints. Work in a state folder of its own that doesn't disturb a crew.
- The records come from different versions (`replay.json` says `countersign-shift-v2` in the first shift). For this path the version of the workflow doesn't matter if the fields are there; refuse with a plain sentence when one is missing.
- Commits may no longer be the head of the pull request (our tests were pushed on top, or it was merged). They are still reachable through its ref.
- Say in one line at the start what it does and about how long it takes, and at the end compare with the saved verdict: the same results as recorded, or what differs.

Try it for real from a fresh clone in a temporary folder with the run folders copied in: pull request 1 of `first-real`, 2 of `second-real` and 3 of `drill`. Measure the time. Test it in `npm test` with local repositories.

# 2. Two flaws in the records' text, for later runs

- A report without differing results has a table row with three dashes ("| — | No differing observations recorded | — | — |"). Say it in a sentence instead of a table.
- `failures/*.log` is cut to a length first and cleaned of local paths afterwards, so the cut can leave half a path: `[local path cut]` followed by "[full output: 71090 bytes, cut here]". Clean first, then cut.

# 3. `runs/README.md`

A short page that says which folder is which. All on 23 December 2026, in UTC: `first-real`, a trial shift from 05:48:39 to 05:57:51 over pull requests 1 and 2; `second-real`, a trial shift from 06:27:28 to 06:32:52 over 2; `drill`, a shift over 3 and 4 from 07:38:04 to 07:48:13 in which a person killed the crew twice with `kill -9`; `night`, the unattended run, started at 08:17:52 (it is added after it ends; write the line so that it is true then, and leave the end time as `<!-- night-end -->`). Say what to open first in each, and give the `reproduce` command with what it needs and how long it took you. Then `.gitignore` has to let these four folders in and keep others out.

In the main `README.md`, put the `reproduce` command for pull request 1 right after the opening example, in one or two sentences: anyone can check that result themselves.

One test file at a time, `env -u TMPDIR`. Leave everything uncommitted. End with what changed, the three real runs with their times and output, and anything above you found wrong.
