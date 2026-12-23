SonarQube analysed this commit in a pull request (public, project SihyeonJeon_countersign, pull request 1) and has the findings below in files that are yours for this task. The gate has to be OK with zero findings, by real fixes: no suppression comments, no exclusions, no marking. Behaviour stays the same, and a fix must not only move the finding somewhere else. Another session in this same folder fixes the findings in plug-test/ and test/ at this moment; leave those files alone, don't stash, reset or commit anything.

- src/gatekeeper.ts:127 typescript:S5850: Group parts of the regex together to make the intended operator precedence explicit.
- src/gatekeeper.ts:37 typescript:S8786: Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.
- src/intake.ts:79 typescript:S8786: Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.
- src/journal.ts:29 typescript:S7737: Do not use an object literal as default for parameter `machine`.
- src/outside.ts:66 typescript:S8786: Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.
- src/outside.ts:72 typescript:S8786: Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.
- src/report.ts:160 typescript:S8786: Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.
- src/report.ts:185 typescript:S8786: Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.
- src/report.ts:196 typescript:S6959: Add an initial value to this "reduce()" call.
- src/report.ts:52 typescript:S8786: Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.
- src/runner.ts:48 typescript:S1523: Make sure that this dynamic injection or execution of code is safe.
- src/runner.ts:48 typescript:S1523: Make sure that this dynamic injection or execution of code is safe.
- src/source.ts:134 typescript:S7727: Do not pass function directly to `.filter(…)`.

- S1523: the rule accepts a literal text as the argument, so write the two fixed texts right there.
- S8786: the regular expressions take texts from outside, so replace them with a scan that only moves forward, or with string methods; check each with a hostile input of 200,000 characters that it stays linear, and with the ordinary cases that it still finds the same.

Also the README, which has seven negatives written out in the form "is not", "are not", "does not"; the word check for texts people read allows two in the whole file. Use contractions or say what the thing does instead.

Type check at the end, then , ,  and  side by side. You have about eight minutes; other work waits for this. Answer in a few lines.
