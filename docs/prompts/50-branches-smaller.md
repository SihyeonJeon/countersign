I stopped you to make this smaller; I read `src/branches.ts` as it stands. The core is right. It has become too wide, for two reasons: a fault that harmless changes can hardly notice turns them into "cannot tell", and a person has to be able to read this file in a few minutes.

Keep:
- `? :` and `if` (`decision`);
- `&&`, `||`, `??` (`operator`) and `&&=`, `||=`, `??=` (`assignment`);
- `?.` (`chain`);
- default values: only the plain fault, the default replaced with `undefined`. The pattern with a property nobody has goes.

Remove: loops (`each`, `loop`, with the rewritten generator functions and `countersign.pop()`), `switch` and `case`, `try`, and what only they need. Their bodies stand on lines of their own nearly always, and each changed line has its own fault that only a test running that line notices. `docs/how-it-works.md` names what stays open in one sentence: a loop, a `switch` or a `try` whose body stands on the same changed line isn't checked side by side.

Look again at what can never or hardly be noticed among the kept ones, and keep only the checks for "certain from the syntax" that are short. Aim for about 110 lines in `branches.ts`. `source-old.tmp.ts` goes when you no longer need it.

Everything else in the first prompt stays: the Pinner's instructions, the tests from the cause, the whole evidence step for `? :` and one logical operator, the plug test. One more test: take the changed lines of these three harmless changes and list which faults are planted now, since they are the kind the crew merges:
- `if (typeof p === 'number' && !isNaN(p)) {` becomes `if (typeof p === 'number' && !Number.isNaN(p)) {`
- `if (!Number.isFinite(x) || isNaN(x)) {` becomes `if (!Number.isFinite(x) || Number.isNaN(x)) {`
- `this.start = hasStart ? parseFloat(start) : 0` becomes `this.start = hasStart ? Number.parseFloat(start) : 0`
In the second one `isNaN(x)` can never decide: whatever is NaN isn't finite. A change like this will end as "cannot tell", if the changed operand gets a fault that no input notices. Tell me what happens there, and what the honest result would be. My view: the review can't show that the new operand works, so "cannot tell" with the reason "`Number.isNaN(x)` never decided" is right, but say if you see it differently.

I need this in about half an hour, tests included.
