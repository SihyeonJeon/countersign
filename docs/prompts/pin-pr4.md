A pull request against this repository changes the lines in the diff below. The checkout you are in is the code before that change.

Write one new test file, test/pins/pins.test.mjs, using node:test and node:assert/strict, that records what this checkout does today at the changed lines. It will later be run on other versions of this code, to show whether their behaviour is still the same as today's.

- Work out who calls this code and which kinds of input reach the changed lines, including the kinds the surrounding code and the callers accept, and record what happens for each: the returned value, or the error. Take expected values from running this checkout, and leave the code as it is even where its behaviour looks odd.
- Go through the public entry where that reaches the lines. `import math from '../../src/defaultInstance.js'` gives the full library from source; a module can also be imported directly.
- The dependencies are installed. Run the file with `node --test test/pins/pins.test.mjs`; it has to pass here.
- Add only that file.

The diff:

diff --git a/src/expression/transform/bitAnd.transform.js b/src/expression/transform/bitAnd.transform.js
index d5165cff..0e2d35e8 100644
--- a/src/expression/transform/bitAnd.transform.js
+++ b/src/expression/transform/bitAnd.transform.js
@@ -13,8 +13,8 @@ export const createBitAndTransform = /* #__PURE__ */ factory(name, dependencies,
   function bitAndTransform (args, math, scope) {
     const condition1 = args[0].compile().evaluate(scope)
     if (!isCollection(condition1)) {
-      if (isNaN(condition1)) {
-        return NaN
+      if (Number.isNaN(condition1)) {
+        return Number.NaN
       }
       if (condition1 === 0 || condition1 === false) {
         return 0
