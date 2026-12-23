# Were the night's merges right?

24 December 2026. We wrote this note after the shift, with rules the crew didn't have yet. It's for a reader who has just read `report.md`. The crew's own files are unchanged.

We ran the published tests of each merge again, against every fault that today's rules plant. In six merges the tests miss one. In all six, the old and the new code still give the same results.

| What | Number |
| --- | --- |
| Merges covered, #5 to #92 | 43 |
| Today's rules plant no fault that the night's didn't | 28 |
| They plant new ones, and the tests notice them all | 9 |
| They plant new ones, and the tests miss one | 6 |
| The night's rules | Countersign at `ff48c4c` |
| Today's rules | Countersign at `2aa89d0` |
| Data | [`recheck.json`](recheck.json) |

## The merges against today's rules

A fault is a small change that we plant in the code to see whether a test notices. This table has only the faults that the night's rules didn't plant. They're written as in the old code; in the new code it's the same fault in the new spelling. #85 and #92 have their new fault on one side only. The number is how many inputs noticed it.

| Merge | Line | Fault | On the old code | On the new code |
| --- | --- | --- | --- | --- |
| #6 | `src/expression/parse.js:1567` | `16` → `17` in `parseInt(unicode, 16)` | noticed, 58 | noticed, 58 |
| #12 | `src/expression/transform/print.transform.js:19` | `!isNaN(part) && part.length > 0` → `!isNaN(part)` | noticed, 7 | noticed, 7 |
| #12 | `src/expression/transform/print.transform.js:19` | `!isNaN(part)` → `true` | noticed, 23 | noticed, 23 |
| #12 | `src/expression/transform/print.transform.js:20` | `1` → `2` in `parseInt(part) - 1` | noticed, 59 | noticed, 59 |
| #14 | `src/json/replacer.js:21` | `typeof value === 'number' && (…)` → `typeof value === 'number'` | noticed, 16 | noticed, 16 |
| #14 | `src/json/replacer.js:21` | `!Number.isFinite(value) \|\| isNaN(value)` → `!Number.isFinite(value)` | **not noticed** | **not noticed** |
| #17 | `src/function/algebra/rationalize.js:249` | `node.args[1].type !== 'ConstantNode' \|\| !isInteger(…)` → `node.args[1].type !== 'ConstantNode'` | noticed, 22 | noticed, 22 |
| #28 | `src/type/fraction/function/fraction.js:55` | `!Number.isFinite(x) \|\| isNaN(x)` → `!Number.isFinite(x)` | **not noticed** | **not noticed** |
| #29 | `src/function/arithmetic/norm.js:171` | `typeof p === 'number' && !isNaN(p)` → `typeof p === 'number'` | noticed, 11 | noticed, 11 |
| #38 | `src/expression/parse.js:1567` | `16` → `17` in `parseInt(unicode, 16)` | noticed, 51 | noticed, 51 |
| #46 | `src/function/special/erf.js:99` | `/ 16` → `/ 17` in `parseInt(y * 16) / 16` | noticed, 14 | noticed, 14 |
| #46 | `src/function/special/erf.js:125` | `/ 16` → `/ 17` in `parseInt(y * 16) / 16` | **not noticed** | **not noticed** |
| #49 | `src/function/algebra/rationalize.js:249` | `node.args[1].type !== 'ConstantNode' \|\| !isInteger(…)` → `node.args[1].type !== 'ConstantNode'` | noticed, 23 | noticed, 23 |
| #52 | `src/json/replacer.js:21` | `typeof value === 'number' && (…)` → `typeof value === 'number'` | noticed, 19 | noticed, 19 |
| #52 | `src/json/replacer.js:21` | `!Number.isFinite(value) \|\| isNaN(value)` → `!Number.isFinite(value)` | **not noticed** | **not noticed** |
| #53 | `src/function/special/erf.js:99` | `/ 16` → `/ 17` in `parseInt(y * 16) / 16` | noticed, 8 | noticed, 8 |
| #53 | `src/function/special/erf.js:125` | `/ 16` → `/ 17` in `parseInt(y * 16) / 16` | **not noticed** | **not noticed** |
| #63 | `src/type/boolean.js:73` | `x !== '' && !isNaN(num)` → `x !== ''` | noticed, 39 | noticed, 39 |
| #64 | `src/type/fraction/function/fraction.js:55` | `!Number.isFinite(x) \|\| isNaN(x)` → `!Number.isFinite(x)` | **not noticed** | **not noticed** |
| #85 | `src/expression/node/FunctionNode.js:75` | `2` → `3` in `match[2]` | noticed, 4 | not planted |
| #92 | `src/function/statistics/cumsum.js:46` | the whole object with the functions for each kind of input, 24 lines from line 38 → `undefined` | not planted | noticed, 55 |

For the other merges, today's rules plant nothing that the night's rules didn't.

## The misses

The night merged these on a check that didn't prove this operand or number. With these tests, today's rules would have left them for a person. This is what that person would look at.

| Merge | Original pull request | Today's rule that holds it back | Fault that the tests miss | Look yourself |
| --- | --- | --- | --- | --- |
| #14 | [vitatAkhil/mathjs pull request 6](https://github.com/vitatAkhil/mathjs/pull/6) · account: vitatAkhil | a side of `\|\|` never decided a result | `isNaN(value)` left out | `node runs/night/note/same-results.mjs 14` |
| #28 | [vitatAkhil/mathjs pull request 16](https://github.com/vitatAkhil/mathjs/pull/16) · account: vitatAkhil | a side of `\|\|` never decided a result | `isNaN(x)` left out | `node runs/night/note/same-results.mjs 28` |
| #46 | [Atharva2026/mathjs pull request 17](https://github.com/Atharva2026/mathjs/pull/17) · account: Atharva2026 | a number raised by one | line 125, `/ 17` for `/ 16` | `node runs/night/note/same-results.mjs 46` |
| #52 | [Atharva2026/mathjs pull request 20](https://github.com/Atharva2026/mathjs/pull/20) · account: Atharva2026 | a side of `\|\|` never decided a result | `isNaN(value)` left out | `node runs/night/note/same-results.mjs 52` |
| #53 | [vitatAkhil/mathjs pull request 36](https://github.com/vitatAkhil/mathjs/pull/36) · account: vitatAkhil | a number raised by one | line 125, `/ 17` for `/ 16` | `node runs/night/note/same-results.mjs 53` |
| #64 | [Atharva2026/mathjs pull request 24](https://github.com/Atharva2026/mathjs/pull/24) · account: Atharva2026 | a side of `\|\|` never decided a result | `isNaN(x)` left out | `node runs/night/note/same-results.mjs 64` |

Run the lines from the top folder of a clone. They need Node and no installation. Without a number, [`same-results.mjs`](same-results.mjs) shows all six.

### #14, #28, #52 and #64: the operand after `||`

#64 has the same line and the same fault as #28. #52 has the same line and the same fault as #14.

`Number.isFinite(x)` is true only for finite numbers, so the operand after `||` is evaluated only for those, and for them both `isNaN(x)` and `Number.isNaN(x)` are false.

So the old and the new code agree on every value. Leaving the operand out changes nothing either, so no test can notice this fault. The script shows both, one row for each kind of value. An error would count as a result, with its name, but no value here causes one.

### #46 and #53: `/ 16` on line 125

Both made the same edit: `parseInt` became `Number.parseInt` on lines 99 and 125. The two names stand for the same function object, and the script prints that. So the old and the new code can't differ.

The fault is about the tests, not about the edit. Line 125 only runs for numbers above 4 and below 2 ** 53. There, `ysq` splits one power of e into two factors. Their product is the same for any `ysq`, except for rounding. That's why `/ 17` is so hard to notice, but it isn't impossible:

| Values of y | How many | Differ | Where from |
| --- | --- | --- | --- |
| 4 to about 4.6e18 | 406,002 | 0 | measured by us with the function of mathjs itself; from 2 ** 53 up it returns 1 without line 125 |
| 4 to 6, even steps | 400,000 | 0 | the script, from the formula |
| 4.019710061666666 and three more | 4 | 4, each in the 16th decimal | the script; we found them in a finer search |

So a test for this number exists. `erf(4.019710061666666)` is `0.9999999868979352`, and with the fault it's `0.9999999868979353`. The published tests don't have such an input.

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

## What the crew looked at

The night's rule left out a pair of changed lines if the part that differs held no code. It also checked only the JavaScript and TypeScript files outside the excluded folders. We looked for changes that it passed over in either way. The crew's own test files don't count.

| What | Found |
| --- | --- |
| Merges scanned | 43 of 43 |
| Line pairs left out as holding no code | none |
| Changed files outside the checked list | none |
| Files changed by each original pull request, all 43 | 1 |

## When Tirion stopped early

The log says "Tirion cannot work" five times, with only a session's name. Each time the crew waited one minute and continued the same session. Each of the five got its verdict.

| Pull request | In the log, UTC | Verdict | Reason |
| --- | --- | --- | --- |
| #34 | 09:51:02 | changed | the session's record no longer exists |
| #60 | 12:27:53 | kept | the session's record no longer exists |
| #69 | 13:05:49 | kept | the session's record no longer exists |
| #76 | 13:47:37 | kept | an extra check of Tirion's own still failed |
| #92 | 14:46:56 | kept | an extra check of Tirion's own still failed |

For #76 and #92 we read the reason in the session's own record. Tirion had written the test files and they passed. But it ended its turn as incomplete, because that extra check still failed: "Completion recovery stopped: the check still fails after one request, with no file changed since."

For #34, #60 and #69 we can't tell the reason. The crew deletes a session when its pull request is finished.

The log doesn't show the reason, because the crew prints only the first line of Tirion's error output. That line is just the session's name.

## After the shift

We took no action on the fork after the shift. The merges stand.
