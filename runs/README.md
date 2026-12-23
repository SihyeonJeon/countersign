# The records of the real shifts

Each folder is what the crew wrote during one shift on [our fork of mathjs](https://github.com/SihyeonJeon/mathjs/pulls), unchanged except for one log and a note of ours in `night`. `first-real/SihyeonJeon-mathjs-1/failures/head-477e0409.log` is left out because one of its lines holds part of a path of the machine the shift ran on; `report.md` in the folder of that pull request lists all 156 differing results, while `verdict.json` lists the first 100 and counts the other 56. All of them are from 23 December 2026, and all times are in UTC.

- **`first-real`**: a trial shift over pull requests 1 and 2, from 05:48:39 to 05:57:51. Open `SihyeonJeon-mathjs-1/report.md` first: the change that alters behaviour, with the inputs. `crew.log` shows how SonarQube then refused the crew's tests for pull request 2.
- **`second-real`**: a trial shift over pull request 2 again, from 06:27:28 to 06:32:52. Before it, we changed the Pinner's instructions to ask for tables ([`656bf8a`](https://github.com/SihyeonJeon/countersign/commit/656bf8ab2209ad32f0e93767161dbcb50e102da8)). Open `crew.log` first: new tests, a gate that is OK, and the merge.
- **`drill`**: a shift over pull requests 3 and 4, from 07:38:04 to 07:48:13. A person killed the crew twice with `kill -9`. Open `crew.log` first and look for `crash` and `resume`; `report.md` tells the same in words.
- **`night`**: the unattended run, from 08:17:52 to 14:51:46. It ended by itself. Open `report.md` first: what needs a person, then what was merged. We wrote [`note/`](night/note/README.md) afterwards; the crew wrote everything else.
  - **The code:** commit [`ff48c4c`](https://github.com/SihyeonJeon/countersign/commit/ff48c4c16e9aff7c1ae55662de4c7b7eb2d9a54d) of Countersign ran the whole night. `main` moved on during it, so the night's behaviour differs from the code here in what the later commits changed.
  - **The intake:** our intake service, which we started at 08:16:38, was still bringing pull requests into the fork when the night began. It opened 59 to 98 between 08:18:02 and 08:27:46, and ended by itself at 08:27:47. No pull request has entered the fork since.
  - **Who acted:** no person did anything on the fork during the night or has since. Only the app account of the crew and the intake, and SonarQube's bot, appear there. Crew and intake share that one account; the service's times and the crew's log tell them apart.
  - **The queue:** 94 pull requests, 5 to 98, taken in that order. The end of `crew.log` lists each with its result. The shift was set to start no new pull request after six and a half hours, so 93 to 98 weren't reached.

In each folder, `crew.log` is the log for people and `events.jsonl` has every event. Each pull request has a folder of its own with the verdict, the tests and a report. [The files of a run](../docs/how-it-works.md#the-files-of-a-run) explains them.

## Check a result yourself

From the top folder of a clone:

```sh
npm ci
node src/cli.ts reproduce runs/first-real/SihyeonJeon-mathjs-1
```

This fetches the two versions from the public fork, installs mathjs' dependencies, runs the recorded tests on both, and says whether the results are the ones in the saved verdict. The exit code is 0 if they are and 1 if not. It doesn't try planted faults again, so its last sentence says that today's rules for them might decide otherwise, and what the record tells about the Countersign that made it. The same works for the folder of every pull request here that has accepted tests.

It needs Node 22.18 or later, npm, Git, `ps` and a network. It doesn't need Tirion, `gh` or any account. In a fresh clone it took 21 seconds for pull request 1 in `first-real`, 15 for pull request 2 in `second-real` and 18 for pull request 3 in `drill`, after 4 seconds for `npm ci`. A second one takes about 10 seconds, because the download is kept in `.countersign/reproduce/`. That folder can be deleted.
