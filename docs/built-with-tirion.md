# Built with Tirion

Tirion wrote the files of this repository, in the recorded sessions listed below. Claude Code with Claude Opus 5.6 wrote the prompts given to Tirion, ran its sessions and the commands, read the changes, made the commits and pushed them. It searched the record of its own session for edits by hand between Tirion's sessions and found none. A separate Claude Opus 5.6 session wrote the acceptance checks before the build and tests each named commit from a fresh clone. Claude Fable 5.2 planned the entry and reviews each version.

A few things came about in other ways:

- The first commit is empty.
- [`intake/mathjs.json`](../intake/mathjs.json) is written by the crew's own `intake` command.
- The run folders in [`runs/`](../runs/) are written by the crew. Tirion wrote the `README.md` there and the note in [`runs/night/note/`](../runs/night/note/README.md), from check results that it was given. One log was taken out, and that page says which and why.
- Branches that joined without conflicts were joined with plain `git merge`, by Claude Code or within a Tirion session. Tirion resolved the conflicts.

Commits carry the owner's name and the time of the working commit or merge they come from. Claude Code wrote the commits listed here. On the working branches, Tirion made some of the merge commits itself, where the prompt asked for it. Related working commits were put together before they were pushed. The first four commits were pushed early and later replaced by commits with new IDs, with the same files and times.

This page and the prompts come from the records of the sessions. The full session records aren't in this repository.

## Totals

Counted by a script from the session data, up to `69-film`. That session wrote these totals: it counts as a session, but its length and tool calls aren't in them.

| Model | Sessions | Hours | Tool calls |
|---|---|---|---|
| `gpt-5.6-terra` | 3 | 0.02 | 18 |
| `gpt-6.1-sol` | 16 | 2.16 | 445 |
| `claude-opus-5-6` | 74 | 12.59 | 1,550 + two not recorded |
| **All** | 93 | 14.78 | 2,013 + two not recorded |

Sessions often ran side by side, so the hours add up to more than the clock shows: the first one started at 11:26 and the last one that had ended by then did so at 00:00 on 24 December.

11 sessions were stopped by us, 5 ended with an error or at a limit, `68-night-pages` ended as incomplete, 3 have no recorded end, and `69-film` was still running. All others ended normally. Six further starts were refused within two seconds, because another process still held the session; they aren't counted.

## The models

- **`gpt-5.6-terra`**, through a ChatGPT sign-in: the first three trials, at 11:26 and 11:27.
- **`gpt-6.1-sol`**, through the same kind of sign-in: from the test trials at 11:33 until 14:06. That covers the plan, the first version, the workflow, most of the stand-ins and the first part of the queue and the Gatekeeper.
- **`claude-opus-5-6`**: one failed try at 11:29, the first working call at 14:00, and every session that started after 14:06. Here Tirion reached the model through Claude Code, with a Claude plan sign-in. Tirion still ran the session and its tools.

Both `gpt-6.1-sol` and `claude-opus-5-6` were in use from 14:01 to 14:06. The intake, the first README changes and the first SonarQube fix ran on Claude while the last sessions on `gpt-6.1-sol` were still going.

## One example, from prompt to commit

SonarQube reported rule S8707, a path traversal: the small guard process that starts each command took a file path from its command line, then read and wrote that file. [The prompt](prompts/13c-s8707.md) named the five places, asked for a guard that accepts only the ID of a launch record, and said which bad inputs to test. Tirion worked on it for 5 min 34 s with 14 tool calls. It changed `src/child.ts` and `src/recovery.ts`, so that the guard takes a UUID and opens only that record in the folder it's started in, and it added `test/guard.test.ts`, which also checks that a restart ends leftover guards and leaves those of another state folder alone. Claude Code committed the result as [`6bf9fd0`](https://github.com/SihyeonJeon/countersign/commit/6bf9fd0) at 14:24, less than two minutes after the session ended.

## Tirion in the finished crew

Tirion also works inside the crew: the Pinner, the agent that writes the tests for each pull request, runs on it, as [the steps of a review](how-it-works.md#the-steps-of-a-review) describe.

## Every session

Times are Korean time (UTC+9) on 23 December 2026; only `69-film` started after midnight, on 24 December. Sessions with the same name continue one conversation; "not named" means that no name was recorded. An empty "End" means that the session ended normally. The commit is the one the work went into, so several sessions can share one.

The newer rules that decide "kept" are in [`branches.ts`](../src/branches.ts), written in [`44-branches`](prompts/44-branches.md), [`50-branches-smaller`](prompts/50-branches-smaller.md), [`53-lines-files`](prompts/53-lines-files.md), [`54-three-faults`](prompts/54-three-faults.md), [`57-sonar-filter`](prompts/57-sonar-filter.md) and [`63-true-reasons`](prompts/63-true-reasons.md), and in [`tokens.ts`](../src/tokens.ts) and [`files.ts`](../src/files.ts), both written in [`53-lines-files`](prompts/53-lines-files.md); [`63-true-reasons`](prompts/63-true-reasons.md) added the lines of only commas or semicolons to `tokens.ts`. [`source.ts`](../src/source.ts), [`referee.ts`](../src/referee.ts) and [`verdict.ts`](../src/verdict.ts) apply them; these three began under [Plan and first version](#plan-and-first-version).

### First trials

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 11:26 | 18 s | not named | gpt-5.6-terra | 7 | does Tirion run without a screen |  | none | not here |
| 11:27 | 31 s | not named | gpt-5.6-terra | 5 | does it run in its own screen |  | none | not here |
| 11:27 | 34 s | not named | gpt-5.6-terra | 6 | second trial without a screen |  | none | not here |
| 11:29 | 2 s | not named | claude-opus-5-6 | 0 | first try with the Claude model | error or limit | none | not here |
| 11:33 | 1 min 55 s | not named | gpt-6.1-sol | 12 | trial: write tests for pull request 4 of a public fork |  | none | [pin-pr4.md](prompts/pin-pr4.md) |
| 11:33 | 1 min 20 s | not named | gpt-6.1-sol | 12 | the same for pull request 5 |  | none | [pin-pr5.md](prompts/pin-pr5.md) |
| 11:35 | 1 min 37 s | not named | gpt-6.1-sol | 11 | the same for pull request 25 |  | none | [pin-pr25.md](prompts/pin-pr25.md) |
| 11:35 | 1 min 43 s | not named | gpt-6.1-sol | 9 | the same for pull request 21 |  | none | [pin-pr21.md](prompts/pin-pr21.md) |
| 14:00 | 14 s | not named | claude-opus-5-6 | 4 | first working call to the Claude model |  | none | not here |
| 14:06 | 7 s | countersign-standins | claude-opus-5-6 | 1 | does the session go on with the new model |  | none | not here |

### Plan and first version

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 11:44 | 9 min 00 s | not named | gpt-6.1-sol | 83 | the plan; no files written |  | none | [01-plan.md](prompts/01-plan.md) |
| 11:53 | 1 min 48 s | not named | gpt-6.1-sol | 16 | start of the first version | stopped by us | [`63d0a0d`](https://github.com/SihyeonJeon/countersign/commit/63d0a0d) | [02-build-stage1.md](prompts/02-build-stage1.md) |
| 11:55 | 2 min 50 s | not named | gpt-6.1-sol | 13 | stricter rules for the evidence | error or limit | [`63d0a0d`](https://github.com/SihyeonJeon/countersign/commit/63d0a0d) | [03-build-stage1.md](prompts/03-build-stage1.md) |
| 11:58 | 14 min 51 s | countersign-build | gpt-6.1-sol | 41 | tests on both sides, coverage, planted faults |  | [`63d0a0d`](https://github.com/SihyeonJeon/countersign/commit/63d0a0d) | [04-evidence.md](prompts/04-evidence.md) |

### Workflow

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 12:14 | 41 min 27 s | countersign-build | gpt-6.1-sol | 111 | the Omega workflow, two agents, command line, log, restart |  | [`d64fbed`](https://github.com/SihyeonJeon/countersign/commit/d64fbed) | [05-workflow.md](prompts/05-workflow.md) |
| 13:02 | 23 min 03 s | countersign-build | gpt-6.1-sol | 51 | keep work after a kill, a readable log, less evidence |  | [`5d3d0ae`](https://github.com/SihyeonJeon/countersign/commit/5d3d0ae) | [06-after-first-real-run.md](prompts/06-after-first-real-run.md) |
| 13:34 | 33 s | countersign-build | gpt-6.1-sol | 3 | memory limit in one test |  | [`5d3d0ae`](https://github.com/SihyeonJeon/countersign/commit/5d3d0ae) | [06b-memory-limit.md](prompts/06b-memory-limit.md) |

### Stand-ins

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 13:35 | 12 min 35 s | countersign-standins | gpt-6.1-sol | 45 | practice repository; stand-ins for Tirion, GitHub, SonarQube | stopped by us | [`b592e89`](https://github.com/SihyeonJeon/countersign/commit/b592e89) | [08-standins.md](prompts/08-standins.md) |
| 14:01 | 2 min 58 s | countersign-standins | gpt-6.1-sol | 11 | go on after a restart of the machine |  | [`b592e89`](https://github.com/SihyeonJeon/countersign/commit/b592e89) | [08a-continue.md](prompts/08a-continue.md) |
| 14:05 | 17 s | countersign-standins | gpt-6.1-sol | 1 | a test that depended on speed | stopped by us | [`b592e89`](https://github.com/SihyeonJeon/countersign/commit/b592e89) | [08b-flake.md](prompts/08b-flake.md) |
| 14:06 | 6 min 52 s | countersign-standins | claude-opus-5-6 | 8 | a test that depended on speed |  | [`b592e89`](https://github.com/SihyeonJeon/countersign/commit/b592e89) | [08b-flake.md](prompts/08b-flake.md) |

### Intake

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 14:01 | 9 min 27 s | countersign-intake | claude-opus-5-6 | 39 | bring pull requests into our own fork |  | [`95dbcfd`](https://github.com/SihyeonJeon/countersign/commit/95dbcfd) | [10-intake.md](prompts/10-intake.md) |

### SonarQube fixes

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 14:04 | 1 min 21 s | countersign-sonar | claude-opus-5-6 | 7 | S2871: sort with an explicit comparison |  | [`7f34b42`](https://github.com/SihyeonJeon/countersign/commit/7f34b42) | [13a-s2871.md](prompts/13a-s2871.md) |
| 14:07 | 8 min 16 s | countersign-sonar | claude-opus-5-6 | 11 | S8786: slow regular expressions |  | [`45ab72a`](https://github.com/SihyeonJeon/countersign/commit/45ab72a) | [13b-s8786.md](prompts/13b-s8786.md) |
| 14:17 | 5 min 34 s | countersign-sonar | claude-opus-5-6 | 14 | S8707: a file path from the command line |  | [`6bf9fd0`](https://github.com/SihyeonJeon/countersign/commit/6bf9fd0) | [13c-s8707.md](prompts/13c-s8707.md) |
| 15:26 | 10 min 35 s | countersign-sonar-src | claude-opus-5-6 | 16 | findings in `src/` | stopped by us | [`f21327f`](https://github.com/SihyeonJeon/countersign/commit/f21327f) | [20a-src.md](prompts/20a-src.md) |
| 15:26 | 10 min 14 s | countersign-sonar-tests | claude-opus-5-6 | not recorded | findings in `plug-test/` and `test/` | no end recorded | [`f21327f`](https://github.com/SihyeonJeon/countersign/commit/f21327f) | [20b-tests.md](prompts/20b-tests.md) |

### Queue and Gatekeeper

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 13:37 | 10 min 21 s | countersign-build | gpt-6.1-sol | 19 | the queue and the Gatekeeper | stopped by us | [`8f77de5`](https://github.com/SihyeonJeon/countersign/commit/8f77de5) | [07-shift.md](prompts/07-shift.md) |
| 14:02 | 3 min 25 s | countersign-build | gpt-6.1-sol | 7 | go on after a restart of the machine | stopped by us | [`8f77de5`](https://github.com/SihyeonJeon/countersign/commit/8f77de5) | [07c-finish-shift.md](prompts/07c-finish-shift.md) |
| 14:06 | 39 min 56 s | countersign-build | claude-opus-5-6 | 83 | go on with the other model | error or limit | [`8f77de5`](https://github.com/SihyeonJeon/countersign/commit/8f77de5) | [07d-finish-shift.md](prompts/07d-finish-shift.md) |
| 14:48 | 32 min 58 s | countersign-build | claude-opus-5-6 | 78 | merge four branches; steps after a kill; tools that fail |  | [`df926e6`](https://github.com/SihyeonJeon/countersign/commit/df926e6) | [16b.md](prompts/16b.md) |
| 14:58 | 23 min 34 s | countersign-duplicates | claude-opus-5-6 | 47 | fewer duplicated lines in our tests; whose lines a finding is about |  | [`656bf8a`](https://github.com/SihyeonJeon/countersign/commit/656bf8a) | [18-duplicates.md](prompts/18-duplicates.md) |
| 15:22 | 13 min 34 s | countersign-duplicates | claude-opus-5-6 | 17 | group differing results; replace our earlier tests | stopped by us | [`0ba3ee0`](https://github.com/SihyeonJeon/countersign/commit/0ba3ee0) | [18b-groups.md](prompts/18b-groups.md) |
| 15:22 | 15 min 01 s | countersign-build | claude-opus-5-6 | 20 | merge three branches; skip pull requests already answered | stopped by us | [`0ba3ee0`](https://github.com/SihyeonJeon/countersign/commit/0ba3ee0) | [19-merge.md](prompts/19-merge.md) |
| 15:38 | 9 min 01 s | countersign-build | claude-opus-5-6 | 15 | merge two branches; one comment, kept up to date |  | [`0ba3ee0`](https://github.com/SihyeonJeon/countersign/commit/0ba3ee0), [`f6fd64f`](https://github.com/SihyeonJeon/countersign/commit/f6fd64f) | [21-last-merge.md](prompts/21-last-merge.md) |
| 15:44 | 4 min 39 s | countersign-sonar-src | claude-opus-5-6 | 10 | order in which local paths are removed from texts | no end recorded | [`2660566`](https://github.com/SihyeonJeon/countersign/commit/2660566) | [22-order.md](prompts/22-order.md) |
| 15:50 | 7 min 03 s | countersign-sonar-src | claude-opus-5-6 | 14 | recognise our own comments |  | [`dd534bb`](https://github.com/SihyeonJeon/countersign/commit/dd534bb) | [23-author.md](prompts/23-author.md) |
| 17:19 | 38 min 39 s | countersign-refused | claude-opus-5-6 | 45 | wait when GitHub refuses; keep a reached verdict |  | [`4fdc2f3`](https://github.com/SihyeonJeon/countersign/commit/4fdc2f3) | [30-refused-writes.md](prompts/30-refused-writes.md) |
| 17:58 | 17 min 57 s | countersign-refused | claude-opus-5-6 | 16 | one label; unclear gate results |  | [`4fdc2f3`](https://github.com/SihyeonJeon/countersign/commit/4fdc2f3) | [32-labels-gate.md](prompts/32-labels-gate.md) |
| 18:19 | 15 min 41 s | countersign-refused | claude-opus-5-6 | 17 | merge with the main line |  | [`4fdc2f3`](https://github.com/SihyeonJeon/countersign/commit/4fdc2f3) | [36-merge-refused.md](prompts/36-merge-refused.md) |

### Evidence

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 14:17 | 24 min 47 s | countersign-evidence | claude-opus-5-6 | 57 | restricted test runs, confirmed hangs, levels |  | [`59b349d`](https://github.com/SihyeonJeon/countersign/commit/59b349d) | [15-evidence.md](prompts/15-evidence.md) |
| 14:47 | 33 min 46 s | countersign-evidence | claude-opus-5-6 | 42 | coverage on Node 22 | stopped by us | [`e2279fd`](https://github.com/SihyeonJeon/countersign/commit/e2279fd) | [15b-node22.md](prompts/15b-node22.md) |
| 15:22 | 2 min 39 s | countersign-evidence | claude-opus-5-6 | 5 | compile two coverage calls with `node:vm` |  | [`2ee3c15`](https://github.com/SihyeonJeon/countersign/commit/2ee3c15) | [15c-vm.md](prompts/15c-vm.md) |
| 15:57 | 10 min 21 s | countersign-sonar-src | claude-opus-5-6 | 27 | findings of an independent checker |  | [`73dd92e`](https://github.com/SihyeonJeon/countersign/commit/73dd92e) | [24-checker.md](prompts/24-checker.md) |
| 17:21 | 38 min 42 s | countersign-refusals | claude-opus-5-6 | 96 | record what a restricted run was refused; relative links |  | [`e7315e1`](https://github.com/SihyeonJeon/countersign/commit/e7315e1) | [31-refusals.md](prompts/31-refusals.md) |

### Report

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 14:51 | 25 min 26 s | countersign-report | claude-opus-5-6 | 67 | the morning report |  | [`5f7f36c`](https://github.com/SihyeonJeon/countersign/commit/5f7f36c) | [12-report.md](prompts/12-report.md) |
| 15:56 | 11 min 52 s | countersign-report | claude-opus-5-6 | 52 | second round: results by kind, order |  | [`ace329e`](https://github.com/SihyeonJeon/countersign/commit/ace329e) | [12b-report.md](prompts/12b-report.md) |
| 16:10 | 20 min 00 s | countersign-report | claude-opus-5-6 | 49 | contractions in generated texts; close a hole through `process.report` |  | [`9980d32`](https://github.com/SihyeonJeon/countersign/commit/9980d32) | [25-small.md](prompts/25-small.md) |
| 16:24 | 4 min 55 s | countersign-ci | claude-opus-5-6 | 15 | a test that expected old wording | stopped by us | [`28bc453`](https://github.com/SihyeonJeon/countersign/commit/28bc453) | [27-stale.md](prompts/27-stale.md) |
| 16:29 | 1 min 24 s | countersign-ci | claude-opus-5-6 | 7 | whose lines SonarQube objects to; S6505 | error or limit | [`28bc453`](https://github.com/SihyeonJeon/countersign/commit/28bc453), [`ff48c4c`](https://github.com/SihyeonJeon/countersign/commit/ff48c4c) | [28-whose.md](prompts/28-whose.md) |
| 16:38 | 51 s | countersign-ci | claude-opus-5-6 | 7 | merge the report branch | error or limit | [`9980d32`](https://github.com/SihyeonJeon/countersign/commit/9980d32) | [29-merge.md](prompts/29-merge.md) |

### Plug test

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 16:19 | 34 s | countersign-ci | claude-opus-5-6 | 8 | run the tests on GitHub |  | [`b90f88e`](https://github.com/SihyeonJeon/countersign/commit/b90f88e) | [26-ci.md](prompts/26-ci.md) |
| 16:40 | 35 min 51 s | countersign-plug | claude-opus-5-6 | 38 | `npm run plug-test` and `npm run practice` | no end recorded | [`63c1774`](https://github.com/SihyeonJeon/countersign/commit/63c1774) | [09b-plug-test.md](prompts/09b-plug-test.md) |
| 17:18 | 18 min 37 s | countersign-plug | claude-opus-5-6 | 22 | go on after being cut off |  | [`63c1774`](https://github.com/SihyeonJeon/countersign/commit/63c1774) | [09c-plug-continue.md](prompts/09c-plug-continue.md) |
| 17:38 | 23 min 01 s | countersign-plug | claude-opus-5-6 | 18 | plug test on GitHub, Linux and Mac |  | [`e6165a2`](https://github.com/SihyeonJeon/countersign/commit/e6165a2) | [34-ci-plug.md](prompts/34-ci-plug.md) |
| 18:02 | 15 min 54 s | countersign-plug | claude-opus-5-6 | 18 | merge the refusals branch |  | [`e7315e1`](https://github.com/SihyeonJeon/countersign/commit/e7315e1) | [35-merge.md](prompts/35-merge.md) |
| 18:19 | 40 s | countersign-plug | claude-opus-5-6 | 7 | a workflow of its own for the Mac |  | [`5e64d5c`](https://github.com/SihyeonJeon/countersign/commit/5e64d5c) | [37-mac-workflow.md](prompts/37-mac-workflow.md) |
| 18:36 | 15 s | countersign-plug | claude-opus-5-6 | 3 | ask only for the Intel Mac |  | [`c18a37a`](https://github.com/SihyeonJeon/countersign/commit/c18a37a) | [41-mac-intel.md](prompts/41-mac-intel.md) |

### README

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 14:01 | 18 s | countersign-readme | claude-opus-5-6 | 5 | six replacements |  | [`29c367c`](https://github.com/SihyeonJeon/countersign/commit/29c367c) | [11-readme-six.md](prompts/11-readme-six.md) |
| 14:02 | 6 s | countersign-readme | claude-opus-5-6 | 1 | one letter |  | [`29c367c`](https://github.com/SihyeonJeon/countersign/commit/29c367c) | [11b-lowercase.md](prompts/11b-lowercase.md) |
| 18:20 | 4 min 12 s | countersign-plug | claude-opus-5-6 | 29 | rewrite for a reader with five minutes |  | [`75e9b12`](https://github.com/SihyeonJeon/countersign/commit/75e9b12) | [33-readme.md](prompts/33-readme.md) |
| 18:26 | 2 min 37 s | countersign-plug | claude-opus-5-6 | 13 | corrections |  | [`75e9b12`](https://github.com/SihyeonJeon/countersign/commit/75e9b12) | [38-readme-fixes.md](prompts/38-readme-fixes.md) |
| 18:29 | 28 s | countersign-plug | claude-opus-5-6 | 4 | quote the original description |  | [`75e9b12`](https://github.com/SihyeonJeon/countersign/commit/75e9b12) | [39-readme-quote.md](prompts/39-readme-quote.md) |
| 18:30 | 12 s | countersign-plug | claude-opus-5-6 | 2 | one word |  | [`75e9b12`](https://github.com/SihyeonJeon/countersign/commit/75e9b12) | [40-word.md](prompts/40-word.md) |
| 19:16 | 4 min 56 s | countersign-first-screen | claude-opus-5-6 | 45 | what a reader looks for first; the night's facts |  | [`8a1a3a8`](https://github.com/SihyeonJeon/countersign/commit/8a1a3a8) | [46-first-screen.md](prompts/46-first-screen.md) |
| 19:22 | 28 s | countersign-first-screen | claude-opus-5-6 | 4 | corrections in the README and on this page |  | [`8a1a3a8`](https://github.com/SihyeonJeon/countersign/commit/8a1a3a8) | [48-text-fixes.md](prompts/48-text-fixes.md) |

### This page

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 19:16 | 3 min 04 s | countersign-built | claude-opus-5-6 | 24 | this page and the copies of the prompts |  | [`97ab013`](https://github.com/SihyeonJeon/countersign/commit/97ab013) | [45-built-with.md](prompts/45-built-with.md) |
| 19:23 | 13 s | countersign-first-screen | claude-opus-5-6 | 2 | words for dashes in the tables |  | [`8a1a3a8`](https://github.com/SihyeonJeon/countersign/commit/8a1a3a8) | [49-dashes.md](prompts/49-dashes.md) |
| 22:37 | 2 min 15 s | countersign-built | claude-opus-5-6 | 16 | the later sessions on this page |  | [`2aa89d0`](https://github.com/SihyeonJeon/countersign/commit/2aa89d0) | [65-built-later.md](prompts/65-built-later.md) |
| 22:49 | 4 min 20 s | countersign-limits | claude-opus-5-6 | 17 | three pieces of work made to agree; the newest sessions and totals here |  | [`2aa89d0`](https://github.com/SihyeonJeon/countersign/commit/2aa89d0) | [66-join.md](prompts/66-join.md) |

### What decides "kept"

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 19:13 | 11 min 07 s | countersign-branches | claude-opus-5-6 | not recorded | a fault for each side of a branch; built more than was asked for | stopped by us | [`bf37b18`](https://github.com/SihyeonJeon/countersign/commit/bf37b18) | [44-branches.md](prompts/44-branches.md) |
| 19:24 | 12 min 20 s | countersign-branches | claude-opus-5-6 | 53 | the same, made smaller |  | [`bf37b18`](https://github.com/SihyeonJeon/countersign/commit/bf37b18) | [50-branches-smaller.md](prompts/50-branches-smaller.md) |
| 19:44 | 4 min 03 s | countersign-plug | claude-opus-5-6 | 8 | a test brought in line with the new rule |  | [`bf37b18`](https://github.com/SihyeonJeon/countersign/commit/bf37b18) | [52-merged-refusal.md](prompts/52-merged-refusal.md) |
| 20:33 | 21 min 30 s | countersign-branches | claude-opus-5-6 | 35 | changed lines by whole tokens; every changed file accounted for |  | [`4d84209`](https://github.com/SihyeonJeon/countersign/commit/4d84209) | [53-lines-files.md](prompts/53-lines-files.md) |
| 21:00 | 26 min 55 s | countersign-branches | claude-opus-5-6 | 30 | faults for comparisons, limits and numbers |  | [`5beca26`](https://github.com/SihyeonJeon/countersign/commit/5beca26) | [54-three-faults.md](prompts/54-three-faults.md) |
| 21:28 | 29 s | countersign-branches | claude-opus-5-6 | 4 | S7727: a function passed to `filter` |  | [`adc3039`](https://github.com/SihyeonJeon/countersign/commit/adc3039) | [57-sonar-filter.md](prompts/57-sonar-filter.md) |
| 22:37 | 14 min 54 s | countersign-branches | claude-opus-5-6 | 15 | reasons that are true; lines of only commas or semicolons |  | [`2aa89d0`](https://github.com/SihyeonJeon/countersign/commit/2aa89d0) | [63-true-reasons.md](prompts/63-true-reasons.md) |

### Which Countersign made a record

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 20:35 | 6 min 20 s | countersign-plug | claude-opus-5-6 | 13 | the commit in every new record; what `reproduce` leaves out |  | [`18060a1`](https://github.com/SihyeonJeon/countersign/commit/18060a1) | [56-which-revision.md](prompts/56-which-revision.md) |
| 20:42 | 1 min 24 s | countersign-plug | claude-opus-5-6 | 3 | one wording |  | [`18060a1`](https://github.com/SihyeonJeon/countersign/commit/18060a1) | [57-began-with.md](prompts/57-began-with.md) |

### Limits

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 21:02 | 15 min 14 s | countersign-limits | claude-opus-5-6 | 48 | when a verdict is wrong or unhelpful, with examples to run |  | [`0f5aba7`](https://github.com/SihyeonJeon/countersign/commit/0f5aba7) | [55-limits.md](prompts/55-limits.md) |
| 21:20 | 4 min 28 s | countersign-limits | claude-opus-5-6 | 12 | the page after the new faults; one merge conflict |  | [`0f5aba7`](https://github.com/SihyeonJeon/countersign/commit/0f5aba7) | [56-limits-after-faults.md](prompts/56-limits-after-faults.md) |
| 21:34 | 2 min 32 s | countersign-limits | claude-opus-5-6 | 7 | the page as the only source of its examples |  | [`0f5aba7`](https://github.com/SihyeonJeon/countersign/commit/0f5aba7) | [58-limits-one-source.md](prompts/58-limits-one-source.md) |
| 22:37 | 4 min 22 s | countersign-limits | claude-opus-5-6 | 16 | more examples on the page about limits |  | [`2aa89d0`](https://github.com/SihyeonJeon/countersign/commit/2aa89d0) | [64-limits-more.md](prompts/64-limits-more.md) |

### The plug test's report and timing

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 19:17 | 9 min 18 s | countersign-plug | claude-opus-5-6 | 26 | a report that works for a stranger |  | [`7cde9f3`](https://github.com/SihyeonJeon/countersign/commit/7cde9f3) | [47-standin-report.md](prompts/47-standin-report.md) |
| 19:27 | 6 min 12 s | countersign-plug | claude-opus-5-6 | 7 | say that the stops are part of the test |  | [`7cde9f3`](https://github.com/SihyeonJeon/countersign/commit/7cde9f3) | [51-kills-sentence.md](prompts/51-kills-sentence.md) |
| 21:52 | 11 min 31 s | countersign-branches | claude-opus-5-6 | 9 | a race in the stand-ins |  | [`eb5879f`](https://github.com/SihyeonJeon/countersign/commit/eb5879f) | [60-plug-race.md](prompts/60-plug-race.md) |

### Records

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 18:44 | 16 min 49 s | countersign-plug | claude-opus-5-6 | 26 | `reproduce` from a fresh clone; page about the run folders |  | [`2f145a0`](https://github.com/SihyeonJeon/countersign/commit/2f145a0) | [42-reproduce.md](prompts/42-reproduce.md) |
| 19:01 | 10 min 02 s | countersign-plug | claude-opus-5-6 | 12 | one log left out; exit code of `reproduce` |  | [`2f145a0`](https://github.com/SihyeonJeon/countersign/commit/2f145a0) | [43-runs-readme.md](prompts/43-runs-readme.md) |

### The note on the night and the last pages

| Start | Length | Session | Model | Tool calls | What for | End | Commit | Prompt |
|---|---|---|---|---|---|---|---|---|
| 21:59 | 5 min 30 s | countersign-note | claude-opus-5-6 | 30 | the note: were the merges right? |  | [`b361cf3`](https://github.com/SihyeonJeon/countersign/commit/b361cf3) | [59-night-note.md](prompts/59-night-note.md) |
| 22:07 | 35 s | countersign-note | claude-opus-5-6 | 2 | links to the original pull requests in it |  | [`b361cf3`](https://github.com/SihyeonJeon/countersign/commit/b361cf3) | [61-note-links.md](prompts/61-note-links.md) |
| 23:55 | 1 min 54 s | countersign-note | claude-opus-5-6 | 13 | the note brought up to all 43 merges |  | [`b361cf3`](https://github.com/SihyeonJeon/countersign/commit/b361cf3) | [67-note-final.md](prompts/67-note-final.md) |
| 23:55 | 4 min 39 s | countersign-built | claude-opus-5-6 | 19 | what the night did, in the README and the run folders; sessions and totals here | incomplete: a test that needs a local server failed in the sandbox, passed outside | [`9fa4cd4`](https://github.com/SihyeonJeon/countersign/commit/9fa4cd4) | [68-night-pages.md](prompts/68-night-pages.md) |
| 00:05 | still running when this was written | countersign-built | claude-opus-5-6 | none counted | the film's address | still running | this one | [69-film.md](prompts/69-film.md) |

Three more short sessions, after `69-film`, put the address and length of the final film in the README and wrote this paragraph; they are not in the table or the totals. The prompt in `69-film.md` still names the earlier film, as it was given.

## How this was cleaned

In the prompts, local paths were replaced with `[local path cut]`; nothing else was changed. They still have their mistakes and their references to things a reader can't see. Where a prompt says that a judge or an independent check looked at the repository, that was another AI session playing that part, not a judge of the event. The first plan was typed into Tirion's own screen; its text is [`01-plan.md`](prompts/01-plan.md). There are 86 prompt files. Six sessions of the first trials have none here: three tried whether Tirion runs with and without a screen, two were the first calls to the Claude model, and one checked whether a session goes on with the new model.
