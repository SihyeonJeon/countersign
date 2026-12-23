# Countersign

Countersign is a night crew for pull requests that promise to change nothing: clean-ups, refactorings, fixes for analyser findings. It finds out by **running code** whether behaviour stays the same. Tirion writes tests that record what the old code does, plain code checks that these tests are good enough to notice a change, and then the same tests run on the new code.

- **kept**: same results before and after. The tests are added to the pull request, and it's merged once SonarQube's gate is OK on exactly that commit.
- **changed**: some results differ. A comment shows which; a person decides.
- **cannot tell** or **out of scope**: it says why, and leaves the branch alone.

It works alone for hours, so it has to survive being stopped at any moment. You can check that yourself.

## Pull the plug yourself

You need Node **22.18+**, Git and `ps`. It was tried on Linux only. No accounts and no keys; after `npm ci`, no network.

```sh
npm ci && npm run plug-test
```

In about two minutes, a shift works through five small pull requests while the test kills the crew with `kill -9` four times: while Tirion is writing tests, and right after a push, a comment and a merge reached GitHub but before the crew heard back. Each time it starts the same command again. It ends with eight checks, each with what was seen, and `PASS` or `FAIL`. A kill that missed its moment counts as `FAIL`.

To pull the plug whenever you like:

```sh
npm run practice
```

This shift has eight pull requests and takes four to five minutes, longer on a busy machine. It prints the `kill -9` line to use from a second terminal. Run `npm run practice` again and it goes on, also after you killed everything at once. `npm run practice -- --fresh` starts over.

**What is real:** the crew, started as on a real night with `node src/cli.ts shift`; its journal, the test runs, the planted faults, the verdicts; and Git, with real commits, pushes and merges in a local repository. **What stands in:** three small programs in [`plug-test/`](plug-test/README.md). One plays Tirion and hands out prepared tests, one plays GitHub's API, one plays SonarQube with a single rule.

**What to look for in the log.** Here pull request 3 was merged and the crew was killed before it knew. The lines between ── are the test's, the others are the crew's log:

```text
08:20:54Z  parcel#3   Gatekeeper  start    merging b0026d2

── pulled the plug (kill -9 1667769) after 3 was merged, before the crew heard back ──

   GitHub recorded the merge at 08:20:55.088, and the crew's call was still open. […]

── started the same command again (process 1671610) ──

08:20:58Z  parcel#3   crew        crash    the crew stopped without warning during the merge
08:20:58Z  shift      crew        skipped  already finished: parcel#1, parcel#2
08:20:58Z  parcel#3   crew        resume   from the checkpoint before the merge
08:20:58Z  parcel#3   Clerk       skipped  already done: reading the pull request, claim
08:20:59Z  parcel#3   Gatekeeper  skipped  already there: merged as c42b79b
08:21:01Z  parcel#3   Gatekeeper  done     labelled "countersign: kept"
08:21:01Z  parcel#3   Gatekeeper  done     outcome: merged
```

(Left out: one long `already done` line, and at […] what was left running.) `crash` is the new crew noticing what happened to the old one, `resume` is where it goes on, `skipped` is work it didn't do twice.

**Where GitHub's record is.** `plug-test/run/github-record.log` is written by the GitHub stand-in, not by the crew: one line per push, comment, label and merge, so anything done twice would show there. The crew's log is `plug-test/run/runs/plug-test/crew.log`, and `report.md` beside it is what a person reads in the morning. For `npm run practice`, look in `plug-test/practice-run/` and `runs/practice/` in it.

**On the real services so far**, the crew found that [one mathjs pull request](https://github.com/SihyeonJeon/mathjs/pull/1) changes behaviour (`math.evaluate('sqrt(-4) & 3')` gave NaN and now throws), and merged [another](https://github.com/SihyeonJeon/mathjs/pull/2) after SonarQube had refused our tests, a second shift with the corrected test writer had replaced them, and the gate was OK.

## Review one pull request

This and everything below needs an installed, configured Tirion, and npm.

```sh
node src/cli.ts review --target mathjs SihyeonJeon/mathjs#1
```

`review` changes nothing outside this folder: no push, merge or comment. Its result is in `runs/<date>/<owner>-<repo>-<number>/report.md`. To run the same tests on both versions again and see differing inputs side by side:

```sh
node src/cli.ts reproduce runs/<run>/<owner>-<repo>-<number>
```

Keep the state folder as well as the report directory: reproduction needs the pinned Git objects and frozen configuration. Modified published tests are refused by their recorded hashes. Reproduction also takes the state lock.

`targets/mathjs.json` defines the repository, base branch, dependency installation, public entry, permitted test paths, scope and limits. The other options are in [how it works](docs/how-it-works.md#command-options).

**Pull-request code runs here.** Test runs can't read or write outside their checkout through Node's file functions or start processes, but the network stays open, and installing dependencies isn't restricted. Use a worker without valuable secrets, and a separate user or a container for code you distrust. [What a test run may do](docs/how-it-works.md#what-a-test-run-may-do) has the measured details.

## Leave it alone for a night

```sh
node src/cli.ts shift --shift night --run NAME [--state DIR]
```

works through a queue of pull requests, one at a time, and acts on the verdicts. The same command after any stop continues the same shift. `shifts/night.json`:

```json
{
  "targets": [{ "target": "mathjs", "pulls": "open" }],
  "hours": 6.5, "idlePollSeconds": 300, "minFreeMb": 1000,
  "publish": { "repository": "OWNER/REPO", "branch": "night", "everyMinutes": 30 }
}
```

- **Queue.** `pulls` is `"open"` or a list of numbers. After `hours` no new pull request is started; with `hours: 0` the shift ends when the queue is empty.
- **Services that are away.** When Tirion or GitHub doesn't work, the crew waits, says for what, and saves no verdict.
- **SonarQube's findings.** If they are in our tests, the tests are repaired, at most twice. If they are in the change, it stays unmerged.
- **Publishing.** `publish` is optional: it commits the run's log to a branch, after a scan for credentials.

A target needs these fields for a shift; `{number}` in the test paths is the pull request's number:

```json
{
  "publicTest": "test/countersign/pr-{number}-public.test.mjs",
  "directTest": "test/countersign/pr-{number}-direct.test.mjs",
  "pullRequests": { "repository": "OWNER/REPO", "command": ["gh"], "git": ["git"] },
  "commitAs": { "name": "NAME", "email": "ADDRESS" },
  "gate": { "url": "https://sonarcloud.io", "project": "KEY", "pollSeconds": 15, "waitMinutes": 4 }
}
```

The rules for waiting, merging and commenting are in [a shift](docs/how-it-works.md#a-shift) and [what the Gatekeeper does](docs/how-it-works.md#what-the-gatekeeper-does).

### The morning report

`node src/cli.ts report --run NAME [--published-list FILE] [--state DIR]` writes `runs/NAME/report.md` and `report.html`: what needs a person, what was merged, what went wrong and what it cost.
A shift writes both at its end. During the shift the command says up to which moment the report counts; a missing record is named in it.
`--published-list` sets authors' own lists of pull requests that changed results beside the verdicts.

## Bring a queue in

To review pull requests from somebody else's public repository, bring them into your own fork first. A person runs this once, before the night:

```sh
node src/cli.ts intake --target mathjs --from OWNER/REPO --dry-run
node src/cli.ts intake --target mathjs --from OWNER/REPO --pulls 4,7-12
```

Nothing is sent to the source, and the people behind the originals aren't notified. How each one is carried over is in [bringing a queue in](docs/how-it-works.md#bringing-a-queue-in).

## Continue after stopping

Run **the same command again**. When Tirion or GitHub doesn't work, `review` waits 10 and 30 seconds, then stops with exit code 75, says why, and saves no verdict; the same command continues. The pinned base and head stay fixed across a restart, even if the PR moves. A completed review prints its saved result without running its steps again. Use a different state folder for an intentionally fresh review.

One crew owns a state folder; a second one names the owner and exits. [After a stop](docs/how-it-works.md#after-a-stop) says how leftovers are found and ended.

## Tests

```sh
npm run typecheck
npm test
```

They run offline, and on GitHub with Node 22.18.0 and 24. [What they cover](docs/how-it-works.md#tests).

## Built with

- **Tirion 0.6.0** wrote the code: with `gpt-6.1-sol` through a ChatGPT sign-in for the commits up to `5d3d0ae`, the bundled repository with its stand-ins, and the first part of the queue and the Gatekeeper; with `claude-opus-5-6` through a Claude plan sign-in for `29c367c` and everything else after it.
- **Claude Code with Claude Opus 5.6** wrote the prompts given to Tirion, ran its sessions and the commands, and made the commits.
- **A separate Claude Opus 5.6 session** wrote the acceptance checks before the build and tests each named commit from a fresh clone.
- **Claude Fable 5.2** planned the entry and reviews each version.
- [Omega](https://www.npmjs.com/package/@future-agi/omega-core) runs the workflow and its checkpoints.

At run time the crew's two agents that use a model, the Clerk and the Pinner, call Tirion, and no other model.

Licensed under Apache-2.0; see `LICENSE`.
