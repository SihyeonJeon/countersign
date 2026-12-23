The unattended shift has ended by itself. `runs/night/` holds the crew's files, final and unchanged. **Change only `runs/night/note/`.** You have about 8 minutes.

`runs/night/note/recheck.json` is new: it has all 43 merges now, checked with the rules of Countersign at `2aa89d0`. Bring `README.md` and `same-results.mjs` in that folder in line with it.

1. The first table and the text: 43 merges, #5 to #92; 28 get no new fault, 9 get new ones and the tests notice them all, 6 miss one. "Today's rules" are at `2aa89d0`. The merges with new faults since the draft are #63, #64, #85 and #92; add their rows to the big table. For #92 the part of the code that is taken out is a whole object of 27 lines; name it in words with its first line number, don't print it.
2. The new miss is #64: the same line and the same fault as #28. Add it to its section, to the table of misses with its original pull request, account and link, and to the script. The original's number and account are in `recheck.json` and in `runs/night/SihyeonJeon-mathjs-64/`. Don't open any page on the web.
3. The scan is complete: all 43 merges, no line pair left out as holding no code, no changed file outside the checked list, one file changed by each original pull request. The table says so without "so far".
4. A new short section after "What the crew looked at": the log says five times "Tirion cannot work" with only a session's name: #34, #60, #69, #76 and #92. Each time the crew waited one minute and continued the same session, and each of the five got its verdict. For #76 and #92 we read the reason in the session's own record: Tirion had written the test files and they passed, but it ended its turn as incomplete, because an extra check of its own still failed: "Completion recovery stopped: the check still fails after one request, with no file changed since." For #34, #60 and #69 that record no longer exists, because the crew deletes a session when its pull request is finished. The crew's log prints the first line of Tirion's error output, which is only the session's name.
5. At `<!-- authors-lists -->` put the section below, word for word, and take the mark out.

Every number in the note comes from `recheck.json`, the crew's files, the script's output or this prompt. Recount each one by a small script outside the repository, the old ones as well. Run `node runs/night/note/same-results.mjs` once without a number and once for each miss. Check that every relative link in the note leads to a file.

Short, plain sentences, contractions. No local paths. Nothing about an author beyond account and link. Leave it uncommitted. End with each number and the file that it's from.

The section:

## Beside an author's own review

One of the two authors published a review of its own pull requests on 23 December: [docs/runs/2026-12-23-pr-review.md](https://github.com/Atharva2026/night-crew/blob/HEAD/docs/runs/2026-12-23-pr-review.md) in Atharva2026/night-crew, read again at 14:53 UTC. Among its mathjs pull requests it names one as behaving differently, pull request 4, and says that pull request 5 fixes the same pattern correctly. We compared after every verdict here was final; the crew never saw that page. We know of no such page for vitatAkhil's pull requests.

| Original | Here | That review | The crew's record |
| --- | --- | --- | --- |
| [Atharva2026/mathjs pull request 4](https://github.com/Atharva2026/mathjs/pull/4) · account: Atharva2026 | #1, in an earlier shift | named: an edge case behaves differently | changed: 156 of 317 results differ ([first-real](../../first-real/SihyeonJeon-mathjs-1/report.md)) |
| [Atharva2026/mathjs pull request 5](https://github.com/Atharva2026/mathjs/pull/5) · account: Atharva2026 | #11 | "fixes the same pattern correctly" | changed: 35 of 114 results differ. ``math.evaluate(`bigint(5) \| bigint(2)`)`` threw `TypeError: Cannot convert a BigInt value to a number` before and gives `7n` now |
| [Atharva2026/mathjs pull request 8](https://github.com/Atharva2026/mathjs/pull/8) · account: Atharva2026 | #18 | not named | changed: 4 of 139 |
| [Atharva2026/mathjs pull request 10](https://github.com/Atharva2026/mathjs/pull/10) · account: Atharva2026 | #24 | not named | changed: 4 of 116 |
| [Atharva2026/mathjs pull request 13](https://github.com/Atharva2026/mathjs/pull/13) · account: Atharva2026 | #35 | not named | changed: 26 of 139 |
| [Atharva2026/mathjs pull request 21](https://github.com/Atharva2026/mathjs/pull/21) · account: Atharva2026 | #57 | not named | changed: 24 of 150 |
| [Atharva2026/mathjs pull request 31](https://github.com/Atharva2026/mathjs/pull/31) · account: Atharva2026 | #81 | not named | changed: 26 of 149 |
| [Atharva2026/mathjs pull request 33](https://github.com/Atharva2026/mathjs/pull/33) · account: Atharva2026 | #87 | not named | changed: 22 of 72, none through the public entry |

So the two agree on pull request 4. For seven more the crew recorded results that differ, with the inputs in [report.md](../report.md) and in each folder's `verdict.json`; `node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-11'` runs the first of them again. A differing result isn't a judgement of the change: in #11 a call that threw now returns a value. It's what a person would look at before merging.
