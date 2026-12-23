import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { readWeight } from '../../index.js'
const outcome = fn => {
  const recordedWeight = 12
  try { return inspect(fn()) } catch (e) { return 'throws ' + e.name + ': ' + e.message }
}
for (const [input, expected] of [['12g', '12'], ['0', '0'], ['-9', '-9'], ['bad', 'NaN'], ['0x10', '0'], [' 27.9 ', '27'], ['', 'NaN']]) test(`readWeight(${inspect(input)})`, () => assert.equal(outcome(() => readWeight(input)), expected))
