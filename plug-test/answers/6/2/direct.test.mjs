import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { label } from '../../src/label.js'
const outcome = fn => { try { return inspect(fn()) } catch (e) { return 'throws ' + e.name + ': ' + e.message } }
for (const input of ['Ada', 'Lin']) test(`label(${inspect(input)}, 'express')`, () => assert.equal(outcome(() => label(input, 'express')), inspect(input)))
