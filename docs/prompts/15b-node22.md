Very good. All tests pass here on 24.22.3 too. I got you a Node 22.18.0: `[local path cut]` (put its folder first in PATH). There the restricted run works but coverage is empty (`"files":[]`), since 22.18 has no `--allow-inspector`, so every review ends as "not executed".

Find a way for versions without that flag to get coverage while pull-request code stays as restricted as now. An idea to try first: V8 can write coverage itself through `NODE_V8_COVERAGE` into the run's temporary folder, without the inspector module; you would read that file and work out the lines. If there is a version-independent way that is as exact, use it for all versions and drop the inspector flag altogether, but only if the covered lines are the same as today's on the existing tests and on a mathjs file.

Spend at most a quarter of an hour on it. If it can't be done cleanly, require the first Node version that has the flag (find out which) in `engines`, the README and a clear message at start, and say so. Never fall back to running coverage without the restriction.

Then run the test files on both versions. The work so far is committed on this branch; leave the new part uncommitted.
