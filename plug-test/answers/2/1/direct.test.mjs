import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { invalidWeight } from '../../src/weight.js'
const outcome = fn => { try { return inspect(fn()) } catch (e) { return 'throws ' + e.name + ': ' + e.message } }
for (const [input, expected] of [['heavy', 'true'], ['12', 'false'], [NaN, 'true']]) test(`invalidWeight(${inspect(input)})`, () => assert.equal(outcome(() => invalidWeight(input)), expected))
