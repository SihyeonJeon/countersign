Read `README.md` and `src/` first. Countersign's crew reviews pull requests and proves with executed tests whether a change kept behaviour. It has a restart promise: `kill -9` at any moment, start again, no finished step repeated, nothing done twice outside. You are building what lets a stranger check that promise on their own machine in two minutes, with no accounts, no keys and no network: a small bundled repository with pull requests, and stand-ins for the three outside parts, which are Tirion (the coding agent), GitHub and SonarQube. Everything else in that check is the real crew. Another session is building the crew's queue and its Gatekeeper (push, SonarQube gate, merge, comments) at this moment, so work only inside `plug-test/` and `test/standins.test.ts`, and keep to the interface at the end. The script that starts and kills the crew comes in a later step; don't write it.

# The bundled repository

`plug-test/practice/`: a small, believable JavaScript package (ES modules, no dependencies) called `parcel` that weighs, prices and labels parcels: a public entry `index.js`, three or four files in `src/`, and its own small test. The pull requests are the kind that agents write to clear static-analysis findings, each with a title, a body and its changed files:

1. `parseInt` → `Number.parseInt` in reading a weight. Behaviour kept. SonarQube finds a real flaw in the first version of the crew's test file (an unused variable, `javascript:S1481`), and is content after the repair.
2. `isNaN` → `Number.isNaN` in a public check that also receives strings. Behaviour changed, visible through the public entry.
3. A tidier expression in the price calculation. Kept. It is merged after 1, so the branch has moved.
4. Text in `README.md` only. Out of scope.
5. `||` → `??` for a default value. Changed for an empty string or 0.
6. A change inside a branch the tests don't reach. The crew can't tell, after three attempts.
7. Another rewrite of the line that 3 changes. Kept on its own, and conflicts with 3 when it is merged.
8. A change in an internal helper whose public callers hide the difference. Changed on direct calls only.

`plug-test/practice.ts` exports a function that builds all this into an empty folder: a bare repository `github.git` (branch `main`, one branch per pull request, `refs/pull/N/head`), `github.json` (pull requests, comments, labels, merges), `github-record.log`, `settings.json`, and a target file and a shift file that point at it, with absolute paths and the port the caller passes. Fixed names and dates, so the commits are the same everywhere.

# The three stand-ins

They are honest about being stand-ins: the first line of each file says what it replaces and that the rest is real. None of them imitates a verdict or a check that the crew makes itself.

- `plug-test/tirion.mjs` takes the arguments `src/tirion.ts` passes (`test/scripted-tirion.mjs` shows them), refuses a session that another live process holds, and "writes" the test files by copying prepared ones from `plug-test/answers/N/`, with a wait before and between the files, so that a kill can land in the middle. It finds the practice folder through `TIRION_HOME` and the pull request through the test path in the prompt (`pr-N-`); the claim is chosen by the change's message in the prompt. The test files are ordinary tests you write now, of the quality a careful engineer would: they pass on base, reach the changed lines and notice changed values, because the real Referee will judge them. For 6 the three versions are honest attempts that don't reach the line. For 1 there is a second version, given when the prompt carries SonarQube's finding. It appends every call to `tirion-calls.log`: time, role, pull request, started, finished.
- `plug-test/gh.mjs` answers the GitHub calls listed below from `github.json` and `github.git`, finding the folder through `COUNTERSIGN_PRACTICE`. A merge makes a real merge commit in `github.git`, and refuses a conflict or a moved head as GitHub does. It writes safely when two run at once. A `post-receive` hook in `github.git` moves `refs/pull/N/head` with the branch and records the push.
- `plug-test/sonarqube.mjs --dir DIR --port PORT` is a small HTTP server on 127.0.0.1 that answers the four SonarQube calls. An analysis of a pull request's head appears a few seconds after the push, as on the real service, and until then the list still shows the earlier commit. Its findings come from actually looking at the test files in the pushed commit for that one rule (an unused variable), not from a list of pull requests. It ends itself after 15 minutes without a request.

`github-record.log` is what a judge reads to see that nothing happened twice, so make it readable: a time, then `push`, `comment`, `label` or `merge`, the pull request, the commit or the first line of the text. One line for each thing that changed GitHub. Reads aren't in it. `gh.mjs` and the push hook wait `answerSeconds` between doing something and answering, so that a kill can land when GitHub has done it and the crew hasn't heard.

`settings.json`: `tirionSeconds`, `gateSeconds`, `answerSeconds`.

# Check it

`test/standins.test.ts`: the practice repository builds the same commits twice; every GitHub and SonarQube call in the interface; a conflict and a moved head refused; two comments at once both kept; the server's result follows the pushed commit. Then, for each of the eight pull requests, run the existing `node src/cli.ts review` against the practice repository with these stand-ins and check the verdict and the level. `{number}` in test paths isn't supported there yet, so write a target file per pull request with the number filled in. Keep the waits near zero in tests, and the test file under a minute.

Node 22.18 or newer, Linux and macOS, no new dependencies. End with what you did, what you left out, and anything in this text you found wrong.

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
