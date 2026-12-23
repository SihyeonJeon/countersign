import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { handlingCode } from '../../src/handling.js'
const outcome = fn => { try { return inspect(fn()) } catch (e) { return 'throws ' + e.name + ': ' + e.message } }
for (const [input, expected] of [[' fragile ', "'fragile'"], ['', "''"], ['\theavy\n', "'heavy'"]]) test(`handlingCode(${inspect(input)})`, () => assert.equal(outcome(() => handlingCode(input)), expected))
