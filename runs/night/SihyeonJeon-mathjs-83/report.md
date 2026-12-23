# changed

Original: [vitatAkhil/mathjs pull request 58](https://github.com/vitatAkhil/mathjs/pull/58) · account: vitatAkhil · commit: c07938b451ab89cb00e6fde362e2bf0caf17103b

## What differs: 23 results

| Results | For example | Before | After | Through the public entry |
| ---: | --- | --- | --- | ---: |
| 23 | `` authors(`    Co-authored-by:  <b@b.c>`) ``<br>`` authors(`Author: Ann  <a@b.c>`) `` | `[]`<br>`[ 'Ann  <a@b.c>' ]` | `[ ' <b@b.c>' ]`<br>`[ 'Ann <a@b.c>' ]` | 0 |

## What the change claims

The change claims to fix a MAJOR SonarQube code smell by simplifying a regular expression to reduce its runtime, because it "has super-linear performance due to backtracking"; it says it is carried over from commit c07938b451ab89cb00e6fde362e2bf0caf17103b, pull request 58 of vitatAkhil/mathjs. It names no functions; the regular expression is the constant `authorRe` in `tools/update-authors.js`.

## Every differing result

| Level | Input | Before | After |
| --- | --- | --- | --- |
| direct | `` authors(`    Co-authored-by: Bob  <b@b.c>`) `` | [ 'Bob  <b@b.c>' ] | [ 'Bob <b@b.c>' ] |
| direct | `` authors(`    Co-authored-by:  <b@b.c>`) `` | [] | [ ' <b@b.c>' ] |
| direct | `` authors(`    Co-authored-by: B<b <b@b.c>`) `` | [] | [ 'B<b <b@b.c>' ] |
| direct | `` authors(`Author: Ann  <a@b.c>`) `` | [ 'Ann  <a@b.c>' ] | [ 'Ann <a@b.c>' ] |
| direct | `` authors(`Author: Ann    <a@b.c>`) `` | [ 'Ann    <a@b.c>' ] | [ 'Ann <a@b.c>' ] |
| direct | `` authors(`Author: Ann \t<a@b.c>`) `` | [ 'Ann  <a@b.c>' ] | [ 'Ann <a@b.c>' ] |
| direct | `` authors(`Author: Ann\u00a0 <a@b.c>`) `` | [ 'Ann  <a@b.c>' ] | [ 'Ann <a@b.c>' ] |
| direct | `` authors(`Author:  <a@b.c>`) `` | [] | [ ' <a@b.c>' ] |
| direct | `` authors(`Author:   <a@b.c>`) `` | [ '  <a@b.c>' ] | [ ' <a@b.c>' ] |
| direct | `` authors(`Author:     <a@b.c>`) `` | [ '  <a@b.c>' ] | [ ' <a@b.c>' ] |
| direct | `` authors(`Author:\t\t\t<a@b.c>`) `` | [ '\t <a@b.c>' ] | [ ' <a@b.c>' ] |
| direct | `` authors(`Author: I<3math <a@b.c>`) `` | [] | [ 'I<3math <a@b.c>' ] |
| direct | `` authors(`Author: Ann<nick> <a@b.c>`) `` | [] | [ 'Ann<nick> <a@b.c>' ] |
| direct | `` authors(`Author: Ann <> <a@b.c>`) `` | [] | [ 'Ann <> <a@b.c>' ] |
| direct | `` authors(`Author: <Ann> <a@b.c>`) `` | [] | [ '<Ann> <a@b.c>' ] |
| direct | `` authors(`Author:  <Ann> <a@b.c>`) `` | [] | [ '<Ann> <a@b.c>' ] |
| direct | `` authors(`Author:   <Ann> <a@b.c>`) `` | [ '  <Ann>' ] | [ '<Ann> <a@b.c>' ] |
| direct | `` authors(`Author: <Ann Lee <a@b.c>`) `` | [] | [ '<Ann Lee <a@b.c>' ] |
| direct | `` authors(`Author: Some<one <24110399@iitgn.ac.in>`) `` | [] | [ 'Yash Goyal <yashgoyal17305@gmail.com>' ] |
| direct | `` authors(`Author:  <24110399@iitgn.ac.in>`) `` | [] | [ 'Yash Goyal <yashgoyal17305@gmail.com>' ] |
| direct | `` authors(`Author: Ann  <a@b.c>\nAuthor: Ann <a@b.c>`) `` | [ 'Ann  <a@b.c>' ] | [ 'Ann <a@b.c>' ] |
| direct | `` authors(`Author:  <a@b.c>\nAuthor: Ann <a@b.c>`) `` | [ 'Ann <a@b.c>' ] | [ ' <a@b.c>' ] |
| direct | `` authors(`Author: A<nn <a@b.c>\nAuthor: Ann <a@b.c>`) `` | [ 'Ann <a@b.c>' ] | [ 'A<nn <a@b.c>' ] |

## Reproduce

```sh
node src/cli.ts reproduce 'runs/night/SihyeonJeon-mathjs-83'
```

## Executed evidence

public: 0 tests; direct: 74 tests. Base: 2 runs, passed. Head: 74 tests, differed.
Changed lines: 1 on base, 1 on head. Every required line reached on each completed passing side.
Omitted levels: public. A kept verdict covers these inputs, not every input.

## Planted faults

| Line | Original → planted | Result |
| --- | --- | --- |
| base tools/update-authors.js:137 | /(^Author:\|^\s*Co-authored-by:)\s+(?<author>[^<]+)\s+(?<email><[^>]+>)/i → undefined, false | noticed |

Test names, executed lines and commands: verdict.json.
