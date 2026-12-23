Your merge is committed; the second branch is being merged in the other folder, so you don't need to.

The plug test passed on GitHub's Linux machine in 55 seconds, all eight checks. The macOS job never got a machine: "The job was not acquired by Runner of type hosted even after multiple attempts. Due to capacity constraints, jobs targeting macOS arm64 runners may experience longer queue times." A missing machine must not make a commit on main look broken.

- In `test.yml` the plug test runs on `ubuntu-latest` only, still with Node 22.18.0.
- A workflow of its own, `mac.yml`, runs the plug test on `macos-latest` and on `macos-15-intel` with Node 24: on `workflow_dispatch` and on a push to a branch named `mac`. The same steps, pins and artifact. The time limit counts the run, not the queue; if it does count the queue, say so.

Nothing else. Leave it uncommitted.
