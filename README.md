# Countersign

Countersign reviews a pinned pull-request revision with **executed behaviour evidence**. Tirion writes ordinary `node:test` characterization tests on base. Plain code checks their scope, runs them twice on base, measures changed-line coverage, and plants small faults to check that assertions notice changed values. The same frozen tests then run on head. Matching head observations also need head coverage and fault evidence.

Results are **changed**, **kept**, **cannot tell**, or **out of scope**. `kept` means that the same tests gave the same results on base and head, every changed line that holds code ran, and a fault planted on each of those lines was noticed. When one test level is omitted, the report says which. When head matches base but the only faults possible on a changed line throw, the verdict is **cannot tell**.

## Run a review

Requires Node **22.18+**, Git, npm, `ps`, and an installed, configured Tirion. Install Countersign's dependencies with `npm ci`, then:

```sh
node src/cli.ts review --target mathjs Atharva2026/mathjs#4
```

The target file `targets/mathjs.json` defines the repository, base branch, dependency installation, public entry, permitted test paths, scope and limits. `--target path/to/target.json` also works. A repository can be a local path or `file:` URL with `refs/heads/<branch>` and `refs/pull/<number>/head`; this works without GitHub.

```sh
node src/cli.ts review --target mathjs --state .countersign --run trial Atharva2026/mathjs#4
```

`--run` defaults to the UTC date. `--state` defaults to `.countersign/`. The first invocation freezes the target settings and resolved executables for that review. `target.binaries` can override `git`, `node`, `npm`, `ps` and `tirion`; `COUNTERSIGN_TIRION` selects a different Tirion unless the target overrides it. Executables are resolved once to absolute paths. `timeoutMs` bounds each target command/test file; optional `agentTimeoutMs` bounds a Tirion call (default 15 minutes).

Tirion uses your HOME, PATH and optional TIRION_HOME. Target commands receive a small environment and a disposable HOME, without your ambient credentials. Target code and the Pinner run on the local machine, so use a dedicated worker that holds no valuable secrets. Network access and installation must be permitted by the execution environment. No push, merge or PR comment is made.

## Continue after stopping

Run **the same command again**. The pinned base and head stay fixed across a restart, even if the PR moves. A completed review prints its saved result without running its steps again. Use a different state folder for an intentionally fresh review.

One crew owns a state folder. A second start names the live owner and exits. A dead owner is taken over. Recovery checks child PID, start time and command using `ps`, finds the review's session IDs as a fallback, ends surviving process trees, and removes Git locks only inside Countersign's repositories. It never deletes a Tirion session lock. SIGINT/SIGTERM stop children and leave the review resumable; SIGKILL/power loss is detected on the next launch.

One Omega workflow per review runs:

```text
clerk → claim → pinner → tests → base → base-faults → head → head-faults → verdict
```

Each node occupies its own round, saved synchronously through `createWorkflowCheckpointer` and `SqliteWorkflowRunStore`. Every failed check can loop to Pinner, with **two repairs total**, using `workflowLoopEdge`. Individual completed runs and faults are committed to Omega's SQLite task journal. An unfinished activity may repeat; a committed one is replayed. The claim is advisory, is never supplied to Pinner, and may be missing after one retry. Pinner repairs reuse one Tirion session. An interrupted call also resumes that session without consuming a repair: its two permitted test files are retained, everything else is reset, and the prompt lists which files survived and asks Tirion to finish them. Both agents run in the isolated base checkout, not Countersign's own project folder.

## Find the evidence

```text
runs/<run>/crew.log                 aligned prose, UTC day headers
runs/<run>/events.jsonl             full structured events and guarded commands
runs/<run>/<owner>-<repo>-<number>/
  verdict.json                     measured decision and evidence
  report.md                        minute-long reading view and one replay command
  diff.patch, clerk.json            pinned scope and line inventory
  public/direct test files          exact accepted test bytes
  tests/<fingerprint>/              immutable accepted versions
  failures/                        output of failed runs/faults
  calls/                           per-call result, timing, usage and model
  replay.json                      relative state locator and test hashes
.countersign/                      checkouts, sessions, process identities,
                                   frozen requests, content-addressed evidence
                                   objects and compact Omega SQLite checkpoints
```

The report puts public differences first, one row per input, then execution counts and a compact fault table. Full test names, commands and changed-file coverage remain in verdict.json. Coverage is collected in the plain runs only. Checkpoints and the activity journal carry artifact references instead of copying test output and coverage; keep the state objects with the SQLite files. Omega uses focused imports and parsing runs in short-lived helpers to keep the crew's memory bounded. Short Git commands run directly without process sampling or command events; Tirion, installs and tests retain the child guard.

Reports and logs use relative paths and redact home/account paths. Private process records retain exact commands for identity checks. Per Tirion call, logs/artifacts record wall time, model steps (requests), tokens in/cached/out, model and sampled peak process-tree RSS in KiB. Missing usage is `null`, not a made-up zero. Event words are `start`, `done`, `skipped`, `retry`, `crash`, `resume`, and `verdict`.

To rerun the frozen tests on separate base/head checkouts and print differing inputs side by side:

```sh
node src/cli.ts reproduce runs/<run>/<owner>-<repo>-<number>
```

Keep the state folder as well as the report directory: reproduction needs the pinned Git objects and frozen configuration. Modified published tests are refused by their recorded hashes. Reproduction also takes the state lock.

## Tests

```sh
npx tsc --noEmit
npm test
```

The offline suite creates small temporary Git repositories and handwritten test cases. A scripted executable in `test/scripted-tirion.mjs` goes through the **real Omega agents and CommandSubagentRunner provider**; verdicts, coverage and fault results still come from the real code. Tests cover all outcomes, repairs, scope/import violations, load failures, timeouts/child cleanup, competing crews, SIGTERM, and deterministic SIGKILL/restart barriers during Tirion and between faults. Files run side by side, and independent workflow cases overlap two at a time. The suite also checks preserved interrupted work, report size, changed-file-only coverage, checkpoints below 100 KB, crew RSS below 450 MiB and checkpoint pauses below a second.

An explicit **online**, plain-code Clerk smoke check fetches mathjs PR 4 and inventories its diff, lines and faults without starting either agent or running a review:

```sh
node test/check-mathjs.ts https://github.com/Atharva2026/mathjs.git
```

Its result is `.countersign/clerk-smoke/summary.json`. It is deliberately excluded from `npm test`. If the refs were fetched separately into that mirror, add `--fetched` to perform only the offline inventory, without another network call.

Licensed under Apache-2.0; see `LICENSE`.
