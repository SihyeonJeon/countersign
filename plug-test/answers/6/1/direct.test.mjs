import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { label } from '../../src/label.js'
const outcome = fn => { try { return inspect(fn()) } catch (e) { return 'throws ' + e.name + ': ' + e.message } }
test("label('Ada')", () => assert.equal(outcome(() => label('Ada')), "'Ada'"))
