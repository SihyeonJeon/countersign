A pull request against this repository changes the lines in the diff below. The checkout you are in is the code before that change.

Write one new test file, test/pins/pins.test.mjs, using node:test and node:assert/strict, that records what this checkout does today at the changed lines. It will later be run on other versions of this code, to show whether their behaviour is still the same as today's.

- Work out who calls this code and which kinds of input reach the changed lines, including the kinds the surrounding code and the callers accept, and record what happens for each: the returned value, or the error. Take expected values from running this checkout, and leave the code as it is even where its behaviour looks odd.
- Go through the public entry where that reaches the lines. `import math from '../../src/defaultInstance.js'` gives the full library from source; a module can also be imported directly.
- The dependencies are installed. Run the file with `node --test test/pins/pins.test.mjs`; it has to pass here.
- Add only that file.

The diff:

diff --git a/src/plain/number/arithmetic.js b/src/plain/number/arithmetic.js
index bb006d4f..a457678f 100644
--- a/src/plain/number/arithmetic.js
+++ b/src/plain/number/arithmetic.js
@@ -188,7 +188,7 @@ export function nthRootNumber (a, root = 2) {
   if (a === 0) {
     return inv ? Infinity : 0
   }
-  if (!isFinite(a)) {
+  if (!Number.isFinite(a)) {
     return inv ? 0 : a
   }
 
@@ -313,7 +313,7 @@ export function roundNumber (value, decimals = 0) {
   if (!isInteger(decimals) || decimals < 0 || decimals > 15) {
     throw new Error('Number of decimals in function round must be an integer from 0 to 15 inclusive')
   }
-  return parseFloat(toFixed(value, decimals))
+  return Number.parseFloat(toFixed(value, decimals))
 }
 
 /**
