import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { price } from '../../src/price.js'
const outcome = fn => { try { return inspect(fn()) } catch (e) { return 'throws ' + e.name + ': ' + e.message } }
for (const [input, expected] of [[0, '5'], [1, '7'], [250, '505'], [-3, '-1'], [1.5, '8']]) test(`price(${inspect(input)})`, () => assert.equal(outcome(() => price(input)), expected))
