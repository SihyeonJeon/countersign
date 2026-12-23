Rewrite `README.md` for a hackathon judge who has five minutes and has never heard of this. You split it once already; now it gets its final order. Reference text belongs into `docs/how-it-works.md`, whole and correct, with links to it. Nothing true and useful gets lost, nothing is said twice. In the other folder `docs/how-it-works.md` is being changed too (GitHub's refusals, one label, gate states), so change only what you must there, and leave its sentences on these subjects alone.

# Order of the README

1. **What the chore is, and what a person gets in the morning.** Two or three sentences, then one real result. The chore: other agents open pull requests that promise to change nothing about behaviour, and somebody has to find out whether that's so. In the morning there is one report: what was merged, what needs a person and with which inputs. The result: https://github.com/SihyeonJeon/mathjs/pull/1, one small change (what and where: `git fetch https://github.com/SihyeonJeon/mathjs.git refs/pull/1/head` into a temporary folder shows it), and `math.evaluate('sqrt(-4) & 3')` gave NaN before and throws a TypeError after; 156 of 317 recorded results differ, 105 of them through the public entry. The change is by the account named in `intake/mathjs.json` for it, with the link to the original there.

2. **The crew, role by role.** Clerk, Pinner, Referee, Gatekeeper, Reporter. Say which two are Omega agents that call Tirion (the Clerk's reading of the claim, the Pinner) and that everything else is plain code, so no model decides a verdict or a merge. Then which Omega feature carries which part, from the code: the workflow graph and its loop edges, the checkpointer over SQLite, the task journal behind single runs and faults, the subagent provider that starts Tirion. Name the real exports.

3. **Tirion and SonarQube at work.**
   - Every change the crew makes to code is written by Tirion. Nothing merges before SonarQube has passed exactly that commit.
   - SonarQube on this repository: it found 8 issues under three rules in the first version; Tirion fixed each rule in a commit of its own: `7f34b42` (S2871), `45ab72a` (S8786), `6bf9fd0` (S8707). Link to the project on SonarQube Cloud and to the commits.
   - https://github.com/SihyeonJeon/mathjs/pull/2 as it happened, in two shifts. In the first, SonarQube refused the commit with our tests: 31.1 % duplicated new lines, all of them in the 1,072 tests we had generated in 4,505 lines. The crew left it unmerged and said why. We changed how the Pinner writes tests. In the second shift Tirion wrote 144 tests in 239 lines, the gate was OK on `b9e9cc7`, and the crew merged it as `777ce05`. The hand-back of findings from SonarQube to Tirion within one shift is tested against the stand-ins.

4. **Pull the plug yourself.** The section that is there from the last turn, with the command first. The time: 55 seconds on GitHub's Linux machine with Node 22.18.0, up to three minutes on a machine that is busy with other work. Add one sentence on the same drill against the real services: https://github.com/SihyeonJeon/mathjs/pull/3 was killed with `kill -9` while Tirion was writing its tests and again while the crew waited for SonarQube; each step finished once, the gate was OK on `43d946b`, and it was merged as `f69c314`.

5. **Run a shift on your own fork.** What it takes: Node 22.18 or later, Git, a signed-in Tirion, `gh` with write access to your fork, a SonarQube Cloud project for the fork. A target file (the smallest one that works, with each field explained in a few words), a shift file, the command, and where to look while it runs and afterwards. The rest is in `docs/how-it-works.md`.

6. **The night's run.** Leave exactly this for now, it is filled in after the shift: `<!-- night -->` on a line of its own, nothing else, and no heading without content.

7. **What pull-request code is kept from doing.** As measured: what is refused, on which Node versions, and what stays open. Short; the full list goes to the docs.

8. **Where the queue came from.** Pull requests of other teams in this hackathon, taken from their public forks of mathjs into ours, each presented as its author's work. The accounts and links are in `intake/mathjs.json`: name each account with the number of pull requests and link to the account's fork. Only the tests, verdicts and report are ours. Take the counts from the file in this checkout; they are updated later.

9. **Built with.** Keep the list of tools and models that is there now, word for word, and extend it only where something since then isn't covered. Then add the film's tools: editing and timing by Codex on `gpt-6.3-astra`; first-viewer readings of the cut plan and of the export by Gemini Neon (`gemini-4-neon`); the narration voice by ElevenLabs; direction and acceptance by Claude Fable 5.2; the footage, like the build and the checks, by Claude Opus 5.6 sessions, the build itself through Tirion with the split of models that is stated already.

# How to write it

Short sentences. Counts in sentences, not in badges or tables of numbers. Contractions as in the rest of the texts. State what the tool does and what was measured; no sentences about what it isn't, no praise, no slogans. One term for one thing. Every statement has to be true of the code in this checkout: check each against the code, and tell me about any in this prompt that isn't. No local paths, nothing about how we work beyond "Built with".

Then read the result as the judge: at the end of each section, does this person know what to do or look at next? Leave everything uncommitted. End with the README's length in words, what moved where, and what you couldn't verify.
