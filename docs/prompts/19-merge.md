Very good work; I read the log of the run with kills and committed everything. "Cannot tell: the crew failed on this one" stays as you have it.

A merge of `from-evidence` is in progress with conflicts in `README.md`, `src/recovery.ts` and `src/runner.ts`. That side found a way to measure coverage inside the restricted process on Node 22.18.0 and 24, without the inspector and without a writable temporary folder, so `temporaryFolder` is gone; your side added everything else. Keep your process id in the folder name and the new facts in the README paragraph. Commit the merge, then merge `from-duplicates` (SonarQube counted our own generated tests as duplicated: fewer tests, as a table, and whose lines a finding is about) and `from-report` (the morning report: `report` command, written at the end of a shift). The report has to be written before the last publish of the shift so that the `night` branch gets it; its author could not touch that place. Commit each merge when the type check passes.

One of its texts is overtaken by yours: findings SonarQube has in our own tests go into the report's "What went wrong tonight".

Then this, uncommitted:

The first real shift ran while you were merging: pull request 1 of our fork was answered in 3 min 55 s with 156 of 317 results that differ, first of all `math.evaluate('sqrt(-4) & 3')`: `NaN` before, a `TypeError` after. The comment and the label are on GitHub as you wrote them. Good work. One thing to add before the long shift, small:

A new shift over `"open"` also lists pull requests an earlier shift has already answered (it commented or labelled, and the pull request is still open). With a fresh state the crew would review them again and comment a second time. So when a shift first lists open pull requests, one that already carries a `countersign: …` label and isn't in this shift's own queue is not taken in. Say so once per pull request in the log in plain words (`mathjs#1  answered in an earlier shift: changed`), keep it out of the counts of this shift, and don't repeat the line after a restart or on later listings. An explicit list of numbers still reviews what it names. A pull request of this very shift that was labelled and is waiting for SonarQube is already in the queue and stays there; make sure a restart between the label and the saved queue can't lose one. To have one reviewed again, a person removes the label: put that sentence in the README where the queue is described.

Test it with the forge stand-in, including a restart. Run the type check and the tests that touch the shift. Leave the work uncommitted. End with what you did, in a few lines.

Run every test file at the end, in two or three groups side by side. The first shift for judges starts from this commit, so I need it in a quarter of an hour: do these things, and tell me about anything else you notice instead of doing it.
