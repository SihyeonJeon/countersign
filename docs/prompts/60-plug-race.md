The plug test failed once on GitHub, on a commit that passed it minutes before. The cause is a race in the stand-ins, not in the crew. The records are in the log below.

`plug-test/tirion.mjs` copies the first test file and only then calls `answerTime`, which reads `settings.json`. `plug-test.ts` kills the crew as soon as it sees that file, and right after that rewrites `settings.json` without the hold. If the stand-in gets no CPU in between, it reads the settings after the hold is gone, waits 0.2 s instead of 60 and finishes. The next crew rightly uses the finished result ("already done: 2 test files written"), and the checks that expect an interrupted call fail.

- 12:45:10.434 stand-in starts; 10.696 crew killed, "pr-1-public.test.mjs was written, pr-1-direct.test.mjs was not"; 11.162 the same stand-in finished with success.

`plug-test/gh.mjs` (saves the effect, then `answerTime`) and `plug-test/push-hook.mjs` (`recover` records the push, then `answerTime`) have the same order.

Fix: each of the three reads the settings before it makes anything visible that the test waits for, and takes its waiting time from that. Keep it as small as that; no new waiting, no retry, and no check gets looser. `practice` uses the same files and must go on working.

If a small test can force the order (for example the settings change while the first file is being written), add it to `test/standins.test.ts` or `test/plug-checks.test.ts`; if it can't be forced without a hook in the stand-ins, say so and leave it.

You have 8 minutes. Run the type check, `test/standins.test.ts`, `test/plug-checks.test.ts` and `npm run plug-test` once. Uncommitted. A few sentences at the end.
