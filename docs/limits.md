# When a verdict is wrong or doesn't help

For a maintainer who decides whether the crew may merge at night. [What a verdict means](how-it-works.md#what-a-verdict-means) has the rules; this page has the kinds of cases found so far that they don't catch. There can be others.

| Verdict | What can go wrong | What it costs |
| --- | --- | --- |
| **kept** | No accepted test had the input that differs. | The change is merged if the gate is OK. |
| **cannot tell** | The change is harmless, but the crew can't show it. | A person looks. Nothing is merged. |

Every example below can be run again. This takes under a minute, longer on a busy machine, and needs no Tirion, network or account:

```sh
npm ci && node examples/limits/run.ts
```

`npm ci` itself needs a network. The command prints the table rows of this page, one per example. The changes and their tests are made up, and the command reads them from this page. Only the text files and `settings.json` that some examples also change are in [`run.ts`](../examples/limits/run.ts). The crew's own Clerk, Referee and verdict judge them. In the diffs, `-` is the old code and `+` the new.

## When "kept" can be wrong

The tests here are narrow on purpose. On a real night the Pinner asks Tirion for every kind of input that can reach the changed lines, so it may well write the missing test. But nothing checks that it did. The Referee only checks that the changed lines ran and that the planted faults were noticed.

If one of these cases matters in your project, read the inputs in `report.md` before you merge. `node src/cli.ts review` gives a verdict and merges nothing.

### A line of only brackets moves

A line of nothing but round or curly brackets, also with a comma or semicolon among them, isn't checked. If it moves past a line that stays the same, no test is asked for. The other change in the pull request gets the verdict.

**Moved bracket**

```diff
 export function total(prices) {
   let sum = 0
   for (const price of prices) {
     sum += price
-  }
   sum = Math.round(sum)
-  return 'Total: ' + sum
+  }
+  return `Total: ${sum}`
 }
```

| Example | Accepted tests | Verdict | Input that shows the difference |
| --- | --- | --- | --- |
| moved bracket | `total([1, 2])` is `'Total: 3'`, `total([])` is `'Total: 0'` | kept | `total([0.5, 0.5])` was `'Total: 1'`, is `'Total: 2'` |

### A text file that the code reads

A `.md` or `.txt` file counts as documentation unless a source file has its name in a string. Code that puts the name together, or reads the whole folder, doesn't have it. In the first example the pull request also changes `help/weight.txt` from 20 kg to 30 kg. In the second it also adds `countries/it.txt`.

A comment in a source file counts as no executable change, even if other code reads it as text: with `readFile`, or with a function's `toString()`.

**Text file, name put together**

```diff
 import { readFileSync } from 'node:fs'
 export function help(topic) {
-  const file = new URL('./help/' + topic + '.txt', import.meta.url)
+  const file = new URL(`./help/${topic}.txt`, import.meta.url)
   return readFileSync(file, 'utf8').trim()
 }
```

**Text file, whole folder read**

```diff
 import { readdirSync } from 'node:fs'
 export function known(country) {
   const files = readdirSync(new URL('./countries/', import.meta.url))
-  return files.indexOf(country + '.txt') !== -1
+  return files.includes(country + '.txt')
 }
```

| Example | Accepted tests | Verdict | Input that shows the difference |
| --- | --- | --- | --- |
| text file, name put together | `help('size')` is `'Up to 60 cm'` | kept | `help('weight')` was `'Up to 20 kg'`, is `'Up to 30 kg'` |
| text file, whole folder read | `known('fr')` is `true`, `known('xx')` is `false` | kept | `known('it')` was `false`, is `true` |

### Conditions combined or reordered

Each side of `&&` and `||` needs a test in which it decides. The combinations of sides don't.

**Conditions combined**

```diff
 export function free(member, coupon, open) {
-  return member || (coupon && open)
+  return (member || coupon) && open
 }
```

**Conditions reordered**

```diff
 export function word(n) {
-  if (n % 3 === 0) return 'fizz'
   if (n % 5 === 0) return 'buzz'
+  if (n % 3 === 0) return 'fizz'
   return n
 }
```

| Example | Accepted tests | Verdict | Input that shows the difference |
| --- | --- | --- | --- |
| conditions combined | `free(true, false, true)` is `true`, `free(false, true, true)` is `true`, `free(false, true, false)` is `false`, `free(false, false, true)` is `false` | kept | `free(true, false, false)` was `true`, is `false` |
| conditions reordered | `word(1)` is `1`, `word(3)` is `'fizz'`, `word(5)` is `'buzz'` | kept | `word(15)` was `'fizz'`, is `'buzz'` |

### Other kinds of input

The Pinner's instructions ask for them, but the Referee doesn't notice when a kind is missing.

**Text for a number**

```diff
 export function twice(n) {
-  return n + n
+  return n * 2
 }
```

**Null for undefined**

```diff
 export function count(n) {
-  return n === undefined ? 1 : n
+  return n ?? 1
 }
```

**BigInt**

```diff
 export function area(side) {
-  return side * side
+  return side ** 2
 }
```

**Fraction**

```diff
 export function boxes(items) {
-  return Math.ceil(items / 10)
+  return Math.floor((items + 9) / 10)
 }
```

**Unusual white space**

```diff
 export function clean(text) {
-  return text.trim()
+  return text.replace(/^[ \t\n]+|[ \t\n]+$/g, '')
 }
```

**Sort without a compare function**

```diff
 export function sorted(list) {
-  return [...list].sort((a, b) => a - b)
+  return [...list].sort()
 }
```

| Example | Accepted tests | Verdict | Input that shows the difference |
| --- | --- | --- | --- |
| text for a number | `twice(1)` is `2`, `twice(-3)` is `-6` | kept | `twice('4')` was `'44'`, is `8` |
| null for undefined | `count(5)` is `5`, `count(undefined)` is `1` | kept | `count(null)` was `null`, is `1` |
| BigInt | `area(3)` is `9`, `area(-2)` is `4` | kept | `area(3n)` was `9n`, is `throws TypeError: Cannot mix BigInt and other types, use explicit conversions` |
| fraction | `boxes(1)` is `1`, `boxes(10)` is `1`, `boxes(11)` is `2` | kept | `boxes(10.5)` was `2`, is `1` |
| unusual white space | `clean(' a b ')` is `'a b'`, `clean('a')` is `'a'` | kept | `clean('a\u00a0').length` was `1`, is `2` |
| sort without a compare function | `sorted([3, 1, 2])` is `[ 1, 2, 3 ]`, `sorted([])` is `[]` | kept | `sorted([10, 9])` was `[ 9, 10 ]`, is `[ 10, 9 ]` |

### An effect besides the result

The tests compare what a call returns or throws. A global that's written, or a list of the caller that's changed, only shows if a test looks at it.

**Global written**

```diff
 export function next(n) {
-  return n + 1
+  return globalThis.name = n + 1
 }
```

**Caller's list changed**

```diff
 export function add(list, item) {
-  return [...list, item]
+  return (list.push(item), list)
 }
```

| Example | Accepted tests | Verdict | Input that shows the difference |
| --- | --- | --- | --- |
| global written | `next(1)` is `2`, `next(-1)` is `0` | kept | `[next(1), globalThis.name]` was `[ 2, undefined ]`, is `[ 2, 2 ]` |
| caller's list changed | `add([1], 2)` is `[ 1, 2 ]`, `add([], 1)` is `[ 1 ]` | kept | `(list => [add(list, 2), list])([1])` was `[ [ 1, 2 ], [ 1 ] ]`, is `[ [ 1, 2 ], [ 1, 2 ] ]` |

### Paths without a check of their own

A `try` or a loop on one line isn't checked side by side. No loop is checked for having no round. A default value is only checked for the call that leaves it out, not for callers that already pass something there, as `map` does with the index. After `break` or `continue`, no test has to have more rounds to come. And a `catch` counts as tested when any error reaches it: here the test throws at once, and only a promise that fails later needs the `await`.

**Try on one line**

```diff
 export function read(text) {
-  return JSON.parse(text)
+  try { return JSON.parse(text) } catch { return null }
 }
```

**Loop without a round**

```diff
 export function stars(n) {
   let text = ''
-  while (text.length < n) text += '*'
+  do text += '*'; while (text.length < n)
   return text
 }
```

**Default that a caller passes**

```diff
-export const weigh = n => n + ' kg'
+export const weigh = (n, unit = ' kg') => n + unit
```

**Continue for break**

```diff
 export function start(lines) {
   const found = []
   for (const line of lines) {
-    if (line === 'end') break
+    if (line === 'end') continue
     found.push(line)
   }
   return found
 }
```

**Await taken away**

```diff
 export async function load(get) {
   try {
-    return await get()
+    return get()
   } catch {
     return 'none'
   }
 }
```

| Example | Accepted tests | Verdict | Input that shows the difference |
| --- | --- | --- | --- |
| try on one line | `read('1')` is `1`, `read('[2]')` is `[ 2 ]` | kept | `read('x')` was `throws SyntaxError: Unexpected token 'x', "x" is not valid JSON`, is `null` |
| loop without a round | `stars(1)` is `'*'`, `stars(3)` is `'***'` | kept | `stars(0)` was `''`, is `'*'` |
| default that a caller passes | `weigh(5)` is `'5 kg'`, `weigh(0)` is `'0 kg'` | kept | `[5, 6].map(weigh)` was `[ '5 kg', '6 kg' ]`, is `[ 5, 7 ]` |
| continue for break | `start(['a', 'b'])` is `[ 'a', 'b' ]`, `start(['a', 'end'])` is `[ 'a' ]` | kept | `start(['a', 'end', 'b'])` was `[ 'a' ]`, is `[ 'a', 'b' ]` |
| await taken away | `load(async () => 1)` is `1`, `load(() => { throw new Error('off') })` is `'none'` | kept | `load(async () => { throw new Error('off') })` was `'none'`, is `throws Error: off` |

### A fault that's rougher than the change

A planted fault replaces a whole value. Almost any test notices that, and then the line counts as checked. Whether a test notices the small difference that the change makes isn't asked.

- A regular expression is made to match nothing or everything, not a little more or less.
- A call, or a chain of calls, is replaced as a whole. A new `.filter(Boolean)` or `.trim()`, or a function that's nearly the same, changes only some inputs.
- An entry of a table gets a fault of its own if it has its own line. If it's added to a table on one line, it gets none: the faults hit the entry before it and the whole table, and a test of the entry before it notices both.

**Regular expression that accepts more**

```diff
 export function valid(name) {
-  return /^[a-z]+$/.test(name)
+  return /^[a-z-]+$/.test(name)
 }
```

**Call added to a chain**

```diff
 export function parts(text) {
-  return text.split(',')
+  return text.split(',').filter(Boolean)
 }
```

**Nearly equal function**

```diff
 export function whole(n) {
-  return Math.trunc(n)
+  return ~~n
 }
```

**Entry added to a table on one line**

```diff
-const names = { fr: 'France', de: 'Germany' }
+const names = { fr: 'France', de: 'Germany', it: 'Italy' }
 export function label(code) {
   return names[code] ?? code
 }
```

| Example | Accepted tests | Verdict | Input that shows the difference |
| --- | --- | --- | --- |
| regular expression that accepts more | `valid('ann')` is `true`, `valid('7')` is `false` | kept | `valid('ann-lee')` was `false`, is `true` |
| call added to a chain | `parts('a,b')` is `[ 'a', 'b' ]`, `parts('a')` is `[ 'a' ]` | kept | `parts('a,,b')` was `[ 'a', '', 'b' ]`, is `[ 'a', 'b' ]` |
| nearly equal function | `whole(2.5)` is `2`, `whole(-2.5)` is `-2` | kept | `whole(2 ** 31)` was `2147483648`, is `-2147483648` |
| entry added to a table on one line | `label('de')` is `'Germany'`, `label('xx')` is `'xx'` | kept | `label('it')` was `'it'`, is `'Italy'` |

### Limits and numbers that slip through

A changed comparison needs a test at its limit, and a changed number one that notices when it's one more. Two gaps stay. A comparison on a line that didn't change isn't checked, even if the value it compares did. And a test that notices one more doesn't have to notice the number that the change really puts there: 4321 leaves 321 with 1000 and with 2000, but not with 1001 or 2001.

**Limit on a line that stayed**

```diff
 export function size(kg) {
-  const full = Math.round(kg)
+  const full = Math.floor(kg)
   if (full > 9) return 'large'
   return 'small'
 }
```

**Number changed by more than one**

```diff
 export function short(order) {
-  return order % 1000
+  return order % 2000
 }
```

| Example | Accepted tests | Verdict | Input that shows the difference |
| --- | --- | --- | --- |
| limit on a line that stayed | `size(1)` is `'small'`, `size(20)` is `'large'` | kept | `size(9.5)` was `'large'`, is `'small'` |
| number changed by more than one | `short(7)` is `7`, `short(4321)` is `321` | kept | `short(1500)` was `500`, is `1500` |

## When a harmless change ends as "cannot tell"

It costs a person's look, and nothing is merged wrongly. The pull request gets a comment and the label `countersign: cannot tell`.

"Pinner asked" says how often the crew would ask for tests, by its own rule for that result. The examples bring their tests, so no Pinner is called.

### No fault fits the line

On some lines the crew can't plant a fault that changes a value: a name in a parameter list, `var`, `catch`, `else`, a `case` on its own line, an `import`, the first line of a new function. On a middle line of a chain, every fault can make the next call throw, and that doesn't count. A line of only commas or semicolons can't run by itself, so a comma or semicolon that gets a line of its own ends here too, and the reason names the line. Better tests can't help, so the Pinner is asked once.

**Renamed parameter**

```diff
-export function next(a) {
-  return a + 1
+export function next(n) {
+  return n + 1
 }
```

**Var to const**

```diff
 export function next(n) {
-  var sum = n + 1
+  const sum = n + 1
   return sum
 }
```

**Catch (e) to catch**

```diff
 export function read(text) {
   try {
     return JSON.parse(text)
-  } catch (e) {
+  } catch {
     return null
   }
 }
```

**Else after return**

```diff
 export function sign(n) {
   if (n < 0) return '-'
-  else return '+'
+  return '+'
 }
```

**If chain to switch**

```diff
 export function wheels(kind) {
-  if (kind === 'bike') return 2
-  if (kind === 'car') return 4
-  return 0
+  switch (kind) {
+    case 'bike':
+      return 2
+    case 'car':
+      return 4
+    default:
+      return 0
+  }
 }
```

**If and else to ? :**

```diff
 export function sign(n) {
-  let text
-  if (n < 0) text = '-'
-  else text = '+'
+  const text = n < 0 ? '-' : '+'
   return text
 }
```

**Import renamed to node:**

```diff
-import { basename } from 'path'
+import { basename } from 'node:path'
 export function file(name) {
   return basename(name)
 }
```

**Unused import taken away**

```diff
-import { inspect } from 'node:util'
 import { basename } from 'node:path'
 export function file(name) {
   return basename(name)
 }
```

**Calculation moved into a helper**

```diff
 export function area(side) {
-  return side * side + 1
+  return square(side) + 1
 }
+function square(n) {
+  return n * n
+}
```

**Chain over several lines**

```diff
 export function names(list) {
-  return list.filter(Boolean).map(String)
+  return list
+    .filter(Boolean)
+    .map(String)
 }
```

| Example | Tests | Verdict | Pinner asked | The crew's reason |
| --- | --- | --- | --- | --- |
| renamed parameter | `next(1)` is `2`, `next('1')` is `'11'` | cannot tell | once | base module.js:1: changed code has no supported expression or removable statement |
| var to const | `next(1)` is `2`, `next('1')` is `'11'` | cannot tell | once | base module.js:2: changed code has no supported expression or removable statement |
| catch (e) to catch | `read('1')` is `1`, `read('x')` is `null` | cannot tell | once | base module.js:4: changed code has no supported expression or removable statement |
| else after return | `sign(-1)` is `'-'`, `sign(0)` is `'+'`, `sign(1)` is `'+'` | cannot tell | once | base module.js:3: changed code has no supported expression or removable statement |
| if chain to switch | `wheels('bike')` is `2`, `wheels('car')` is `4`, `wheels('sled')` is `0` | cannot tell | once | head module.js:7: changed code has no supported expression or removable statement |
| if and else to ? : | `sign(-1)` is `'-'`, `sign(0)` is `'+'`, `sign(1)` is `'+'` | cannot tell | once | base module.js:2: changed code has no supported expression or removable statement |
| import renamed to node: | `file('a/b')` is `'b'`, `file('b')` is `'b'` | cannot tell | once | base module.js:1: changed code has no supported expression or removable statement |
| unused import taken away | `file('a/b')` is `'b'`, `file('b')` is `'b'` | cannot tell | once | base module.js:1: changed code has no supported expression or removable statement |
| calculation moved into a helper | `area(2)` is `5`, `area(-3)` is `10` | cannot tell | once | head module.js:4: changed code has no supported expression or removable statement |
| chain over several lines | `names([1, 0])` is `[ '1' ]`, `names([])` is `[]` | cannot tell | once | head module.js:2: no value-changing fault possible: every planted fault only throws or hangs |

Two of these can also end as **kept**: an `if` chain that becomes a `switch`, if each `case` has its `return` on the same line, and a chain over several lines, if a fault on each line gives a wrong value instead of an error, as with `.trim()` and `.toLowerCase()`.

### Code that never decides anything

A fault in redundant code changes no result, so no test can notice it. The crew doesn't know that. It asks the Pinner three times for a test that can't exist, then gives up. That also costs the time and tokens of two more calls.

**Redundant && taken away**

```diff
 export function filled(text) {
-  return typeof text === 'string' && text !== null && text !== ''
+  return typeof text === 'string' && text !== ''
 }
```

**Redundant ?. added**

```diff
 export function clean(value) {
-  return String(value).trim()
+  return String(value)?.trim()
 }
```

**Operand that can't decide**

```diff
 export function size(n) {
-  return Math.abs(n)
+  return Math.abs(n) ?? 0
 }
```

**Unused variable taken away**

```diff
 export function next(n) {
-  const old = n
   return n + 1
 }
```

| Example | Tests | Verdict | Pinner asked | The crew's reason |
| --- | --- | --- | --- | --- |
| redundant && taken away | `filled('a')` is `true`, `filled('')` is `false`, `filled(null)` is `false`, `filled(1)` is `false` | cannot tell | three times | fault not noticed: base module.js:2: "typeof text === 'string' && text !== null" -> "typeof text === 'string'": `text !== null` never decided a result |
| redundant ?. added | `clean(' a ')` is `'a'`, `clean(null)` is `'null'`, `clean(undefined)` is `'undefined'` | cannot tell | three times | fault not noticed: head module.js:2: "String(value)?.trim" -> "String(value).trim": `String(value)` being null or undefined never decided a result |
| operand that can't decide | `size(-1)` is `1`, `size(null)` is `0`, `size(undefined)` is `NaN` | cannot tell | three times | fault not noticed: head module.js:2: "Math.abs(n) ?? 0" -> "Math.abs(n)": `0` never decided a result |
| unused variable taken away | `next(1)` is `2`, `next('1')` is `'11'` | cannot tell | three times | fault not noticed: base module.js:2: "n" -> "undefined" |

### A limit or a number that makes no difference

The crew moves a changed limit by one step, `>` to `>=`, and raises a changed number by one. Sometimes no input shows either: both sides give the same at the limit, or a buffer or a tolerance is larger than it has to be. Here too the Pinner is asked three times for an input that doesn't exist.

In the first example a length of 5 gives 5 on both sides. In the second no character needs more than 4 bytes.

**Both sides the same at the limit**

```diff
 export function width(value) {
   const { length } = String(value)
-  return Math.max(length, 5)
+  return length > 5 ? length : 5
 }
```

**Buffer larger than it has to be**

```diff
 export function bytes(code) {
-  const room = new Uint8Array(8)
+  const room = new Uint8Array(4)
   const { written } = new TextEncoder().encodeInto(String.fromCodePoint(code), room)
   return written
 }
```

| Example | Tests | Verdict | Pinner asked | The crew's reason |
| --- | --- | --- | --- | --- |
| both sides the same at the limit | `width('')` is `5`, `width('12345')` is `5`, `width('123456')` is `6`, `width('12345678')` is `8` | cannot tell | three times | fault not noticed: head module.js:3: "length > 5" -> "length >= 5": no test at the limit of `length > 5` |
| buffer larger than it has to be | `bytes(97)` is `1`, `bytes(8364)` is `3`, `bytes(128512)` is `4` | cannot tell | three times | fault not noticed: base module.js:2: "8" -> "9": no test notices when `8` is one more in `new Uint8Array(8)` |

The crew's reason says "no test at the limit" even though `width('12345')` is one. It means that no test there gave another result.

`n > 0 ? n : 0` looks like the same case, but isn't: with `>=`, -0 gives -0 instead of 0. A test with -0 notices that.

### A changed file that the crew can't check

One such file is enough, even if every result is the same. Here the pull request also changes a color in `settings.json`, which no code reads. [The list of files](how-it-works.md#what-a-verdict-means) says which ones these are.

**File the crew can't check**

```diff
 export function next(n) {
-  return n + 1
+  return 1 + n
 }
```

| Example | Tests | Verdict | Pinner asked | The crew's reason |
| --- | --- | --- | --- | --- |
| file the crew can't check | `next(1)` is `2`, `next(-1)` is `0` | cannot tell | once | no check covers settings.json, which this pull request also changes |

## What the plug test shows and doesn't

[The plug test](../README.md#pull-the-plug-yourself) shows that a killed crew goes on without losing finished work or doing it twice. The Clerk, the Referee, the planted faults and the verdicts in it are real. It doesn't show how good Tirion's tests are, because Tirion isn't there.

A small program plays Tirion. It copies the tests that were prepared for the pull request with that number, and doesn't look at the change. If you change a practice pull request, it still copies the tests for the original one. The verdict then rests on those tests and the Referee's faults:

- If they miss the difference, the change can end as **kept**.
- If they don't reach the change, or one side of it, it ends as **cannot tell**. The Pinner is asked three times and copies the same tests each time.

Both examples change practice pull request 3 and use the inputs that are prepared for it. They run without the stand-in, like all examples here:

**Prepared tests miss the change**

```diff
 export function price(grams) {
-  return grams * 2 + 5
+  return 5 + Math.trunc(grams * 2)
 }
```

| Example | Accepted tests | Verdict | Input that shows the difference |
| --- | --- | --- | --- |
| prepared tests miss the change | `price(0)` is `5`, `price(1)` is `7`, `price(250)` is `505`, `price(-3)` is `-1`, `price(1.5)` is `8` | kept | `price(0.25)` was `5.5`, is `5` |

**Prepared tests miss a side**

```diff
 export function price(grams) {
-  return grams * 2 + 5
+  return grams > 1000 ? grams * 3 : grams * 2 + 5
 }
```

| Example | Tests | Verdict | Pinner asked | The crew's reason |
| --- | --- | --- | --- | --- |
| prepared tests miss a side | `price(0)` is `5`, `price(1)` is `7`, `price(250)` is `505`, `price(-3)` is `-1`, `price(1.5)` is `8` | cannot tell | three times | fault not noticed: head module.js:2: "grams > 1000" -> "false": `grams > 1000` being true never decided a result |

So a verdict on your own change there tells you about the prepared tests, not about what Tirion would have found.
