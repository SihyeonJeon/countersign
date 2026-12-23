I stopped you: git push can't run in your sandbox here, so I ran the test outside and printed the section. The test found a real fault in the report, so don't just adapt it.

"What went wrong tonight" now lists eight rows titled "SonarQube refused the crew's own tests": 1 once, 2 three times, 3, 5, 6 and 7 once each. What the crew itself found out and saved (`outcome.json` reason, the gate's events; see `whose` in `src/gatekeeper.ts`):
- 1 repaired and merged; 2 refused, repaired, refused, repaired, refused; 7 refused, the repair changed nothing: our tests. These belong there. For 2, two repairs and the final refusal are three rows; fine, or one entry that tells it in order.
- 3: "ERROR for the change itself: b.js:4, 1 duplicated line". The report says the opposite, by its arithmetic "at most 1 can be the change's". It doesn't belong under what the crew did wrong, and its entry under "Kept but not merged" must name the change's line.
- 5 and 6: "whose lines these are is not known", "SonarQube does not show the duplicated lines of …". The report must say that, and not that it was our tests.

So: when the crew saved whose lines they are, that is what the report says. The arithmetic over new lines is only for records of the first real shift, which have no such statement (reason "SonarQube's gate is ERROR for the change itself: new_duplicated_lines_density is 31.1, limit 3" with no file and line named, `[local path cut]`).

Then bring the assertions at the end of `test/shift.test.ts` "duplicated lines: ours are repaired …" in line, checking rows for 1, 2 and 7 and none for 3, 5 and 6. Add the same cases to `test/report.test.ts` with hand-made records, which you can run. I run the shift test.

Also, SonarQube githubactions:S6505: `npm ci --ignore-scripts` in `.github/workflows/test.yml`.

Type check, `test/report.test.ts`. Uncommitted, a few lines. Please be quick.
