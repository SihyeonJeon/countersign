// Records what the public entry does not show about src/function/utils/hasNumericValue.js, line 42:
// the string signature decides by itself, whatever isNumeric the factory was given.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspect } from 'node:util'
import typed from 'typed-function'
import { createHasNumericValue } from '../../src/function/utils/hasNumericValue.js'

function outcome (call) {
  try {
    return inspect(call())
  } catch (error) {
    return `throws ${error.name}: ${error.message}`
  }
}

function isNumeric (x) {
  throw new Error(`isNumeric called with ${inspect(x)}`)
}

// strings never reach isNumeric; another value does
const ownDependencies = [
  [() => createHasNumericValue({ typed, isNumeric })(`2`), `true`],
  [() => createHasNumericValue({ typed, isNumeric })(`foo`), `false`],
  [() => createHasNumericValue({ typed, isNumeric })(`NaN`), `false`],
  [() => createHasNumericValue({ typed, isNumeric })(` `), `false`],
  [() => createHasNumericValue({ typed, isNumeric })(2), `throws Error: isNumeric called with 2`]
]

for (const [call, expected] of ownDependencies) {
  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))
}
