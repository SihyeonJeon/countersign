Read `README.md` and `src/` first. Countersign's crew reviews the open pull requests of a repository we own. Tonight's queue is real: pull requests that other people's agents wrote on public forks of an open-source project. They have to be brought into our own fork first, because there the crew may push, SonarQube analyses them, and merging harms no one. This is a preparation a person runs once, not a part of the night. Another session is working on the queue and the Gatekeeper at this moment, so work only in `intake/`, `src/intake.ts`, `test/intake.test.ts` and the one new branch in `src/cli.ts`.

`node src/cli.ts intake --target mathjs --from OWNER/REPO [--pulls 4,7-12] [--dry-run]` takes the pull requests of a public source repository, in order of number, into the target's `pullRequests.repository` as pull requests against its `branch`. The target file's new fields and the GitHub calls are in the interface at the end; intake needs one call more: `api -X POST repos/R/pulls --input -` with `{title, head, base, body}`.

- Read the source with Git only: `ls-remote` for `refs/pull/*/head` and the default branch, then a fetch into a folder of its own under the state folder. Don't call the GitHub API for the source and don't read its pull requests' text, comments or reviews; the title is the subject line of the commit. The source's default branch can be ahead of ours with its own earlier merges, so a pull request's own change is what lies between its merge base with the source's default branch and its head.
- If that range starts on a commit our target branch contains, push those commits as they are, so that author and commit ID stay the author's. If not, carry the change over: one commit on our target branch with the same change, the original author name, address and date, committed by `commitAs`, and a last line in the message that says it was carried over and from which commit. If it doesn't apply cleanly, leave it out and say so.
- **Nothing may reach the source repository, not even a mention.** GitHub writes into another pull request's timeline when a title, body, comment or commit message links to it, and notifies people named with `@`. Titles, bodies and messages we send contain no `@`, no `owner/repo#n`, no `#n`, no `GH-n` and no link to another repository's pull request, issue or commit. The body names the source in backticks: the repository, "pull request 4", the author name and the commit. If a commit that would be pushed as it is has a message with such a reference, carry it over with a cleaned message instead. One function decides this, and it has the most tests.
- Write `intake/<target>.json` in this repository: `{ "<our number>": { "repository": "OWNER/REPO", "number": 4, "account": "OWNER", "url": "https://github.com/OWNER/REPO/pull/4", "commit": "SHA of the source's head", "title": "...", "how": "as it was" | "carried over" } }`. The morning report uses it to name each author's account and link the original as their work. Links in a file notify nobody; the rule above is about what goes to GitHub as a title, body or message. The body on our side says plainly that the change is that account's work, in backticks, and that it was brought into this fork to be reviewed here.
- Branch name `intake/OWNER/N`. Running the command again changes nothing that is already there: it looks for the branch and for an open or closed pull request from it before it creates either, also after having been stopped between the two.
- Wait two seconds between pull requests. At the end print a table: source number, our number or the reason it was left out, "as it was" or "carried over", title. `--dry-run` prints the same table without sending anything.
- `COUNTERSIGN_FORGE_PREFIX`, if set, holds words put in front of the `command` and `git` calls that go to our repository, and only of those.

Test it against local bare repositories and a small fake of the GitHub command. Cover a range that is on our branch, one that isn't, a conflict, messages with each kind of reference, a second run, and a stop between the push and the creation. Add a short README section under "Bring a queue in". Type check and your tests must pass; the test file stays under 20 seconds. End with what you did, what you left out, and anything in this text you found wrong.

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

Leave the work uncommitted; I commit it. This machine has 8 cores and 32 GB.
