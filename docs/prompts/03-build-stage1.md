I stopped you because the rules for the evidence got stricter. Continue building stage 1 from what you have written, with these on top of my last message. Where they differ, these win.

Both sides of the change
- "kept" needs the tests to execute every changed line that holds code on base, and every added or modified line that holds code on head, and to notice a planted fault on each of them, on the side where the line exists. So after the tests pass on head: coverage on head, then faults on head. A line not reached or a fault not noticed on head goes back to the Pinner like one on base, inside the same limit of two repairs, and the tests still have to pass on base. After that it is "cannot tell". A pull request that only adds lines follows from the same rule: its new lines have to be reached on head.
- When tests fail on head the verdict is "changed" and head needs no faults.

Faults change a value
- A fault that only makes the code throw proves little, because a test without any assertion would notice it too. A fault counts as noticed when a failing assertion shows a different value: the recorded outcome was a value and the new one is another value, or one of the two is an error and the other is a value that the fault produced. If the only failures are "a value was recorded, now it throws", try the next replacement for that expression (undefined, then another value of a plausible kind: a boolean flipped, a number changed, an empty string, the call's first argument in place of the call). A fault no test notices is a miss, not a reason to try an easier one.
- A line with no place for a value-changing fault is recorded as such and counts against "kept".

Head outcomes
- Every run of pull-request code has a time limit. A test file that does not load or hangs on head is its own outcome: "changed: the file no longer loads" with the import that failed and whether that is the public entry or an internal path, or "hangs". It counts as public only if the public entry itself is what failed.

Clerk
- The Clerk gets a second half that is an Omega agent with Tirion as its model, in ask mode: from the head commit's message and the diff it states in one or two sentences what the change claims to do, and which functions it touches. That claim is printed beside the verdict in the report. It decides nothing and is not passed to the Pinner. If it fails after one retry, the report says the claim is missing and the review goes on.

Pointing it elsewhere
- `COUNTERSIGN_TIRION` names another tirion executable. A target's repository can be a local path or file URL holding `refs/pull/N/head`, with no GitHub involved.
- Two crews on the same state are impossible: a second start exits with a message naming the running one.
- SIGINT and SIGTERM stop the crew cleanly: end the child processes, write a log line, leave the review resumable.

Log words, the same in crew.log and events.jsonl: start, done, skipped, retry, crash, resume, verdict. Each JSON line has time, run, pr, role, step, attempt, event, message, and data for the numbers.
