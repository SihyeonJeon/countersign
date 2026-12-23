// Characterization of src/type/matrix/Range.js through the public entry.
// The expected texts were recorded by running the code before the change.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import math from '../../src/defaultInstance.js'

function outcome (fn) {
  try {
    return inspect(fn())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

// Range start: numbers

test('new math.Range(0, 10)', () => {
  assert.equal(outcome(() => new math.Range(0, 10)), 'Range { start: 0, end: 10, step: 1 }')
})

test('new math.Range(-0, 10)', () => {
  assert.equal(outcome(() => new math.Range(-0, 10)), 'Range { start: 0, end: 10, step: 1 }')
})

test('new math.Range(2, 10)', () => {
  assert.equal(outcome(() => new math.Range(2, 10)), 'Range { start: 2, end: 10, step: 1 }')
})

test('new math.Range(-3, 10)', () => {
  assert.equal(outcome(() => new math.Range(-3, 10)), 'Range { start: -3, end: 10, step: 1 }')
})

test('new math.Range(2.7, 10)', () => {
  assert.equal(outcome(() => new math.Range(2.7, 10)), 'Range { start: 2.7, end: 10, step: 1 }')
})

test('new math.Range(0.1, 10)', () => {
  assert.equal(outcome(() => new math.Range(0.1, 10)), 'Range { start: 0.1, end: 10, step: 1 }')
})

test('new math.Range(1e21, 10)', () => {
  assert.equal(outcome(() => new math.Range(1e21, 10)), 'Range { start: 1e+21, end: 10, step: 1 }')
})

test('new math.Range(1e-7, 10)', () => {
  assert.equal(outcome(() => new math.Range(1e-7, 10)), 'Range { start: 1e-7, end: 10, step: 1 }')
})

test('new math.Range(5e-324, 10)', () => {
  assert.equal(outcome(() => new math.Range(5e-324, 10)), 'Range { start: 5e-324, end: 10, step: 1 }')
})

test('new math.Range(Number.MAX_VALUE, 10)', () => {
  assert.equal(outcome(() => new math.Range(Number.MAX_VALUE, 10)), 'Range { start: 1.7976931348623157e+308, end: 10, step: 1 }')
})

test('new math.Range(Infinity, 10)', () => {
  assert.equal(outcome(() => new math.Range(Infinity, 10)), 'Range { start: Infinity, end: 10, step: 1 }')
})

test('new math.Range(-Infinity, 10)', () => {
  assert.equal(outcome(() => new math.Range(-Infinity, 10)), 'Range { start: -Infinity, end: 10, step: 1 }')
})

test('new math.Range(NaN, 10)', () => {
  assert.equal(outcome(() => new math.Range(NaN, 10)), 'throws TypeError: Parameter start must be numeric, not "NaN"')
})

// Range end: numbers

test('new math.Range(1, 0)', () => {
  assert.equal(outcome(() => new math.Range(1, 0)), 'Range { start: 1, end: 0, step: 1 }')
})

test('new math.Range(1, -0)', () => {
  assert.equal(outcome(() => new math.Range(1, -0)), 'Range { start: 1, end: 0, step: 1 }')
})

test('new math.Range(1, 2)', () => {
  assert.equal(outcome(() => new math.Range(1, 2)), 'Range { start: 1, end: 2, step: 1 }')
})

test('new math.Range(1, -3)', () => {
  assert.equal(outcome(() => new math.Range(1, -3)), 'Range { start: 1, end: -3, step: 1 }')
})

test('new math.Range(1, 2.7)', () => {
  assert.equal(outcome(() => new math.Range(1, 2.7)), 'Range { start: 1, end: 2.7, step: 1 }')
})

test('new math.Range(1, 0.1)', () => {
  assert.equal(outcome(() => new math.Range(1, 0.1)), 'Range { start: 1, end: 0.1, step: 1 }')
})

test('new math.Range(1, 1e21)', () => {
  assert.equal(outcome(() => new math.Range(1, 1e21)), 'Range { start: 1, end: 1e+21, step: 1 }')
})

test('new math.Range(1, 1e-7)', () => {
  assert.equal(outcome(() => new math.Range(1, 1e-7)), 'Range { start: 1, end: 1e-7, step: 1 }')
})

test('new math.Range(1, 5e-324)', () => {
  assert.equal(outcome(() => new math.Range(1, 5e-324)), 'Range { start: 1, end: 5e-324, step: 1 }')
})

test('new math.Range(1, Number.MAX_VALUE)', () => {
  assert.equal(outcome(() => new math.Range(1, Number.MAX_VALUE)), 'Range { start: 1, end: 1.7976931348623157e+308, step: 1 }')
})

test('new math.Range(1, Infinity)', () => {
  assert.equal(outcome(() => new math.Range(1, Infinity)), 'Range { start: 1, end: Infinity, step: 1 }')
})

test('new math.Range(1, -Infinity)', () => {
  assert.equal(outcome(() => new math.Range(1, -Infinity)), 'Range { start: 1, end: -Infinity, step: 1 }')
})

test('new math.Range(1, NaN)', () => {
  assert.equal(outcome(() => new math.Range(1, NaN)), 'throws TypeError: Parameter end must be numeric, not "NaN"')
})

// Range step: numbers

test('new math.Range(1, 10, 0)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 0)), 'throws Error: Step must not be zero')
})

test('new math.Range(1, 10, -0)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, -0)), 'throws Error: Step must not be zero')
})

test('new math.Range(1, 10, 2)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 2)), 'Range { start: 1, end: 10, step: 2 }')
})

test('new math.Range(1, 10, -3)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, -3)), 'Range { start: 1, end: 10, step: -3 }')
})

test('new math.Range(1, 10, 2.7)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 2.7)), 'Range { start: 1, end: 10, step: 2.7 }')
})

test('new math.Range(1, 10, 0.1)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 0.1)), 'Range { start: 1, end: 10, step: 0.1 }')
})

test('new math.Range(1, 10, 1e21)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 1e21)), 'Range { start: 1, end: 10, step: 1e+21 }')
})

test('new math.Range(1, 10, 1e-7)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 1e-7)), 'Range { start: 1, end: 10, step: 1e-7 }')
})

test('new math.Range(1, 10, 5e-324)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 5e-324)), 'Range { start: 1, end: 10, step: 5e-324 }')
})

test('new math.Range(1, 10, Number.MAX_VALUE)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, Number.MAX_VALUE)), 'Range { start: 1, end: 10, step: 1.7976931348623157e+308 }')
})

test('new math.Range(1, 10, Infinity)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, Infinity)), 'Range { start: 1, end: 10, step: Infinity }')
})

test('new math.Range(1, 10, -Infinity)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, -Infinity)), 'Range { start: 1, end: 10, step: -Infinity }')
})

test('new math.Range(1, 10, NaN)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, NaN)), 'throws TypeError: Parameter step must be numeric, not "NaN"')
})

// Range start: missing values

test('new math.Range(null, 10)', () => {
  assert.equal(outcome(() => new math.Range(null, 10)), 'Range { start: 0, end: 10, step: 1 }')
})

test('new math.Range(undefined, 10)', () => {
  assert.equal(outcome(() => new math.Range(undefined, 10)), 'Range { start: 0, end: 10, step: 1 }')
})

// Range end: missing values

test('new math.Range(1, null)', () => {
  assert.equal(outcome(() => new math.Range(1, null)), 'Range { start: 1, end: 0, step: 1 }')
})

test('new math.Range(1, undefined)', () => {
  assert.equal(outcome(() => new math.Range(1, undefined)), 'Range { start: 1, end: 0, step: 1 }')
})

// Range step: missing values

test('new math.Range(1, 10, null)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, null)), 'Range { start: 1, end: 10, step: 1 }')
})

test('new math.Range(1, 10, undefined)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, undefined)), 'Range { start: 1, end: 10, step: 1 }')
})

// Range start: numeric strings

test('new math.Range(\'2\', 10)', () => {
  assert.equal(outcome(() => new math.Range('2', 10)), 'Range { start: 2, end: 10, step: 1 }')
})

test('new math.Range(\'-2.5\', 10)', () => {
  assert.equal(outcome(() => new math.Range('-2.5', 10)), 'Range { start: -2.5, end: 10, step: 1 }')
})

test('new math.Range(\'+3\', 10)', () => {
  assert.equal(outcome(() => new math.Range('+3', 10)), 'Range { start: 3, end: 10, step: 1 }')
})

test('new math.Range(\'.5\', 10)', () => {
  assert.equal(outcome(() => new math.Range('.5', 10)), 'Range { start: 0.5, end: 10, step: 1 }')
})

test('new math.Range(\'5.\', 10)', () => {
  assert.equal(outcome(() => new math.Range('5.', 10)), 'Range { start: 5, end: 10, step: 1 }')
})

test('new math.Range(\'1e3\', 10)', () => {
  assert.equal(outcome(() => new math.Range('1e3', 10)), 'Range { start: 1000, end: 10, step: 1 }')
})

test('new math.Range(\' \\n4 \', 10)', () => {
  assert.equal(outcome(() => new math.Range(' \n4 ', 10)), 'Range { start: 4, end: 10, step: 1 }')
})

test('new math.Range(\'-0\', 10)', () => {
  assert.equal(outcome(() => new math.Range('-0', 10)), 'Range { start: -0, end: 10, step: 1 }')
})

test('new math.Range(\'Infinity\', 10)', () => {
  assert.equal(outcome(() => new math.Range('Infinity', 10)), 'Range { start: Infinity, end: 10, step: 1 }')
})

test('new math.Range(\'-Infinity\', 10)', () => {
  assert.equal(outcome(() => new math.Range('-Infinity', 10)), 'Range { start: -Infinity, end: 10, step: 1 }')
})

// Range end: numeric strings

test('new math.Range(1, \'2\')', () => {
  assert.equal(outcome(() => new math.Range(1, '2')), 'Range { start: 1, end: 2, step: 1 }')
})

test('new math.Range(1, \'-2.5\')', () => {
  assert.equal(outcome(() => new math.Range(1, '-2.5')), 'Range { start: 1, end: -2.5, step: 1 }')
})

test('new math.Range(1, \'+3\')', () => {
  assert.equal(outcome(() => new math.Range(1, '+3')), 'Range { start: 1, end: 3, step: 1 }')
})

test('new math.Range(1, \'.5\')', () => {
  assert.equal(outcome(() => new math.Range(1, '.5')), 'Range { start: 1, end: 0.5, step: 1 }')
})

test('new math.Range(1, \'5.\')', () => {
  assert.equal(outcome(() => new math.Range(1, '5.')), 'Range { start: 1, end: 5, step: 1 }')
})

test('new math.Range(1, \'1e3\')', () => {
  assert.equal(outcome(() => new math.Range(1, '1e3')), 'Range { start: 1, end: 1000, step: 1 }')
})

test('new math.Range(1, \' \\n4 \')', () => {
  assert.equal(outcome(() => new math.Range(1, ' \n4 ')), 'Range { start: 1, end: 4, step: 1 }')
})

test('new math.Range(1, \'-0\')', () => {
  assert.equal(outcome(() => new math.Range(1, '-0')), 'Range { start: 1, end: -0, step: 1 }')
})

test('new math.Range(1, \'Infinity\')', () => {
  assert.equal(outcome(() => new math.Range(1, 'Infinity')), 'Range { start: 1, end: Infinity, step: 1 }')
})

test('new math.Range(1, \'-Infinity\')', () => {
  assert.equal(outcome(() => new math.Range(1, '-Infinity')), 'Range { start: 1, end: -Infinity, step: 1 }')
})

// Range step: numeric strings

test('new math.Range(1, 10, \'2\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '2')), 'Range { start: 1, end: 10, step: 2 }')
})

test('new math.Range(1, 10, \'-2.5\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '-2.5')), 'Range { start: 1, end: 10, step: -2.5 }')
})

test('new math.Range(1, 10, \'+3\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '+3')), 'Range { start: 1, end: 10, step: 3 }')
})

test('new math.Range(1, 10, \'.5\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '.5')), 'Range { start: 1, end: 10, step: 0.5 }')
})

test('new math.Range(1, 10, \'5.\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '5.')), 'Range { start: 1, end: 10, step: 5 }')
})

test('new math.Range(1, 10, \'1e3\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '1e3')), 'Range { start: 1, end: 10, step: 1000 }')
})

test('new math.Range(1, 10, \' \\n4 \')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, ' \n4 ')), 'Range { start: 1, end: 10, step: 4 }')
})

test('new math.Range(1, 10, \'-0\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '-0')), 'throws Error: Step must not be zero')
})

test('new math.Range(1, 10, \'Infinity\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 'Infinity')), 'Range { start: 1, end: 10, step: Infinity }')
})

test('new math.Range(1, 10, \'-Infinity\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '-Infinity')), 'Range { start: 1, end: 10, step: -Infinity }')
})

// Range start: strings that are only partly numeric, or not at all

test('new math.Range(\'3px\', 10)', () => {
  assert.equal(outcome(() => new math.Range('3px', 10)), 'Range { start: 3, end: 10, step: 1 }')
})

test('new math.Range(\'3 4\', 10)', () => {
  assert.equal(outcome(() => new math.Range('3 4', 10)), 'Range { start: 3, end: 10, step: 1 }')
})

test('new math.Range(\'1,5\', 10)', () => {
  assert.equal(outcome(() => new math.Range('1,5', 10)), 'Range { start: 1, end: 10, step: 1 }')
})

test('new math.Range(\'1_000\', 10)', () => {
  assert.equal(outcome(() => new math.Range('1_000', 10)), 'Range { start: 1, end: 10, step: 1 }')
})

test('new math.Range(\'0x10\', 10)', () => {
  assert.equal(outcome(() => new math.Range('0x10', 10)), 'Range { start: 0, end: 10, step: 1 }')
})

test('new math.Range(\'0b11\', 10)', () => {
  assert.equal(outcome(() => new math.Range('0b11', 10)), 'Range { start: 0, end: 10, step: 1 }')
})

test('new math.Range(\'1e\', 10)', () => {
  assert.equal(outcome(() => new math.Range('1e', 10)), 'Range { start: 1, end: 10, step: 1 }')
})

test('new math.Range(\'2:6\', 10)', () => {
  assert.equal(outcome(() => new math.Range('2:6', 10)), 'Range { start: 2, end: 10, step: 1 }')
})

test('new math.Range(\'1/2\', 10)', () => {
  assert.equal(outcome(() => new math.Range('1/2', 10)), 'Range { start: 1, end: 10, step: 1 }')
})

test('new math.Range(\'Infinityx\', 10)', () => {
  assert.equal(outcome(() => new math.Range('Infinityx', 10)), 'Range { start: Infinity, end: 10, step: 1 }')
})

test('new math.Range(\'\', 10)', () => {
  assert.equal(outcome(() => new math.Range('', 10)), 'throws TypeError: Parameter start must be numeric, not ""')
})

test('new math.Range(\' \', 10)', () => {
  assert.equal(outcome(() => new math.Range(' ', 10)), 'throws TypeError: Parameter start must be numeric, not " "')
})

test('new math.Range(\'abc\', 10)', () => {
  assert.equal(outcome(() => new math.Range('abc', 10)), 'throws TypeError: Parameter start must be numeric, not "abc"')
})

test('new math.Range(\'NaN\', 10)', () => {
  assert.equal(outcome(() => new math.Range('NaN', 10)), 'throws TypeError: Parameter start must be numeric, not "NaN"')
})

test('new math.Range(\'infinity\', 10)', () => {
  assert.equal(outcome(() => new math.Range('infinity', 10)), 'throws TypeError: Parameter start must be numeric, not "infinity"')
})

test('new math.Range(\'-\', 10)', () => {
  assert.equal(outcome(() => new math.Range('-', 10)), 'throws TypeError: Parameter start must be numeric, not "-"')
})

test('new math.Range(\'.\', 10)', () => {
  assert.equal(outcome(() => new math.Range('.', 10)), 'throws TypeError: Parameter start must be numeric, not "."')
})

test('new math.Range(\'\\u0663\', 10)', () => {
  assert.equal(outcome(() => new math.Range('\u0663', 10)), 'throws TypeError: Parameter start must be numeric, not "٣"')
})

// Range end: strings that are only partly numeric, or not at all

test('new math.Range(1, \'3px\')', () => {
  assert.equal(outcome(() => new math.Range(1, '3px')), 'Range { start: 1, end: 3, step: 1 }')
})

test('new math.Range(1, \'3 4\')', () => {
  assert.equal(outcome(() => new math.Range(1, '3 4')), 'Range { start: 1, end: 3, step: 1 }')
})

test('new math.Range(1, \'1,5\')', () => {
  assert.equal(outcome(() => new math.Range(1, '1,5')), 'Range { start: 1, end: 1, step: 1 }')
})

test('new math.Range(1, \'1_000\')', () => {
  assert.equal(outcome(() => new math.Range(1, '1_000')), 'Range { start: 1, end: 1, step: 1 }')
})

test('new math.Range(1, \'0x10\')', () => {
  assert.equal(outcome(() => new math.Range(1, '0x10')), 'Range { start: 1, end: 0, step: 1 }')
})

test('new math.Range(1, \'0b11\')', () => {
  assert.equal(outcome(() => new math.Range(1, '0b11')), 'Range { start: 1, end: 0, step: 1 }')
})

test('new math.Range(1, \'1e\')', () => {
  assert.equal(outcome(() => new math.Range(1, '1e')), 'Range { start: 1, end: 1, step: 1 }')
})

test('new math.Range(1, \'2:6\')', () => {
  assert.equal(outcome(() => new math.Range(1, '2:6')), 'Range { start: 1, end: 2, step: 1 }')
})

test('new math.Range(1, \'1/2\')', () => {
  assert.equal(outcome(() => new math.Range(1, '1/2')), 'Range { start: 1, end: 1, step: 1 }')
})

test('new math.Range(1, \'Infinityx\')', () => {
  assert.equal(outcome(() => new math.Range(1, 'Infinityx')), 'Range { start: 1, end: Infinity, step: 1 }')
})

test('new math.Range(1, \'\')', () => {
  assert.equal(outcome(() => new math.Range(1, '')), 'throws TypeError: Parameter end must be numeric, not ""')
})

test('new math.Range(1, \' \')', () => {
  assert.equal(outcome(() => new math.Range(1, ' ')), 'throws TypeError: Parameter end must be numeric, not " "')
})

test('new math.Range(1, \'abc\')', () => {
  assert.equal(outcome(() => new math.Range(1, 'abc')), 'throws TypeError: Parameter end must be numeric, not "abc"')
})

test('new math.Range(1, \'NaN\')', () => {
  assert.equal(outcome(() => new math.Range(1, 'NaN')), 'throws TypeError: Parameter end must be numeric, not "NaN"')
})

test('new math.Range(1, \'infinity\')', () => {
  assert.equal(outcome(() => new math.Range(1, 'infinity')), 'throws TypeError: Parameter end must be numeric, not "infinity"')
})

test('new math.Range(1, \'-\')', () => {
  assert.equal(outcome(() => new math.Range(1, '-')), 'throws TypeError: Parameter end must be numeric, not "-"')
})

test('new math.Range(1, \'.\')', () => {
  assert.equal(outcome(() => new math.Range(1, '.')), 'throws TypeError: Parameter end must be numeric, not "."')
})

test('new math.Range(1, \'\\u0663\')', () => {
  assert.equal(outcome(() => new math.Range(1, '\u0663')), 'throws TypeError: Parameter end must be numeric, not "٣"')
})

// Range step: strings that are only partly numeric, or not at all

test('new math.Range(1, 10, \'3px\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '3px')), 'Range { start: 1, end: 10, step: 3 }')
})

test('new math.Range(1, 10, \'3 4\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '3 4')), 'Range { start: 1, end: 10, step: 3 }')
})

test('new math.Range(1, 10, \'1,5\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '1,5')), 'Range { start: 1, end: 10, step: 1 }')
})

test('new math.Range(1, 10, \'1_000\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '1_000')), 'Range { start: 1, end: 10, step: 1 }')
})

test('new math.Range(1, 10, \'0x10\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '0x10')), 'throws Error: Step must not be zero')
})

test('new math.Range(1, 10, \'0b11\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '0b11')), 'throws Error: Step must not be zero')
})

test('new math.Range(1, 10, \'1e\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '1e')), 'Range { start: 1, end: 10, step: 1 }')
})

test('new math.Range(1, 10, \'2:6\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '2:6')), 'Range { start: 1, end: 10, step: 2 }')
})

test('new math.Range(1, 10, \'1/2\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '1/2')), 'Range { start: 1, end: 10, step: 1 }')
})

test('new math.Range(1, 10, \'Infinityx\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 'Infinityx')), 'Range { start: 1, end: 10, step: Infinity }')
})

test('new math.Range(1, 10, \'\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '')), 'throws TypeError: Parameter step must be numeric, not ""')
})

test('new math.Range(1, 10, \' \')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, ' ')), 'throws TypeError: Parameter step must be numeric, not " "')
})

test('new math.Range(1, 10, \'abc\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 'abc')), 'throws TypeError: Parameter step must be numeric, not "abc"')
})

test('new math.Range(1, 10, \'NaN\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 'NaN')), 'throws TypeError: Parameter step must be numeric, not "NaN"')
})

test('new math.Range(1, 10, \'infinity\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 'infinity')), 'throws TypeError: Parameter step must be numeric, not "infinity"')
})

test('new math.Range(1, 10, \'-\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '-')), 'throws TypeError: Parameter step must be numeric, not "-"')
})

test('new math.Range(1, 10, \'.\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '.')), 'throws TypeError: Parameter step must be numeric, not "."')
})

test('new math.Range(1, 10, \'\\u0663\')', () => {
  assert.equal(outcome(() => new math.Range(1, 10, '\u0663')), 'throws TypeError: Parameter step must be numeric, not "٣"')
})

// Range start: bigints

test('new math.Range(0n, 10)', () => {
  assert.equal(outcome(() => new math.Range(0n, 10)), 'Range { start: 0, end: 10, step: 1 }')
})

test('new math.Range(3n, 10)', () => {
  assert.equal(outcome(() => new math.Range(3n, 10)), 'Range { start: 3, end: 10, step: 1 }')
})

test('new math.Range(-3n, 10)', () => {
  assert.equal(outcome(() => new math.Range(-3n, 10)), 'Range { start: -3, end: 10, step: 1 }')
})

test('new math.Range(9007199254740993n, 10)', () => {
  assert.equal(outcome(() => new math.Range(9007199254740993n, 10)), 'Range { start: 9007199254740992, end: 10, step: 1 }')
})

test('new math.Range(10n ** 30n, 10)', () => {
  assert.equal(outcome(() => new math.Range(10n ** 30n, 10)), 'Range { start: 1e+30, end: 10, step: 1 }')
})

test('new math.Range(10n ** 400n, 10)', () => {
  assert.equal(outcome(() => new math.Range(10n ** 400n, 10)), 'Range { start: Infinity, end: 10, step: 1 }')
})

// Range end: bigints

test('new math.Range(1, 0n)', () => {
  assert.equal(outcome(() => new math.Range(1, 0n)), 'Range { start: 1, end: 0, step: 1 }')
})

test('new math.Range(1, 3n)', () => {
  assert.equal(outcome(() => new math.Range(1, 3n)), 'Range { start: 1, end: 3, step: 1 }')
})

test('new math.Range(1, -3n)', () => {
  assert.equal(outcome(() => new math.Range(1, -3n)), 'Range { start: 1, end: -3, step: 1 }')
})

test('new math.Range(1, 9007199254740993n)', () => {
  assert.equal(outcome(() => new math.Range(1, 9007199254740993n)), 'Range { start: 1, end: 9007199254740992, step: 1 }')
})

test('new math.Range(1, 10n ** 30n)', () => {
  assert.equal(outcome(() => new math.Range(1, 10n ** 30n)), 'Range { start: 1, end: 1e+30, step: 1 }')
})

test('new math.Range(1, 10n ** 400n)', () => {
  assert.equal(outcome(() => new math.Range(1, 10n ** 400n)), 'Range { start: 1, end: Infinity, step: 1 }')
})

// Range step: bigints

test('new math.Range(1, 10, 0n)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 0n)), 'throws Error: Step must not be zero')
})

test('new math.Range(1, 10, 3n)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 3n)), 'Range { start: 1, end: 10, step: 3 }')
})

test('new math.Range(1, 10, -3n)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, -3n)), 'Range { start: 1, end: 10, step: -3 }')
})

test('new math.Range(1, 10, 9007199254740993n)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 9007199254740993n)), 'Range { start: 1, end: 10, step: 9007199254740992 }')
})

test('new math.Range(1, 10, 10n ** 30n)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 10n ** 30n)), 'Range { start: 1, end: 10, step: 1e+30 }')
})

test('new math.Range(1, 10, 10n ** 400n)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, 10n ** 400n)), 'Range { start: 1, end: 10, step: Infinity }')
})

// Range start: BigNumbers

test('new math.Range(math.bignumber(3), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.bignumber(3), 10)), 'Range { start: 3, end: 10, step: 1 }')
})

test('new math.Range(math.bignumber(\'-2.5\'), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.bignumber('-2.5'), 10)), 'Range { start: -2.5, end: 10, step: 1 }')
})

test('new math.Range(math.bignumber(\'0.1234567890123456789012345\'), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.bignumber('0.1234567890123456789012345'), 10)), 'Range { start: 0.12345678901234568, end: 10, step: 1 }')
})

test('new math.Range(math.bignumber(\'1e-30\'), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.bignumber('1e-30'), 10)), 'Range { start: 1e-30, end: 10, step: 1 }')
})

test('new math.Range(math.bignumber(\'1e500\'), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.bignumber('1e500'), 10)), 'Range { start: Infinity, end: 10, step: 1 }')
})

test('new math.Range(math.bignumber(\'1e-500\'), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.bignumber('1e-500'), 10)), 'Range { start: 0, end: 10, step: 1 }')
})

test('new math.Range(math.bignumber(Infinity), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.bignumber(Infinity), 10)), 'Range { start: Infinity, end: 10, step: 1 }')
})

test('new math.Range(math.bignumber(NaN), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.bignumber(NaN), 10)), 'throws TypeError: Parameter start must be numeric, not "NaN"')
})

// Range end: BigNumbers

test('new math.Range(1, math.bignumber(3))', () => {
  assert.equal(outcome(() => new math.Range(1, math.bignumber(3))), 'Range { start: 1, end: 3, step: 1 }')
})

test('new math.Range(1, math.bignumber(\'-2.5\'))', () => {
  assert.equal(outcome(() => new math.Range(1, math.bignumber('-2.5'))), 'Range { start: 1, end: -2.5, step: 1 }')
})

test('new math.Range(1, math.bignumber(\'0.1234567890123456789012345\'))', () => {
  assert.equal(outcome(() => new math.Range(1, math.bignumber('0.1234567890123456789012345'))), 'Range { start: 1, end: 0.12345678901234568, step: 1 }')
})

test('new math.Range(1, math.bignumber(\'1e-30\'))', () => {
  assert.equal(outcome(() => new math.Range(1, math.bignumber('1e-30'))), 'Range { start: 1, end: 1e-30, step: 1 }')
})

test('new math.Range(1, math.bignumber(\'1e500\'))', () => {
  assert.equal(outcome(() => new math.Range(1, math.bignumber('1e500'))), 'Range { start: 1, end: Infinity, step: 1 }')
})

test('new math.Range(1, math.bignumber(\'1e-500\'))', () => {
  assert.equal(outcome(() => new math.Range(1, math.bignumber('1e-500'))), 'Range { start: 1, end: 0, step: 1 }')
})

test('new math.Range(1, math.bignumber(Infinity))', () => {
  assert.equal(outcome(() => new math.Range(1, math.bignumber(Infinity))), 'Range { start: 1, end: Infinity, step: 1 }')
})

test('new math.Range(1, math.bignumber(NaN))', () => {
  assert.equal(outcome(() => new math.Range(1, math.bignumber(NaN))), 'throws TypeError: Parameter end must be numeric, not "NaN"')
})

// Range step: BigNumbers

test('new math.Range(1, 10, math.bignumber(3))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.bignumber(3))), 'Range { start: 1, end: 10, step: 3 }')
})

test('new math.Range(1, 10, math.bignumber(\'-2.5\'))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.bignumber('-2.5'))), 'Range { start: 1, end: 10, step: -2.5 }')
})

test('new math.Range(1, 10, math.bignumber(\'0.1234567890123456789012345\'))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.bignumber('0.1234567890123456789012345'))), 'Range { start: 1, end: 10, step: 0.12345678901234568 }')
})

test('new math.Range(1, 10, math.bignumber(\'1e-30\'))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.bignumber('1e-30'))), 'Range { start: 1, end: 10, step: 1e-30 }')
})

test('new math.Range(1, 10, math.bignumber(\'1e500\'))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.bignumber('1e500'))), 'Range { start: 1, end: 10, step: Infinity }')
})

test('new math.Range(1, 10, math.bignumber(\'1e-500\'))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.bignumber('1e-500'))), 'throws Error: Step must not be zero')
})

test('new math.Range(1, 10, math.bignumber(Infinity))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.bignumber(Infinity))), 'Range { start: 1, end: 10, step: Infinity }')
})

test('new math.Range(1, 10, math.bignumber(NaN))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.bignumber(NaN))), 'throws TypeError: Parameter step must be numeric, not "NaN"')
})

// Range start: Fractions

test('new math.Range(math.fraction(3), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.fraction(3), 10)), 'Range { start: 3, end: 10, step: 1 }')
})

test('new math.Range(math.fraction(1, 3), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.fraction(1, 3), 10)), 'Range { start: 0.3333333333333333, end: 10, step: 1 }')
})

test('new math.Range(math.fraction(-5, 2), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.fraction(-5, 2), 10)), 'Range { start: -2.5, end: 10, step: 1 }')
})

test('new math.Range(math.fraction(0), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.fraction(0), 10)), 'Range { start: 0, end: 10, step: 1 }')
})

test('new math.Range(math.fraction(\'0.(3)\'), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.fraction('0.(3)'), 10)), 'Range { start: 0.3333333333333333, end: 10, step: 1 }')
})

// Range end: Fractions

test('new math.Range(1, math.fraction(3))', () => {
  assert.equal(outcome(() => new math.Range(1, math.fraction(3))), 'Range { start: 1, end: 3, step: 1 }')
})

test('new math.Range(1, math.fraction(1, 3))', () => {
  assert.equal(outcome(() => new math.Range(1, math.fraction(1, 3))), 'Range { start: 1, end: 0.3333333333333333, step: 1 }')
})

test('new math.Range(1, math.fraction(-5, 2))', () => {
  assert.equal(outcome(() => new math.Range(1, math.fraction(-5, 2))), 'Range { start: 1, end: -2.5, step: 1 }')
})

test('new math.Range(1, math.fraction(0))', () => {
  assert.equal(outcome(() => new math.Range(1, math.fraction(0))), 'Range { start: 1, end: 0, step: 1 }')
})

test('new math.Range(1, math.fraction(\'0.(3)\'))', () => {
  assert.equal(outcome(() => new math.Range(1, math.fraction('0.(3)'))), 'Range { start: 1, end: 0.3333333333333333, step: 1 }')
})

// Range step: Fractions

test('new math.Range(1, 10, math.fraction(3))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.fraction(3))), 'Range { start: 1, end: 10, step: 3 }')
})

test('new math.Range(1, 10, math.fraction(1, 3))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.fraction(1, 3))), 'Range { start: 1, end: 10, step: 0.3333333333333333 }')
})

test('new math.Range(1, 10, math.fraction(-5, 2))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.fraction(-5, 2))), 'Range { start: 1, end: 10, step: -2.5 }')
})

test('new math.Range(1, 10, math.fraction(0))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.fraction(0))), 'throws Error: Step must not be zero')
})

test('new math.Range(1, 10, math.fraction(\'0.(3)\'))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.fraction('0.(3)'))), 'Range { start: 1, end: 10, step: 0.3333333333333333 }')
})

// Range start: booleans

test('new math.Range(true, 10)', () => {
  assert.equal(outcome(() => new math.Range(true, 10)), 'throws TypeError: Parameter start must be numeric, not "true"')
})

test('new math.Range(false, 10)', () => {
  assert.equal(outcome(() => new math.Range(false, 10)), 'throws TypeError: Parameter start must be numeric, not "false"')
})

// Range end: booleans

test('new math.Range(1, true)', () => {
  assert.equal(outcome(() => new math.Range(1, true)), 'throws TypeError: Parameter end must be numeric, not "true"')
})

test('new math.Range(1, false)', () => {
  assert.equal(outcome(() => new math.Range(1, false)), 'throws TypeError: Parameter end must be numeric, not "false"')
})

// Range step: booleans

test('new math.Range(1, 10, true)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, true)), 'throws TypeError: Parameter step must be numeric, not "true"')
})

test('new math.Range(1, 10, false)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, false)), 'throws TypeError: Parameter step must be numeric, not "false"')
})

// Range start: arrays

test('new math.Range([], 10)', () => {
  assert.equal(outcome(() => new math.Range([], 10)), 'throws TypeError: Parameter start must be numeric, not ""')
})

test('new math.Range([3], 10)', () => {
  assert.equal(outcome(() => new math.Range([3], 10)), 'Range { start: 3, end: 10, step: 1 }')
})

test('new math.Range([3, 4], 10)', () => {
  assert.equal(outcome(() => new math.Range([3, 4], 10)), 'Range { start: 3, end: 10, step: 1 }')
})

test('new math.Range([\'5\'], 10)', () => {
  assert.equal(outcome(() => new math.Range(['5'], 10)), 'Range { start: 5, end: 10, step: 1 }')
})

test('new math.Range([[6]], 10)', () => {
  assert.equal(outcome(() => new math.Range([[6]], 10)), 'Range { start: 6, end: 10, step: 1 }')
})

test('new math.Range([null], 10)', () => {
  assert.equal(outcome(() => new math.Range([null], 10)), 'throws TypeError: Parameter start must be numeric, not ""')
})

test('new math.Range([true], 10)', () => {
  assert.equal(outcome(() => new math.Range([true], 10)), 'throws TypeError: Parameter start must be numeric, not "true"')
})

// Range end: arrays

test('new math.Range(1, [])', () => {
  assert.equal(outcome(() => new math.Range(1, [])), 'throws TypeError: Parameter end must be numeric, not ""')
})

test('new math.Range(1, [3])', () => {
  assert.equal(outcome(() => new math.Range(1, [3])), 'Range { start: 1, end: 3, step: 1 }')
})

test('new math.Range(1, [3, 4])', () => {
  assert.equal(outcome(() => new math.Range(1, [3, 4])), 'Range { start: 1, end: 3, step: 1 }')
})

test('new math.Range(1, [\'5\'])', () => {
  assert.equal(outcome(() => new math.Range(1, ['5'])), 'Range { start: 1, end: 5, step: 1 }')
})

test('new math.Range(1, [[6]])', () => {
  assert.equal(outcome(() => new math.Range(1, [[6]])), 'Range { start: 1, end: 6, step: 1 }')
})

test('new math.Range(1, [null])', () => {
  assert.equal(outcome(() => new math.Range(1, [null])), 'throws TypeError: Parameter end must be numeric, not ""')
})

test('new math.Range(1, [true])', () => {
  assert.equal(outcome(() => new math.Range(1, [true])), 'throws TypeError: Parameter end must be numeric, not "true"')
})

// Range step: arrays

test('new math.Range(1, 10, [])', () => {
  assert.equal(outcome(() => new math.Range(1, 10, [])), 'throws TypeError: Parameter step must be numeric, not ""')
})

test('new math.Range(1, 10, [3])', () => {
  assert.equal(outcome(() => new math.Range(1, 10, [3])), 'Range { start: 1, end: 10, step: 3 }')
})

test('new math.Range(1, 10, [3, 4])', () => {
  assert.equal(outcome(() => new math.Range(1, 10, [3, 4])), 'Range { start: 1, end: 10, step: 3 }')
})

test('new math.Range(1, 10, [\'5\'])', () => {
  assert.equal(outcome(() => new math.Range(1, 10, ['5'])), 'Range { start: 1, end: 10, step: 5 }')
})

test('new math.Range(1, 10, [[6]])', () => {
  assert.equal(outcome(() => new math.Range(1, 10, [[6]])), 'Range { start: 1, end: 10, step: 6 }')
})

test('new math.Range(1, 10, [null])', () => {
  assert.equal(outcome(() => new math.Range(1, 10, [null])), 'throws TypeError: Parameter step must be numeric, not ""')
})

test('new math.Range(1, 10, [true])', () => {
  assert.equal(outcome(() => new math.Range(1, 10, [true])), 'throws TypeError: Parameter step must be numeric, not "true"')
})

// Range start: objects and functions

test('new math.Range({}, 10)', () => {
  assert.equal(outcome(() => new math.Range({}, 10)), 'throws TypeError: Parameter start must be numeric, not "[object Object]"')
})

test('new math.Range({ valueOf: () => 7 }, 10)', () => {
  assert.equal(outcome(() => new math.Range({ valueOf: () => 7 }, 10)), 'throws TypeError: Parameter start must be numeric, not "[object Object]"')
})

test('new math.Range({ toString: () => \'8\' }, 10)', () => {
  assert.equal(outcome(() => new math.Range({ toString: () => '8' }, 10)), 'Range { start: 8, end: 10, step: 1 }')
})

test('new math.Range({ toString: () => \'8\', valueOf: () => 7 }, 10)', () => {
  assert.equal(outcome(() => new math.Range({ toString: () => '8', valueOf: () => 7 }, 10)), 'Range { start: 8, end: 10, step: 1 }')
})

test('new math.Range({ [Symbol.toPrimitive]: hint => hint === \'string\' ? \'9\' : 7 }, 10)', () => {
  assert.equal(outcome(() => new math.Range({ [Symbol.toPrimitive]: hint => hint === 'string' ? '9' : 7 }, 10)), 'Range { start: 9, end: 10, step: 1 }')
})

test('new math.Range(new Number(4), 10)', () => {
  assert.equal(outcome(() => new math.Range(new Number(4), 10)), 'Range { start: 4, end: 10, step: 1 }')
})

test('new math.Range(new String(\'4\'), 10)', () => {
  assert.equal(outcome(() => new math.Range(new String('4'), 10)), 'Range { start: 4, end: 10, step: 1 }')
})

test('new math.Range(new Date(NaN), 10)', () => {
  assert.equal(outcome(() => new math.Range(new Date(NaN), 10)), 'throws TypeError: Parameter start must be numeric, not "Invalid Date"')
})

test('new math.Range(/3/, 10)', () => {
  assert.equal(outcome(() => new math.Range(/3/, 10)), 'throws TypeError: Parameter start must be numeric, not "/3/"')
})

test('new math.Range(() => 3, 10)', () => {
  assert.equal(outcome(() => new math.Range(() => 3, 10)), 'throws TypeError: Parameter start must be numeric, not "() => 3"')
})

test('new math.Range(new Map([[1, 2]]), 10)', () => {
  assert.equal(outcome(() => new math.Range(new Map([[1, 2]]), 10)), 'throws TypeError: Parameter start must be numeric, not "[object Map]"')
})

// Range end: objects and functions

test('new math.Range(1, {})', () => {
  assert.equal(outcome(() => new math.Range(1, {})), 'throws TypeError: Parameter end must be numeric, not "[object Object]"')
})

test('new math.Range(1, { valueOf: () => 7 })', () => {
  assert.equal(outcome(() => new math.Range(1, { valueOf: () => 7 })), 'throws TypeError: Parameter end must be numeric, not "[object Object]"')
})

test('new math.Range(1, { toString: () => \'8\' })', () => {
  assert.equal(outcome(() => new math.Range(1, { toString: () => '8' })), 'Range { start: 1, end: 8, step: 1 }')
})

test('new math.Range(1, { toString: () => \'8\', valueOf: () => 7 })', () => {
  assert.equal(outcome(() => new math.Range(1, { toString: () => '8', valueOf: () => 7 })), 'Range { start: 1, end: 8, step: 1 }')
})

test('new math.Range(1, { [Symbol.toPrimitive]: hint => hint === \'string\' ? \'9\' : 7 })', () => {
  assert.equal(outcome(() => new math.Range(1, { [Symbol.toPrimitive]: hint => hint === 'string' ? '9' : 7 })), 'Range { start: 1, end: 9, step: 1 }')
})

test('new math.Range(1, new Number(4))', () => {
  assert.equal(outcome(() => new math.Range(1, new Number(4))), 'Range { start: 1, end: 4, step: 1 }')
})

test('new math.Range(1, new String(\'4\'))', () => {
  assert.equal(outcome(() => new math.Range(1, new String('4'))), 'Range { start: 1, end: 4, step: 1 }')
})

test('new math.Range(1, new Date(NaN))', () => {
  assert.equal(outcome(() => new math.Range(1, new Date(NaN))), 'throws TypeError: Parameter end must be numeric, not "Invalid Date"')
})

test('new math.Range(1, /3/)', () => {
  assert.equal(outcome(() => new math.Range(1, /3/)), 'throws TypeError: Parameter end must be numeric, not "/3/"')
})

test('new math.Range(1, () => 3)', () => {
  assert.equal(outcome(() => new math.Range(1, () => 3)), 'throws TypeError: Parameter end must be numeric, not "() => 3"')
})

test('new math.Range(1, new Map([[1, 2]]))', () => {
  assert.equal(outcome(() => new math.Range(1, new Map([[1, 2]]))), 'throws TypeError: Parameter end must be numeric, not "[object Map]"')
})

// Range step: objects and functions

test('new math.Range(1, 10, {})', () => {
  assert.equal(outcome(() => new math.Range(1, 10, {})), 'throws TypeError: Parameter step must be numeric, not "[object Object]"')
})

test('new math.Range(1, 10, { valueOf: () => 7 })', () => {
  assert.equal(outcome(() => new math.Range(1, 10, { valueOf: () => 7 })), 'throws TypeError: Parameter step must be numeric, not "[object Object]"')
})

test('new math.Range(1, 10, { toString: () => \'8\' })', () => {
  assert.equal(outcome(() => new math.Range(1, 10, { toString: () => '8' })), 'Range { start: 1, end: 10, step: 8 }')
})

test('new math.Range(1, 10, { toString: () => \'8\', valueOf: () => 7 })', () => {
  assert.equal(outcome(() => new math.Range(1, 10, { toString: () => '8', valueOf: () => 7 })), 'Range { start: 1, end: 10, step: 8 }')
})

test('new math.Range(1, 10, { [Symbol.toPrimitive]: hint => hint === \'string\' ? \'9\' : 7 })', () => {
  assert.equal(outcome(() => new math.Range(1, 10, { [Symbol.toPrimitive]: hint => hint === 'string' ? '9' : 7 })), 'Range { start: 1, end: 10, step: 9 }')
})

test('new math.Range(1, 10, new Number(4))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, new Number(4))), 'Range { start: 1, end: 10, step: 4 }')
})

test('new math.Range(1, 10, new String(\'4\'))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, new String('4'))), 'Range { start: 1, end: 10, step: 4 }')
})

test('new math.Range(1, 10, new Date(NaN))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, new Date(NaN))), 'throws TypeError: Parameter step must be numeric, not "Invalid Date"')
})

test('new math.Range(1, 10, /3/)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, /3/)), 'throws TypeError: Parameter step must be numeric, not "/3/"')
})

test('new math.Range(1, 10, () => 3)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, () => 3)), 'throws TypeError: Parameter step must be numeric, not "() => 3"')
})

test('new math.Range(1, 10, new Map([[1, 2]]))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, new Map([[1, 2]]))), 'throws TypeError: Parameter step must be numeric, not "[object Map]"')
})

// Range start: values that cannot be converted to a string

test('new math.Range(Symbol(\'3\'), 10)', () => {
  assert.equal(outcome(() => new math.Range(Symbol('3'), 10)), 'throws TypeError: Cannot convert a Symbol value to a string')
})

test('new math.Range(Object.create(null), 10)', () => {
  assert.equal(outcome(() => new math.Range(Object.create(null), 10)), 'throws TypeError: Cannot read properties of null (reading \'isFraction\')')
})

test('new math.Range({ toString () { throw new RangeError(\'no string\') } }, 10)', () => {
  assert.equal(outcome(() => new math.Range({ toString () { throw new RangeError('no string') } }, 10)), 'throws RangeError: no string')
})

test('new math.Range({ toString: () => ({}), valueOf: () => ({}) }, 10)', () => {
  assert.equal(outcome(() => new math.Range({ toString: () => ({}), valueOf: () => ({}) }, 10)), 'throws TypeError: Cannot convert object to primitive value')
})

// Range end: values that cannot be converted to a string

test('new math.Range(1, Symbol(\'3\'))', () => {
  assert.equal(outcome(() => new math.Range(1, Symbol('3'))), 'throws TypeError: Cannot convert a Symbol value to a string')
})

test('new math.Range(1, Object.create(null))', () => {
  assert.equal(outcome(() => new math.Range(1, Object.create(null))), 'throws TypeError: Cannot read properties of null (reading \'isFraction\')')
})

test('new math.Range(1, { toString () { throw new RangeError(\'no string\') } })', () => {
  assert.equal(outcome(() => new math.Range(1, { toString () { throw new RangeError('no string') } })), 'throws RangeError: no string')
})

test('new math.Range(1, { toString: () => ({}), valueOf: () => ({}) })', () => {
  assert.equal(outcome(() => new math.Range(1, { toString: () => ({}), valueOf: () => ({}) })), 'throws TypeError: Cannot convert object to primitive value')
})

// Range step: values that cannot be converted to a string

test('new math.Range(1, 10, Symbol(\'3\'))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, Symbol('3'))), 'throws TypeError: Cannot convert a Symbol value to a string')
})

test('new math.Range(1, 10, Object.create(null))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, Object.create(null))), 'throws TypeError: Cannot read properties of null (reading \'isFraction\')')
})

test('new math.Range(1, 10, { toString () { throw new RangeError(\'no string\') } })', () => {
  assert.equal(outcome(() => new math.Range(1, 10, { toString () { throw new RangeError('no string') } })), 'throws RangeError: no string')
})

test('new math.Range(1, 10, { toString: () => ({}), valueOf: () => ({}) })', () => {
  assert.equal(outcome(() => new math.Range(1, 10, { toString: () => ({}), valueOf: () => ({}) })), 'throws TypeError: Cannot convert object to primitive value')
})

// Range start: other math.js values

test('new math.Range(math.complex(2, 3), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.complex(2, 3), 10)), 'Range { start: 2, end: 10, step: 1 }')
})

test('new math.Range(math.complex(0, 1), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.complex(0, 1), 10)), 'throws TypeError: Parameter start must be numeric, not "i"')
})

test('new math.Range(math.unit(\'5 cm\'), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.unit('5 cm'), 10)), 'Range { start: 5, end: 10, step: 1 }')
})

test('new math.Range(math.unit(\'cm\'), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.unit('cm'), 10)), 'throws TypeError: Parameter start must be numeric, not "cm"')
})

test('new math.Range(math.matrix([3]), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.matrix([3]), 10)), 'throws TypeError: Parameter start must be numeric, not "[3]"')
})

test('new math.Range(math.matrix([[1, 2], [3, 4]]), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.matrix([[1, 2], [3, 4]]), 10)), 'throws TypeError: Parameter start must be numeric, not "[[1, 2], [3, 4]]"')
})

test('new math.Range(math.matrix([3], \'sparse\'), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.matrix([3], 'sparse'), 10)), 'throws TypeError: Parameter start must be numeric, not "[[3]]"')
})

test('new math.Range(new math.Range(4, 9), 10)', () => {
  assert.equal(outcome(() => new math.Range(new math.Range(4, 9), 10)), 'Range { start: 4, end: 10, step: 1 }')
})

test('new math.Range(math.index(3), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.index(3), 10)), 'throws TypeError: Parameter start must be numeric, not "[3]"')
})

test('new math.Range(math.evaluate(\'1:3\'), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.evaluate('1:3'), 10)), 'throws TypeError: Parameter start must be numeric, not "[1, 2, 3]"')
})

test('new math.Range(math.pi, 10)', () => {
  assert.equal(outcome(() => new math.Range(math.pi, 10)), 'Range { start: 3.141592653589793, end: 10, step: 1 }')
})

test('new math.Range(math.i, 10)', () => {
  assert.equal(outcome(() => new math.Range(math.i, 10)), 'throws TypeError: Parameter start must be numeric, not "i"')
})

test('new math.Range(math.bignumber(2).div(3), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.bignumber(2).div(3), 10)), 'Range { start: 0.6666666666666666, end: 10, step: 1 }')
})

test('new math.Range(math.bigint(7), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.bigint(7), 10)), 'Range { start: 7, end: 10, step: 1 }')
})

test('new math.Range(math.number(\'4.5\'), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.number('4.5'), 10)), 'Range { start: 4.5, end: 10, step: 1 }')
})

test('new math.Range(math.boolean(1), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.boolean(1), 10)), 'throws TypeError: Parameter start must be numeric, not "true"')
})

test('new math.Range(math.parse(\'3\'), 10)', () => {
  assert.equal(outcome(() => new math.Range(math.parse('3'), 10)), 'Range { start: 3, end: 10, step: 1 }')
})

// Range end: other math.js values

test('new math.Range(1, math.complex(2, 3))', () => {
  assert.equal(outcome(() => new math.Range(1, math.complex(2, 3))), 'Range { start: 1, end: 2, step: 1 }')
})

test('new math.Range(1, math.complex(0, 1))', () => {
  assert.equal(outcome(() => new math.Range(1, math.complex(0, 1))), 'throws TypeError: Parameter end must be numeric, not "i"')
})

test('new math.Range(1, math.unit(\'5 cm\'))', () => {
  assert.equal(outcome(() => new math.Range(1, math.unit('5 cm'))), 'Range { start: 1, end: 5, step: 1 }')
})

test('new math.Range(1, math.unit(\'cm\'))', () => {
  assert.equal(outcome(() => new math.Range(1, math.unit('cm'))), 'throws TypeError: Parameter end must be numeric, not "cm"')
})

test('new math.Range(1, math.matrix([3]))', () => {
  assert.equal(outcome(() => new math.Range(1, math.matrix([3]))), 'throws TypeError: Parameter end must be numeric, not "[3]"')
})

test('new math.Range(1, math.matrix([[1, 2], [3, 4]]))', () => {
  assert.equal(outcome(() => new math.Range(1, math.matrix([[1, 2], [3, 4]]))), 'throws TypeError: Parameter end must be numeric, not "[[1, 2], [3, 4]]"')
})

test('new math.Range(1, math.matrix([3], \'sparse\'))', () => {
  assert.equal(outcome(() => new math.Range(1, math.matrix([3], 'sparse'))), 'throws TypeError: Parameter end must be numeric, not "[[3]]"')
})

test('new math.Range(1, new math.Range(4, 9))', () => {
  assert.equal(outcome(() => new math.Range(1, new math.Range(4, 9))), 'Range { start: 1, end: 4, step: 1 }')
})

test('new math.Range(1, math.index(3))', () => {
  assert.equal(outcome(() => new math.Range(1, math.index(3))), 'throws TypeError: Parameter end must be numeric, not "[3]"')
})

test('new math.Range(1, math.evaluate(\'1:3\'))', () => {
  assert.equal(outcome(() => new math.Range(1, math.evaluate('1:3'))), 'throws TypeError: Parameter end must be numeric, not "[1, 2, 3]"')
})

test('new math.Range(1, math.pi)', () => {
  assert.equal(outcome(() => new math.Range(1, math.pi)), 'Range { start: 1, end: 3.141592653589793, step: 1 }')
})

test('new math.Range(1, math.i)', () => {
  assert.equal(outcome(() => new math.Range(1, math.i)), 'throws TypeError: Parameter end must be numeric, not "i"')
})

test('new math.Range(1, math.bignumber(2).div(3))', () => {
  assert.equal(outcome(() => new math.Range(1, math.bignumber(2).div(3))), 'Range { start: 1, end: 0.6666666666666666, step: 1 }')
})

test('new math.Range(1, math.bigint(7))', () => {
  assert.equal(outcome(() => new math.Range(1, math.bigint(7))), 'Range { start: 1, end: 7, step: 1 }')
})

test('new math.Range(1, math.number(\'4.5\'))', () => {
  assert.equal(outcome(() => new math.Range(1, math.number('4.5'))), 'Range { start: 1, end: 4.5, step: 1 }')
})

test('new math.Range(1, math.boolean(1))', () => {
  assert.equal(outcome(() => new math.Range(1, math.boolean(1))), 'throws TypeError: Parameter end must be numeric, not "true"')
})

test('new math.Range(1, math.parse(\'3\'))', () => {
  assert.equal(outcome(() => new math.Range(1, math.parse('3'))), 'Range { start: 1, end: 3, step: 1 }')
})

// Range step: other math.js values

test('new math.Range(1, 10, math.complex(2, 3))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.complex(2, 3))), 'Range { start: 1, end: 10, step: 2 }')
})

test('new math.Range(1, 10, math.complex(0, 1))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.complex(0, 1))), 'throws TypeError: Parameter step must be numeric, not "i"')
})

test('new math.Range(1, 10, math.unit(\'5 cm\'))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.unit('5 cm'))), 'Range { start: 1, end: 10, step: 5 }')
})

test('new math.Range(1, 10, math.unit(\'cm\'))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.unit('cm'))), 'throws TypeError: Parameter step must be numeric, not "cm"')
})

test('new math.Range(1, 10, math.matrix([3]))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.matrix([3]))), 'throws TypeError: Parameter step must be numeric, not "[3]"')
})

test('new math.Range(1, 10, math.matrix([[1, 2], [3, 4]]))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.matrix([[1, 2], [3, 4]]))), 'throws TypeError: Parameter step must be numeric, not "[[1, 2], [3, 4]]"')
})

test('new math.Range(1, 10, math.matrix([3], \'sparse\'))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.matrix([3], 'sparse'))), 'throws TypeError: Parameter step must be numeric, not "[[3]]"')
})

test('new math.Range(1, 10, new math.Range(4, 9))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, new math.Range(4, 9))), 'Range { start: 1, end: 10, step: 4 }')
})

test('new math.Range(1, 10, math.index(3))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.index(3))), 'throws TypeError: Parameter step must be numeric, not "[3]"')
})

test('new math.Range(1, 10, math.evaluate(\'1:3\'))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.evaluate('1:3'))), 'throws TypeError: Parameter step must be numeric, not "[1, 2, 3]"')
})

test('new math.Range(1, 10, math.pi)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.pi)), 'Range { start: 1, end: 10, step: 3.141592653589793 }')
})

test('new math.Range(1, 10, math.i)', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.i)), 'throws TypeError: Parameter step must be numeric, not "i"')
})

test('new math.Range(1, 10, math.bignumber(2).div(3))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.bignumber(2).div(3))), 'Range { start: 1, end: 10, step: 0.6666666666666666 }')
})

test('new math.Range(1, 10, math.bigint(7))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.bigint(7))), 'Range { start: 1, end: 10, step: 7 }')
})

test('new math.Range(1, 10, math.number(\'4.5\'))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.number('4.5'))), 'Range { start: 1, end: 10, step: 4.5 }')
})

test('new math.Range(1, 10, math.boolean(1))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.boolean(1))), 'throws TypeError: Parameter step must be numeric, not "true"')
})

test('new math.Range(1, 10, math.parse(\'3\'))', () => {
  assert.equal(outcome(() => new math.Range(1, 10, math.parse('3'))), 'Range { start: 1, end: 10, step: 3 }')
})

// Range: argument combinations and which error comes first

test('new math.Range()', () => {
  assert.equal(outcome(() => new math.Range()), 'Range { start: 0, end: 0, step: 1 }')
})

test('new math.Range(5)', () => {
  assert.equal(outcome(() => new math.Range(5)), 'Range { start: 5, end: 0, step: 1 }')
})

test('new math.Range(null, null, null)', () => {
  assert.equal(outcome(() => new math.Range(null, null, null)), 'Range { start: 0, end: 0, step: 1 }')
})

test('new math.Range(undefined, 5, undefined)', () => {
  assert.equal(outcome(() => new math.Range(undefined, 5, undefined)), 'Range { start: 0, end: 5, step: 1 }')
})

test('new math.Range(\'a\', \'b\', \'c\')', () => {
  assert.equal(outcome(() => new math.Range('a', 'b', 'c')), 'throws TypeError: Parameter start must be numeric, not "a"')
})

test('new math.Range(\'a\', \'b\', 0)', () => {
  assert.equal(outcome(() => new math.Range('a', 'b', 0)), 'throws Error: Step must not be zero')
})

test('new math.Range(1, \'b\', \'c\')', () => {
  assert.equal(outcome(() => new math.Range(1, 'b', 'c')), 'throws TypeError: Parameter end must be numeric, not "b"')
})

test('new math.Range(\'a\', \'b\')', () => {
  assert.equal(outcome(() => new math.Range('a', 'b')), 'throws TypeError: Parameter start must be numeric, not "a"')
})

test('new math.Range(1n, math.bignumber(5), math.fraction(1, 2))', () => {
  assert.equal(outcome(() => new math.Range(1n, math.bignumber(5), math.fraction(1, 2))), 'Range { start: 1, end: 5, step: 0.5 }')
})

test('new math.Range(\'1\', \'5\', \'2\')', () => {
  assert.equal(outcome(() => new math.Range('1', '5', '2')), 'Range { start: 1, end: 5, step: 2 }')
})

test('new math.Range(1n, 5n, 2n)', () => {
  assert.equal(outcome(() => new math.Range(1n, 5n, 2n)), 'Range { start: 1, end: 5, step: 2 }')
})

test('new math.Range(math.fraction(1, 3), math.fraction(4, 3), math.fraction(1, 3))', () => {
  assert.equal(outcome(() => new math.Range(math.fraction(1, 3), math.fraction(4, 3), math.fraction(1, 3))), 'Range {\n  start: 0.3333333333333333,\n  end: 1.3333333333333333,\n  step: 0.3333333333333333\n}')
})

test('new math.Range(NaN, NaN, NaN)', () => {
  assert.equal(outcome(() => new math.Range(NaN, NaN, NaN)), 'throws TypeError: Parameter start must be numeric, not "NaN"')
})

test('new math.Range(Symbol(\'a\'), Symbol(\'b\'), 0)', () => {
  assert.equal(outcome(() => new math.Range(Symbol('a'), Symbol('b'), 0)), 'throws TypeError: Cannot convert a Symbol value to a string')
})

test('new math.Range(1, 5, 2, 9)', () => {
  assert.equal(outcome(() => new math.Range(1, 5, 2, 9)), 'Range { start: 1, end: 5, step: 2 }')
})

test('math.Range(0, 10)', () => {
  assert.equal(outcome(() => math.Range(0, 10)), 'throws SyntaxError: Constructor must be called with the new operator')
})

// Range contents after conversion

test('new math.Range(\'1\', \'4\').toArray()', () => {
  assert.equal(outcome(() => new math.Range('1', '4').toArray()), '[ 1, 2, 3 ]')
})

test('new math.Range(1n, 4n).toArray()', () => {
  assert.equal(outcome(() => new math.Range(1n, 4n).toArray()), '[ 1, 2, 3 ]')
})

test('new math.Range(math.bignumber(1), math.bignumber(2), math.bignumber(0.5)).toArray()', () => {
  assert.equal(outcome(() => new math.Range(math.bignumber(1), math.bignumber(2), math.bignumber(0.5)).toArray()), '[ 1, 1.5 ]')
})

test('new math.Range(math.fraction(0), math.fraction(1), math.fraction(1, 4)).toArray()', () => {
  assert.equal(outcome(() => new math.Range(math.fraction(0), math.fraction(1), math.fraction(1, 4)).toArray()), '[ 0, 0.25, 0.5, 0.75 ]')
})

test('new math.Range(\'4px\', \'1px\', \'-1px\').toArray()', () => {
  assert.equal(outcome(() => new math.Range('4px', '1px', '-1px').toArray()), '[ 4, 3, 2 ]')
})

test('new math.Range(\'0.5\', \'3\').map(x => x * 2)', () => {
  assert.equal(outcome(() => new math.Range('0.5', '3').map(x => x * 2)), '[ 1, 3, 5 ]')
})

test('new math.Range(\'1\', \'7\', \'2\').toString()', () => {
  assert.equal(outcome(() => new math.Range('1', '7', '2').toString()), '\'1:2:7\'')
})

test('new math.Range(\'1\', \'7\', \'2\').toJSON()', () => {
  assert.equal(outcome(() => new math.Range('1', '7', '2').toJSON()), '{ mathjs: \'Range\', start: 1, end: 7, step: 2 }')
})

test('new math.Range(\'1\', \'7\', \'2\').min()', () => {
  assert.equal(outcome(() => new math.Range('1', '7', '2').min()), '1')
})

test('new math.Range(\'1\', \'7\', \'2\').max()', () => {
  assert.equal(outcome(() => new math.Range('1', '7', '2').max()), '5')
})

test('new math.Range(\'7\', \'1\', \'-2\').min()', () => {
  assert.equal(outcome(() => new math.Range('7', '1', '-2').min()), '3')
})

test('new math.Range(\'7\', \'1\', \'-2\').max()', () => {
  assert.equal(outcome(() => new math.Range('7', '1', '-2').max()), '7')
})

// Range.parse: strings

test('math.Range.parse(\'2:6\')', () => {
  assert.equal(outcome(() => math.Range.parse('2:6')), 'Range { start: 2, end: 6, step: 1 }')
})

test('math.Range.parse(\'10:-1:4\')', () => {
  assert.equal(outcome(() => math.Range.parse('10:-1:4')), 'Range { start: 10, end: 4, step: -1 }')
})

test('math.Range.parse(\'0:2:11\')', () => {
  assert.equal(outcome(() => math.Range.parse('0:2:11')), 'Range { start: 0, end: 11, step: 2 }')
})

test('math.Range.parse(\' 2 : 6 \')', () => {
  assert.equal(outcome(() => math.Range.parse(' 2 : 6 ')), 'Range { start: 2, end: 6, step: 1 }')
})

test('math.Range.parse(\'\\t1:\\n5\')', () => {
  assert.equal(outcome(() => math.Range.parse('\t1:\n5')), 'Range { start: 1, end: 5, step: 1 }')
})

test('math.Range.parse(\'0.5:0.25:2\')', () => {
  assert.equal(outcome(() => math.Range.parse('0.5:0.25:2')), 'Range { start: 0.5, end: 2, step: 0.25 }')
})

test('math.Range.parse(\'.5:5.\')', () => {
  assert.equal(outcome(() => math.Range.parse('.5:5.')), 'Range { start: 0.5, end: 5, step: 1 }')
})

test('math.Range.parse(\'+1:+3\')', () => {
  assert.equal(outcome(() => math.Range.parse('+1:+3')), 'Range { start: 1, end: 3, step: 1 }')
})

test('math.Range.parse(\'-3:-1\')', () => {
  assert.equal(outcome(() => math.Range.parse('-3:-1')), 'Range { start: -3, end: -1, step: 1 }')
})

test('math.Range.parse(\'1e2:1e3\')', () => {
  assert.equal(outcome(() => math.Range.parse('1e2:1e3')), 'Range { start: 100, end: 1000, step: 1 }')
})

test('math.Range.parse(\'-0:0\')', () => {
  assert.equal(outcome(() => math.Range.parse('-0:0')), 'Range { start: 0, end: 0, step: 1 }')
})

test('math.Range.parse(\'1px:5px\')', () => {
  assert.equal(outcome(() => math.Range.parse('1px:5px')), 'Range { start: 1, end: 5, step: 1 }')
})

test('math.Range.parse(\'1:2x:5\')', () => {
  assert.equal(outcome(() => math.Range.parse('1:2x:5')), 'Range { start: 1, end: 5, step: 2 }')
})

test('math.Range.parse(\'0x10:5\')', () => {
  assert.equal(outcome(() => math.Range.parse('0x10:5')), 'Range { start: 0, end: 5, step: 1 }')
})

test('math.Range.parse(\'1,5:3\')', () => {
  assert.equal(outcome(() => math.Range.parse('1,5:3')), 'Range { start: 1, end: 3, step: 1 }')
})

test('math.Range.parse(\'1 2:3 4\')', () => {
  assert.equal(outcome(() => math.Range.parse('1 2:3 4')), 'Range { start: 1, end: 3, step: 1 }')
})

test('math.Range.parse(\'0:Infinity\')', () => {
  assert.equal(outcome(() => math.Range.parse('0:Infinity')), 'Range { start: 0, end: Infinity, step: 1 }')
})

test('math.Range.parse(\'-Infinity:0\')', () => {
  assert.equal(outcome(() => math.Range.parse('-Infinity:0')), 'Range { start: -Infinity, end: 0, step: 1 }')
})

test('math.Range.parse(\'0:Infinity:Infinity\')', () => {
  assert.equal(outcome(() => math.Range.parse('0:Infinity:Infinity')), 'Range { start: 0, end: Infinity, step: Infinity }')
})

test('math.Range.parse(\'0:0:5\')', () => {
  assert.equal(outcome(() => math.Range.parse('0:0:5')), 'throws Error: Step must not be zero')
})

test('math.Range.parse(\'0:-0:5\')', () => {
  assert.equal(outcome(() => math.Range.parse('0:-0:5')), 'throws Error: Step must not be zero')
})

test('math.Range.parse(\'5:5\')', () => {
  assert.equal(outcome(() => math.Range.parse('5:5')), 'Range { start: 5, end: 5, step: 1 }')
})

test('math.Range.parse(\'5:1\')', () => {
  assert.equal(outcome(() => math.Range.parse('5:1')), 'Range { start: 5, end: 1, step: 1 }')
})

test('math.Range.parse(\'1:1e-400:2\')', () => {
  assert.equal(outcome(() => math.Range.parse('1:1e-400:2')), 'throws Error: Step must not be zero')
})

test('math.Range.parse(\'9007199254740993:1e400\')', () => {
  assert.equal(outcome(() => math.Range.parse('9007199254740993:1e400')), 'Range { start: 9007199254740992, end: Infinity, step: 1 }')
})

test('math.Range.parse(\'a:4\')', () => {
  assert.equal(outcome(() => math.Range.parse('a:4')), 'null')
})

test('math.Range.parse(\'4:a\')', () => {
  assert.equal(outcome(() => math.Range.parse('4:a')), 'null')
})

test('math.Range.parse(\'1:a:4\')', () => {
  assert.equal(outcome(() => math.Range.parse('1:a:4')), 'null')
})

test('math.Range.parse(\'NaN:4\')', () => {
  assert.equal(outcome(() => math.Range.parse('NaN:4')), 'null')
})

test('math.Range.parse(\'1:NaN:4\')', () => {
  assert.equal(outcome(() => math.Range.parse('1:NaN:4')), 'null')
})

test('math.Range.parse(\'infinity:4\')', () => {
  assert.equal(outcome(() => math.Range.parse('infinity:4')), 'null')
})

test('math.Range.parse(\':\')', () => {
  assert.equal(outcome(() => math.Range.parse(':')), 'null')
})

test('math.Range.parse(\':4\')', () => {
  assert.equal(outcome(() => math.Range.parse(':4')), 'null')
})

test('math.Range.parse(\'4:\')', () => {
  assert.equal(outcome(() => math.Range.parse('4:')), 'null')
})

test('math.Range.parse(\'::\')', () => {
  assert.equal(outcome(() => math.Range.parse('::')), 'null')
})

test('math.Range.parse(\'1::4\')', () => {
  assert.equal(outcome(() => math.Range.parse('1::4')), 'null')
})

test('math.Range.parse(\' : \')', () => {
  assert.equal(outcome(() => math.Range.parse(' : ')), 'null')
})

test('math.Range.parse(\'3\')', () => {
  assert.equal(outcome(() => math.Range.parse('3')), 'null')
})

test('math.Range.parse(\'\')', () => {
  assert.equal(outcome(() => math.Range.parse('')), 'null')
})

test('math.Range.parse(\'abc\')', () => {
  assert.equal(outcome(() => math.Range.parse('abc')), 'null')
})

test('math.Range.parse(\'1:2:3:4\')', () => {
  assert.equal(outcome(() => math.Range.parse('1:2:3:4')), 'null')
})

test('math.Range.parse(\'1:2:3:\')', () => {
  assert.equal(outcome(() => math.Range.parse('1:2:3:')), 'null')
})

test('math.Range.parse(\'1:2:a:4\')', () => {
  assert.equal(outcome(() => math.Range.parse('1:2:a:4')), 'null')
})

test('math.Range.parse(\'-:4\')', () => {
  assert.equal(outcome(() => math.Range.parse('-:4')), 'null')
})

test('math.Range.parse(\'true:4\')', () => {
  assert.equal(outcome(() => math.Range.parse('true:4')), 'null')
})

test('math.Range.parse(\'null:4\')', () => {
  assert.equal(outcome(() => math.Range.parse('null:4')), 'null')
})

test('math.Range.parse(\'1;4\')', () => {
  assert.equal(outcome(() => math.Range.parse('1;4')), 'null')
})

test('math.Range.parse(\'\\u0661:4\')', () => {
  assert.equal(outcome(() => math.Range.parse('\u0661:4')), 'null')
})

// Range.parse: anything else

test('math.Range.parse()', () => {
  assert.equal(outcome(() => math.Range.parse()), 'null')
})

test('math.Range.parse(2)', () => {
  assert.equal(outcome(() => math.Range.parse(2)), 'null')
})

test('math.Range.parse(NaN)', () => {
  assert.equal(outcome(() => math.Range.parse(NaN)), 'null')
})

test('math.Range.parse(null)', () => {
  assert.equal(outcome(() => math.Range.parse(null)), 'null')
})

test('math.Range.parse(undefined)', () => {
  assert.equal(outcome(() => math.Range.parse(undefined)), 'null')
})

test('math.Range.parse(3n)', () => {
  assert.equal(outcome(() => math.Range.parse(3n)), 'null')
})

test('math.Range.parse(true)', () => {
  assert.equal(outcome(() => math.Range.parse(true)), 'null')
})

test('math.Range.parse([\'2:6\'])', () => {
  assert.equal(outcome(() => math.Range.parse(['2:6'])), 'null')
})

test('math.Range.parse(new String(\'2:6\'))', () => {
  assert.equal(outcome(() => math.Range.parse(new String('2:6'))), 'null')
})

test('math.Range.parse({ toString: () => \'2:6\' })', () => {
  assert.equal(outcome(() => math.Range.parse({ toString: () => '2:6' })), 'null')
})

test('math.Range.parse(Symbol(\'2:6\'))', () => {
  assert.equal(outcome(() => math.Range.parse(Symbol('2:6'))), 'null')
})

test('math.Range.parse(new math.Range(2, 6))', () => {
  assert.equal(outcome(() => math.Range.parse(new math.Range(2, 6))), 'null')
})

// Range.fromJSON

test('math.Range.fromJSON({ start: 2, end: 6, step: 2 })', () => {
  assert.equal(outcome(() => math.Range.fromJSON({ start: 2, end: 6, step: 2 })), 'Range { start: 2, end: 6, step: 2 }')
})

test('math.Range.fromJSON({ start: 2, end: 6 })', () => {
  assert.equal(outcome(() => math.Range.fromJSON({ start: 2, end: 6 })), 'Range { start: 2, end: 6, step: 1 }')
})

test('math.Range.fromJSON({})', () => {
  assert.equal(outcome(() => math.Range.fromJSON({})), 'Range { start: 0, end: 0, step: 1 }')
})

test('math.Range.fromJSON({ start: \'2\', end: \'6\', step: \'2\' })', () => {
  assert.equal(outcome(() => math.Range.fromJSON({ start: '2', end: '6', step: '2' })), 'Range { start: 2, end: 6, step: 2 }')
})

test('math.Range.fromJSON({ start: null, end: 6, step: null })', () => {
  assert.equal(outcome(() => math.Range.fromJSON({ start: null, end: 6, step: null })), 'Range { start: 0, end: 6, step: 1 }')
})

test('math.Range.fromJSON({ start: \'a\', end: 6 })', () => {
  assert.equal(outcome(() => math.Range.fromJSON({ start: 'a', end: 6 })), 'throws TypeError: Parameter start must be numeric, not "a"')
})

test('math.Range.fromJSON({ start: 2, end: \'a\' })', () => {
  assert.equal(outcome(() => math.Range.fromJSON({ start: 2, end: 'a' })), 'throws TypeError: Parameter end must be numeric, not "a"')
})

test('math.Range.fromJSON({ start: 2, end: 6, step: \'a\' })', () => {
  assert.equal(outcome(() => math.Range.fromJSON({ start: 2, end: 6, step: 'a' })), 'throws TypeError: Parameter step must be numeric, not "a"')
})

test('math.Range.fromJSON({ start: 2, end: 6, step: 0 })', () => {
  assert.equal(outcome(() => math.Range.fromJSON({ start: 2, end: 6, step: 0 })), 'throws Error: Step must not be zero')
})

test('math.Range.fromJSON({ start: true, end: 6 })', () => {
  assert.equal(outcome(() => math.Range.fromJSON({ start: true, end: 6 })), 'throws TypeError: Parameter start must be numeric, not "true"')
})

test('math.Range.fromJSON({ start: [2], end: [6] })', () => {
  assert.equal(outcome(() => math.Range.fromJSON({ start: [2], end: [6] })), 'Range { start: 2, end: 6, step: 1 }')
})

test('math.Range.fromJSON({ start: {}, end: 6 })', () => {
  assert.equal(outcome(() => math.Range.fromJSON({ start: {}, end: 6 })), 'throws TypeError: Parameter start must be numeric, not "[object Object]"')
})

test('math.Range.fromJSON({ start: 2n, end: math.bignumber(6), step: math.fraction(1, 2) })', () => {
  assert.equal(outcome(() => math.Range.fromJSON({ start: 2n, end: math.bignumber(6), step: math.fraction(1, 2) })), 'Range { start: 2, end: 6, step: 0.5 }')
})

test('math.Range.fromJSON(null)', () => {
  assert.equal(outcome(() => math.Range.fromJSON(null)), 'throws TypeError: Cannot read properties of null (reading \'start\')')
})

test('math.Range.fromJSON(undefined)', () => {
  assert.equal(outcome(() => math.Range.fromJSON(undefined)), 'throws TypeError: Cannot read properties of undefined (reading \'start\')')
})

// size

test('new math.Range().size()', () => {
  assert.equal(outcome(() => new math.Range().size()), '[ 0 ]')
})

test('new math.Range(0, 0).size()', () => {
  assert.equal(outcome(() => new math.Range(0, 0).size()), '[ 0 ]')
})

test('new math.Range(0, 0, -1).size()', () => {
  assert.equal(outcome(() => new math.Range(0, 0, -1).size()), '[ 0 ]')
})

test('new math.Range(2, 6).size()', () => {
  assert.equal(outcome(() => new math.Range(2, 6).size()), '[ 4 ]')
})

test('new math.Range(0, 8.1, 2).size()', () => {
  assert.equal(outcome(() => new math.Range(0, 8.1, 2).size()), '[ 5 ]')
})

test('new math.Range(0, 7, 2).size()', () => {
  assert.equal(outcome(() => new math.Range(0, 7, 2).size()), '[ 4 ]')
})

test('new math.Range(3, -1, -1).size()', () => {
  assert.equal(outcome(() => new math.Range(3, -1, -1).size()), '[ 4 ]')
})

test('new math.Range(3, -1.1, -2).size()', () => {
  assert.equal(outcome(() => new math.Range(3, -1.1, -2).size()), '[ 3 ]')
})

test('new math.Range(0, 10, -1).size()', () => {
  assert.equal(outcome(() => new math.Range(0, 10, -1).size()), '[ 0 ]')
})

test('new math.Range(10, 0).size()', () => {
  assert.equal(outcome(() => new math.Range(10, 0).size()), '[ 0 ]')
})

test('new math.Range(0, 1, 0.1).size()', () => {
  assert.equal(outcome(() => new math.Range(0, 1, 0.1).size()), '[ 10 ]')
})

test('new math.Range(0, 0.3, 0.1).size()', () => {
  assert.equal(outcome(() => new math.Range(0, 0.3, 0.1).size()), '[ 3 ]')
})

test('new math.Range(0, 1, 5e-324).size()', () => {
  assert.equal(outcome(() => new math.Range(0, 1, 5e-324).size()), '[ Infinity ]')
})

test('new math.Range(0, 1, 1e-300).size()', () => {
  assert.equal(outcome(() => new math.Range(0, 1, 1e-300).size()), '[ 9.999999999999999e+299 ]')
})

test('new math.Range(0, Number.MAX_VALUE).size()', () => {
  assert.equal(outcome(() => new math.Range(0, Number.MAX_VALUE).size()), '[ 1.7976931348623157e+308 ]')
})

test('new math.Range(-Number.MAX_VALUE, Number.MAX_VALUE).size()', () => {
  assert.equal(outcome(() => new math.Range(-Number.MAX_VALUE, Number.MAX_VALUE).size()), '[ Infinity ]')
})

test('new math.Range(0, Infinity).size()', () => {
  assert.equal(outcome(() => new math.Range(0, Infinity).size()), '[ Infinity ]')
})

test('new math.Range(0, -Infinity).size()', () => {
  assert.equal(outcome(() => new math.Range(0, -Infinity).size()), '[ 0 ]')
})

test('new math.Range(0, -Infinity, -1).size()', () => {
  assert.equal(outcome(() => new math.Range(0, -Infinity, -1).size()), '[ Infinity ]')
})

test('new math.Range(-Infinity, 0).size()', () => {
  assert.equal(outcome(() => new math.Range(-Infinity, 0).size()), '[ Infinity ]')
})

test('new math.Range(Infinity, 0, -1).size()', () => {
  assert.equal(outcome(() => new math.Range(Infinity, 0, -1).size()), '[ Infinity ]')
})

test('new math.Range(Infinity, Infinity).size()', () => {
  assert.equal(outcome(() => new math.Range(Infinity, Infinity).size()), '[ 0 ]')
})

test('new math.Range(-Infinity, -Infinity).size()', () => {
  assert.equal(outcome(() => new math.Range(-Infinity, -Infinity).size()), '[ 0 ]')
})

test('new math.Range(-Infinity, Infinity).size()', () => {
  assert.equal(outcome(() => new math.Range(-Infinity, Infinity).size()), '[ Infinity ]')
})

test('new math.Range(0, Infinity, Infinity).size()', () => {
  assert.equal(outcome(() => new math.Range(0, Infinity, Infinity).size()), '[ 0 ]')
})

test('new math.Range(0, -Infinity, -Infinity).size()', () => {
  assert.equal(outcome(() => new math.Range(0, -Infinity, -Infinity).size()), '[ 0 ]')
})

test('new math.Range(-Infinity, Infinity, Infinity).size()', () => {
  assert.equal(outcome(() => new math.Range(-Infinity, Infinity, Infinity).size()), '[ 0 ]')
})

test('new math.Range(-Infinity, 5, Infinity).size()', () => {
  assert.equal(outcome(() => new math.Range(-Infinity, 5, Infinity).size()), '[ 0 ]')
})

test('new math.Range(0, 10, Infinity).size()', () => {
  assert.equal(outcome(() => new math.Range(0, 10, Infinity).size()), '[ 0 ]')
})

test('new math.Range(0, -10, -Infinity).size()', () => {
  assert.equal(outcome(() => new math.Range(0, -10, -Infinity).size()), '[ 0 ]')
})

test('new math.Range(0, Infinity, -Infinity).size()', () => {
  assert.equal(outcome(() => new math.Range(0, Infinity, -Infinity).size()), '[ 0 ]')
})

test('new math.Range(\'0\', \'4\').size()', () => {
  assert.equal(outcome(() => new math.Range('0', '4').size()), '[ 4 ]')
})

test('new math.Range(0n, 4n).size()', () => {
  assert.equal(outcome(() => new math.Range(0n, 4n).size()), '[ 4 ]')
})

test('new math.Range(math.bignumber(0), math.bignumber(4)).size()', () => {
  assert.equal(outcome(() => new math.Range(math.bignumber(0), math.bignumber(4)).size()), '[ 4 ]')
})

test('new math.Range(math.fraction(0), math.fraction(1), math.fraction(1, 3)).size()', () => {
  assert.equal(outcome(() => new math.Range(math.fraction(0), math.fraction(1), math.fraction(1, 3)).size()), '[ 3 ]')
})

// min and max where the size is NaN or infinite

test('new math.Range(0, Infinity, Infinity).min()', () => {
  assert.equal(outcome(() => new math.Range(0, Infinity, Infinity).min()), 'undefined')
})

test('new math.Range(0, Infinity, Infinity).max()', () => {
  assert.equal(outcome(() => new math.Range(0, Infinity, Infinity).max()), 'undefined')
})

test('new math.Range(0, -Infinity, -Infinity).min()', () => {
  assert.equal(outcome(() => new math.Range(0, -Infinity, -Infinity).min()), 'undefined')
})

test('new math.Range(0, -Infinity, -Infinity).max()', () => {
  assert.equal(outcome(() => new math.Range(0, -Infinity, -Infinity).max()), 'undefined')
})

test('new math.Range(0, Infinity).min()', () => {
  assert.equal(outcome(() => new math.Range(0, Infinity).min()), '0')
})

test('new math.Range(0, Infinity).max()', () => {
  assert.equal(outcome(() => new math.Range(0, Infinity).max()), 'Infinity')
})

test('new math.Range(0, -Infinity, -1).min()', () => {
  assert.equal(outcome(() => new math.Range(0, -Infinity, -1).min()), '-Infinity')
})

test('new math.Range(0, -Infinity, -1).max()', () => {
  assert.equal(outcome(() => new math.Range(0, -Infinity, -1).max()), '0')
})

test('new math.Range(-Infinity, 0).min()', () => {
  assert.equal(outcome(() => new math.Range(-Infinity, 0).min()), '-Infinity')
})

test('new math.Range(-Infinity, 0).max()', () => {
  assert.equal(outcome(() => new math.Range(-Infinity, 0).max()), 'NaN')
})

// size of a range whose properties were assigned afterwards

test('Object.assign(new math.Range(0, 10), { start: NaN }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: NaN }).size()), '[ 0 ]')
})

test('Object.assign(new math.Range(0, 10), { end: NaN }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: NaN }).size()), '[ 0 ]')
})

test('Object.assign(new math.Range(0, 10), { step: NaN }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { step: NaN }).size()), '[ 0 ]')
})

test('Object.assign(new math.Range(0, 10), { start: undefined }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: undefined }).size()), '[ 0 ]')
})

test('Object.assign(new math.Range(0, 10), { end: undefined }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: undefined }).size()), '[ 0 ]')
})

test('Object.assign(new math.Range(0, 10), { step: undefined }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { step: undefined }).size()), '[ 0 ]')
})

test('Object.assign(new math.Range(0, 10), { start: null }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: null }).size()), '[ 10 ]')
})

test('Object.assign(new math.Range(0, 10), { end: null }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: null }).size()), '[ 0 ]')
})

test('Object.assign(new math.Range(0, 10), { step: null }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { step: null }).size()), '[ 0 ]')
})

test('Object.assign(new math.Range(0, 10), { step: 0 }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { step: 0 }).size()), '[ 0 ]')
})

test('Object.assign(new math.Range(0, 10), { start: \'2\' }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: '2' }).size()), '[ 8 ]')
})

test('Object.assign(new math.Range(0, 10), { end: \'7\' }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: '7' }).size()), '[ 7 ]')
})

test('Object.assign(new math.Range(0, 10), { step: \'2\' }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { step: '2' }).size()), '[ 5 ]')
})

test('Object.assign(new math.Range(0, 10), { start: \'a\' }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: 'a' }).size()), '[ 0 ]')
})

test('Object.assign(new math.Range(0, 10), { end: \'a\' }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: 'a' }).size()), '[ 0 ]')
})

test('Object.assign(new math.Range(0, 10), { step: \'a\' }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { step: 'a' }).size()), '[ 0 ]')
})

test('Object.assign(new math.Range(0, 10), { start: true }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: true }).size()), '[ 9 ]')
})

test('Object.assign(new math.Range(0, 10), { end: [3] }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: [3] }).size()), '[ 3 ]')
})

test('Object.assign(new math.Range(0, 10), { step: {} }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { step: {} }).size()), '[ 0 ]')
})

test('Object.assign(new math.Range(0, 10), { start: math.bignumber(2) }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: math.bignumber(2) }).size()), '[ 8 ]')
})

test('Object.assign(new math.Range(0, 10), { step: math.bignumber(2) }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { step: math.bignumber(2) }).size()), '[ 5 ]')
})

test('Object.assign(new math.Range(0, 10), { end: math.fraction(9, 2) }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: math.fraction(9, 2) }).size()), '[ 5 ]')
})

test('Object.assign(new math.Range(0, 10), { end: 4n }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: 4n }).size()), 'throws TypeError: Cannot mix BigInt and other types, use explicit conversions')
})

test('Object.assign(new math.Range(0, 10), { start: 0n, end: 4n, step: 1n }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: 0n, end: 4n, step: 1n }).size()), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('Object.assign(new math.Range(0, 10), { start: Symbol(\'a\') }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: Symbol('a') }).size()), 'throws TypeError: Cannot convert a Symbol value to a number')
})

test('Object.assign(new math.Range(0, 10), { end: Infinity, step: Infinity }).size()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: Infinity, step: Infinity }).size()), '[ 0 ]')
})

// clone

test('new math.Range(2, 6).clone()', () => {
  assert.equal(outcome(() => new math.Range(2, 6).clone()), 'Range { start: 2, end: 6, step: 1 }')
})

test('new math.Range(-0, 6, 0.5).clone()', () => {
  assert.equal(outcome(() => new math.Range(-0, 6, 0.5).clone()), 'Range { start: 0, end: 6, step: 0.5 }')
})

test('new math.Range(\'2\', 6n, math.bignumber(2)).clone()', () => {
  assert.equal(outcome(() => new math.Range('2', 6n, math.bignumber(2)).clone()), 'Range { start: 2, end: 6, step: 2 }')
})

test('new math.Range(0, Infinity, Infinity).clone()', () => {
  assert.equal(outcome(() => new math.Range(0, Infinity, Infinity).clone()), 'Range { start: 0, end: Infinity, step: Infinity }')
})

test('Object.assign(new math.Range(0, 10), { start: NaN }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: NaN }).clone()), 'throws TypeError: Parameter start must be numeric, not "NaN"')
})

test('Object.assign(new math.Range(0, 10), { end: NaN }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: NaN }).clone()), 'throws TypeError: Parameter end must be numeric, not "NaN"')
})

test('Object.assign(new math.Range(0, 10), { step: NaN }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { step: NaN }).clone()), 'throws TypeError: Parameter step must be numeric, not "NaN"')
})

test('Object.assign(new math.Range(0, 10), { start: undefined }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: undefined }).clone()), 'Range { start: 0, end: 10, step: 1 }')
})

test('Object.assign(new math.Range(0, 10), { end: undefined }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: undefined }).clone()), 'Range { start: 0, end: 0, step: 1 }')
})

test('Object.assign(new math.Range(0, 10), { step: undefined }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { step: undefined }).clone()), 'Range { start: 0, end: 10, step: 1 }')
})

test('Object.assign(new math.Range(0, 10), { start: null }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: null }).clone()), 'Range { start: 0, end: 10, step: 1 }')
})

test('Object.assign(new math.Range(0, 10), { end: null }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: null }).clone()), 'Range { start: 0, end: 0, step: 1 }')
})

test('Object.assign(new math.Range(0, 10), { step: null }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { step: null }).clone()), 'Range { start: 0, end: 10, step: 1 }')
})

test('Object.assign(new math.Range(0, 10), { step: 0 }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { step: 0 }).clone()), 'throws Error: Step must not be zero')
})

test('Object.assign(new math.Range(0, 10), { start: \'2\' }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: '2' }).clone()), 'Range { start: 2, end: 10, step: 1 }')
})

test('Object.assign(new math.Range(0, 10), { end: \'7\' }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: '7' }).clone()), 'Range { start: 0, end: 7, step: 1 }')
})

test('Object.assign(new math.Range(0, 10), { step: \'2\' }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { step: '2' }).clone()), 'Range { start: 0, end: 10, step: 2 }')
})

test('Object.assign(new math.Range(0, 10), { start: \'a\' }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: 'a' }).clone()), 'throws TypeError: Parameter start must be numeric, not "a"')
})

test('Object.assign(new math.Range(0, 10), { end: \'a\' }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: 'a' }).clone()), 'throws TypeError: Parameter end must be numeric, not "a"')
})

test('Object.assign(new math.Range(0, 10), { step: \'a\' }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { step: 'a' }).clone()), 'throws TypeError: Parameter step must be numeric, not "a"')
})

test('Object.assign(new math.Range(0, 10), { start: true }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: true }).clone()), 'throws TypeError: Parameter start must be numeric, not "true"')
})

test('Object.assign(new math.Range(0, 10), { end: [3] }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: [3] }).clone()), 'Range { start: 0, end: 3, step: 1 }')
})

test('Object.assign(new math.Range(0, 10), { step: {} }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { step: {} }).clone()), 'throws TypeError: Parameter step must be numeric, not "[object Object]"')
})

test('Object.assign(new math.Range(0, 10), { start: math.bignumber(2) }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: math.bignumber(2) }).clone()), 'Range { start: 2, end: 10, step: 1 }')
})

test('Object.assign(new math.Range(0, 10), { step: math.bignumber(2) }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { step: math.bignumber(2) }).clone()), 'Range { start: 0, end: 10, step: 2 }')
})

test('Object.assign(new math.Range(0, 10), { end: math.fraction(9, 2) }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: math.fraction(9, 2) }).clone()), 'Range { start: 0, end: 4.5, step: 1 }')
})

test('Object.assign(new math.Range(0, 10), { end: 4n }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: 4n }).clone()), 'Range { start: 0, end: 4, step: 1 }')
})

test('Object.assign(new math.Range(0, 10), { start: 0n, end: 4n, step: 1n }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: 0n, end: 4n, step: 1n }).clone()), 'Range { start: 0, end: 4, step: 1 }')
})

test('Object.assign(new math.Range(0, 10), { start: Symbol(\'a\') }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { start: Symbol('a') }).clone()), 'throws TypeError: Cannot convert a Symbol value to a string')
})

test('Object.assign(new math.Range(0, 10), { end: Infinity, step: Infinity }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new math.Range(0, 10), { end: Infinity, step: Infinity }).clone()), 'Range { start: 0, end: Infinity, step: Infinity }')
})

// JSON.parse with math.reviver

test('JSON.parse(\'{"mathjs":"Range","start":2,"end":6,"step":2}\', math.reviver)', () => {
  assert.equal(outcome(() => JSON.parse('{"mathjs":"Range","start":2,"end":6,"step":2}', math.reviver)), 'Range { start: 2, end: 6, step: 2 }')
})

test('JSON.parse(\'{"mathjs":"Range","start":2,"end":6}\', math.reviver)', () => {
  assert.equal(outcome(() => JSON.parse('{"mathjs":"Range","start":2,"end":6}', math.reviver)), 'Range { start: 2, end: 6, step: 1 }')
})

test('JSON.parse(\'{"mathjs":"Range"}\', math.reviver)', () => {
  assert.equal(outcome(() => JSON.parse('{"mathjs":"Range"}', math.reviver)), 'Range { start: 0, end: 0, step: 1 }')
})

test('JSON.parse(\'{"mathjs":"Range","start":"2","end":"6"}\', math.reviver)', () => {
  assert.equal(outcome(() => JSON.parse('{"mathjs":"Range","start":"2","end":"6"}', math.reviver)), 'Range { start: 2, end: 6, step: 1 }')
})

test('JSON.parse(\'{"mathjs":"Range","start":null,"end":6,"step":null}\', math.reviver)', () => {
  assert.equal(outcome(() => JSON.parse('{"mathjs":"Range","start":null,"end":6,"step":null}', math.reviver)), 'Range { start: 0, end: 6, step: 1 }')
})

test('JSON.parse(\'{"mathjs":"Range","start":"a","end":6}\', math.reviver)', () => {
  assert.equal(outcome(() => JSON.parse('{"mathjs":"Range","start":"a","end":6}', math.reviver)), 'throws TypeError: Parameter start must be numeric, not "a"')
})

test('JSON.parse(\'{"mathjs":"Range","start":2,"end":true}\', math.reviver)', () => {
  assert.equal(outcome(() => JSON.parse('{"mathjs":"Range","start":2,"end":true}', math.reviver)), 'throws TypeError: Parameter end must be numeric, not "true"')
})

test('JSON.parse(\'{"mathjs":"Range","start":2,"end":6,"step":0}\', math.reviver)', () => {
  assert.equal(outcome(() => JSON.parse('{"mathjs":"Range","start":2,"end":6,"step":0}', math.reviver)), 'throws Error: Step must not be zero')
})

test('JSON.parse(\'{"mathjs":"Range","start":2,"end":6,"step":"x"}\', math.reviver)', () => {
  assert.equal(outcome(() => JSON.parse('{"mathjs":"Range","start":2,"end":6,"step":"x"}', math.reviver)), 'throws TypeError: Parameter step must be numeric, not "x"')
})

test('JSON.parse(\'{"mathjs":"Range","start":[2],"end":{}}\', math.reviver)', () => {
  assert.equal(outcome(() => JSON.parse('{"mathjs":"Range","start":[2],"end":{}}', math.reviver)), 'throws TypeError: Parameter end must be numeric, not "[object Object]"')
})

test('JSON.parse(\'{"mathjs":"Range","start":{"mathjs":"BigNumber","value":"2"},"end":{"mathjs":"Fraction","n":"13","d":"2"}}\', math.reviver)', () => {
  assert.equal(outcome(() => JSON.parse('{"mathjs":"Range","start":{"mathjs":"BigNumber","value":"2"},"end":{"mathjs":"Fraction","n":"13","d":"2"}}', math.reviver)), 'Range { start: 2, end: 6.5, step: 1 }')
})

test('JSON.parse(\'{"mathjs":"Range","start":{"mathjs":"bigint","value":"2"},"end":6}\', math.reviver)', () => {
  assert.equal(outcome(() => JSON.parse('{"mathjs":"Range","start":{"mathjs":"bigint","value":"2"},"end":6}', math.reviver)), 'Range { start: 2, end: 6, step: 1 }')
})

test('JSON.parse(JSON.stringify(new math.Range(1, 7, 2)), math.reviver)', () => {
  assert.equal(outcome(() => JSON.parse(JSON.stringify(new math.Range(1, 7, 2)), math.reviver)), 'Range { start: 1, end: 7, step: 2 }')
})

test('JSON.parse(JSON.stringify(new math.Range(0, Infinity)), math.reviver)', () => {
  assert.equal(outcome(() => JSON.parse(JSON.stringify(new math.Range(0, Infinity)), math.reviver)), 'Range { start: 0, end: 0, step: 1 }')
})

test('JSON.parse(JSON.stringify(math.index(new math.Range(1, 4), 2)), math.reviver).toString()', () => {
  assert.equal(outcome(() => JSON.parse(JSON.stringify(math.index(new math.Range(1, 4), 2)), math.reviver).toString()), '\'[1:4, 2]\'')
})

test('math.reviver(\'\', { mathjs: \'Range\', start: 3n, end: math.bignumber(5) })', () => {
  assert.equal(outcome(() => math.reviver('', { mathjs: 'Range', start: 3n, end: math.bignumber(5) })), 'Range { start: 3, end: 5, step: 1 }')
})

test('math.reviver(\'\', { mathjs: \'Range\', start: Symbol(\'a\') })', () => {
  assert.equal(outcome(() => math.reviver('', { mathjs: 'Range', start: Symbol('a') })), 'throws TypeError: Cannot convert a Symbol value to a string')
})

// math.index

test('math.index(new math.Range(1, 4)).size()', () => {
  assert.equal(outcome(() => math.index(new math.Range(1, 4)).size()), '[ 3 ]')
})

test('math.index(new math.Range(1, 4)).max()', () => {
  assert.equal(outcome(() => math.index(new math.Range(1, 4)).max()), '[ 3 ]')
})

test('math.index(new math.Range(1, 4)).min()', () => {
  assert.equal(outcome(() => math.index(new math.Range(1, 4)).min()), '[ 1 ]')
})

test('math.index(new math.Range(0, 0)).size()', () => {
  assert.equal(outcome(() => math.index(new math.Range(0, 0)).size()), '[ 0 ]')
})

test('math.index(new math.Range(0, 0)).max()', () => {
  assert.equal(outcome(() => math.index(new math.Range(0, 0)).max()), '[ undefined ]')
})

test('math.index(new math.Range(0, 0)).min()', () => {
  assert.equal(outcome(() => math.index(new math.Range(0, 0)).min()), '[ undefined ]')
})

test('math.index(new math.Range(4, 0)).size()', () => {
  assert.equal(outcome(() => math.index(new math.Range(4, 0)).size()), '[ 0 ]')
})

test('math.index(new math.Range(4, 0)).max()', () => {
  assert.equal(outcome(() => math.index(new math.Range(4, 0)).max()), '[ undefined ]')
})

test('math.index(new math.Range(4, 0)).min()', () => {
  assert.equal(outcome(() => math.index(new math.Range(4, 0)).min()), '[ undefined ]')
})

test('math.index(new math.Range(4, 0, -1)).size()', () => {
  assert.equal(outcome(() => math.index(new math.Range(4, 0, -1)).size()), '[ 4 ]')
})

test('math.index(new math.Range(4, 0, -1)).max()', () => {
  assert.equal(outcome(() => math.index(new math.Range(4, 0, -1)).max()), '[ 4 ]')
})

test('math.index(new math.Range(4, 0, -1)).min()', () => {
  assert.equal(outcome(() => math.index(new math.Range(4, 0, -1)).min()), '[ 1 ]')
})

test('math.index(new math.Range(0, Infinity)).size()', () => {
  assert.equal(outcome(() => math.index(new math.Range(0, Infinity)).size()), '[ Infinity ]')
})

test('math.index(new math.Range(0, Infinity)).max()', () => {
  assert.equal(outcome(() => math.index(new math.Range(0, Infinity)).max()), '[ Infinity ]')
})

test('math.index(new math.Range(0, Infinity)).min()', () => {
  assert.equal(outcome(() => math.index(new math.Range(0, Infinity)).min()), '[ 0 ]')
})

test('math.index(new math.Range(0, Infinity, Infinity)).size()', () => {
  assert.equal(outcome(() => math.index(new math.Range(0, Infinity, Infinity)).size()), '[ 0 ]')
})

test('math.index(new math.Range(0, Infinity, Infinity)).max()', () => {
  assert.equal(outcome(() => math.index(new math.Range(0, Infinity, Infinity)).max()), '[ undefined ]')
})

test('math.index(new math.Range(0, Infinity, Infinity)).min()', () => {
  assert.equal(outcome(() => math.index(new math.Range(0, Infinity, Infinity)).min()), '[ undefined ]')
})

test('math.index(new math.Range(\'1\', \'4\')).size()', () => {
  assert.equal(outcome(() => math.index(new math.Range('1', '4')).size()), '[ 3 ]')
})

test('math.index(new math.Range(\'1\', \'4\')).max()', () => {
  assert.equal(outcome(() => math.index(new math.Range('1', '4')).max()), '[ 3 ]')
})

test('math.index(new math.Range(\'1\', \'4\')).min()', () => {
  assert.equal(outcome(() => math.index(new math.Range('1', '4')).min()), '[ 1 ]')
})

test('math.index(math.Range.parse(\'0:2:5\'), 3).toString()', () => {
  assert.equal(outcome(() => math.index(math.Range.parse('0:2:5'), 3).toString()), '\'[0:2:5, 3]\'')
})

test('math.index(math.Range.parse(\'a:5\'))', () => {
  assert.equal(outcome(() => math.index(math.Range.parse('a:5'))), 'throws TypeError: Unexpected type of argument in function index (expected: number or string or bigint or BigNumber or Fraction or Range or Array or Matrix or boolean, actual: identifier | null, index: 0)')
})

test('math.index(new math.Range(0, 2), new math.Range(\'1\', \'3\')).toArray()', () => {
  assert.equal(outcome(() => math.index(new math.Range(0, 2), new math.Range('1', '3')).toArray()), '[ [ 0, 1 ], [ 1, 2 ] ]')
})

// ranges used to read and write subsets

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(1, 3)))', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range(1, 3)))), '[ 20, 30 ]')
})

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(\'1\', \'3\')))', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range('1', '3')))), '[ 20, 30 ]')
})

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(1n, 3n)))', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range(1n, 3n)))), '[ 20, 30 ]')
})

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(math.bignumber(0), math.bignumber(5), math.bignumber(2))))', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range(math.bignumber(0), math.bignumber(5), math.bignumber(2))))), '[ 10, 30, 50 ]')
})

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(math.fraction(0), math.fraction(3))))', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range(math.fraction(0), math.fraction(3))))), '[ 10, 20, 30 ]')
})

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(4, 0, -2)))', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range(4, 0, -2)))), '[ 50, 30 ]')
})

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(0, 6)))', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range(0, 6)))), 'throws IndexError: Index out of range (5 > 4)')
})

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(2, 2)))', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range(2, 2)))), '[]')
})

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(3, 1)))', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range(3, 1)))), '[]')
})

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(-1, 2)))', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range(-1, 2)))), '[ undefined, 10, 20 ]')
})

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(0.5, 3)))', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range(0.5, 3)))), '[ undefined, undefined, undefined ]')
})

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(0, Infinity, Infinity)))', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range(0, Infinity, Infinity)))), '[ 10 ]')
})

test('math.subset(\'hello\', math.index(new math.Range(1, 3)))', () => {
  assert.equal(outcome(() => math.subset('hello', math.index(new math.Range(1, 3)))), '\'el\'')
})

test('math.subset(\'hello\', math.index(new math.Range(0, 5, 2)))', () => {
  assert.equal(outcome(() => math.subset('hello', math.index(new math.Range(0, 5, 2)))), '\'hlo\'')
})

test('math.subset(\'hello\', math.index(new math.Range(2, 2)))', () => {
  assert.equal(outcome(() => math.subset('hello', math.index(new math.Range(2, 2)))), '\'\'')
})

test('math.subset(\'hello\', math.index(new math.Range(0, 9)))', () => {
  assert.equal(outcome(() => math.subset('hello', math.index(new math.Range(0, 9)))), 'throws IndexError: Index out of range (8 > 4)')
})

test('math.subset(\'hello\', math.index(new math.Range(0, Infinity, Infinity)))', () => {
  assert.equal(outcome(() => math.subset('hello', math.index(new math.Range(0, Infinity, Infinity)))), '\'h\'')
})

test('math.subset(math.matrix([[1, 2, 3], [4, 5, 6], [7, 8, 9]]), math.index(new math.Range(0, 2), 1)).toString()', () => {
  assert.equal(outcome(() => math.subset(math.matrix([[1, 2, 3], [4, 5, 6], [7, 8, 9]]), math.index(new math.Range(0, 2), 1)).toString()), '\'[2, 5]\'')
})

test('math.sparse([[1, 0, 3], [0, 5, 0], [7, 0, 9]]).subset(math.index(new math.Range(0, 2), 1)).toString()', () => {
  assert.equal(outcome(() => math.sparse([[1, 0, 3], [0, 5, 0], [7, 0, 9]]).subset(math.index(new math.Range(0, 2), 1)).toString()), '\'[[0], [5]]\'')
})

test('math.subset(math.matrix([[1, 2, 3], [4, 5, 6], [7, 8, 9]]), math.index(new math.Range(\'0\', \'2\'), new math.Range(1n, 3n))).toString()', () => {
  assert.equal(outcome(() => math.subset(math.matrix([[1, 2, 3], [4, 5, 6], [7, 8, 9]]), math.index(new math.Range('0', '2'), new math.Range(1n, 3n))).toString()), '\'[[2, 3], [5, 6]]\'')
})

test('math.sparse([[1, 0, 3], [0, 5, 0], [7, 0, 9]]).subset(math.index(new math.Range(\'0\', \'2\'), new math.Range(1n, 3n))).toString()', () => {
  assert.equal(outcome(() => math.sparse([[1, 0, 3], [0, 5, 0], [7, 0, 9]]).subset(math.index(new math.Range('0', '2'), new math.Range(1n, 3n))).toString()), '\'[[0, 3], [5, 0]]\'')
})

test('math.subset(math.matrix([[1, 2, 3], [4, 5, 6], [7, 8, 9]]), math.index(new math.Range(0, 4), 0)).toString()', () => {
  assert.equal(outcome(() => math.subset(math.matrix([[1, 2, 3], [4, 5, 6], [7, 8, 9]]), math.index(new math.Range(0, 4), 0)).toString()), 'throws IndexError: Index out of range (3 > 2)')
})

test('math.sparse([[1, 0, 3], [0, 5, 0], [7, 0, 9]]).subset(math.index(new math.Range(0, 4), 0)).toString()', () => {
  assert.equal(outcome(() => math.sparse([[1, 0, 3], [0, 5, 0], [7, 0, 9]]).subset(math.index(new math.Range(0, 4), 0)).toString()), 'throws IndexError: Index out of range (3 > 2)')
})

test('math.subset(math.matrix([[1, 2, 3], [4, 5, 6], [7, 8, 9]]), math.index(new math.Range(0, 2))).toString()', () => {
  assert.equal(outcome(() => math.subset(math.matrix([[1, 2, 3], [4, 5, 6], [7, 8, 9]]), math.index(new math.Range(0, 2))).toString()), 'throws DimensionError: Dimension mismatch (1 != 2)')
})

test('math.sparse([[1, 0, 3], [0, 5, 0], [7, 0, 9]]).subset(math.index(new math.Range(0, 2))).toString()', () => {
  assert.equal(outcome(() => math.sparse([[1, 0, 3], [0, 5, 0], [7, 0, 9]]).subset(math.index(new math.Range(0, 2))).toString()), 'throws DimensionError: Dimension mismatch (1 != 2)')
})

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(1, 3)), [7, 8])', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range(1, 3)), [7, 8])), '[ 10, 7, 8, 40, 50 ]')
})

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(\'1\', \'3\')), 0)', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range('1', '3')), 0)), '[ 10, 0, 0, 40, 50 ]')
})

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(1, 3)), [7, 8, 9])', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range(1, 3)), [7, 8, 9])), 'throws DimensionError: Dimension mismatch ([2] > [3])')
})

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(4, 7)), [7, 8, 9])', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range(4, 7)), [7, 8, 9])), '[\n  10, 20, 30, 40,\n   7,  8,  9\n]')
})

test('math.subset(\'hello\', math.index(new math.Range(1, 3)), \'EY\')', () => {
  assert.equal(outcome(() => math.subset('hello', math.index(new math.Range(1, 3)), 'EY')), '\'hEYlo\'')
})

test('math.subset(\'hello\', math.index(new math.Range(1, 3)), \'E\')', () => {
  assert.equal(outcome(() => math.subset('hello', math.index(new math.Range(1, 3)), 'E')), 'throws DimensionError: Dimension mismatch (2 != 1)')
})

test('math.subset([10, 20, 30, 40, 50], math.index(new math.Range(0, Infinity, Infinity)), [1])', () => {
  assert.equal(outcome(() => math.subset([10, 20, 30, 40, 50], math.index(new math.Range(0, Infinity, Infinity)), [1])), 'throws DimensionError: Dimension mismatch ([0] > [1])')
})

test('math.sparse([[1, 0, 3], [0, 5, 0], [7, 0, 9]]).subset(math.index(new math.Range(0, 2), new math.Range(0, 2)), [[1, 2], [3, 4]]).toString()', () => {
  assert.equal(outcome(() => math.sparse([[1, 0, 3], [0, 5, 0], [7, 0, 9]]).subset(math.index(new math.Range(0, 2), new math.Range(0, 2)), [[1, 2], [3, 4]]).toString()), '\'[[1, 2, 3], [3, 4, 0], [7, 0, 9]]\'')
})

// ranges passed into the expression parser

test('math.evaluate(\'subset(a, index(r))\', { a: [10, 20, 30, 40, 50], r: new math.Range(1, 3) })', () => {
  assert.equal(outcome(() => math.evaluate('subset(a, index(r))', { a: [10, 20, 30, 40, 50], r: new math.Range(1, 3) })), '[ 10, 20, 30 ]')
})

test('math.evaluate(\'a[r]\', { a: [10, 20, 30, 40, 50], r: new math.Range(1, 3) })', () => {
  assert.equal(outcome(() => math.evaluate('a[r]', { a: [10, 20, 30, 40, 50], r: new math.Range(1, 3) })), '[ 10, 20, 30 ]')
})

test('math.evaluate(\'subset(a, index(r))\', { a: [10, 20, 30, 40, 50], r: new math.Range(\'1\', \'4\') })', () => {
  assert.equal(outcome(() => math.evaluate('subset(a, index(r))', { a: [10, 20, 30, 40, 50], r: new math.Range('1', '4') })), '[ 10, 20, 30, 40 ]')
})

test('math.evaluate(\'a[r]\', { a: [10, 20, 30, 40, 50], r: new math.Range(\'1\', \'4\') })', () => {
  assert.equal(outcome(() => math.evaluate('a[r]', { a: [10, 20, 30, 40, 50], r: new math.Range('1', '4') })), '[ 10, 20, 30, 40 ]')
})

test('math.evaluate(\'subset(a, index(r))\', { a: [10, 20, 30, 40, 50], r: new math.Range(4n, 1n, -1n) })', () => {
  assert.equal(outcome(() => math.evaluate('subset(a, index(r))', { a: [10, 20, 30, 40, 50], r: new math.Range(4n, 1n, -1n) })), '[ 40, 30, 20, 10 ]')
})

test('math.evaluate(\'a[r]\', { a: [10, 20, 30, 40, 50], r: new math.Range(4n, 1n, -1n) })', () => {
  assert.equal(outcome(() => math.evaluate('a[r]', { a: [10, 20, 30, 40, 50], r: new math.Range(4n, 1n, -1n) })), '[ 40, 30, 20, 10 ]')
})

test('math.evaluate(\'subset(a, index(r))\', { a: [10, 20, 30, 40, 50], r: new math.Range(math.bignumber(1), math.bignumber(5), math.bignumber(2)) })', () => {
  assert.equal(outcome(() => math.evaluate('subset(a, index(r))', { a: [10, 20, 30, 40, 50], r: new math.Range(math.bignumber(1), math.bignumber(5), math.bignumber(2)) })), '[ 10, 30, 50 ]')
})

test('math.evaluate(\'a[r]\', { a: [10, 20, 30, 40, 50], r: new math.Range(math.bignumber(1), math.bignumber(5), math.bignumber(2)) })', () => {
  assert.equal(outcome(() => math.evaluate('a[r]', { a: [10, 20, 30, 40, 50], r: new math.Range(math.bignumber(1), math.bignumber(5), math.bignumber(2)) })), '[ 10, 30, 50 ]')
})

test('math.evaluate(\'subset(a, index(r))\', { a: [10, 20, 30, 40, 50], r: new math.Range(0, 3) })', () => {
  assert.equal(outcome(() => math.evaluate('subset(a, index(r))', { a: [10, 20, 30, 40, 50], r: new math.Range(0, 3) })), '[ undefined, 10, 20, 30 ]')
})

test('math.evaluate(\'a[r]\', { a: [10, 20, 30, 40, 50], r: new math.Range(0, 3) })', () => {
  assert.equal(outcome(() => math.evaluate('a[r]', { a: [10, 20, 30, 40, 50], r: new math.Range(0, 3) })), '[ undefined, 10, 20, 30 ]')
})

test('math.evaluate(\'subset(a, index(r))\', { a: [10, 20, 30, 40, 50], r: new math.Range(1, 9) })', () => {
  assert.equal(outcome(() => math.evaluate('subset(a, index(r))', { a: [10, 20, 30, 40, 50], r: new math.Range(1, 9) })), 'throws IndexError: Index out of range (9 > 5)')
})

test('math.evaluate(\'a[r]\', { a: [10, 20, 30, 40, 50], r: new math.Range(1, 9) })', () => {
  assert.equal(outcome(() => math.evaluate('a[r]', { a: [10, 20, 30, 40, 50], r: new math.Range(1, 9) })), 'throws IndexError: Index out of range (9 > 5)')
})

test('math.evaluate(\'subset(a, index(r))\', { a: [10, 20, 30, 40, 50], r: new math.Range(0, Infinity, Infinity) })', () => {
  assert.equal(outcome(() => math.evaluate('subset(a, index(r))', { a: [10, 20, 30, 40, 50], r: new math.Range(0, Infinity, Infinity) })), '[ undefined ]')
})

test('math.evaluate(\'a[r]\', { a: [10, 20, 30, 40, 50], r: new math.Range(0, Infinity, Infinity) })', () => {
  assert.equal(outcome(() => math.evaluate('a[r]', { a: [10, 20, 30, 40, 50], r: new math.Range(0, Infinity, Infinity) })), '[ undefined ]')
})

test('math.evaluate(\'index(r)\', { r: new math.Range(\'1\', \'4\') }).toString()', () => {
  assert.equal(outcome(() => math.evaluate('index(r)', { r: new math.Range('1', '4') }).toString()), '\'[0:4]\'')
})

test('math.evaluate(\'size(r)\', { r: new math.Range(1, 4) })', () => {
  assert.equal(outcome(() => math.evaluate('size(r)', { r: new math.Range(1, 4) })), 'throws TypeError: Unexpected type of argument in function size (expected: number or Complex or BigNumber or Unit or string or Array or Matrix or boolean or null or bigint or Fraction, actual: Range, index: 0)')
})

test('math.evaluate(\'r.size()\', { r: new math.Range(\'1\', \'4\') })', () => {
  assert.equal(outcome(() => math.evaluate('r.size()', { r: new math.Range('1', '4') })), '[ 3 ]')
})

test('math.evaluate(\'r.clone()\', { r: new math.Range(1, 4) })', () => {
  assert.equal(outcome(() => math.evaluate('r.clone()', { r: new math.Range(1, 4) })), 'Range { start: 1, end: 4, step: 1 }')
})

test('math.evaluate(\'f("1:4")\', { f: math.Range.parse })', () => {
  assert.equal(outcome(() => math.evaluate('f("1:4")', { f: math.Range.parse })), 'Range { start: 1, end: 4, step: 1 }')
})

test('math.evaluate(\'f("a:4")\', { f: math.Range.parse })', () => {
  assert.equal(outcome(() => math.evaluate('f("a:4")', { f: math.Range.parse })), 'null')
})

test('math.evaluate(\'f(1/2)\', { f: x => new math.Range(x, 4) })', () => {
  assert.equal(outcome(() => math.evaluate('f(1/2)', { f: x => new math.Range(x, 4) })), 'Range { start: 0.5, end: 4, step: 1 }')
})

test('math.clone(new math.Range(\'1\', \'4\'))', () => {
  assert.equal(outcome(() => math.clone(new math.Range('1', '4'))), 'Range { start: 1, end: 4, step: 1 }')
})

test('math.format(new math.Range(\'1\', \'7\', \'2\'))', () => {
  assert.equal(outcome(() => math.format(new math.Range('1', '7', '2'))), '\'1:2:7\'')
})
