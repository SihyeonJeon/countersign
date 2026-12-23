A pull request against this repository changes the lines in the diff below. The checkout you are in is the code before that change.

Write one new test file, test/pins/pins.test.mjs, using node:test and node:assert/strict, that records what this checkout does today at the changed lines. It will later be run on other versions of this code, to show whether their behaviour is still the same as today's.

- Work out who calls this code and which kinds of input reach the changed lines, including the kinds the surrounding code and the callers accept, and record what happens for each: the returned value, or the error. Take expected values from running this checkout, and leave the code as it is even where its behaviour looks odd.
- Go through the public entry where that reaches the lines. `import math from '../../src/defaultInstance.js'` gives the full library from source; a module can also be imported directly.
- The dependencies are installed. Run the file with `node --test test/pins/pins.test.mjs`; it has to pass here.
- Add only that file.

The diff:

diff --git a/src/type/matrix/Range.js b/src/type/matrix/Range.js
index 35fab348..552218ab 100644
--- a/src/type/matrix/Range.js
+++ b/src/type/matrix/Range.js
@@ -57,9 +57,9 @@ export const createRangeClass = /* #__PURE__ */ factory(name, dependencies, () =
     if (hasEnd && isFraction(end)) end = end.valueOf()
     if (hasStep && isFraction(step)) step = step.valueOf()
 
-    this.start = hasStart ? parseFloat(start) : 0
-    this.end = hasEnd ? parseFloat(end) : 0
-    this.step = hasStep ? parseFloat(step) : 1
+    this.start = hasStart ? Number.parseFloat(start) : 0
+    this.end = hasEnd ? Number.parseFloat(end) : 0
+    this.step = hasStep ? Number.parseFloat(step) : 1
     if (hasStep && nearlyEqual(this.step, 0)) {
       throw new Error('Step must not be zero')
     }
@@ -96,11 +96,11 @@ export const createRangeClass = /* #__PURE__ */ factory(name, dependencies, () =
 
     const args = str.split(':')
     const nums = args.map(function (arg) {
-      return parseFloat(arg)
+      return Number.parseFloat(arg)
     })
 
     const invalid = nums.some(function (num) {
-      return isNaN(num)
+      return Number.isNaN(num)
     })
     if (invalid) {
       return null
@@ -143,7 +143,7 @@ export const createRangeClass = /* #__PURE__ */ factory(name, dependencies, () =
       len = 0
     }
 
-    if (isNaN(len)) {
+    if (Number.isNaN(len)) {
       len = 0
     }
     return [len]
