The fix round is committed. Next is what makes this a crew that can be left alone for a night: a queue it works through, and a Gatekeeper that acts on the verdicts. Another session is building the stand-ins for Tirion, GitHub and SonarQube and a small bundled repository in `plug-test/`, against the interface below, so keep to that interface and leave `plug-test/` alone.

# What the shift is for

A maintainer leaves the crew on a repository in the evening. In the morning every pull request in the queue has an answer they can check, and the ones that kept behaviour and passed SonarQube are merged. They must be able to trust that nothing was merged that wasn't both, and that a crash at 3 a.m. neither lost work nor did anything twice.

`node src/cli.ts shift --shift NAME-or-path --run NAME [--state DIR]` works through the queue, one pull request at a time. The same command after any stop continues. `review` stays as it is and touches nothing outside.

- The queue is read at the start and saved, then read again when it is empty; new pull requests join at the end. Until `hours` have passed since the shift first started, an empty queue means waiting `idlePollSeconds` and looking again, with one log line when the waiting starts and one per half hour, not one per look. After `hours` no new pull request is started; the one in hand is finished. With `hours: 0` the shift ends when the queue is empty. It exits 0 at the end, with a closing line in the log and one line per pull request in the queue, including those not reached.
- One crew lock for the whole shift. The lock, crash and resume lines still name the pull request in hand. On a restart, one line says which pull requests were already finished; they aren't opened again.
- Working folders are per target, not per review: one mirror, one Pinner checkout, one Referee checkout, used by every review of that target. On mathjs one review's folders and Tirion's index of them cost about 200 MB, and the night has dozens. Every step puts its checkout into the right state from what is saved, and never trusts what an earlier step or another review left there. Keep each review's pinned commits in the mirror under refs of its own, so `reproduce` still works later.
- Before each pull request: if free disk is under `minFreeMb`, say so in the log and wait instead of starting.
- Not every failure is a verdict. When Tirion can't run at all (a usage limit, sign-in, network, exit code 75), or GitHub or SonarQube doesn't answer, that says nothing about the pull request and must not use up one of its three attempts. Wait and try again: 1, 2, 5, 10, then every 20 minutes, with one log line for each wait naming the reason. After 3 hours on one pull request put it at the end of the queue; the second time that happens it ends as "cannot tell" with that reason. A Tirion call that ran out of its time, or finished without the test files, is still an attempt.
- An exception inside one review is logged with its message, retried once, then recorded as "cannot tell: the crew failed on this one", and the shift goes on.

# What the Gatekeeper does

Its steps are in the same Omega workflow, after the verdict, each with its own checkpoint. Only plain code decides.

1. **kept.** Make a commit on top of the reviewed head that adds only the accepted test files, by `commitAs`, with a date taken from the head commit, so the same files always give the same commit. Push it to the pull request's branch. If the branch is no longer at the reviewed head or at our own commit, someone moved it: don't push, don't merge, say so.
2. Wait until SonarQube has analysed exactly that commit, then read the gate, the open issues and the hotspots, and check again that the result is still for that commit. The log line puts the gate next to the commit: `gate OK on 4f2a91c, 0 new issues`.
3. The gate is not OK, or there are issues on our test files: if the findings are on our test files, they go back to the Pinner with SonarQube's rule, line and message, in the same Tirion session, at most twice; these tries are counted apart from the three attempts. The Referee checks the repaired files from the start, and the new commit goes on top of the last one. Findings only on the pull request's own code aren't ours to fix: it isn't merged, and the outcome names them. No result within `waitMinutes`: not merged, says so. A failed repair leaves the verdict as it was, "kept", and the outcome "not merged" with the reason.
4. The gate is OK. If the target branch has moved past the verdict's base, build the merge of its current tip and the pull request in the Referee's checkout and run this pull request's tests there, together with the test files of every pull request the crew merged before (they are on the branch). A conflict or a failure means no merge and one line why. Then look once more: branch tip still the one tested, head still our commit. Merge with that `sha`.
5. **changed** and **cannot tell** are never pushed to and never merged. They get one comment: the verdict, the claim, up to ten rows of input, before, after and level (or what couldn't be established), and the command that reproduces it. Write it for the person who has to decide about this pull request and has never heard of the crew. A kept pull request that wasn't merged gets one comment with the reason.
6. Every pull request gets one label: `countersign: kept`, `countersign: changed`, `countersign: cannot tell`, `countersign: out of scope`. Out of scope gets no comment.

Every action outside has a stable ID made of the review, the action and what it acts on. Before it is tried, and again after any restart, look outside for its result: our commit on the branch, a comment carrying the ID in an HTML comment, the pull request merged. If it is there, log `skipped` with "already there" and take it as done. This has to hold when the crew is killed after GitHub did it and before we heard back. The event's data carries `effect` (the ID), and `commit` and `gate` where they apply.

Texts sent to GitHub (comments, commit messages, merge texts) contain no `@`, no `owner/repo#number`, no `#number` and no links to other pull requests, because GitHub notifies people and marks other pull requests for those. Take them out of quoted text too: a claim or an input can contain them. Put one function in front of everything that is sent, and test it. No path of this machine in them either.

`outcome.json` beside `verdict.json`: what was done (`merged`, `not merged`, `commented`, `labelled only`), why, the commits, the gate with its commit and the link to its page, the merge commit, the comment's link, and the time and tokens this pull request used.

GitHub and git pushes get the full environment of the crew. A machine that hands out credentials per command can set `COUNTERSIGN_FORGE_PREFIX` (words put in front of every `command` and `git` call to the outside); read it at every start, don't save it. The crew's own Git commands and Tirion don't get the prefix, and target code still gets none of the environment.

Set `targets/mathjs.json` to `SihyeonJeon/mathjs`, branch `develop`, gate project `SihyeonJeon_mathjs`, `commitAs` `SihyeonJeon <120177111+SihyeonJeon@users.noreply.github.com>`, and add `shifts/night.json`. A new workflow version is fine; nothing saved needs to carry over.

# Tests

Use small fakes of your own in `test/` for GitHub and SonarQube for now. What matters most: killed with SIGKILL after the push landed, after the comment landed and after the merge landed, in each case before the crew heard back, and each exists once at the end; a gate failure on the tests repaired and merged; a gate failure on the change's own code not merged; a moved branch; a merge conflict; a merged result that fails although both sides pass alone; a Tirion usage limit that waits without using an attempt (make the waits settable for tests); two pull requests through one working folder; the text filter. Keep the suite under two minutes.

Update the README for all of this, plainly. Run the type check and the tests until they pass, and end with what you did, what you left out, and anything in this text you found wrong.

## The interface between the crew and the outside world

Target file (`targets/NAME.json`), new optional fields:

```json
{
  "repository": "https://github.com/OWNER/REPO.git",
  "publicTest": "test/countersign/pr-{number}-public.test.mjs",
  "directTest": "test/countersign/pr-{number}-direct.test.mjs",
  "pullRequests": { "repository": "OWNER/REPO", "command": ["gh"], "git": ["git"] },
  "commitAs": { "name": "NAME", "email": "ADDRESS" },
  "gate": { "url": "https://sonarcloud.io", "project": "KEY", "pollSeconds": 15, "waitMinutes": 20 }
}
```

`{number}` is the pull request's number. Shift file (`shifts/NAME.json`): `{ "targets": [{ "target": "mathjs", "pulls": "open" }], "hours": 6.5, "idlePollSeconds": 300, "minFreeMb": 1500 }`; `pulls` is `"open"` or a list of numbers.

GitHub, only through `command` (these calls and no others; bodies are JSON on stdin):

- `api repos/R/pulls?state=open&sort=created&direction=asc&per_page=100&page=K` gives `[{number, title, body, state, merged_at, html_url, head: {ref, sha, repo: {full_name}}, base: {ref, sha}}]`
- `api repos/R/pulls/N` gives one of those, plus `merged`, `merge_commit_sha`
- `api repos/R/issues/N/comments?per_page=100&page=K` gives `[{id, body, html_url}]`
- `api -X POST repos/R/issues/N/comments --input -` with `{body}`
- `api -X POST repos/R/issues/N/labels --input -` with `{labels: [...]}` (adding a label twice changes nothing)
- `api -X PUT repos/R/pulls/N/merge --input -` with `{sha, merge_method: "merge", commit_title, commit_message}` gives `{sha, merged, message}`; exit code 1 and `{message, status}` on stdout when the head is no longer `sha` (409) or it can't be merged (405)

Pushes: `GIT push URL COMMIT:refs/heads/BRANCH`, never forced. Lookup: `GIT ls-remote URL refs/heads/BRANCH`. URL is the target's `repository`; `refs/pull/N/head` follows the branch.

SonarQube, over HTTP GET without a token (`U` is the gate's url, `K` its project):

- `U/api/project_pull_requests/list?project=K` gives `{pullRequests: [{key: "12", commit: {sha}, status: {qualityGateStatus: "OK"|"ERROR"}, analysisDate}]}`
- `U/api/qualitygates/project_status?projectKey=K&pullRequest=N` gives `{projectStatus: {status, conditions: [{status, metricKey, comparator, errorThreshold, actualValue}]}}`
- `U/api/issues/search?componentKeys=K&pullRequest=N&resolved=false&ps=500` gives `{total, issues: [{key, rule, severity, component: "K:path/to/file", line, message}]}`
- `U/api/hotspots/search?projectKey=K&pullRequest=N&status=TO_REVIEW&ps=500` gives `{hotspots: [{key, component, line, message}]}`

A result belongs to a push only when `commit.sha` in the list is the pushed commit.
