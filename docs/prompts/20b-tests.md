SonarQube analysed this commit in a pull request (public, project SihyeonJeon_countersign, pull request 1) and has the findings below in files that are yours for this task. The gate has to be OK with zero findings, by real fixes: no suppression comments, no exclusions, no marking. Behaviour stays the same, and a fix must not only move the finding somewhere else. Another session in this same folder fixes the findings in src/ and README.md at this moment; leave those files alone, don't stash, reset or commit anything.

- plug-test/common.mjs:10 jssecurity:S8707: Path Traversal via faulty LLM-supplied CLI arguments
- plug-test/common.mjs:12 jssecurity:S8707: Path Traversal via faulty LLM-supplied CLI arguments
- plug-test/common.mjs:13 jssecurity:S8707: Path Traversal via faulty LLM-supplied CLI arguments
- plug-test/common.mjs:18 javascript:S4036: Make sure the "PATH" variable only contains fixed, unwriteable directories.
- plug-test/common.mjs:20 javascript:S8786: Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.
- plug-test/common.mjs:26 jssecurity:S8707: Path Traversal via faulty LLM-supplied CLI arguments
- plug-test/common.mjs:29 jssecurity:S8707: Path Traversal via faulty LLM-supplied CLI arguments
- plug-test/common.mjs:30 jssecurity:S8707: Path Traversal via faulty LLM-supplied CLI arguments
- plug-test/common.mjs:52 javascript:S4036: Make sure the "PATH" variable only contains fixed, unwriteable directories.
- plug-test/common.mjs:7 jssecurity:S8707: Path Traversal via faulty LLM-supplied CLI arguments
- plug-test/gh.mjs:42 javascript:S4036: Make sure the "PATH" variable only contains fixed, unwriteable directories.
- plug-test/gh.mjs:53 javascript:S4036: Make sure the "PATH" variable only contains fixed, unwriteable directories.
- plug-test/practice.ts:20 typescript:S5443: Make sure publicly writable directories are used safely here.
- plug-test/practice.ts:21 typescript:S4036: Make sure the "PATH" variable only contains fixed, unwriteable directories.
- plug-test/practice/src/weight.js:2 javascript:S7773: Prefer `Number.parseInt` over `parseInt`.
- plug-test/practice/src/weight.js:5 javascript:S7773: Prefer `Number.isNaN` over `isNaN`.
- test/fake-forge.mjs:11 javascript:S4036: Make sure the "PATH" variable only contains fixed, unwriteable directories.
- test/fake-forge.mjs:19 javascript:S4036: Make sure the "PATH" variable only contains fixed, unwriteable directories.
- test/shift-driver.ts:23 typescript:S4036: Make sure the "PATH" variable only contains fixed, unwriteable directories.
- test/shift-fixture.ts:62 typescript:S5332: Using http protocol is insecure. Use https instead.

- S8707: paths from the command line. The stand-ins are started by our own code, so the folder can come from the file they lie in or from one validated name below a fixed folder; check how the rule follows the value and break that chain for real.
- S4036: start programs by an absolute path that was resolved once, as src/binaries.ts does.
- S7773 in plug-test/practice/src/weight.js: the practice repository needs old code that a pull request modernises. Choose old code that has no finding itself and a modernisation that keeps behaviour where the present one keeps it and changes it where the present one changes it, and adapt the scripted answers and plug-test/README.md. If that is not possible, say why instead.

Type check at the end, then ,  and  side by side. You have about eight minutes; other work waits for this. Answer in a few lines.
