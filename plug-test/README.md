# Offline practice desk

These stand-ins replace **only Tirion, GitHub and SonarQube**. The agents,
workflow journal, test runner, coverage, fault planting and verdict are Countersign.
No accounts, tokens or remote service are used. Requires Node 22.18+, Git and `ps`,
and Countersign's already installed dependencies.

## The two commands

`npm run plug-test` (`plug-test.ts`) builds a desk in `run/`, kills the crew at four
known moments and checks the records (`records.ts`, `checks.ts`). `npm run practice`
(`practice-run.ts`) is a slower shift in `practice-run/` to kill by hand. `desk.ts`
holds what both share. In `settings.json`, `held` names single answers that take
longer, such as `"push 1": 60`, so that a kill lands while the crew waits for it.

## Check the stand-ins

From the Countersign checkout:

```sh
node --test test/standins.test.ts
```

The suite builds repositories in temporary folders, checks all outside interfaces,
and executes `node src/cli.ts review` for each PR with concrete test paths. It also
checks a completed review is replayed without another Tirion call. There is no
crew start/kill driver in it; `npm run plug-test` is that. This suite is not itself proof of
the full queue/Gatekeeper's kill-at-any-instruction promise.

## Build a desk

```js
import { buildPractice } from './plug-test/practice.ts'
const desk = await buildPractice('/absolute/path/to/empty-folder', 9000)
// desk: dir, repository, targetFile, shiftFile, pulls
```

The result contains `github.git`, `github.json`, `github-record.log`,
`settings.json`, `sonarqube.mjs` (starts the gate for this desk), a working
`parcel/` checkout, and absolute-path target/shift
files under `targets/` and `shifts/`. All PRs start from the same fixed base;
merge 1 then 3 to move main, then 7 conflicts with 3. Fixture commit identities,
dates, modes and contents are fixed. Building does not require GitHub.

Set `TIRION_HOME` and `COUNTERSIGN_PRACTICE` to the desk's absolute folder when
launching the crew. Start the gate separately with:

```sh
node /absolute/path/to/desk/sonarqube.mjs --port 9000
```

The target's `"standIn": true` tells the reports that there are no pages to link to
and no originals, and that a `reproduce` command is typed in the clone's top folder.
It already selects the Tirion/GitHub commands. Its numbered test paths
are for the queue interface: the current single-review command needs a target
per PR with `{number}` replaced, as the tests demonstrate. Adjust
`tirionSeconds`, `gateSeconds`, `answerSeconds` in `settings.json`; tests use
near-zero waits. Normal defaults leave windows for interruption. The gate binds
only 127.0.0.1 and exits after 15 idle minutes.

## What is deliberately simulated

* Tirion copies handwritten ordinary tests from `answers/N/V/`. PR 1's first
  public test has an unused local binding; S1481 feedback selects its repair.
  PR 6 has three distinct attempts that miss the diplomatic branch. PR 4 needs
  no answer because the real Clerk rejects its documentation-only diff.
* PR 1 drops a string conversion that `Number.parseInt` makes anyway, so weights
  stay the same. PR 2 drops the number conversion before `Number.isNaN`, so
  `'heavy'` and `undefined` stop being invalid. The old code has no finding.
* GitHub serializes state writers, persists effects before answer delays,
  maintains pull refs after pushes, makes real two-parent merge commits and
  checks expected head/base refs atomically. A pending-merge journal adopts a
  committed merge if interrupted before JSON publication. Ref reconciliation
  adopts a push interrupted before its hook published state. `github.json`
  includes the event ledger; the readable log is rebuilt from it on recovery.
* The gate inspects pushed test bytes, not PR numbers. Its S1481 detector is a
  deliberately limited lexical check for simple const/let/var bindings, not a
  general JavaScript analyzer. No hotspots are synthesized. Until an analysis's
  delay expires, every endpoint continues to describe the earlier analysis.
* Executable stand-ins have the required shebang first, followed immediately by
  their replacement/real-crew declaration. Other stand-in files declare it on
  line one.

Expected review outcomes: 1 kept, 2 changed/public, 3 kept, 4 out of scope,
5 changed/public, 6 cannot tell after three attempts, 7 kept in isolation,
8 changed/direct only. “Kept” is the real crew's bounded evidence for these
inputs, not universal mathematical equivalence.
