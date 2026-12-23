I ran it on Atharva2026/mathjs#4 with the real Tirion and killed the crew with `kill -9` two minutes into the Pinner. The restart found and ended the leftover Tirion, skipped clerk and claim, and went on. These came out of it.

1. The restart lost the Pinner's work. The checkout was reset, but the resumed Tirion session remembers having written its files, so it answered after 10 seconds that everything was done, with no file there. That was counted as a failed attempt. When a Pinner call was interrupted: keep whichever of the two test files are in the checkout, reset everything else, and let the message to the resumed session say that it was interrupted, which test files are in the folder now, and that it should finish them. The scripted Tirion should be able to behave like this (remember its session and claim to be done) so the test would have caught it.

2. crew.log is for people. It now has a line for every git command and a JSON tail on every line; a judge has to be able to read it. I want lines like these, aligned, and nothing else in that file:

   03:56:47Z  mathjs#4  Clerk     start    reading the pull request
   03:57:00Z  mathjs#4  Clerk     done     1 file, 2 changed lines on base and 2 on head, 6 faults to plant → Clerk (claim)
   03:57:11Z  mathjs#4  Clerk     done     claims: "…" (Tirion, 10.8 s, 9,279 tokens in, 67 out) → Pinner
   03:57:11Z  mathjs#4  Pinner    start    attempt 1 of 3: writing tests on base b4e83be
   03:59:14Z  mathjs#4  crew      crash    the crew stopped without warning during the Pinner's attempt 1
   03:59:16Z  mathjs#4  crew      done     ended the leftover Tirion (pid 3451817)
   03:59:17Z  mathjs#4  crew      resume   from the checkpoint before the Pinner, attempt 1
   03:59:17Z  mathjs#4  Clerk     skipped  already done: reading the pull request, claim
   …          mathjs#4  Referee   done     base: 41 tests passed twice, every changed line executed → faults on base
   …          mathjs#4  Referee   retry    fault not noticed: … → Pinner, attempt 2 of 3
   …          mathjs#4  Referee   verdict  changed: 25 of 78 tests differ on head, 25 through the public entry

   Full date at the top of the file and whenever the UTC day changes. Durations and tokens in the text where they matter. Commands and everything else structured go to events.jsonl only. (The words and fields there stay as they are; "retry" was also used for a claim that had simply succeeded.)

3. Speed. Each git command goes through the child guard with ps sampling and takes about 400 ms, so a checkout takes 5 seconds. Short git commands need neither guard nor sampling nor events. Keep the guard for tirion, npm and test runs. Planted-fault runs do not need coverage.

4. The Clerk's Tirion runs in our own project folder, so it can read our files and earlier runs. Give it the Pinner's checkout.

5. The report is for a person deciding about the pull request in a minute. At the top: verdict, what the change claims, and a table of the differences: level, input, before, after, one row per input, public ones first, errors cut to their first line. Then the one command that reproduces it, `node src/cli.ts reproduce runs/<run>/<pr>`. Then in a few lines what was executed (tests per level, base runs, lines) and the faults as a compact table (line, original → planted, noticed or not). Coverage by file, test names and the commands go to verdict.json only.

6. The test suite took over two minutes here for the workflow file alone. Where the tests spend their time in repeated fixture set-up or process start, make that cheaper, and let `npm test` run the files side by side.

`npx tsc --noEmit` and `npm test` pass at the end. Do not commit.

7. The fault for `return NaN` was planted on the whole `factory(…)` call around it, so the module no longer loaded and the line was reported as "no value-changing fault possible". Two things: an identifier or property access standing where a value is used (returned, assigned, passed, compared) is a value and can be replaced; and a fault never leaves the innermost statement that holds the changed text. If there is no place inside that statement, the line has no fault.

8. The review state carries the complete evidence, with test output and coverage of every run, through every step, and each checkpoint keeps it several times over. For this one small pull request the checkpoints reached 7, 17 and 23 MB, workflows.sqlite 47 MB, the crew 765 MB of memory, and up to 26 seconds passed between two steps. Keep in the workflow state only what the routing and the next step need (status, reason, counts, fingerprints, and the paths of artifacts); write each run's details once to a file. Record coverage only for the changed files. A checkpoint should stay under 100 KB, the crew under 300 MB, and the pause between two steps well under a second. Add a test that checks the checkpoint size. report.md was 865 KB for the same reason.
