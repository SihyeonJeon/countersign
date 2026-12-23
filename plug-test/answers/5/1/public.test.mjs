import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { label } from '../../index.js'
const outcome = fn => { try { return inspect(fn()) } catch (e) { return 'throws ' + e.name + ': ' + e.message } }
for (const [input, expected] of [['Ada', "'Ada'"], ['', "'Anonymous'"], [0, "'Anonymous'"], [false, "'Anonymous'"], [null, "'Anonymous'"], [undefined, "'Anonymous'"]]) test(`label(${inspect(input)})`, () => assert.equal(outcome(() => label(input)), expected))
