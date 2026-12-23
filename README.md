# Countersign

Agents open pull requests that promise unchanged behaviour. Overnight, Countersign's crew runs the old and the new code, merges what gives the same results, and reports what needs a person. Omega runs the crew and picks up after a crash, Tirion writes the tests, and SonarQube is the gate before a merge.

Made for the [Night Shift hackathon](https://www.wemakedevs.org/hackathons/nightshift) by WeMakeDevs with Sonar and Future AGI.

```sh
npm ci && npm run plug-test
```

This needs Node 22.18 or later, npm, Git and `ps`, but no accounts. It kills the crew four times during a shift against local stand-ins, restarts it each time, and checks that no finished work is lost or done twice.

- **The night:** 88 of 94 pull requests reviewed and 43 merged in 6 h 33 min, without a person: [report](runs/night/report.md), [log](runs/night/crew.log), [our note](runs/night/note/README.md)
- **SonarQube:** [our project](https://sonarcloud.io/project/overview?id=SihyeonJeon_countersign); its gate on `main` passes.
- **Omega:** [how it runs the crew](#how-omega-runs-the-crew)
- **Tirion at run time:** [its work with SonarQube](#tirion-and-sonarqube-at-work)
- **Tirion as builder:** [how it built this repository](docs/built-with-tirion.md)
- **The plug test:** [what to look for](#pull-the-plug-yourself)
- **A real result, checked again:** [`reproduce`](runs/README.md#check-a-result-yourself)
- **The film:** [the crew's night in 2 min 58 s](https://youtu.be/_ohpIz44W4I)

A ["kept" verdict](docs/how-it-works.md#what-a-verdict-means) covers the recorded inputs, [not every input](docs/limits.md).

## One real result

[mathjs pull request 1](https://github.com/SihyeonJeon/mathjs/pull/1) changes two lines of `src/expression/transform/bitAnd.transform.js`: `isNaN(condition1)` becomes `Number.isNaN(condition1)`, and `NaN` becomes `Number.NaN`. It's the work of the account Atharva2026. Its listed tests and its SonarQube gate passed. [The original's description](https://github.com/Atharva2026/mathjs/pull/4) asks for a check of one difference: "Inputs that are NaN only after coercion, such as a BigNumber NaN or a non-numeric string, now skip the early `Number.NaN` return and fall through to `bitAnd`."

The crew's run is that check carried out. Of 317 recorded results, 156 differ, [105 of them](runs/first-real/SihyeonJeon-mathjs-1/report.md) through the package's public entry. `math.evaluate('sqrt(-4) & 3')` gave NaN before and throws a TypeError after. [The report](runs/first-real/SihyeonJeon-mathjs-1/report.md) has the inputs; a person decides.

This repeats the tests in about half a minute and compares with the saved verdict, using the same tools and a network.

```sh
npm ci && node src/cli.ts reproduce runs/first-real/SihyeonJeon-mathjs-1
```

## The crew

- **Clerk** pins the two versions, lists the changed lines, picks small faults to plant, and has Tirion sum up what the change claims.
- **Pinner** has Tirion write tests that record what the old code does.
- **Referee** runs them twice on the old code, checks that they reach every changed line and notice the planted faults, then runs them on the new code. The verdict is **kept**, **changed**, **cannot tell** or **out of scope**.
- **Gatekeeper** adds the tests to a kept pull request, waits for SonarQube, and merges if the gate is OK for exactly that commit and the merged result passes too. The others get a label, most also a comment.
- **Reporter** writes the morning report.

### How Omega runs the crew

[Omega](https://www.npmjs.com/package/@future-agi/omega-core) handles:

- **The order of the steps.** `defineWorkflow`, `toolStep` and `workflowEdge` make one graph per pull request. `workflowLoopEdge` leads from a failed check back to the Pinner, and from a repair for SonarQube back to the push, at most twice (so far seen only against stand-ins).
- **Going on after a stop.** `createWorkflowCheckpointer` saves every step in SQLite, through `SqliteWorkflowRunStore`.
- **Single test runs and planted faults.** `SqliteOmegaDurableTaskJournalStore` keeps each finished one, so a restart skips it.
- **Calling Tirion.** `createOmega` holds two agents, the Clerk's reading of the claim and the Pinner; `CommandSubagentRunner` starts Tirion. The rest is plain code, so no model decides a verdict or a merge. [How it works](docs/how-it-works.md) has more.

## Tirion and SonarQube at work

At run time Tirion writes every test the crew adds. Its model is `claude-opus-5-6` in every published call record (`runs/*/*/calls/`).

**On this repository**, SonarQube found 8 issues under three rules in the first version. Tirion fixed each rule in its own commit: [`7f34b42`](https://github.com/SihyeonJeon/countersign/commit/7f34b429c064072dd7097a0d58ddeecb0e3cb16f) (S2871), [`45ab72a`](https://github.com/SihyeonJeon/countersign/commit/45ab72a8394d510f8569cc4f535069d7a5372455) (S8786) and [`6bf9fd0`](https://github.com/SihyeonJeon/countersign/commit/6bf9fd022e51e528716ff8b400155a122b08b5ba) (S8707).

**On [mathjs pull request 2](https://github.com/SihyeonJeon/mathjs/pull/2)**, also by Atharva2026, it took two shifts:

1. In the [first](runs/first-real/crew.log), the change kept its behaviour, but SonarQube refused `ebef6cf`, the commit with the tests: 31.1 % duplicated new lines, all in Tirion's 1,072 tests (4,505 lines). The crew left it unmerged and wrongly blamed the change. Now it asks SonarQube which files hold the duplicates.
2. Between the two shifts we changed the Pinner's instructions to ask for tables ([`656bf8a`](https://github.com/SihyeonJeon/countersign/commit/656bf8ab2209ad32f0e93767161dbcb50e102da8)). In the [second](runs/second-real/crew.log), Tirion wrote 144 tests in 239 lines, the gate was OK on `b9e9cc7`, and the crew merged it as `777ce05`.

The crew dates its test commits like the commit it reviewed, so `ebef6cf` and `b9e9cc7` carry 22 December (UTC).

## Pull the plug yourself

```sh
npm ci && npm run plug-test
```

After `npm ci` it needs no network. On GitHub's machines it passed in 55 seconds on Linux with Node 22.18.0, and in 2 min 46 s on macOS 15 (Intel) with Node 24.24.0. It's untried on Macs with Apple's processors: GitHub never gave us one; three jobs waited and were cancelled. A busy machine takes longer.

A shift works through five small pull requests while the test kills the crew with `kill -9` four times: while Tirion is writing tests, and right after a push, a comment and a merge reached GitHub but before the crew heard back. Each time it starts the same command again. It ends with eight checks, each with what was seen, and `PASS` or `FAIL`. A kill that missed its moment counts as `FAIL`.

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

**The same drill on the real services:** [mathjs pull request 3](https://github.com/SihyeonJeon/mathjs/pull/3) was killed with `kill -9` while Tirion was writing its tests, and again while the crew waited for SonarQube ([log](runs/drill/crew.log)). Each step finished once, the gate was OK on `43d946b`, and it was merged as `f69c314`.

## Run a shift on your own fork

You need:

- Node 22.18 or later with npm, Git and `ps`, and `npm ci` in this folder
- Tirion, installed and signed in; an API key that is only in an environment variable doesn't reach it
- a public fork of a JavaScript or TypeScript project that Node can run without a build, with merge commits allowed
- pull requests opened in the fork, from branches of the fork; [bringing a queue in](docs/how-it-works.md#bringing-a-queue-in) copies them from another public repository
- `gh`, signed in with write access to the fork, and `gh auth setup-git`, so that `git push` can use it
- a public SonarQube Cloud project for the fork that analyses its pull requests

**1. Describe the fork** in `targets/mine.json`:

```json
{
  "repository": "https://github.com/OWNER/REPO.git",
  "branch": "main",
  "install": ["npm", "install", "--ignore-scripts"],
  "publicEntry": "src/index.js",
  "publicTest": "test/countersign/pr-{number}-public.test.mjs",
  "directTest": "test/countersign/pr-{number}-direct.test.mjs",
  "excluded": ["test/", "dist/"],
  "maxLines": 300,
  "maxFiles": 10,
  "timeoutMs": 40000,
  "pullRequests": { "repository": "OWNER/REPO", "command": ["gh"], "git": ["git"] },
  "commitAs": { "name": "NAME", "email": "ADDRESS" },
  "gate": { "url": "https://sonarcloud.io", "project": "KEY", "pollSeconds": 15, "waitMinutes": 4 }
}
```

- `branch`: where the pull requests go, and the only branch the crew merges into
- `install`: installs the dependencies; `[]` if there are none
- `publicEntry`: the source file through which users reach the package, not a built one, because the tests have to run the changed code
- `publicTest`, `directTest`: where the crew's tests go, through the public entry and straight at the changed file; `{number}` is the pull request's number
- `excluded`: files, or beginnings of paths, whose changes aren't checked
- `maxLines`, `maxFiles`: a larger change is out of scope
- `timeoutMs`: the limit in milliseconds for the installation and for each test file; raise it if installing takes longer than 40 seconds
- `pullRequests`: the fork again, and the commands that reach GitHub
- `commitAs`: the author of the commits with tests
- `gate`: the SonarQube project's key, how often to ask, and how long to wait before the crew goes on with the next pull request; it looks again between pull requests

**2. Describe the shift** in `shifts/mine.json`:

```json
{
  "targets": [{ "target": "mine", "pulls": "open" }],
  "hours": 0, "idlePollSeconds": 60, "minFreeMb": 1000
}
```

`pulls` is `"open"` or a list of numbers. With `"hours": 0` the shift ends when the queue is empty; with `6.5` it runs for six and a half hours, looks for new pull requests every `idlePollSeconds` once the queue is empty, and starts none after that time. Under `minFreeMb` of free disk no new one is started.

**3. Try one pull request.** This changes nothing on GitHub and prints the verdict:

```sh
node src/cli.ts review --target mine OWNER/REPO#1
```

**4. Start the shift.** This comments, labels, pushes tests and merges on your fork:

```sh
node src/cli.ts shift --shift mine --run first
```

The command doesn't print its log. Follow it in a second terminal:

```sh
tail -F runs/first/crew.log
```

Afterwards read `runs/first/report.html`, or `report.md` beside it. After any stop, the same command goes on. It also picks up pull requests that were still waiting for SonarQube when the shift ended. Both files are read only at the first start: after changing one, give `--run` a new name.

More in the docs: [the options of a review](docs/how-it-works.md#command-options), [waiting, retries and the queue](docs/how-it-works.md#a-shift), [merging and commenting](docs/how-it-works.md#what-the-gatekeeper-does), [publishing the log](docs/how-it-works.md#the-published-log), [the report during a shift](docs/how-it-works.md#the-morning-report).

## The night

On 23 December 2026 the crew worked through its queue on [our fork of mathjs](https://github.com/SihyeonJeon/mathjs/pulls), from 08:17:52 to 14:51:46 UTC: 6 h 33 min without a person. It didn't crash or restart, and it ended by itself.

| Pull requests | Number |
|---|---|
| In the queue | 94 |
| Reviewed | 88 |
| Kept, all merged | 43 |
| Changed behaviour | 18, of which 16 through the public entry |
| Cannot tell | 4 |
| Out of scope | 23 |
| Not reached | 6 |

[The report](runs/night/report.md) starts with the changes that need a person. [The log](runs/night/crew.log) has every step.

**SonarQube:** its gate was OK for all 43 merges. It never refused the crew's tests that night, so none of its findings went back to Tirion. That hand-back hasn't run on a real pull request yet, only against stand-ins in the tests.

**Checked again:** `main` got stricter rules during the night, and we checked all 43 merges with them afterwards. In 6, the tests miss a fault that these rules plant. In all 6, the old and the new code still give the same results. [Our note](runs/night/note/README.md) shows how we know.

## What pull-request code is kept from doing

The crew runs other people's code. Its test runs use Node's `--permission`. Measured on Node 22.18.0 and 24.22.3, code in such a run is refused reading anything outside its checkout, writing through `node:fs`, starting processes, workers, WASI or the inspector, and loading native addons. A refusal on the new code or on the merged result prevents the merge, even when the code catches the error.

Open are the network, signals to other processes of the same user, and a few ways to write: a Unix socket at any free path, and on 22.18.0 some files inside the checkout. Installing dependencies and Tirion itself run without this restriction. So use a machine that holds no valuable secrets, and a separate user or a container for code you distrust.

The full list is in [what a test run may do](docs/how-it-works.md#what-a-test-run-may-do).

## Where the queue came from

The queue holds pull requests of other teams in this hackathon, taken from their public forks of mathjs into [ours](https://github.com/SihyeonJeon/mathjs/pulls). There are 98, from two accounts:

- [Atharva2026](https://github.com/Atharva2026/mathjs): 34 pull requests
- [vitatAkhil](https://github.com/vitatAkhil/mathjs): 64 pull requests

Each is presented as its author's work and names the original; [`intake/mathjs.json`](intake/mathjs.json) has the links. Only the tests, the verdicts and the report are ours.

[Bringing a queue in](docs/how-it-works.md#bringing-a-queue-in) shows how to do the same for your fork.

## Built with

- **Tirion 0.6.0** wrote the code: with `gpt-6.1-sol` through a ChatGPT sign-in for the commits up to `5d3d0ae`, the bundled repository with its stand-ins, and the first part of the queue and the Gatekeeper; with `claude-opus-5-6` through a Claude plan sign-in for `29c367c` and everything else after it.
- **Claude Code with Claude Opus 5.6** wrote the prompts given to Tirion, ran its sessions and the commands, and made the commits.
- **A separate Claude Opus 5.6 session** wrote the acceptance checks before the build and tests each named commit from a fresh clone.
- **Claude Fable 5.2** planned the entry and reviews each version.
- [Omega](https://www.npmjs.com/package/@future-agi/omega-core) runs the workflow and its checkpoints.
- **GitHub Actions** runs the type check, [the tests](docs/how-it-works.md#tests) and the plug test on Linux. A [workflow of its own](.github/workflows/mac.yml) runs the plug test on a Mac.

The film:

- **Codex** on `gpt-6.3-astra` did the editing and timing.
- **Gemini Neon** (`gemini-4-neon`) gave first-viewer readings of the cut plan and of the export.
- **ElevenLabs** made the narration voice.
- **Claude Fable 5.2** directed it and accepted the result.
- **Claude Opus 5.6** sessions recorded the footage.

Licensed under Apache-2.0; see `LICENSE`.
