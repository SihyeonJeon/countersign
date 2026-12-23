Make exactly these six replacements in README.md, each text once, and touch nothing else in the file or the repository.

1. "`kept` is bounded evidence for the recorded inputs, not proof of equivalence for every input. One test level may be omitted; the report records the loss. Value-to-error-only faults do not establish sensitivity."
   becomes
   "`kept` means that the same tests gave the same results on base and head, every changed line that holds code ran, and a fault planted on each of those lines was noticed. When one test level is omitted, the report says which. When head matches base but the only faults possible on a changed line throw, the verdict is **cannot tell**."
2. "GitHub is not required." becomes "This works without GitHub."
3. "**This is not a hostile-code sandbox.** Target code and the Pinner run on the local machine: use a dedicated worker with no valuable secrets." becomes "Target code and the Pinner run on the local machine, so use a dedicated worker that holds no valuable secrets."
4. "The pinned base/head do not move on a restart, even if the PR moves." becomes "The pinned base and head stay fixed across a restart, even if the PR moves."
5. "Planted-fault runs do not collect coverage." becomes "Coverage is collected in the plain runs only."
6. "it does not calculate verdicts, coverage or fault results." becomes "verdicts, coverage and fault results still come from the real code."
