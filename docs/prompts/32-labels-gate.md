Three more findings from the checker, for the same files. Keep them as small as the last ones.

1. **One label.** A pull request that was "changed" in one review and later kept and merged carries both `countersign: changed` and `countersign: kept`. The README says every pull request gets one label. After the label step it carries exactly one label that begins with `countersign: `, the current one; labels of others stay. The removal follows the same rules as every effect: it survives a kill before and after, and a refusal is waited on. Put the new label on before the old one comes off, so that there's never none. A label of an earlier review that somebody already removed (GitHub answers 404 to that one call) is simply gone.

2. **Gate status NONE, WARN, empty or missing.** Today these are a final "not merged". SonarQube gives NONE when a gate has not been computed, so it is no result: wait for it like for a missing one, with a plain line ("SonarQube has no gate result for abc1234 yet: it says NONE"), and after `waitMinutes` the pull request stays waiting as it does today. Only OK merges, only ERROR is a refusal.

3. **An answer without the expected fields** (an empty object, no `projectStatus`, no `issues`, no `hotspots`) puts "TypeError: Cannot read properties of undefined" into the log. It is an unreadable answer of SonarQube: say so in those words, and wait.

Tests: extend the existing tables. One file at a time, `env -u TMPDIR`. Leave everything uncommitted. End with what changed, test results, and anything above you found wrong.

4. **Your open question from the last turn:** yes, change it. When Git can't fetch the pull request before there's a verdict because GitHub refuses or doesn't know the repository ("Repository not found", 401, 403, 404, a credential that isn't taken), it's a refusal by GitHub and is waited on like the others (`unclear`). Only a fetch that reaches the repository and doesn't find the pull request's ref stays what it is. If the existing test means the first case, change its expectation and say so.

Your last changes are committed. `README.md` was split in the other folder: the reference text is in `docs/how-it-works.md` there. So don't edit `README.md` in this turn; put the sentences that have to change, old and new, into your last message.
