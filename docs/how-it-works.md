# How Countersign works

The details behind the [README](../README.md): the steps of a review, how it goes on after a stop, the commands and their options, what a shift and the Gatekeeper do, the morning report, what a test run may do, where the evidence is, and how a queue is brought in.

## What a verdict means

Countersign reviews a pinned pull-request revision with **executed behaviour evidence**. Tirion writes ordinary `node:test` characterization tests on base. Plain code checks their scope, runs them twice on base, measures changed-line coverage, and plants small faults to check that assertions notice changed values. The same frozen tests then run on head. Matching head observations also need head coverage and fault evidence.

Results are **changed**, **kept**, **cannot tell**, or **out of scope**. `kept` means that the same tests gave the same results on base and head, every changed line that holds code ran, and on each of those lines at least one planted fault that changes a value was noticed and none that changes a value was missed. Where a changed line brings in `if`, `? :`, `&&`, `||`, `??`, their assignments (`||=`), `?.` or a default value, or changes what decides there, each side gets a fault that only a test of that side can notice, except that a default value is only checked for the case where it's used; a side that decided no result in any test makes the verdict **cannot tell**. A comparison that the change brings in or alters needs a test in which it's true, one in which it's false and, for `<`, `<=`, `>` and `>=`, one exactly at the limit. A number is also planted raised by one: in `n > 5` or `n <= 5` only a value just above it, such as 6, notices that, in `n < 5`, `n >= 5` or `n === 5` the tests of the comparison already do, and anywhere else a test has to give another result when the number is one more. That holds for numbers that changed themselves or stand in a calculation, comparison or call that did. A loop, a `switch` or a `try` whose body stands on the same changed line isn't checked side by side, and no loop is checked for having no round. A changed line holds code unless both versions of the whole line differ only in comments, white space between tokens, or types: the text of a string, a template, a regular expression and JSX counts, and so does a line that stayed the same but became a comment. A line of nothing but round or curly brackets, also with a comma or semicolon among them, can't be run by itself and isn't required. A changed line of nothing but commas or semicolons can't either, but it can change a result, as a hole in an array or the empty body of a loop: equal results then end as **cannot tell**, and the reason names the line. Faults that only make the code throw or hang are left out of that count and listed as left out. When one test level is omitted, the report says which. When head matches base but no value-changing fault can be planted on a changed line, the verdict is **cannot tell**, without another call of the Pinner, because better tests cannot change that.

[When a verdict is wrong or doesn't help](limits.md) has examples of what these rules miss.

**Every changed file counts, not only source code.** Each one gets one of these in `report.md` and in `verdict.json` (`files`), a renamed file under both names; the crew's own earlier tests aren't part of the change:

- *checked:* `.js`, `.ts` and similar files whose changed lines have to pass the checks above.
- *no executable change:* such a file in which only comments, white space or types differ.
- *excluded:* under a path in the target's `excluded`.
- *documentation:* `.md`, `.markdown`, `.rst`, `.txt`, and names such as LICENSE, AUTHORS, CHANGELOG, HISTORY, NOTICE or README without another ending. If a source file outside `excluded` has the file's name in an import or a string, before or after the change, it may read it, and the file isn't checkable.
- *not checkable:* everything else, such as JSON, YAML, `package.json`, lock files, shell scripts, binary files, symbolic links and submodules; also a source file whose mode changed, one that was deleted without having held code, and every source file of a change beyond the limits.

With a file that isn't checkable, **kept** is impossible: equal results end as **cannot tell**, and the reason names the file. The Pinner still writes tests, because **changed** stays possible, and is asked again only for tests that fail on base or don't reach a changed line. No faults are planted then, since they only support **kept**. **out of scope** stays as it is.

## The steps of a review

One Omega workflow per review runs:

```text
clerk → claim → pinner → tests → base → base-faults → head → head-faults → verdict
```

Each node occupies its own round, saved synchronously through `createWorkflowCheckpointer` and `SqliteWorkflowRunStore`. Every failed check can loop to Pinner, with **two repairs total**, using `workflowLoopEdge`. Individual completed runs and faults are committed to Omega's SQLite task journal. An unfinished activity may repeat; a committed one is replayed. Each step's result is saved in that journal before the log calls the step done. After a restart such a step shows as `skipped`, never as started again. A step that was cut off has a second `start` event with `continued: true` in its data and the message `<step> continued`; the Pinner's also has `left`: whether its Tirion session was there, and which test files were and weren't. A second `start` without that mark would be a finished step repeated. After a repair for SonarQube the push and the gate run again as steps of their own: their events carry the number of the repair as `repair`. The Pinner's log line says in words what it goes on with, and the `verdict` line appears once per review. The claim is advisory and is never supplied to Pinner. If Tirion fails at it twice for a reason nobody recognises, the review goes on without it. Pinner repairs reuse one Tirion session. An interrupted call also resumes that session without consuming a repair: its two permitted test files are retained, everything else is reset, and the prompt lists which files survived and asks Tirion to finish them. Both agents run in the isolated base checkout, not Countersign's own project folder.

## After a stop

Run **the same command again**. When Tirion or GitHub doesn't work, `review` waits 10 and 30 seconds, then stops with exit code 75, says why, and saves no verdict; the same command continues. The pinned base and head stay fixed across a restart, even if the PR moves. A completed review prints its saved result without running its steps again. Use a different state folder for an intentionally fresh review.

One crew owns a state folder. A second start names the live owner and exits. A dead owner is taken over. Recovery checks child PID, start time and command using `ps`, finds the review's session IDs as a fallback, ends surviving process trees, and removes Git locks only inside Countersign's repositories, saying how many. It also removes the temporary folders of killed runs. It never deletes a Tirion session lock. SIGINT/SIGTERM stop children and leave the review resumable; SIGKILL/power loss is detected on the next launch.

## Command options

One review on its own, without a shift. Its result is in `runs/<date>/<owner>-<repo>-<number>/report.md`:

```sh
node src/cli.ts review --target mathjs SihyeonJeon/mathjs#1
```

The target file `targets/mathjs.json` defines the repository, base branch, dependency installation, public entry, permitted test paths, scope and limits. `--target path/to/target.json` also works. A repository can be a local path or `file:` URL with `refs/heads/<branch>` and `refs/pull/<number>/head`; this works without GitHub.

```sh
node src/cli.ts review --target mathjs --state .countersign --run trial SihyeonJeon/mathjs#1
```

Typed after the first example, this second one says that the review is already finished, where its files are, and that `--run trial` was ignored: a state folder holds one review per pull request, under the run name it began with.

`--run` defaults to the UTC date. `--state` defaults to `.countersign/`. The first invocation freezes the target settings and resolved executables for that review. `target.binaries` can override `git`, `node`, `npm`, `ps` and `tirion`; `COUNTERSIGN_TIRION` selects a different Tirion unless the target overrides it. Executables are resolved once to absolute paths. `timeoutMs` bounds each target command/test file; a test file that hits it runs once more alone with twice the limit, and only a second timeout counts as a hang; optional `agentTimeoutMs` bounds a Tirion call (default 15 minutes).

## A shift

A shift works through its queue one pull request at a time. The README has [a target file, a shift file and the command](../README.md#run-a-shift-on-your-own-fork); `--state DIR` chooses another state folder.

- **Queue.** `pulls` is `"open"` (open pull requests into the target's branch) or a list of numbers. The list is saved, and read again when the queue is empty; new pull requests join at the end. With `"open"`, a pull request that already has a `countersign: …` label from an earlier shift is not taken in, and the log says so once. To have one reviewed again, remove the label. A list of numbers reviews what it names, labelled or not. After `hours` no new one is started. With `hours: 0` the shift ends when the queue is empty. The log ends with one line per pull request.
- **Disk.** Under `minFreeMb` no new pull request is started; the crew looks again every five minutes.
- **Tools and services that don't work.** A Tirion usage limit, sign-in, connection, provider error, timeout or crash, and GitHub not answering, say nothing about the pull request: no attempt is used and no verdict saved, and the log says what the crew waits for. It waits 1, 2, 5, 10, then every 20 minutes. After three hours, or after three failures in a row that it doesn't recognise (timeouts and crashes included), the pull request goes to the end of the queue. The second time it is set aside, tried again when the queue has been empty for a while, and otherwise by a later start of the same shift. A refusal by GitHub (404 and 422 too, and a fetch that it refuses) is waited for in the same way; only a pull request that GitHub doesn't have is an error in the crew. A verdict or a merge that was reached stays in the records, which name what is missing; the later start does only that. An answer of Tirion that leaves no usable tests is an attempt.
- **Errors in the crew** are logged, tried once more, and recorded as "cannot tell: the crew failed on this one". After a verdict, the verdict stays and the reason names the step that failed.
- **Folders.** All reviews of a target share one mirror, one Pinner checkout and one Referee checkout. Each step puts its checkout into the right state first. The commits of each review stay in the mirror under `refs/countersign/<review>/`.

## What the Gatekeeper does

Plain code, in the same workflow after the verdict, with a checkpoint after each step:

```text
verdict → publish → gate → merge-check → merge → comment → label → outcome
             ↑        └→ sonar-repair (at most twice)
             └───────────────┘
```

1. A **kept** pull request gets one commit with the accepted test files on its branch, by `commitAs`, dated like the reviewed commit. Tests of ours that are on the branch from an earlier review aren't part of the change: the Clerk leaves them out, and the new ones replace them. If they are the same, nothing is pushed and the existing commit goes to the gate. Pushes are never forced. A branch that someone moved gets no push and no merge.
2. The crew reads SonarQube's gate, issues and hotspots, and only accepts a result for exactly that commit. Only OK merges and only ERROR is a refusal; any other status, such as NONE, and an answer that can't be read are no result. When duplicated lines fail the gate, it asks which files hold them. Findings in our tests, duplicated lines included, go back to the Pinner, at most twice, and the Referee checks the repaired tests from the start. Findings in the change itself are named, and it stays unmerged; when SonarQube doesn't show whose lines a failed condition is about, the reason says that.
3. If there is no result after `waitMinutes`, or the SonarQube project doesn't exist yet, the pull request is **parked**. The crew goes on with the next one, looks at the parked ones between pull requests and while idle, and continues when the result is there. The ones still waiting at the end have the outcome "kept, waiting for SonarQube"; a later start of the same shift picks them up.
4. If the target branch has moved, the crew builds the merge with its current tip and runs the tests of this pull request there, together with those of every pull request merged before. A conflict or a failing test means no merge. Then it checks both branches again and merges with the exact commit.
5. **changed** and **cannot tell** get one comment, and so does a kept one that wasn't merged. Differing results are grouped by the kind of result before and after, at most twelve groups; `report.md` starts with the same table, and `verdict.json` has it as `grouped`, counted over all results also when its own list is shortened. A pull request never gets a second comment: a later review updates the one that is there, also after a merge, and keeps what it said before as one dated line. Every pull request gets one label, `countersign: <verdict>`; those of earlier reviews come off once it is on, and labels of others stay. Out of scope gets the label only.

Every action outside is looked for before it is tried: our commit on the branch, a comment with the action's ID, the labels, a merged pull request. A crew killed after GitHub acted and before it heard back finds the result and goes on. Every text for GitHub, from the shift and from `intake`, passes one filter, `harmless` in `src/outside.ts`: `@`, `#n`, `GH-n` and links to pull requests, issues and commits, relative ones included, become plain words. The shift also removes this machine's paths. One gate, `sendable`, refuses to send anything that is still not clean.

## Access to GitHub

Calls to GitHub get the crew's full environment. `COUNTERSIGN_FORGE_PREFIX` puts words in front of each of them, for machines that hand out credentials per command; `{repository}` in it becomes the repository of the call. It is read at every start and never saved. Tirion, target code and the crew's own Git commands don't get it.

`node src/cli.ts recomment --run NAME OWNER/REPO#N` brings our comment on a pull request in line with the saved outcome of a finished review, for example one from before comments were updated. It needs the state folder of that run.

## The published log

`publish` is an optional field of the shift file:

```json
"publish": { "repository": "OWNER/REPO", "branch": "night", "everyMinutes": 30 }
```

With it, the crew commits `runs/<run>/` to that branch at the start, every `everyMinutes` between pull requests, and at the end. It works in a clone of its own under the state folder. Before each commit it scans the files for credentials and for this machine's home folder, user name and host name. A hit stops publishing, not the shift; the log names the file and the kind of thing. A failed push is tried again at the next interval.

## The morning report

```sh
node src/cli.ts report --run NAME [--published-list FILE] [--state DIR]
```

writes `runs/NAME/report.md` and `report.html`: what needs a person, what was merged, what went wrong and what it cost. A shift writes both at its end. During the shift the command says up to which moment the report counts; a missing record is named in it. `--published-list` sets authors' own lists of pull requests that changed results beside the verdicts.

The target file of the [practice repository](../plug-test/README.md) has the field `"standIn": true`. Its report says once that the repository, its GitHub, its SonarQube and Tirion are stand-ins, says that the crew is stopped on purpose, links only to files of the run, and leaves the originals out. The `reproduce` command it prints is for the top folder of the clone; every other run prints it for the folder the crew works in.

## Whose pull requests these are

If `intake/<target>.json` has an entry for a pull request, `report.md` and `outcome.json` name the original pull request, its author's account and its link.

## What a test run may do

Tirion uses your HOME, PATH and optional TIRION_HOME. Target commands receive a small environment and a disposable HOME, without your ambient credentials. Every run of the frozen tests, on base, on head, with faults, on the merged result and in `reproduce`, uses Node's `--permission` flag, with `--no-experimental-sqlite` and `--freeze-flags-after-init`. Measured on Node 22.18.0 and 24.22.3, the code in such a run gets `ERR_ACCESS_DENIED` for reading its parent's environment or anything else outside its checkout, for writing through `node:fs`, and for starting processes, workers, WASI or the inspector; native addons are refused too. The two other flags close what `--permission` lets through: `node:sqlite` can't be loaded, and setting a V8 option while running, which could write any file, ends the process. A preload takes `process.report` away before any file of the checkout loads (it is `undefined` there): Node checks no permission for a crash report, so code that ran out of memory could replace any file of this user with one. The crew and its guard also keep `SIGUSR1` from opening their own inspector to that code.

**Some writing stays open**, measured on the same versions. On both, listening on a Unix socket creates that socket at any free path. On 22.18.0 only, `node:trace_events` and `v8.setHeapSnapshotNearHeapLimit` write files with names of their own into the checkout, and `fs.futimes` changes the times of files there. So this restriction stops accidents and simple attacks; for code you distrust, run the crew under a separate user or in a container.

**Refusals count even when the code catches the error.** Each one is recorded with the test or file, the kind of access and its target, in `verdict.json` (`evidence.refused`), `report.md` and the log line of the step. On base the tests go back to the Pinner; on head alone, with the same results, the verdict is **cannot tell**; in the test of the merged result it means no merge. A project that itself asks for something outside while it loads, and swallows the refusal, therefore can't get **kept**. Node 24.22.3 has diagnostics channels for refusals and 22.18.0 has none; the crew uses neither, but a setter that Node itself runs when it fills in the error of a refusal. Measured on both versions:

- *Caught:* every `ERR_ACCESS_DENIED` that was tried (files through sync, callback, promise and stream calls, processes, workers, WASI, the inspector, functions that are switched off) and native addons. Thirteen ways to undo the recording from the checkout's code failed; if a record can't be written, the run fails. Loading mathjs with its packages records nothing.
- *Not recorded, because Node refuses nothing:* `process.permission.has()`, the missing `process.report`, the network, signals and the open ways of writing above. On 22.18.0 `fs.realpathSync`, `fs.promises.lstat` and `require.resolve` also tell whether a file outside exists.
- *Not recorded, although something is refused:* loading `node:sqlite`, which looks like a module that doesn't exist, and refusals by the operating system.
- *Not exact:* with tests that overlap, a record names all that were running; after a test has ended, only the file.
- *Not prevented:* the reporter's lines and the records share the process and its stdout with the checkout's code. That code can add false ones, and an attack nobody has tried yet may still suppress a record.

`--permission` also switches off Node's own coverage, so covered lines come from the V8 collector behind it, read inside the restricted process; a Node version without that collector stops the review with a message, and coverage never runs unrestricted. A checkout with a symbolic link that leads outside is refused, because the flag would follow it. **The network stays open**, and so does sending signals to other processes of the same user. A test that needs more fails with `ERR_ACCESS_DENIED`: on base that goes back to the Pinner, on head alone it is a difference. Dependency installation and the Pinner itself run without this restriction, so use a dedicated worker that holds no valuable secrets. Network access and installation must be permitted by the execution environment. `review` changes nothing outside this folder: no push, merge or comment. Only `shift` and `intake` do that.

## The files of a run

```text
runs/<run>/crew.log                 aligned prose, UTC day headers
runs/<run>/events.jsonl             full structured events and guarded commands
runs/<run>/<owner>-<repo>-<number>/
  verdict.json                     decision, inputs, faults, executed lines,
                                   every changed file and what was done with it
  outcome.json                     shift only: what was done and why, commits, gate,
                                   time, tokens, bytes left in the state folder
  report.md                        minute-long reading view and one replay command
  diff.patch, clerk.json            pinned scope and line inventory
  public/direct test files          exact accepted test bytes
  failures/                        output of head and of failed base runs, cut
  merge-check.json                 shift only: tests on the merged result
  calls/                           per-call result, timing, usage and model
  replay.json                      relative state locator, test hashes and the
                                   commit of Countersign that made the record
.countersign/                      checkouts, sessions, process identities,
                                   frozen requests, content-addressed evidence
                                   objects and compact Omega SQLite checkpoints
```

The report puts public differences first, one row per input, then every changed file with what was done with it, execution counts and a compact fault table. Records of earlier versions have no list of files, and their reports none either. Without accepted tests, as for a pull request that is out of scope, it says that no tests ran and has no `reproduce` command. A usual review publishes less than 100 KB: verdict.json has the test names once, each changed line and whether it was executed, and up to three inputs that noticed each fault. Raw output of every run stays compressed in the state folder. When a pull request of a shift is finished, its Tirion session, temporary homes and process records are deleted. Checkpoints and the activity journal carry artifact references instead of copying test output and coverage; keep the state objects with the SQLite files. Omega uses focused imports and parsing runs in short-lived helpers to keep the crew's memory bounded. Short Git commands run directly without process sampling or command events; Tirion, installs and tests retain the child guard.

Reports and logs use relative paths and redact home/account paths. Private process records retain exact commands for identity checks. Per Tirion call, logs/artifacts record wall time, model steps (requests), tokens in/cached/out, model and sampled peak process-tree RSS in KiB. Missing usage is `null`, not a made-up zero. Event words are `start`, `done`, `skipped`, `retry`, `crash`, `resume`, and `verdict`.

To rerun the frozen tests on base and head and print differing inputs side by side:

```sh
node src/cli.ts reproduce runs/<run>/<owner>-<repo>-<number>
```

Modified published tests are refused by their recorded hashes. The exit code is 0 when the results are those of the saved verdict, and 1 when they aren't or the tests couldn't be run. Planted faults aren't tried again, so the last sentence says that today's rules for them might decide otherwise, and which commit of Countersign made the record, as far as the record tells.

- **With the state folder of the review**, it uses the pinned Git objects and the frozen settings there, takes the state lock, and notes its work in the run's log.
- **With the run folder alone**, as in a fresh clone, it takes the pull request, the commits, the tests and the verdict from `replay.json` and `verdict.json`, and the rest from the file in `targets/` for that repository. It fetches the two commits through the pull request's ref, or by name where the ref no longer leads to them, and accepts only exactly these. It installs the dependencies as they are published now. It needs Node, npm, Git, `ps` and a network, but no Tirion, no `gh` and no account. It works in `.countersign/reproduce/`, which can be deleted afterwards, and changes neither the run folder nor a crew's state. Records of earlier versions work too, as long as they have these fields. At the end it compares with the saved verdict: the number of tests, the number of differing results, and every listed result with its values before and after. A long list is shortened in `verdict.json`; of the results left out only the number can be compared. Coverage isn't measured again.

## Bringing a queue in

To review pull requests from somebody else's public repository, bring them into your own fork first. A person runs this once, before the night:

```sh
node src/cli.ts intake --target mathjs --from OWNER/REPO --dry-run
node src/cli.ts intake --target mathjs --from OWNER/REPO --pulls 4,7-12
```

The target file needs `pullRequests` and `commitAs`. The source is read with Git only and nothing is sent to it. Each pull request becomes a branch `intake/OWNER/N` and a pull request against the target's `branch`:

- **as it was**: the original commits, when a push would add only the pull request's own commits and no message contains a reference.
- **carried over**: otherwise, one commit with the same change and the original author and date, committed by `commitAs`. If it doesn't apply cleanly, it is left out and the table says why.

Titles, bodies and commit messages never contain `@`, `#n`, `GH-n` or links to pull requests, issues or commits, because GitHub would notify the people behind them. They are turned into plain words by the same filter the shift uses. An address in a `Co-authored-by` line counts too, so such a commit is carried over.

Git shows neither whether a pull request is still open nor which account opened it. Closed ones are therefore taken in as well, unless the source's default branch already contains their commits; choose with `--pulls`. The recorded account is the owner of the source repository.

`intake/<target>.json` records where each of our pull requests came from; commit it. Running the command again leaves existing branches and pull requests alone and finishes what was interrupted. `COUNTERSIGN_FORGE_PREFIX` works as in a shift, for the commands that go to our repository. The exit code is 1 when something failed, and 0 when pull requests were only left out.

## Tests

```sh
npm run typecheck
npm test
```

Both run offline, and on GitHub with Node 22.18.0 and 24. `npm test` takes four to six minutes on GitHub and nearly seven on a loaded server with 8 processors. The suite creates small temporary Git repositories and handwritten test cases. A scripted executable in `test/scripted-tirion.mjs` goes through the **real Omega agents and CommandSubagentRunner provider**; verdicts, coverage and fault results still come from the real code. Tests cover all outcomes, repairs, scope/import violations, load failures, timeouts/child cleanup, competing crews, SIGTERM, and deterministic SIGKILL/restart barriers during Tirion and between faults. The shift tests use small fakes of GitHub and SonarQube over real Git repositories: crews killed after the push, the comment and the merge landed and at the done line of every step, tools that fail, gate repairs, conflicts, moved branches, parked pull requests, usage limits, and a planted token. `test/standins.test.ts` runs the crew against the stand-ins in `plug-test/`, and `test/reproduce.test.ts` runs `reproduce` with nothing but a published run folder. Test files run side by side, and independent cases in them overlap. The suite also checks preserved interrupted work, report size, changed-file-only coverage, checkpoints below 100 KB, crew RSS below 450 MiB and checkpoint pauses below a second.

An explicit **online**, plain-code Clerk smoke check fetches our mathjs pull request 1 and inventories its diff, lines and faults without Tirion and without running a review:

```sh
node test/check-mathjs.ts https://github.com/SihyeonJeon/mathjs.git
```

Its result is `.countersign/clerk-smoke/summary.json`. It is deliberately excluded from `npm test`. If the refs were fetched separately into that mirror, add `--fetched` to perform only the offline inventory, without another network call.

## SonarQube on this repository

`.sonarcloud.properties` excludes `runs/**` and nothing else. Those files are records of the crew's work: logs, evidence, and tests written against mathjs, which SonarQube already checks in the pull requests of the mathjs project. Editing them for an analyser would falsify the record. The quality gate is SonarQube's default one.
