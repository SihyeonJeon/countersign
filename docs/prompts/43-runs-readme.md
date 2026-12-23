Three decisions about the run folders, by the person responsible for the entry:

- `runs/first-real/SihyeonJeon-mathjs-1/failures/head-477e0409.log` is left out whole; it's gone from this checkout already. `runs/README.md` says so in one sentence: this one log is left out because one of its lines holds part of a path of the machine the shift ran on, and `report.md` beside it lists all 156 differing results, while `verdict.json` lists the first 100 and counts the other 56. (I counted that; check it.) No other file in these folders changes, also where one names that log.
- The rows with dashes in the four reports stay as they are and aren't mentioned anywhere.
- Is the comparison at the end of `reproduce` right when the saved list was shortened, as here (100 of 156)? It must not call the other 56 new differences. Test that case if you haven't.

Keep the change small. If you've finished everything else, end with the result of these three.

Two more points about `reproduce`:

- When the results aren't the same as the saved verdict, the command ends with exit code 0. A script then takes it for a match. Let it end with 1 in that case, with the same text on the output as now, and test it.
- Node 22.18.0 is on this machine after all: `[local path cut]`. Run `test/reproduce.test.ts` with it, and the three real runs from a fresh clone as well, since the records were made on another version. If an error text differs between the two versions, tell me which and how you'd have the comparison treat it before changing anything big.

And in `runs/README.md`, the `night` item must be true for a reader before the night ends: it started at 08:17:52, it's still running, and its folder is added here when it has ended by itself. Keep the `<!-- night-end -->` mark there, for the text that replaces it later. "Unchanged except" at the top stays true either way.
