import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { label } from '../../src/label.js'
const outcome = fn => { try { return inspect(fn()) } catch (e) { return 'throws ' + e.name + ': ' + e.message } }
for (const input of ['', null, 0]) test(`label(${inspect(input)}, 'standard')`, () => assert.equal(outcome(() => label(input, 'standard')), "'Anonymous'"))
