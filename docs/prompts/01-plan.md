Plan a project with me; write no files yet.

It is Countersign: a crew of Omega agents that works through a queue of pull requests opened by other coding agents, overnight, and answers one question about each with executed evidence: does this change keep the behaviour of the code it touches? Passing tests and a passing SonarQube gate do not answer that. `isNaN(x)` turned into `Number.isNaN(x)` passes both and still changes what `x & 4` does for a string.

How it answers. Tests are written against the base commit, recording what the code does today on the changed lines, then the same tests run on the head commit. Tirion writes the tests. Plain code decides.

One Omega workflow per pull request, a saved checkpoint after every step:
- Clerk (code): base and head commits, the diff, the changed base lines that hold code. A pull request with no source change, or too large, or touching only excluded files gets the verdict "out of scope" with the reason.
- Pinner (an Omega agent whose model is Tirion, run headless on a clean checkout of base): writes the tests, at two levels where both exist: through the package's public entry, and by calling the changed module directly.
- Referee (code): only the test files were added; they pass on base twice; they execute every changed line that holds code; a fault planted on each of those lines makes them fail; then the same tests run on head and every failure is recorded. When the tests fail on base, miss lines or miss a fault, the job goes back to the Pinner with that reason, in the same Tirion session, at most twice.
- Verdict: kept, changed (which inputs, before and after, public or only direct, and one command that reproduces it), cannot tell (why), or out of scope.
- Later: Gatekeeper (pushes the tests to the pull request on our fork, waits for SonarQube Cloud on that exact commit, merges only kept ones with a passing gate, comments on the rest) and Reporter (morning report). Leave room for them; they are not in the first stage.

It has to survive `kill -9` of everything at any moment. After a restart the pull request in flight continues from its last saved step, finished steps do not run again, and a Tirion process left over from the killed crew is ended before its session is resumed (it keeps running as an orphan and holds the session: "Session … runs in another Tirion process"). The log shows the crash, the step it resumed from and the steps skipped.

A judge will clone this and run `npm ci && npm run plug-test` with no accounts: a short shift on a small bundled repository with scripted stand-ins for the `tirion` command and SonarQube, killed twice in the middle of a step, restarted and checked. Everything except the stand-ins is the code the night runs. That is stage 2; the first stage should make it easy.

First stage: `node src/cli.ts review --target mathjs Atharva2026/mathjs#4` takes one real pull request end to end, and can be killed and run again.

What I already know from trying it by hand:
- TypeScript run directly by Node (22.18 or newer strips types), so no build step. Few dependencies. `typescript` itself can parse both JavaScript and TypeScript targets, for finding the code on a line and planting faults.
- For mathjs, `npm install --omit=dev --ignore-scripts` is enough and `src/defaultInstance.js` is a public entry that runs from source. Per target this belongs in a config file: repository, default branch, install command, public entry, where tests go, what is excluded.
- Tirion keeps a code index of about 107 MB per folder, so each target gets one fixed folder for Tirion and one for the Referee, reset at the start of every step that uses them.
- `node --test --experimental-test-coverage --test-reporter=lcov` gives executed lines.
- The level of a test should be checked by code and not taken from its label: two files, where the public one may import only the public entry.
- When a test on head fails, the report needs the input, the outcome before and the outcome after, even if one of them is an error. So one test per input, named as the call a person would type, comparing a printed outcome (value through util.inspect, or "throws TypeError: …") with the recorded one.
- Omega 1.9.0 is in node_modules (types in dist/*.d.ts). Its docs are in [local path cut], with recipes 39 (checkpoints), 45 and 46 (handoffs, teams), 52 (supervising a CLI agent) and example-custom-provider.mjs, a working provider that runs Tirion.

Use what Omega offers for workflow, checkpoints, the run store, agents and supervised commands before writing our own. Read the docs and types you need, then give me the plan: files and what each is for, the workflow's steps and edges, what is stored where, how restart works step by step, how faults are chosen, and the prompt the Pinner gets. Say where you disagree with anything above.
