Three small changes in two files, nothing else.

1. `README.md`: the line `<!-- film -->` becomes a bullet like the ones above it: **The film:** a link to https://youtu.be/_ohpIz44W4I with the words "the crew's night in 2 min 58 s".
2. `docs/built-with-tirion.md`: in the last table, the sessions `59-night-note`, `61-note-links` and `67-note-final` get the commit `b361cf3`, linked like the others, and `68-night-pages` gets `9fa4cd4`, its length and its calls from `[local path cut]`. It ended as incomplete, because Tirion ran a test again in its sandbox that needs a local server; outside the sandbox the test passed. Say so in the column End, as short as the others. This session, `69-film`, goes in below it with "the film's address": "still running when this was written", no calls, "this one". Its prompt is in `[local path cut]`; copy it with `cp`. Work out totals, counts, the last end, "up to" and the number of prompt files again from all rows by script. The mark `<!-- later sessions -->` goes; this is the last session.

Don't run the test suite; only `git diff --check`. Leave it uncommitted. End with the changed lines.
