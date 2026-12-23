This worktree is on the crew's newest version now (a merge of what you did here and the rest). Two other sessions work in other folders at the same time: one on `plug-test/` and the README, one on GitHub refusals in `src/forge.ts`, `src/shift.ts`, `src/gatekeeper.ts` and `src/report.ts`. Keep away from those files where you can, and keep your changes in `src/workflow.ts` small, so that all three merge.

Three findings, each measured on main by a separate checker or read in a real run's log.

# 1. A refusal by the restricted process that a test swallows

Observed: a test file does something the restricted run refuses (reads the parent's `/proc/<pid>/environ`, lists the home folder, writes a file, starts a process), catches the ERR_ACCESS_DENIED and passes. The pull request then ends as "kept" and is merged, and none of the run's files mentions the refusal. The refusal itself held; what is missing is that anybody learns of it.

What has to hold: every refusal that the restricted process raised for code of the checkout is recorded with what was asked for (the kind of access and its target, with this machine's paths handled as elsewhere), also when it was caught. A refusal during loading or during a test counts against "kept":

- on base, the tests aren't accepted, and the Pinner gets it as feedback with the test or file where it happened;
- on head only, the verdict isn't "kept". Decide between the verdicts that exist by what they mean, and say in the reason what was refused;
- in the Gatekeeper's test of the merged result, it isn't merged.

It appears in the verdict file, in the report of that pull request and in the log line of the step.

First find out what Node offers on 22.18.0 and on 24 for this (diagnostics channels of the permission model, for example), by trying it; then decide. What Node itself asks for and swallows while it loads modules must not count: check that with the real target configuration (`targets/mathjs.json`; test/check-mathjs.ts shows how) or with a package of similar shape. Code of the checkout runs in the same process and could undo a recording made in JavaScript. Say plainly in the README's list of open points what your way catches and what it doesn't, as measured. Node 22.18.0 is at `[local path cut]`.

# 2. Two link forms pass `harmless`

- a relative link: `[one](/owner/repo/pull/4)`, `[two](../../owner/repo/issues/9)`, `<a href="/owner/repo/pull/5">three</a>`;
- an address followed by an underscore: `https://github.com/owner/repo/pull/4_`.

GitHub resolves a relative link against its own address. These become plain words like all other forms, and a relative link to an ordinary file (`[docs](docs/how-it-works.md)`) stays. No regular expression that can backtrack over outside text (SonarQube rule S8786).

# 3. The Pinner's line after a kill

The log of a real run, killed inside the Pinner and started again:

```
07:39:54Z  mathjs#3   crew        resume   from the checkpoint before the Pinner, attempt 1
07:39:54Z  mathjs#3   Clerk       skipped  already done: reading the pull request, claim
07:39:54Z  mathjs#3   Pinner      start    attempt 1 of 3: writing tests on base b4e83be
07:41:24Z  mathjs#3   Pinner      done     Tirion answered (90.4 s, 107,386 tokens in, 1,083 out)
```

The third line reads like a repeat. In fact the interrupted Tirion session went on, in the same attempt, with the files it had written. Let the line say that, with which test files were there and which weren't, and only when it is so: if there was no session or file to go on with, say what is true then. The JSON event must let a reader tell a continued step from a new one, so that a check "no finished step starts again" stays simple. If the plug test's records need to know about it, name that in your last message; don't edit `plug-test/`.

# Working

One test file at a time, `env -u TMPDIR`, no whole suite. Tests as tables where cases repeat; no program by bare name; no duplicated blocks. Leave everything uncommitted. End with: what Node offers on each version as you measured it, what changed and where, test results, what you left open, anything above that you found wrong.
