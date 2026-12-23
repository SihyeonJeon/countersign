# The records of the real shifts

Each folder is what the crew wrote during one shift on [our fork of mathjs](https://github.com/SihyeonJeon/mathjs/pulls), unchanged except for one log. `first-real/SihyeonJeon-mathjs-1/failures/head-477e0409.log` is left out because one of its lines holds part of a path of the machine the shift ran on; `report.md` in the folder of that pull request lists all 156 differing results, while `verdict.json` lists the first 100 and counts the other 56. All of them are from 23 December 2026, and all times are in UTC.

- **`first-real`**: a trial shift over pull requests 1 and 2, from 05:48:39 to 05:57:51. Open `SihyeonJeon-mathjs-1/report.md` first: the change that alters behaviour, with the inputs. `crew.log` shows how SonarQube then refused the crew's tests for pull request 2.
- **`second-real`**: a trial shift over pull request 2 again, from 06:27:28 to 06:32:52. Open `crew.log` first: new tests, a gate that is OK, and the merge.
- **`drill`**: a shift over pull requests 3 and 4, from 07:38:04 to 07:48:13. A person killed the crew twice with `kill -9`. Open `crew.log` first and look for `crash` and `resume`; `report.md` tells the same in words.
- **`night`**: the unattended run. It started at 08:17:52 and is still running; its folder is added here when it has ended by itself. <!-- night-end -->

In each folder, `crew.log` is the log for people and `events.jsonl` has every event. Each pull request has a folder of its own with the verdict, the tests and a report. [The files of a run](../docs/how-it-works.md#the-files-of-a-run) explains them.

## Check a result yourself

From the top folder of a clone:

```sh
npm ci
node src/cli.ts reproduce runs/first-real/SihyeonJeon-mathjs-1
```

This fetches the two versions from the public fork, installs mathjs' dependencies, runs the recorded tests on both, and says whether the results are the ones in the saved verdict. The exit code is 0 if they are and 1 if not. The same works for the folder of every pull request here that has accepted tests.

It needs Node 22.18 or later, npm, Git, `ps` and a network. It doesn't need Tirion, `gh` or any account. In a fresh clone it took 21 seconds for pull request 1 in `first-real`, 15 for pull request 2 in `second-real` and 18 for pull request 3 in `drill`, after 4 seconds for `npm ci`. A second one takes about 10 seconds, because the download is kept in `.countersign/reproduce/`. That folder can be deleted.
