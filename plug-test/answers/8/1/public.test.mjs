import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { handling } from '../../index.js'
const outcome = fn => { try { return inspect(fn()) } catch (e) { return 'throws ' + e.name + ': ' + e.message } }
for (const [input, expected] of [[' fragile ', "'fragile'"], ['', "''"], ['\theavy\n', "'heavy'"], [0, "'0'"]]) test(`handling(${inspect(input)})`, () => assert.equal(outcome(() => handling(input)), expected))
