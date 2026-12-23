Now the half that runs it: the Omega workflow, the two agents, the command line, the log and restart. The end of stage 1 is `node src/cli.ts review --target mathjs Atharva2026/mathjs#4`. The Omega documentation is in [local path cut] and the types in node_modules/@future-agi/omega-core/dist.

Workflow (src/workflow.ts), one Omega workflow per pull request, one step per round, a checkpoint saved before the next step starts:
  clerk → claim → pinner → tests → base → base-faults → head → head-faults → verdict
with an edge back to pinner from every check that failed with feedback (at most two repairs, workflowLoopEdge), and edges to verdict when the result is settled early (out of scope, changed, repairs used up). Use createWorkflowCheckpointer with SqliteWorkflowRunStore, and Omega's task journal so that a restart in the middle of the faults continues with the next fault.

Two Omega agents, both with Tirion as their model through a custom provider (src/tirion.ts, which starts Tirion with Omega's CommandSubagentRunner):
- Clerk, in ask mode: from the head commit's message and the diff it says in one or two sentences what the change claims to do, and which functions it touches. That is printed beside the verdict and goes nowhere else. If it fails after one retry, the report says the claim is missing and the review goes on.
- Pinner, in build mode, in the fixed checkout of base: writes the tests. One Tirion session per review (`--session-id … --resume-existing`), reused for the repairs. `--no-subagents`, a time limit, `--format result-json`.
The Referee, the routing and the verdict stay plain code.

The Pinner's prompt, filled in:

  A pull request against this repository changes the lines in the diff below. This checkout is the code before that change.

  Write tests that record what this code does today at the changed lines. They will be run again on the changed version to show whether its behaviour is still the same, so what matters is the range of inputs: work out who calls this code and which kinds of input reach these lines, including the kinds the surrounding code and its callers accept, and record what happens for each, whether a value or an error. Take the expected outcomes from running this checkout, also where its behaviour looks odd.

  Two files, using node:test, node:assert/strict and node:util:
  - {publicTest}: through the package's public entry, {publicEntry}. It imports nothing else from the project.
  - {directTest}: calling the changed module directly.
  If the changed lines cannot be reached one of these ways, leave that file out and say why.

  One test per input, named as the call a person would type, comparing outcome(() => call) with the recorded text. outcome() is a small function at the top of the file that returns util.inspect(value) or "throws Name: message"; each failing test becomes one line in a report with the input, the outcome before and the outcome after.

  Run them with: {testCommand}. They have to pass here. Add only these two files.

  Changed lines the tests have to execute and check: {lines}

  {diff}

A repair message says what the Referee measured and asks for the tests to be extended or corrected.

Restart (src/recovery.ts)
- The crew can be stopped by a power cut or `kill -9` at any moment. Running the same command again continues the review from its last saved step; finished steps are not run again and the log names them.
- When the crew is killed, the Tirion process it started keeps running and holds the session, so a new call answers "Session … runs in another Tirion process". Save the process id and start time of each child when it starts, and on restart end the ones that are still ours (same id, start time and command, read with `ps`, so that it works on macOS and Linux) before the step runs again. Look for our session id in the process list as well, for a child that started just before it could be saved.
- One crew per state folder: a second start exits with a message naming the running one. A lock left by a dead process is taken over.
- SIGINT and SIGTERM: end the children, write a log line, leave the review resumable.
- A git lock file left in one of our own checkouts is removed on restart.

Where things go
- `.countersign/`: checkouts, Omega stores, process records. Ignored by git. `--state DIR` moves it.
- `runs/<run>/crew.log`: one readable line per event: UTC time, pull request, role, word, what happened with its numbers, who is next. `runs/<run>/events.jsonl`: the same events, each with time, run, pr, role, step, attempt, event, message, data. The words are start, done, skipped, retry, crash, resume, verdict. `--run NAME`, by default the UTC date. Appended to across restarts.
- `runs/<run>/<owner>-<repo>-<number>/`: verdict.json, report.md, the test files, diff.patch, the output of failing runs.
- Per Tirion call: wall time, requests, tokens in, cached and out, the model, and peak memory of its process tree sampled with ps.
- Paths written there are relative; no home folders or account names.

Settings
- git, node, npm, ps and tirion are resolved to absolute paths once (src/binaries.ts), from the target's settings, `COUNTERSIGN_TIRION`, or known install locations, and started by those paths.
- Target code runs with a minimal environment and a temporary HOME. Tirion gets HOME, PATH and TIRION_HOME.
- A target's repository may be a local path or file URL holding refs/pull/N/head.

`reproduce`: `node src/cli.ts reproduce runs/<run>/<pr>` puts base and head side by side for the failing tests, and is the command the report prints.

Tests: a scripted `tirion` executable in test/ that goes through the real provider, on a small temporary repository. Cover the whole path to "changed", "kept", "cannot tell" after two repairs, and "out of scope"; a repair that succeeds; `kill -9` during the Tirion call with the child still running, then the restart; `kill -9` between two faults, then the restart; a second crew; SIGTERM. In the restart tests, count how often each step really ran.

README.md: what it does, how to run a review, how to continue one, where to look, how to run the tests. LICENSE: Apache-2.0.

Finish when `npx tsc --noEmit` and `npm test` pass, and the Clerk's plain-code half works on Atharva2026/mathjs#4 (fetch, diff, lines). I will run the real review myself. Do not commit.
