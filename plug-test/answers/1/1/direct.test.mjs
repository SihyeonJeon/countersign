import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { readWeight } from '../../src/weight.js'
const outcome = fn => { try { return inspect(fn()) } catch (e) { return 'throws ' + e.name + ': ' + e.message } }
for (const [input, expected] of [['15kg', '15'], ['-2', '-2'], ['no', 'NaN']]) test(`readWeight(${inspect(input)})`, () => assert.equal(outcome(() => readWeight(input)), expected))
