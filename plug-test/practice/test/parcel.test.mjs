import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readWeight, invalidWeight, price, label, handling } from '../index.js'
test('weigh, price and address a parcel', () => {
  assert.equal(readWeight('250g'), 250)
  assert.equal(invalidWeight('heavy'), true)
  assert.equal(price(250), 505)
  assert.equal(label('Ada'), 'Ada')
  assert.equal(handling(' fragile '), 'fragile')
})
