import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { invalidWeight } from '../../index.js'
const outcome = fn => { try { return inspect(fn()) } catch (e) { return 'throws ' + e.name + ': ' + e.message } }
for (const [input, expected] of [['heavy', 'true'], ['12', 'false'], ['', 'false'], [0, 'false'], [NaN, 'true'], [undefined, 'true'], [null, 'false']]) test(`invalidWeight(${inspect(input)})`, () => assert.equal(outcome(() => invalidWeight(input)), expected))
