Read `README.md`, `src/` and the newest folder under `runs/` first. The crew reviews a queue of pull requests overnight; now the morning report. Another session may be working on other files: yours are `src/report.ts`, `src/report-page.ts`, `test/report.test.ts` and one new command in `src/cli.ts`.

# Who reads it

A maintainer at eight in the morning with coffee and five minutes. They left a queue of pull requests in the evening. They want to know what needs them, whether they can trust the merges, and what went wrong at night. The event gives a prize for the best morning report: "clear, useful, honest about what went wrong and fun to read". Fun comes from real things that happened that night, told plainly with their time and numbers; there are no jokes, no mascot voice, no praise of the crew.

`node src/cli.ts report --run NAME [--published-list FILE]` writes `runs/NAME/report.md` and `runs/NAME/report.html` from what the run left there (`events.jsonl`, each `verdict.json` and `outcome.json`, the queue, `intake/<target>.json`). It works during the shift as well, and then says up to which moment it counts. The shift writes it at its end too. Every number comes from those records; when a record is missing the report says which.

# What is in it, in this order

1. **The night in a paragraph.** How many pull requests, from when to when, how many merged, how many changed behaviour, how many need a person, how often the crew was stopped and went on. Then the one or two findings most worth reading, in a sentence each, with the input.
2. **Needs a person: behaviour changed where users can see it** (through the public entry point). For each: our number and title, the original with its author's account and link, the claim in one sentence, up to three rows of input, before, after, the command that reproduces it. The clearest input first: prefer ordinary values over exotic ones such as symbols or objects with a throwing `valueOf`.
3. **Changed on direct calls only**: the same, shorter, and what it means: users of the public entry didn't see it with these inputs.
4. **Couldn't tell**, grouped by reason.
5. **Merged**, one row each: pull request, original, tests added, gate with the commit it belongs to and a link, merge commit.
6. **Kept but not merged**, with the reason for each (conflict, gate, waiting for SonarQube).
7. **What went wrong tonight**, by time: every stop and where it went on, waits with their reason and length, repairs, failed calls, crew errors. If one thing cost the most time, it comes first. "Nothing" is only written if the log has nothing.
8. **Every pull request in the queue**, one line each, including out of scope and not reached.
9. **What it cost**: hours, time per pull request (median and longest), Tirion calls, tokens in, cached and out, model, peak memory.
10. Only with `--published-list`: some authors published which of their own pull requests they later found wrong. Set their list beside our verdicts: both say changed, only they, only we; and for each disagreement what was measured. The file is read here and nowhere else in the program. "Changed" means a different result, which can be intended, so say "differs" and never "wrong" about a pull request.

These are other people's pull requests, written by their agents, and they are credited as their work: account and link on every one. Sentences state input, result before, result after, command. Nothing about the author's skill or intent.

`report.md` is written for GitHub's view. No raw HTML in it.

# The page

One self-contained file: no script needed to read it, no outside font, image or request. It follows two references I measured today. From Fly.io's infrastructure log: the reading column, the type, one entry after another with a bold first line that says what happened, and the plain telling. From GitHub's rendered Markdown: tables and code.

- Page: white `#ffffff`, text `#1f2328`; font stack `ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`; body 16px/25.6px, weight 400. One column, `max-width: 657px` for text, centred, side padding 32px. Tables and code may be 846px wide.
- `h1` 32px/40px weight 600. `h2` 24px/30px weight 600, margin 96px 0 16px. No rules or lines between sections: the space separates them.
- An entry: first line 16px/25.6px weight 600 in `#191034`, margin-bottom 8px, starting with the pull request; paragraphs margin-bottom 24px; 56px between entries. Secondary text (account, original, time) 14px in `#59636e`.
- Tables: cells padding 6px 13px, border 1px solid `#d1d9e0`, header weight 600, every second row `#f6f8fa`, 14px/20px. Before and after are in monospace. On narrow screens the input goes on a row of its own above before and after, so nobody has to scroll sideways.
- Code blocks: `#f6f8fa`, padding 16px, radius 6px, 13.6px/19.7px, `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`; long commands wrap. Inline code has no box, only the monospace font at 14.4px.
- Links: `#0969da`, underlined, on hover and focus the background becomes `#ddf4ff`; visible focus outline 2px `#0969da`, offset 2px.
- The list of the whole queue and the cost table sit in `<details>` with a summary that looks like something to press: 16px weight 600, a triangle, pointer, the same hover background.
- Under 640px: side padding 16px, `h1` 26px/33px, `h2` margin-top 64px.
- Print style: black on white, details open, links show their address.
- Dark mode: none.

Not on the page: small labels above headings, coloured or one-sided boxes, pills or badges around words, rows of chips or number tiles, gradients, beige or navy backgrounds, a table of contents that looks like outside links.

# Check it

Test with records written by the real crew over the practice repository in `plug-test/` if it runs already, and with small hand-made records for each section, including an empty night, a night with crashes, a title with HTML and Markdown characters in it, and a missing record. Look at the page yourself at 1280 and 390 pixels wide if you have a way to. End with what you did, what you left out, and anything in this text you found wrong. Leave the work uncommitted; I commit it.

A real shift by the crew over two pull requests is running now; its records appear in `[local path cut]` and are finished in a few minutes. Read them there, never write there, and copy what you need as a fixture only after you have checked it holds no local path or account of this machine.
