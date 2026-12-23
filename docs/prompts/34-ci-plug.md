Good work; it's committed. A judge may well sit at a Mac. GitHub's machines can try that for us.

Extend `.github/workflows/test.yml`: a job `plug-test` that runs `npm ci --ignore-scripts` and `npm run plug-test` on `ubuntu-latest` and on `macos-latest`, with Node 22.18.0 on the one and 24 on the other, each with a time limit of 15 minutes and `fail-fast: false`. When it fails, it uploads `plug-test/run/runs/`, `plug-test/run/*.log` and `plug-test/run/test-records.json` as an artifact, so that we can read what happened. Pin actions and permissions the way the existing job does.

Before that, read the code of the plug test and the crew's parts it uses as a Mac would run them: `/bin/ps` columns and `lstart` format, no `/proc`, `/tmp` and `/var` being links into `/private`, `git` from Xcode, process groups, file system without case. Fix what you can see is wrong; say what you only suspect. In `desk.ts`, finding processes by their working directory works only where `/proc` is: say in a comment what is lost elsewhere, or find them another way (`lsof` is there on a Mac).

One test file at a time, `env -u TMPDIR`. Leave it uncommitted. End with what you changed and what you suspect.
