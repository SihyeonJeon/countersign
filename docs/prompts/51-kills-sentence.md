Good. Two of the things you left, both only for a stand-in run, real runs stay byte for byte as they are:

1. The first paragraph names Tirion as a stand-in too: its tests were prepared.
2. "What went wrong tonight" begins with one sentence that whoever ran the plug test or the practice shift stops the crew on purpose, so the stops below are part of the test. It has to be true for `npm run practice` as well, where the reader does it.

And for all runs: a pull request without accepted tests ("out of scope") prints no `reproduce` command and no empty table of planted faults in its own `report.md`; one sentence says that no tests ran. `reproduce` itself stays as it is. Published records in `runs/` aren't touched.

The small tests that go with it, the type check, `test/report.test.ts` and `test/reproduce.test.ts` and `test/workflow.test.ts`, one after the other. Uncommitted, a few lines at the end.
