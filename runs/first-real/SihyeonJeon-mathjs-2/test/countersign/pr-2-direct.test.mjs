// Characterization of src/type/matrix/Range.js, calling the module directly.
// The expected texts were recorded by running the code before the change.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { createRangeClass } from '../../src/type/matrix/Range.js'
// only used to build BigNumber and Fraction arguments
import { createBigNumberClass } from '../../src/type/bignumber/BigNumber.js'
import { createFractionClass } from '../../src/type/fraction/Fraction.js'

function outcome (fn) {
  try {
    return inspect(fn())
  } catch (err) {
    return `throws ${err.name}: ${err.message}`
  }
}

const Range = createRangeClass({})
const BigNumber = createBigNumberClass({ on: undefined, config: { precision: 64 } })
const Fraction = createFractionClass({})

// Range start: numbers

test('new Range(0, 10)', () => {
  assert.equal(outcome(() => new Range(0, 10)), 'Range { start: 0, end: 10, step: 1 }')
})

test('new Range(-0, 10)', () => {
  assert.equal(outcome(() => new Range(-0, 10)), 'Range { start: 0, end: 10, step: 1 }')
})

test('new Range(2, 10)', () => {
  assert.equal(outcome(() => new Range(2, 10)), 'Range { start: 2, end: 10, step: 1 }')
})

test('new Range(-3, 10)', () => {
  assert.equal(outcome(() => new Range(-3, 10)), 'Range { start: -3, end: 10, step: 1 }')
})

test('new Range(2.7, 10)', () => {
  assert.equal(outcome(() => new Range(2.7, 10)), 'Range { start: 2.7, end: 10, step: 1 }')
})

test('new Range(0.1, 10)', () => {
  assert.equal(outcome(() => new Range(0.1, 10)), 'Range { start: 0.1, end: 10, step: 1 }')
})

test('new Range(1e21, 10)', () => {
  assert.equal(outcome(() => new Range(1e21, 10)), 'Range { start: 1e+21, end: 10, step: 1 }')
})

test('new Range(1e-7, 10)', () => {
  assert.equal(outcome(() => new Range(1e-7, 10)), 'Range { start: 1e-7, end: 10, step: 1 }')
})

test('new Range(5e-324, 10)', () => {
  assert.equal(outcome(() => new Range(5e-324, 10)), 'Range { start: 5e-324, end: 10, step: 1 }')
})

test('new Range(Number.MAX_VALUE, 10)', () => {
  assert.equal(outcome(() => new Range(Number.MAX_VALUE, 10)), 'Range { start: 1.7976931348623157e+308, end: 10, step: 1 }')
})

test('new Range(Infinity, 10)', () => {
  assert.equal(outcome(() => new Range(Infinity, 10)), 'Range { start: Infinity, end: 10, step: 1 }')
})

test('new Range(-Infinity, 10)', () => {
  assert.equal(outcome(() => new Range(-Infinity, 10)), 'Range { start: -Infinity, end: 10, step: 1 }')
})

test('new Range(NaN, 10)', () => {
  assert.equal(outcome(() => new Range(NaN, 10)), 'throws TypeError: Parameter start must be numeric, not "NaN"')
})

// Range end: numbers

test('new Range(1, 0)', () => {
  assert.equal(outcome(() => new Range(1, 0)), 'Range { start: 1, end: 0, step: 1 }')
})

test('new Range(1, -0)', () => {
  assert.equal(outcome(() => new Range(1, -0)), 'Range { start: 1, end: 0, step: 1 }')
})

test('new Range(1, 2)', () => {
  assert.equal(outcome(() => new Range(1, 2)), 'Range { start: 1, end: 2, step: 1 }')
})

test('new Range(1, -3)', () => {
  assert.equal(outcome(() => new Range(1, -3)), 'Range { start: 1, end: -3, step: 1 }')
})

test('new Range(1, 2.7)', () => {
  assert.equal(outcome(() => new Range(1, 2.7)), 'Range { start: 1, end: 2.7, step: 1 }')
})

test('new Range(1, 0.1)', () => {
  assert.equal(outcome(() => new Range(1, 0.1)), 'Range { start: 1, end: 0.1, step: 1 }')
})

test('new Range(1, 1e21)', () => {
  assert.equal(outcome(() => new Range(1, 1e21)), 'Range { start: 1, end: 1e+21, step: 1 }')
})

test('new Range(1, 1e-7)', () => {
  assert.equal(outcome(() => new Range(1, 1e-7)), 'Range { start: 1, end: 1e-7, step: 1 }')
})

test('new Range(1, 5e-324)', () => {
  assert.equal(outcome(() => new Range(1, 5e-324)), 'Range { start: 1, end: 5e-324, step: 1 }')
})

test('new Range(1, Number.MAX_VALUE)', () => {
  assert.equal(outcome(() => new Range(1, Number.MAX_VALUE)), 'Range { start: 1, end: 1.7976931348623157e+308, step: 1 }')
})

test('new Range(1, Infinity)', () => {
  assert.equal(outcome(() => new Range(1, Infinity)), 'Range { start: 1, end: Infinity, step: 1 }')
})

test('new Range(1, -Infinity)', () => {
  assert.equal(outcome(() => new Range(1, -Infinity)), 'Range { start: 1, end: -Infinity, step: 1 }')
})

test('new Range(1, NaN)', () => {
  assert.equal(outcome(() => new Range(1, NaN)), 'throws TypeError: Parameter end must be numeric, not "NaN"')
})

// Range step: numbers

test('new Range(1, 10, 0)', () => {
  assert.equal(outcome(() => new Range(1, 10, 0)), 'throws Error: Step must not be zero')
})

test('new Range(1, 10, -0)', () => {
  assert.equal(outcome(() => new Range(1, 10, -0)), 'throws Error: Step must not be zero')
})

test('new Range(1, 10, 2)', () => {
  assert.equal(outcome(() => new Range(1, 10, 2)), 'Range { start: 1, end: 10, step: 2 }')
})

test('new Range(1, 10, -3)', () => {
  assert.equal(outcome(() => new Range(1, 10, -3)), 'Range { start: 1, end: 10, step: -3 }')
})

test('new Range(1, 10, 2.7)', () => {
  assert.equal(outcome(() => new Range(1, 10, 2.7)), 'Range { start: 1, end: 10, step: 2.7 }')
})

test('new Range(1, 10, 0.1)', () => {
  assert.equal(outcome(() => new Range(1, 10, 0.1)), 'Range { start: 1, end: 10, step: 0.1 }')
})

test('new Range(1, 10, 1e21)', () => {
  assert.equal(outcome(() => new Range(1, 10, 1e21)), 'Range { start: 1, end: 10, step: 1e+21 }')
})

test('new Range(1, 10, 1e-7)', () => {
  assert.equal(outcome(() => new Range(1, 10, 1e-7)), 'Range { start: 1, end: 10, step: 1e-7 }')
})

test('new Range(1, 10, 5e-324)', () => {
  assert.equal(outcome(() => new Range(1, 10, 5e-324)), 'Range { start: 1, end: 10, step: 5e-324 }')
})

test('new Range(1, 10, Number.MAX_VALUE)', () => {
  assert.equal(outcome(() => new Range(1, 10, Number.MAX_VALUE)), 'Range { start: 1, end: 10, step: 1.7976931348623157e+308 }')
})

test('new Range(1, 10, Infinity)', () => {
  assert.equal(outcome(() => new Range(1, 10, Infinity)), 'Range { start: 1, end: 10, step: Infinity }')
})

test('new Range(1, 10, -Infinity)', () => {
  assert.equal(outcome(() => new Range(1, 10, -Infinity)), 'Range { start: 1, end: 10, step: -Infinity }')
})

test('new Range(1, 10, NaN)', () => {
  assert.equal(outcome(() => new Range(1, 10, NaN)), 'throws TypeError: Parameter step must be numeric, not "NaN"')
})

// Range start: missing values

test('new Range(null, 10)', () => {
  assert.equal(outcome(() => new Range(null, 10)), 'Range { start: 0, end: 10, step: 1 }')
})

test('new Range(undefined, 10)', () => {
  assert.equal(outcome(() => new Range(undefined, 10)), 'Range { start: 0, end: 10, step: 1 }')
})

// Range end: missing values

test('new Range(1, null)', () => {
  assert.equal(outcome(() => new Range(1, null)), 'Range { start: 1, end: 0, step: 1 }')
})

test('new Range(1, undefined)', () => {
  assert.equal(outcome(() => new Range(1, undefined)), 'Range { start: 1, end: 0, step: 1 }')
})

// Range step: missing values

test('new Range(1, 10, null)', () => {
  assert.equal(outcome(() => new Range(1, 10, null)), 'Range { start: 1, end: 10, step: 1 }')
})

test('new Range(1, 10, undefined)', () => {
  assert.equal(outcome(() => new Range(1, 10, undefined)), 'Range { start: 1, end: 10, step: 1 }')
})

// Range start: numeric strings

test('new Range(\'2\', 10)', () => {
  assert.equal(outcome(() => new Range('2', 10)), 'Range { start: 2, end: 10, step: 1 }')
})

test('new Range(\'-2.5\', 10)', () => {
  assert.equal(outcome(() => new Range('-2.5', 10)), 'Range { start: -2.5, end: 10, step: 1 }')
})

test('new Range(\'+3\', 10)', () => {
  assert.equal(outcome(() => new Range('+3', 10)), 'Range { start: 3, end: 10, step: 1 }')
})

test('new Range(\'.5\', 10)', () => {
  assert.equal(outcome(() => new Range('.5', 10)), 'Range { start: 0.5, end: 10, step: 1 }')
})

test('new Range(\'5.\', 10)', () => {
  assert.equal(outcome(() => new Range('5.', 10)), 'Range { start: 5, end: 10, step: 1 }')
})

test('new Range(\'1e3\', 10)', () => {
  assert.equal(outcome(() => new Range('1e3', 10)), 'Range { start: 1000, end: 10, step: 1 }')
})

test('new Range(\' \\n4 \', 10)', () => {
  assert.equal(outcome(() => new Range(' \n4 ', 10)), 'Range { start: 4, end: 10, step: 1 }')
})

test('new Range(\'-0\', 10)', () => {
  assert.equal(outcome(() => new Range('-0', 10)), 'Range { start: -0, end: 10, step: 1 }')
})

test('new Range(\'Infinity\', 10)', () => {
  assert.equal(outcome(() => new Range('Infinity', 10)), 'Range { start: Infinity, end: 10, step: 1 }')
})

test('new Range(\'-Infinity\', 10)', () => {
  assert.equal(outcome(() => new Range('-Infinity', 10)), 'Range { start: -Infinity, end: 10, step: 1 }')
})

// Range end: numeric strings

test('new Range(1, \'2\')', () => {
  assert.equal(outcome(() => new Range(1, '2')), 'Range { start: 1, end: 2, step: 1 }')
})

test('new Range(1, \'-2.5\')', () => {
  assert.equal(outcome(() => new Range(1, '-2.5')), 'Range { start: 1, end: -2.5, step: 1 }')
})

test('new Range(1, \'+3\')', () => {
  assert.equal(outcome(() => new Range(1, '+3')), 'Range { start: 1, end: 3, step: 1 }')
})

test('new Range(1, \'.5\')', () => {
  assert.equal(outcome(() => new Range(1, '.5')), 'Range { start: 1, end: 0.5, step: 1 }')
})

test('new Range(1, \'5.\')', () => {
  assert.equal(outcome(() => new Range(1, '5.')), 'Range { start: 1, end: 5, step: 1 }')
})

test('new Range(1, \'1e3\')', () => {
  assert.equal(outcome(() => new Range(1, '1e3')), 'Range { start: 1, end: 1000, step: 1 }')
})

test('new Range(1, \' \\n4 \')', () => {
  assert.equal(outcome(() => new Range(1, ' \n4 ')), 'Range { start: 1, end: 4, step: 1 }')
})

test('new Range(1, \'-0\')', () => {
  assert.equal(outcome(() => new Range(1, '-0')), 'Range { start: 1, end: -0, step: 1 }')
})

test('new Range(1, \'Infinity\')', () => {
  assert.equal(outcome(() => new Range(1, 'Infinity')), 'Range { start: 1, end: Infinity, step: 1 }')
})

test('new Range(1, \'-Infinity\')', () => {
  assert.equal(outcome(() => new Range(1, '-Infinity')), 'Range { start: 1, end: -Infinity, step: 1 }')
})

// Range step: numeric strings

test('new Range(1, 10, \'2\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '2')), 'Range { start: 1, end: 10, step: 2 }')
})

test('new Range(1, 10, \'-2.5\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '-2.5')), 'Range { start: 1, end: 10, step: -2.5 }')
})

test('new Range(1, 10, \'+3\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '+3')), 'Range { start: 1, end: 10, step: 3 }')
})

test('new Range(1, 10, \'.5\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '.5')), 'Range { start: 1, end: 10, step: 0.5 }')
})

test('new Range(1, 10, \'5.\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '5.')), 'Range { start: 1, end: 10, step: 5 }')
})

test('new Range(1, 10, \'1e3\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '1e3')), 'Range { start: 1, end: 10, step: 1000 }')
})

test('new Range(1, 10, \' \\n4 \')', () => {
  assert.equal(outcome(() => new Range(1, 10, ' \n4 ')), 'Range { start: 1, end: 10, step: 4 }')
})

test('new Range(1, 10, \'-0\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '-0')), 'throws Error: Step must not be zero')
})

test('new Range(1, 10, \'Infinity\')', () => {
  assert.equal(outcome(() => new Range(1, 10, 'Infinity')), 'Range { start: 1, end: 10, step: Infinity }')
})

test('new Range(1, 10, \'-Infinity\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '-Infinity')), 'Range { start: 1, end: 10, step: -Infinity }')
})

// Range start: strings that are only partly numeric, or not at all

test('new Range(\'3px\', 10)', () => {
  assert.equal(outcome(() => new Range('3px', 10)), 'Range { start: 3, end: 10, step: 1 }')
})

test('new Range(\'3 4\', 10)', () => {
  assert.equal(outcome(() => new Range('3 4', 10)), 'Range { start: 3, end: 10, step: 1 }')
})

test('new Range(\'1,5\', 10)', () => {
  assert.equal(outcome(() => new Range('1,5', 10)), 'Range { start: 1, end: 10, step: 1 }')
})

test('new Range(\'1_000\', 10)', () => {
  assert.equal(outcome(() => new Range('1_000', 10)), 'Range { start: 1, end: 10, step: 1 }')
})

test('new Range(\'0x10\', 10)', () => {
  assert.equal(outcome(() => new Range('0x10', 10)), 'Range { start: 0, end: 10, step: 1 }')
})

test('new Range(\'0b11\', 10)', () => {
  assert.equal(outcome(() => new Range('0b11', 10)), 'Range { start: 0, end: 10, step: 1 }')
})

test('new Range(\'1e\', 10)', () => {
  assert.equal(outcome(() => new Range('1e', 10)), 'Range { start: 1, end: 10, step: 1 }')
})

test('new Range(\'2:6\', 10)', () => {
  assert.equal(outcome(() => new Range('2:6', 10)), 'Range { start: 2, end: 10, step: 1 }')
})

test('new Range(\'1/2\', 10)', () => {
  assert.equal(outcome(() => new Range('1/2', 10)), 'Range { start: 1, end: 10, step: 1 }')
})

test('new Range(\'Infinityx\', 10)', () => {
  assert.equal(outcome(() => new Range('Infinityx', 10)), 'Range { start: Infinity, end: 10, step: 1 }')
})

test('new Range(\'\', 10)', () => {
  assert.equal(outcome(() => new Range('', 10)), 'throws TypeError: Parameter start must be numeric, not ""')
})

test('new Range(\' \', 10)', () => {
  assert.equal(outcome(() => new Range(' ', 10)), 'throws TypeError: Parameter start must be numeric, not " "')
})

test('new Range(\'abc\', 10)', () => {
  assert.equal(outcome(() => new Range('abc', 10)), 'throws TypeError: Parameter start must be numeric, not "abc"')
})

test('new Range(\'NaN\', 10)', () => {
  assert.equal(outcome(() => new Range('NaN', 10)), 'throws TypeError: Parameter start must be numeric, not "NaN"')
})

test('new Range(\'infinity\', 10)', () => {
  assert.equal(outcome(() => new Range('infinity', 10)), 'throws TypeError: Parameter start must be numeric, not "infinity"')
})

test('new Range(\'-\', 10)', () => {
  assert.equal(outcome(() => new Range('-', 10)), 'throws TypeError: Parameter start must be numeric, not "-"')
})

test('new Range(\'.\', 10)', () => {
  assert.equal(outcome(() => new Range('.', 10)), 'throws TypeError: Parameter start must be numeric, not "."')
})

test('new Range(\'\\u0663\', 10)', () => {
  assert.equal(outcome(() => new Range('\u0663', 10)), 'throws TypeError: Parameter start must be numeric, not "٣"')
})

// Range end: strings that are only partly numeric, or not at all

test('new Range(1, \'3px\')', () => {
  assert.equal(outcome(() => new Range(1, '3px')), 'Range { start: 1, end: 3, step: 1 }')
})

test('new Range(1, \'3 4\')', () => {
  assert.equal(outcome(() => new Range(1, '3 4')), 'Range { start: 1, end: 3, step: 1 }')
})

test('new Range(1, \'1,5\')', () => {
  assert.equal(outcome(() => new Range(1, '1,5')), 'Range { start: 1, end: 1, step: 1 }')
})

test('new Range(1, \'1_000\')', () => {
  assert.equal(outcome(() => new Range(1, '1_000')), 'Range { start: 1, end: 1, step: 1 }')
})

test('new Range(1, \'0x10\')', () => {
  assert.equal(outcome(() => new Range(1, '0x10')), 'Range { start: 1, end: 0, step: 1 }')
})

test('new Range(1, \'0b11\')', () => {
  assert.equal(outcome(() => new Range(1, '0b11')), 'Range { start: 1, end: 0, step: 1 }')
})

test('new Range(1, \'1e\')', () => {
  assert.equal(outcome(() => new Range(1, '1e')), 'Range { start: 1, end: 1, step: 1 }')
})

test('new Range(1, \'2:6\')', () => {
  assert.equal(outcome(() => new Range(1, '2:6')), 'Range { start: 1, end: 2, step: 1 }')
})

test('new Range(1, \'1/2\')', () => {
  assert.equal(outcome(() => new Range(1, '1/2')), 'Range { start: 1, end: 1, step: 1 }')
})

test('new Range(1, \'Infinityx\')', () => {
  assert.equal(outcome(() => new Range(1, 'Infinityx')), 'Range { start: 1, end: Infinity, step: 1 }')
})

test('new Range(1, \'\')', () => {
  assert.equal(outcome(() => new Range(1, '')), 'throws TypeError: Parameter end must be numeric, not ""')
})

test('new Range(1, \' \')', () => {
  assert.equal(outcome(() => new Range(1, ' ')), 'throws TypeError: Parameter end must be numeric, not " "')
})

test('new Range(1, \'abc\')', () => {
  assert.equal(outcome(() => new Range(1, 'abc')), 'throws TypeError: Parameter end must be numeric, not "abc"')
})

test('new Range(1, \'NaN\')', () => {
  assert.equal(outcome(() => new Range(1, 'NaN')), 'throws TypeError: Parameter end must be numeric, not "NaN"')
})

test('new Range(1, \'infinity\')', () => {
  assert.equal(outcome(() => new Range(1, 'infinity')), 'throws TypeError: Parameter end must be numeric, not "infinity"')
})

test('new Range(1, \'-\')', () => {
  assert.equal(outcome(() => new Range(1, '-')), 'throws TypeError: Parameter end must be numeric, not "-"')
})

test('new Range(1, \'.\')', () => {
  assert.equal(outcome(() => new Range(1, '.')), 'throws TypeError: Parameter end must be numeric, not "."')
})

test('new Range(1, \'\\u0663\')', () => {
  assert.equal(outcome(() => new Range(1, '\u0663')), 'throws TypeError: Parameter end must be numeric, not "٣"')
})

// Range step: strings that are only partly numeric, or not at all

test('new Range(1, 10, \'3px\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '3px')), 'Range { start: 1, end: 10, step: 3 }')
})

test('new Range(1, 10, \'3 4\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '3 4')), 'Range { start: 1, end: 10, step: 3 }')
})

test('new Range(1, 10, \'1,5\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '1,5')), 'Range { start: 1, end: 10, step: 1 }')
})

test('new Range(1, 10, \'1_000\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '1_000')), 'Range { start: 1, end: 10, step: 1 }')
})

test('new Range(1, 10, \'0x10\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '0x10')), 'throws Error: Step must not be zero')
})

test('new Range(1, 10, \'0b11\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '0b11')), 'throws Error: Step must not be zero')
})

test('new Range(1, 10, \'1e\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '1e')), 'Range { start: 1, end: 10, step: 1 }')
})

test('new Range(1, 10, \'2:6\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '2:6')), 'Range { start: 1, end: 10, step: 2 }')
})

test('new Range(1, 10, \'1/2\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '1/2')), 'Range { start: 1, end: 10, step: 1 }')
})

test('new Range(1, 10, \'Infinityx\')', () => {
  assert.equal(outcome(() => new Range(1, 10, 'Infinityx')), 'Range { start: 1, end: 10, step: Infinity }')
})

test('new Range(1, 10, \'\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '')), 'throws TypeError: Parameter step must be numeric, not ""')
})

test('new Range(1, 10, \' \')', () => {
  assert.equal(outcome(() => new Range(1, 10, ' ')), 'throws TypeError: Parameter step must be numeric, not " "')
})

test('new Range(1, 10, \'abc\')', () => {
  assert.equal(outcome(() => new Range(1, 10, 'abc')), 'throws TypeError: Parameter step must be numeric, not "abc"')
})

test('new Range(1, 10, \'NaN\')', () => {
  assert.equal(outcome(() => new Range(1, 10, 'NaN')), 'throws TypeError: Parameter step must be numeric, not "NaN"')
})

test('new Range(1, 10, \'infinity\')', () => {
  assert.equal(outcome(() => new Range(1, 10, 'infinity')), 'throws TypeError: Parameter step must be numeric, not "infinity"')
})

test('new Range(1, 10, \'-\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '-')), 'throws TypeError: Parameter step must be numeric, not "-"')
})

test('new Range(1, 10, \'.\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '.')), 'throws TypeError: Parameter step must be numeric, not "."')
})

test('new Range(1, 10, \'\\u0663\')', () => {
  assert.equal(outcome(() => new Range(1, 10, '\u0663')), 'throws TypeError: Parameter step must be numeric, not "٣"')
})

// Range start: bigints

test('new Range(0n, 10)', () => {
  assert.equal(outcome(() => new Range(0n, 10)), 'Range { start: 0, end: 10, step: 1 }')
})

test('new Range(3n, 10)', () => {
  assert.equal(outcome(() => new Range(3n, 10)), 'Range { start: 3, end: 10, step: 1 }')
})

test('new Range(-3n, 10)', () => {
  assert.equal(outcome(() => new Range(-3n, 10)), 'Range { start: -3, end: 10, step: 1 }')
})

test('new Range(9007199254740993n, 10)', () => {
  assert.equal(outcome(() => new Range(9007199254740993n, 10)), 'Range { start: 9007199254740992, end: 10, step: 1 }')
})

test('new Range(10n ** 30n, 10)', () => {
  assert.equal(outcome(() => new Range(10n ** 30n, 10)), 'Range { start: 1e+30, end: 10, step: 1 }')
})

test('new Range(10n ** 400n, 10)', () => {
  assert.equal(outcome(() => new Range(10n ** 400n, 10)), 'Range { start: Infinity, end: 10, step: 1 }')
})

// Range end: bigints

test('new Range(1, 0n)', () => {
  assert.equal(outcome(() => new Range(1, 0n)), 'Range { start: 1, end: 0, step: 1 }')
})

test('new Range(1, 3n)', () => {
  assert.equal(outcome(() => new Range(1, 3n)), 'Range { start: 1, end: 3, step: 1 }')
})

test('new Range(1, -3n)', () => {
  assert.equal(outcome(() => new Range(1, -3n)), 'Range { start: 1, end: -3, step: 1 }')
})

test('new Range(1, 9007199254740993n)', () => {
  assert.equal(outcome(() => new Range(1, 9007199254740993n)), 'Range { start: 1, end: 9007199254740992, step: 1 }')
})

test('new Range(1, 10n ** 30n)', () => {
  assert.equal(outcome(() => new Range(1, 10n ** 30n)), 'Range { start: 1, end: 1e+30, step: 1 }')
})

test('new Range(1, 10n ** 400n)', () => {
  assert.equal(outcome(() => new Range(1, 10n ** 400n)), 'Range { start: 1, end: Infinity, step: 1 }')
})

// Range step: bigints

test('new Range(1, 10, 0n)', () => {
  assert.equal(outcome(() => new Range(1, 10, 0n)), 'throws Error: Step must not be zero')
})

test('new Range(1, 10, 3n)', () => {
  assert.equal(outcome(() => new Range(1, 10, 3n)), 'Range { start: 1, end: 10, step: 3 }')
})

test('new Range(1, 10, -3n)', () => {
  assert.equal(outcome(() => new Range(1, 10, -3n)), 'Range { start: 1, end: 10, step: -3 }')
})

test('new Range(1, 10, 9007199254740993n)', () => {
  assert.equal(outcome(() => new Range(1, 10, 9007199254740993n)), 'Range { start: 1, end: 10, step: 9007199254740992 }')
})

test('new Range(1, 10, 10n ** 30n)', () => {
  assert.equal(outcome(() => new Range(1, 10, 10n ** 30n)), 'Range { start: 1, end: 10, step: 1e+30 }')
})

test('new Range(1, 10, 10n ** 400n)', () => {
  assert.equal(outcome(() => new Range(1, 10, 10n ** 400n)), 'Range { start: 1, end: 10, step: Infinity }')
})

// Range start: BigNumbers

test('new Range(new BigNumber(3), 10)', () => {
  assert.equal(outcome(() => new Range(new BigNumber(3), 10)), 'Range { start: 3, end: 10, step: 1 }')
})

test('new Range(new BigNumber(\'-2.5\'), 10)', () => {
  assert.equal(outcome(() => new Range(new BigNumber('-2.5'), 10)), 'Range { start: -2.5, end: 10, step: 1 }')
})

test('new Range(new BigNumber(\'0.1234567890123456789012345\'), 10)', () => {
  assert.equal(outcome(() => new Range(new BigNumber('0.1234567890123456789012345'), 10)), 'Range { start: 0.12345678901234568, end: 10, step: 1 }')
})

test('new Range(new BigNumber(\'1e-30\'), 10)', () => {
  assert.equal(outcome(() => new Range(new BigNumber('1e-30'), 10)), 'Range { start: 1e-30, end: 10, step: 1 }')
})

test('new Range(new BigNumber(\'1e500\'), 10)', () => {
  assert.equal(outcome(() => new Range(new BigNumber('1e500'), 10)), 'Range { start: Infinity, end: 10, step: 1 }')
})

test('new Range(new BigNumber(\'1e-500\'), 10)', () => {
  assert.equal(outcome(() => new Range(new BigNumber('1e-500'), 10)), 'Range { start: 0, end: 10, step: 1 }')
})

test('new Range(new BigNumber(Infinity), 10)', () => {
  assert.equal(outcome(() => new Range(new BigNumber(Infinity), 10)), 'Range { start: Infinity, end: 10, step: 1 }')
})

test('new Range(new BigNumber(NaN), 10)', () => {
  assert.equal(outcome(() => new Range(new BigNumber(NaN), 10)), 'throws TypeError: Parameter start must be numeric, not "NaN"')
})

// Range end: BigNumbers

test('new Range(1, new BigNumber(3))', () => {
  assert.equal(outcome(() => new Range(1, new BigNumber(3))), 'Range { start: 1, end: 3, step: 1 }')
})

test('new Range(1, new BigNumber(\'-2.5\'))', () => {
  assert.equal(outcome(() => new Range(1, new BigNumber('-2.5'))), 'Range { start: 1, end: -2.5, step: 1 }')
})

test('new Range(1, new BigNumber(\'0.1234567890123456789012345\'))', () => {
  assert.equal(outcome(() => new Range(1, new BigNumber('0.1234567890123456789012345'))), 'Range { start: 1, end: 0.12345678901234568, step: 1 }')
})

test('new Range(1, new BigNumber(\'1e-30\'))', () => {
  assert.equal(outcome(() => new Range(1, new BigNumber('1e-30'))), 'Range { start: 1, end: 1e-30, step: 1 }')
})

test('new Range(1, new BigNumber(\'1e500\'))', () => {
  assert.equal(outcome(() => new Range(1, new BigNumber('1e500'))), 'Range { start: 1, end: Infinity, step: 1 }')
})

test('new Range(1, new BigNumber(\'1e-500\'))', () => {
  assert.equal(outcome(() => new Range(1, new BigNumber('1e-500'))), 'Range { start: 1, end: 0, step: 1 }')
})

test('new Range(1, new BigNumber(Infinity))', () => {
  assert.equal(outcome(() => new Range(1, new BigNumber(Infinity))), 'Range { start: 1, end: Infinity, step: 1 }')
})

test('new Range(1, new BigNumber(NaN))', () => {
  assert.equal(outcome(() => new Range(1, new BigNumber(NaN))), 'throws TypeError: Parameter end must be numeric, not "NaN"')
})

// Range step: BigNumbers

test('new Range(1, 10, new BigNumber(3))', () => {
  assert.equal(outcome(() => new Range(1, 10, new BigNumber(3))), 'Range { start: 1, end: 10, step: 3 }')
})

test('new Range(1, 10, new BigNumber(\'-2.5\'))', () => {
  assert.equal(outcome(() => new Range(1, 10, new BigNumber('-2.5'))), 'Range { start: 1, end: 10, step: -2.5 }')
})

test('new Range(1, 10, new BigNumber(\'0.1234567890123456789012345\'))', () => {
  assert.equal(outcome(() => new Range(1, 10, new BigNumber('0.1234567890123456789012345'))), 'Range { start: 1, end: 10, step: 0.12345678901234568 }')
})

test('new Range(1, 10, new BigNumber(\'1e-30\'))', () => {
  assert.equal(outcome(() => new Range(1, 10, new BigNumber('1e-30'))), 'Range { start: 1, end: 10, step: 1e-30 }')
})

test('new Range(1, 10, new BigNumber(\'1e500\'))', () => {
  assert.equal(outcome(() => new Range(1, 10, new BigNumber('1e500'))), 'Range { start: 1, end: 10, step: Infinity }')
})

test('new Range(1, 10, new BigNumber(\'1e-500\'))', () => {
  assert.equal(outcome(() => new Range(1, 10, new BigNumber('1e-500'))), 'throws Error: Step must not be zero')
})

test('new Range(1, 10, new BigNumber(Infinity))', () => {
  assert.equal(outcome(() => new Range(1, 10, new BigNumber(Infinity))), 'Range { start: 1, end: 10, step: Infinity }')
})

test('new Range(1, 10, new BigNumber(NaN))', () => {
  assert.equal(outcome(() => new Range(1, 10, new BigNumber(NaN))), 'throws TypeError: Parameter step must be numeric, not "NaN"')
})

// Range start: Fractions

test('new Range(new Fraction(3), 10)', () => {
  assert.equal(outcome(() => new Range(new Fraction(3), 10)), 'Range { start: 3, end: 10, step: 1 }')
})

test('new Range(new Fraction(1, 3), 10)', () => {
  assert.equal(outcome(() => new Range(new Fraction(1, 3), 10)), 'Range { start: 0.3333333333333333, end: 10, step: 1 }')
})

test('new Range(new Fraction(-5, 2), 10)', () => {
  assert.equal(outcome(() => new Range(new Fraction(-5, 2), 10)), 'Range { start: -2.5, end: 10, step: 1 }')
})

test('new Range(new Fraction(0), 10)', () => {
  assert.equal(outcome(() => new Range(new Fraction(0), 10)), 'Range { start: 0, end: 10, step: 1 }')
})

test('new Range(new Fraction(\'0.(3)\'), 10)', () => {
  assert.equal(outcome(() => new Range(new Fraction('0.(3)'), 10)), 'Range { start: 0.3333333333333333, end: 10, step: 1 }')
})

// Range end: Fractions

test('new Range(1, new Fraction(3))', () => {
  assert.equal(outcome(() => new Range(1, new Fraction(3))), 'Range { start: 1, end: 3, step: 1 }')
})

test('new Range(1, new Fraction(1, 3))', () => {
  assert.equal(outcome(() => new Range(1, new Fraction(1, 3))), 'Range { start: 1, end: 0.3333333333333333, step: 1 }')
})

test('new Range(1, new Fraction(-5, 2))', () => {
  assert.equal(outcome(() => new Range(1, new Fraction(-5, 2))), 'Range { start: 1, end: -2.5, step: 1 }')
})

test('new Range(1, new Fraction(0))', () => {
  assert.equal(outcome(() => new Range(1, new Fraction(0))), 'Range { start: 1, end: 0, step: 1 }')
})

test('new Range(1, new Fraction(\'0.(3)\'))', () => {
  assert.equal(outcome(() => new Range(1, new Fraction('0.(3)'))), 'Range { start: 1, end: 0.3333333333333333, step: 1 }')
})

// Range step: Fractions

test('new Range(1, 10, new Fraction(3))', () => {
  assert.equal(outcome(() => new Range(1, 10, new Fraction(3))), 'Range { start: 1, end: 10, step: 3 }')
})

test('new Range(1, 10, new Fraction(1, 3))', () => {
  assert.equal(outcome(() => new Range(1, 10, new Fraction(1, 3))), 'Range { start: 1, end: 10, step: 0.3333333333333333 }')
})

test('new Range(1, 10, new Fraction(-5, 2))', () => {
  assert.equal(outcome(() => new Range(1, 10, new Fraction(-5, 2))), 'Range { start: 1, end: 10, step: -2.5 }')
})

test('new Range(1, 10, new Fraction(0))', () => {
  assert.equal(outcome(() => new Range(1, 10, new Fraction(0))), 'throws Error: Step must not be zero')
})

test('new Range(1, 10, new Fraction(\'0.(3)\'))', () => {
  assert.equal(outcome(() => new Range(1, 10, new Fraction('0.(3)'))), 'Range { start: 1, end: 10, step: 0.3333333333333333 }')
})

// Range start: booleans

test('new Range(true, 10)', () => {
  assert.equal(outcome(() => new Range(true, 10)), 'throws TypeError: Parameter start must be numeric, not "true"')
})

test('new Range(false, 10)', () => {
  assert.equal(outcome(() => new Range(false, 10)), 'throws TypeError: Parameter start must be numeric, not "false"')
})

// Range end: booleans

test('new Range(1, true)', () => {
  assert.equal(outcome(() => new Range(1, true)), 'throws TypeError: Parameter end must be numeric, not "true"')
})

test('new Range(1, false)', () => {
  assert.equal(outcome(() => new Range(1, false)), 'throws TypeError: Parameter end must be numeric, not "false"')
})

// Range step: booleans

test('new Range(1, 10, true)', () => {
  assert.equal(outcome(() => new Range(1, 10, true)), 'throws TypeError: Parameter step must be numeric, not "true"')
})

test('new Range(1, 10, false)', () => {
  assert.equal(outcome(() => new Range(1, 10, false)), 'throws TypeError: Parameter step must be numeric, not "false"')
})

// Range start: arrays

test('new Range([], 10)', () => {
  assert.equal(outcome(() => new Range([], 10)), 'throws TypeError: Parameter start must be numeric, not ""')
})

test('new Range([3], 10)', () => {
  assert.equal(outcome(() => new Range([3], 10)), 'Range { start: 3, end: 10, step: 1 }')
})

test('new Range([3, 4], 10)', () => {
  assert.equal(outcome(() => new Range([3, 4], 10)), 'Range { start: 3, end: 10, step: 1 }')
})

test('new Range([\'5\'], 10)', () => {
  assert.equal(outcome(() => new Range(['5'], 10)), 'Range { start: 5, end: 10, step: 1 }')
})

test('new Range([[6]], 10)', () => {
  assert.equal(outcome(() => new Range([[6]], 10)), 'Range { start: 6, end: 10, step: 1 }')
})

test('new Range([null], 10)', () => {
  assert.equal(outcome(() => new Range([null], 10)), 'throws TypeError: Parameter start must be numeric, not ""')
})

test('new Range([true], 10)', () => {
  assert.equal(outcome(() => new Range([true], 10)), 'throws TypeError: Parameter start must be numeric, not "true"')
})

// Range end: arrays

test('new Range(1, [])', () => {
  assert.equal(outcome(() => new Range(1, [])), 'throws TypeError: Parameter end must be numeric, not ""')
})

test('new Range(1, [3])', () => {
  assert.equal(outcome(() => new Range(1, [3])), 'Range { start: 1, end: 3, step: 1 }')
})

test('new Range(1, [3, 4])', () => {
  assert.equal(outcome(() => new Range(1, [3, 4])), 'Range { start: 1, end: 3, step: 1 }')
})

test('new Range(1, [\'5\'])', () => {
  assert.equal(outcome(() => new Range(1, ['5'])), 'Range { start: 1, end: 5, step: 1 }')
})

test('new Range(1, [[6]])', () => {
  assert.equal(outcome(() => new Range(1, [[6]])), 'Range { start: 1, end: 6, step: 1 }')
})

test('new Range(1, [null])', () => {
  assert.equal(outcome(() => new Range(1, [null])), 'throws TypeError: Parameter end must be numeric, not ""')
})

test('new Range(1, [true])', () => {
  assert.equal(outcome(() => new Range(1, [true])), 'throws TypeError: Parameter end must be numeric, not "true"')
})

// Range step: arrays

test('new Range(1, 10, [])', () => {
  assert.equal(outcome(() => new Range(1, 10, [])), 'throws TypeError: Parameter step must be numeric, not ""')
})

test('new Range(1, 10, [3])', () => {
  assert.equal(outcome(() => new Range(1, 10, [3])), 'Range { start: 1, end: 10, step: 3 }')
})

test('new Range(1, 10, [3, 4])', () => {
  assert.equal(outcome(() => new Range(1, 10, [3, 4])), 'Range { start: 1, end: 10, step: 3 }')
})

test('new Range(1, 10, [\'5\'])', () => {
  assert.equal(outcome(() => new Range(1, 10, ['5'])), 'Range { start: 1, end: 10, step: 5 }')
})

test('new Range(1, 10, [[6]])', () => {
  assert.equal(outcome(() => new Range(1, 10, [[6]])), 'Range { start: 1, end: 10, step: 6 }')
})

test('new Range(1, 10, [null])', () => {
  assert.equal(outcome(() => new Range(1, 10, [null])), 'throws TypeError: Parameter step must be numeric, not ""')
})

test('new Range(1, 10, [true])', () => {
  assert.equal(outcome(() => new Range(1, 10, [true])), 'throws TypeError: Parameter step must be numeric, not "true"')
})

// Range start: objects and functions

test('new Range({}, 10)', () => {
  assert.equal(outcome(() => new Range({}, 10)), 'throws TypeError: Parameter start must be numeric, not "[object Object]"')
})

test('new Range({ valueOf: () => 7 }, 10)', () => {
  assert.equal(outcome(() => new Range({ valueOf: () => 7 }, 10)), 'throws TypeError: Parameter start must be numeric, not "[object Object]"')
})

test('new Range({ toString: () => \'8\' }, 10)', () => {
  assert.equal(outcome(() => new Range({ toString: () => '8' }, 10)), 'Range { start: 8, end: 10, step: 1 }')
})

test('new Range({ toString: () => \'8\', valueOf: () => 7 }, 10)', () => {
  assert.equal(outcome(() => new Range({ toString: () => '8', valueOf: () => 7 }, 10)), 'Range { start: 8, end: 10, step: 1 }')
})

test('new Range({ [Symbol.toPrimitive]: hint => hint === \'string\' ? \'9\' : 7 }, 10)', () => {
  assert.equal(outcome(() => new Range({ [Symbol.toPrimitive]: hint => hint === 'string' ? '9' : 7 }, 10)), 'Range { start: 9, end: 10, step: 1 }')
})

test('new Range(new Number(4), 10)', () => {
  assert.equal(outcome(() => new Range(new Number(4), 10)), 'Range { start: 4, end: 10, step: 1 }')
})

test('new Range(new String(\'4\'), 10)', () => {
  assert.equal(outcome(() => new Range(new String('4'), 10)), 'Range { start: 4, end: 10, step: 1 }')
})

test('new Range(new Date(NaN), 10)', () => {
  assert.equal(outcome(() => new Range(new Date(NaN), 10)), 'throws TypeError: Parameter start must be numeric, not "Invalid Date"')
})

test('new Range(/3/, 10)', () => {
  assert.equal(outcome(() => new Range(/3/, 10)), 'throws TypeError: Parameter start must be numeric, not "/3/"')
})

test('new Range(() => 3, 10)', () => {
  assert.equal(outcome(() => new Range(() => 3, 10)), 'throws TypeError: Parameter start must be numeric, not "() => 3"')
})

test('new Range(new Map([[1, 2]]), 10)', () => {
  assert.equal(outcome(() => new Range(new Map([[1, 2]]), 10)), 'throws TypeError: Parameter start must be numeric, not "[object Map]"')
})

// Range end: objects and functions

test('new Range(1, {})', () => {
  assert.equal(outcome(() => new Range(1, {})), 'throws TypeError: Parameter end must be numeric, not "[object Object]"')
})

test('new Range(1, { valueOf: () => 7 })', () => {
  assert.equal(outcome(() => new Range(1, { valueOf: () => 7 })), 'throws TypeError: Parameter end must be numeric, not "[object Object]"')
})

test('new Range(1, { toString: () => \'8\' })', () => {
  assert.equal(outcome(() => new Range(1, { toString: () => '8' })), 'Range { start: 1, end: 8, step: 1 }')
})

test('new Range(1, { toString: () => \'8\', valueOf: () => 7 })', () => {
  assert.equal(outcome(() => new Range(1, { toString: () => '8', valueOf: () => 7 })), 'Range { start: 1, end: 8, step: 1 }')
})

test('new Range(1, { [Symbol.toPrimitive]: hint => hint === \'string\' ? \'9\' : 7 })', () => {
  assert.equal(outcome(() => new Range(1, { [Symbol.toPrimitive]: hint => hint === 'string' ? '9' : 7 })), 'Range { start: 1, end: 9, step: 1 }')
})

test('new Range(1, new Number(4))', () => {
  assert.equal(outcome(() => new Range(1, new Number(4))), 'Range { start: 1, end: 4, step: 1 }')
})

test('new Range(1, new String(\'4\'))', () => {
  assert.equal(outcome(() => new Range(1, new String('4'))), 'Range { start: 1, end: 4, step: 1 }')
})

test('new Range(1, new Date(NaN))', () => {
  assert.equal(outcome(() => new Range(1, new Date(NaN))), 'throws TypeError: Parameter end must be numeric, not "Invalid Date"')
})

test('new Range(1, /3/)', () => {
  assert.equal(outcome(() => new Range(1, /3/)), 'throws TypeError: Parameter end must be numeric, not "/3/"')
})

test('new Range(1, () => 3)', () => {
  assert.equal(outcome(() => new Range(1, () => 3)), 'throws TypeError: Parameter end must be numeric, not "() => 3"')
})

test('new Range(1, new Map([[1, 2]]))', () => {
  assert.equal(outcome(() => new Range(1, new Map([[1, 2]]))), 'throws TypeError: Parameter end must be numeric, not "[object Map]"')
})

// Range step: objects and functions

test('new Range(1, 10, {})', () => {
  assert.equal(outcome(() => new Range(1, 10, {})), 'throws TypeError: Parameter step must be numeric, not "[object Object]"')
})

test('new Range(1, 10, { valueOf: () => 7 })', () => {
  assert.equal(outcome(() => new Range(1, 10, { valueOf: () => 7 })), 'throws TypeError: Parameter step must be numeric, not "[object Object]"')
})

test('new Range(1, 10, { toString: () => \'8\' })', () => {
  assert.equal(outcome(() => new Range(1, 10, { toString: () => '8' })), 'Range { start: 1, end: 10, step: 8 }')
})

test('new Range(1, 10, { toString: () => \'8\', valueOf: () => 7 })', () => {
  assert.equal(outcome(() => new Range(1, 10, { toString: () => '8', valueOf: () => 7 })), 'Range { start: 1, end: 10, step: 8 }')
})

test('new Range(1, 10, { [Symbol.toPrimitive]: hint => hint === \'string\' ? \'9\' : 7 })', () => {
  assert.equal(outcome(() => new Range(1, 10, { [Symbol.toPrimitive]: hint => hint === 'string' ? '9' : 7 })), 'Range { start: 1, end: 10, step: 9 }')
})

test('new Range(1, 10, new Number(4))', () => {
  assert.equal(outcome(() => new Range(1, 10, new Number(4))), 'Range { start: 1, end: 10, step: 4 }')
})

test('new Range(1, 10, new String(\'4\'))', () => {
  assert.equal(outcome(() => new Range(1, 10, new String('4'))), 'Range { start: 1, end: 10, step: 4 }')
})

test('new Range(1, 10, new Date(NaN))', () => {
  assert.equal(outcome(() => new Range(1, 10, new Date(NaN))), 'throws TypeError: Parameter step must be numeric, not "Invalid Date"')
})

test('new Range(1, 10, /3/)', () => {
  assert.equal(outcome(() => new Range(1, 10, /3/)), 'throws TypeError: Parameter step must be numeric, not "/3/"')
})

test('new Range(1, 10, () => 3)', () => {
  assert.equal(outcome(() => new Range(1, 10, () => 3)), 'throws TypeError: Parameter step must be numeric, not "() => 3"')
})

test('new Range(1, 10, new Map([[1, 2]]))', () => {
  assert.equal(outcome(() => new Range(1, 10, new Map([[1, 2]]))), 'throws TypeError: Parameter step must be numeric, not "[object Map]"')
})

// Range start: values that cannot be converted to a string

test('new Range(Symbol(\'3\'), 10)', () => {
  assert.equal(outcome(() => new Range(Symbol('3'), 10)), 'throws TypeError: Cannot convert a Symbol value to a string')
})

test('new Range(Object.create(null), 10)', () => {
  assert.equal(outcome(() => new Range(Object.create(null), 10)), 'throws TypeError: Cannot read properties of null (reading \'isFraction\')')
})

test('new Range({ toString () { throw new RangeError(\'no string\') } }, 10)', () => {
  assert.equal(outcome(() => new Range({ toString () { throw new RangeError('no string') } }, 10)), 'throws RangeError: no string')
})

test('new Range({ toString: () => ({}), valueOf: () => ({}) }, 10)', () => {
  assert.equal(outcome(() => new Range({ toString: () => ({}), valueOf: () => ({}) }, 10)), 'throws TypeError: Cannot convert object to primitive value')
})

// Range end: values that cannot be converted to a string

test('new Range(1, Symbol(\'3\'))', () => {
  assert.equal(outcome(() => new Range(1, Symbol('3'))), 'throws TypeError: Cannot convert a Symbol value to a string')
})

test('new Range(1, Object.create(null))', () => {
  assert.equal(outcome(() => new Range(1, Object.create(null))), 'throws TypeError: Cannot read properties of null (reading \'isFraction\')')
})

test('new Range(1, { toString () { throw new RangeError(\'no string\') } })', () => {
  assert.equal(outcome(() => new Range(1, { toString () { throw new RangeError('no string') } })), 'throws RangeError: no string')
})

test('new Range(1, { toString: () => ({}), valueOf: () => ({}) })', () => {
  assert.equal(outcome(() => new Range(1, { toString: () => ({}), valueOf: () => ({}) })), 'throws TypeError: Cannot convert object to primitive value')
})

// Range step: values that cannot be converted to a string

test('new Range(1, 10, Symbol(\'3\'))', () => {
  assert.equal(outcome(() => new Range(1, 10, Symbol('3'))), 'throws TypeError: Cannot convert a Symbol value to a string')
})

test('new Range(1, 10, Object.create(null))', () => {
  assert.equal(outcome(() => new Range(1, 10, Object.create(null))), 'throws TypeError: Cannot read properties of null (reading \'isFraction\')')
})

test('new Range(1, 10, { toString () { throw new RangeError(\'no string\') } })', () => {
  assert.equal(outcome(() => new Range(1, 10, { toString () { throw new RangeError('no string') } })), 'throws RangeError: no string')
})

test('new Range(1, 10, { toString: () => ({}), valueOf: () => ({}) })', () => {
  assert.equal(outcome(() => new Range(1, 10, { toString: () => ({}), valueOf: () => ({}) })), 'throws TypeError: Cannot convert object to primitive value')
})

// Range: argument combinations and which error comes first

test('new Range()', () => {
  assert.equal(outcome(() => new Range()), 'Range { start: 0, end: 0, step: 1 }')
})

test('new Range(5)', () => {
  assert.equal(outcome(() => new Range(5)), 'Range { start: 5, end: 0, step: 1 }')
})

test('new Range(null, null, null)', () => {
  assert.equal(outcome(() => new Range(null, null, null)), 'Range { start: 0, end: 0, step: 1 }')
})

test('new Range(undefined, 5, undefined)', () => {
  assert.equal(outcome(() => new Range(undefined, 5, undefined)), 'Range { start: 0, end: 5, step: 1 }')
})

test('new Range(\'a\', \'b\', \'c\')', () => {
  assert.equal(outcome(() => new Range('a', 'b', 'c')), 'throws TypeError: Parameter start must be numeric, not "a"')
})

test('new Range(\'a\', \'b\', 0)', () => {
  assert.equal(outcome(() => new Range('a', 'b', 0)), 'throws Error: Step must not be zero')
})

test('new Range(1, \'b\', \'c\')', () => {
  assert.equal(outcome(() => new Range(1, 'b', 'c')), 'throws TypeError: Parameter end must be numeric, not "b"')
})

test('new Range(\'a\', \'b\')', () => {
  assert.equal(outcome(() => new Range('a', 'b')), 'throws TypeError: Parameter start must be numeric, not "a"')
})

test('new Range(1n, new BigNumber(5), new Fraction(1, 2))', () => {
  assert.equal(outcome(() => new Range(1n, new BigNumber(5), new Fraction(1, 2))), 'Range { start: 1, end: 5, step: 0.5 }')
})

test('new Range(\'1\', \'5\', \'2\')', () => {
  assert.equal(outcome(() => new Range('1', '5', '2')), 'Range { start: 1, end: 5, step: 2 }')
})

test('new Range(1n, 5n, 2n)', () => {
  assert.equal(outcome(() => new Range(1n, 5n, 2n)), 'Range { start: 1, end: 5, step: 2 }')
})

test('new Range(new Fraction(1, 3), new Fraction(4, 3), new Fraction(1, 3))', () => {
  assert.equal(outcome(() => new Range(new Fraction(1, 3), new Fraction(4, 3), new Fraction(1, 3))), 'Range {\n  start: 0.3333333333333333,\n  end: 1.3333333333333333,\n  step: 0.3333333333333333\n}')
})

test('new Range(NaN, NaN, NaN)', () => {
  assert.equal(outcome(() => new Range(NaN, NaN, NaN)), 'throws TypeError: Parameter start must be numeric, not "NaN"')
})

test('new Range(Symbol(\'a\'), Symbol(\'b\'), 0)', () => {
  assert.equal(outcome(() => new Range(Symbol('a'), Symbol('b'), 0)), 'throws TypeError: Cannot convert a Symbol value to a string')
})

test('new Range(1, 5, 2, 9)', () => {
  assert.equal(outcome(() => new Range(1, 5, 2, 9)), 'Range { start: 1, end: 5, step: 2 }')
})

test('Range(0, 10)', () => {
  assert.equal(outcome(() => Range(0, 10)), 'throws SyntaxError: Constructor must be called with the new operator')
})

// Range contents after conversion

test('new Range(\'1\', \'4\').toArray()', () => {
  assert.equal(outcome(() => new Range('1', '4').toArray()), '[ 1, 2, 3 ]')
})

test('new Range(1n, 4n).toArray()', () => {
  assert.equal(outcome(() => new Range(1n, 4n).toArray()), '[ 1, 2, 3 ]')
})

test('new Range(new BigNumber(1), new BigNumber(2), new BigNumber(0.5)).toArray()', () => {
  assert.equal(outcome(() => new Range(new BigNumber(1), new BigNumber(2), new BigNumber(0.5)).toArray()), '[ 1, 1.5 ]')
})

test('new Range(new Fraction(0), new Fraction(1), new Fraction(1, 4)).toArray()', () => {
  assert.equal(outcome(() => new Range(new Fraction(0), new Fraction(1), new Fraction(1, 4)).toArray()), '[ 0, 0.25, 0.5, 0.75 ]')
})

test('new Range(\'4px\', \'1px\', \'-1px\').toArray()', () => {
  assert.equal(outcome(() => new Range('4px', '1px', '-1px').toArray()), '[ 4, 3, 2 ]')
})

test('new Range(\'0.5\', \'3\').map(x => x * 2)', () => {
  assert.equal(outcome(() => new Range('0.5', '3').map(x => x * 2)), '[ 1, 3, 5 ]')
})

test('new Range(\'1\', \'7\', \'2\').toString()', () => {
  assert.equal(outcome(() => new Range('1', '7', '2').toString()), '\'1:2:7\'')
})

test('new Range(\'1\', \'7\', \'2\').toJSON()', () => {
  assert.equal(outcome(() => new Range('1', '7', '2').toJSON()), '{ mathjs: \'Range\', start: 1, end: 7, step: 2 }')
})

test('new Range(\'1\', \'7\', \'2\').min()', () => {
  assert.equal(outcome(() => new Range('1', '7', '2').min()), '1')
})

test('new Range(\'1\', \'7\', \'2\').max()', () => {
  assert.equal(outcome(() => new Range('1', '7', '2').max()), '5')
})

test('new Range(\'7\', \'1\', \'-2\').min()', () => {
  assert.equal(outcome(() => new Range('7', '1', '-2').min()), '3')
})

test('new Range(\'7\', \'1\', \'-2\').max()', () => {
  assert.equal(outcome(() => new Range('7', '1', '-2').max()), '7')
})

// Range.parse: strings

test('Range.parse(\'2:6\')', () => {
  assert.equal(outcome(() => Range.parse('2:6')), 'Range { start: 2, end: 6, step: 1 }')
})

test('Range.parse(\'10:-1:4\')', () => {
  assert.equal(outcome(() => Range.parse('10:-1:4')), 'Range { start: 10, end: 4, step: -1 }')
})

test('Range.parse(\'0:2:11\')', () => {
  assert.equal(outcome(() => Range.parse('0:2:11')), 'Range { start: 0, end: 11, step: 2 }')
})

test('Range.parse(\' 2 : 6 \')', () => {
  assert.equal(outcome(() => Range.parse(' 2 : 6 ')), 'Range { start: 2, end: 6, step: 1 }')
})

test('Range.parse(\'\\t1:\\n5\')', () => {
  assert.equal(outcome(() => Range.parse('\t1:\n5')), 'Range { start: 1, end: 5, step: 1 }')
})

test('Range.parse(\'0.5:0.25:2\')', () => {
  assert.equal(outcome(() => Range.parse('0.5:0.25:2')), 'Range { start: 0.5, end: 2, step: 0.25 }')
})

test('Range.parse(\'.5:5.\')', () => {
  assert.equal(outcome(() => Range.parse('.5:5.')), 'Range { start: 0.5, end: 5, step: 1 }')
})

test('Range.parse(\'+1:+3\')', () => {
  assert.equal(outcome(() => Range.parse('+1:+3')), 'Range { start: 1, end: 3, step: 1 }')
})

test('Range.parse(\'-3:-1\')', () => {
  assert.equal(outcome(() => Range.parse('-3:-1')), 'Range { start: -3, end: -1, step: 1 }')
})

test('Range.parse(\'1e2:1e3\')', () => {
  assert.equal(outcome(() => Range.parse('1e2:1e3')), 'Range { start: 100, end: 1000, step: 1 }')
})

test('Range.parse(\'-0:0\')', () => {
  assert.equal(outcome(() => Range.parse('-0:0')), 'Range { start: 0, end: 0, step: 1 }')
})

test('Range.parse(\'1px:5px\')', () => {
  assert.equal(outcome(() => Range.parse('1px:5px')), 'Range { start: 1, end: 5, step: 1 }')
})

test('Range.parse(\'1:2x:5\')', () => {
  assert.equal(outcome(() => Range.parse('1:2x:5')), 'Range { start: 1, end: 5, step: 2 }')
})

test('Range.parse(\'0x10:5\')', () => {
  assert.equal(outcome(() => Range.parse('0x10:5')), 'Range { start: 0, end: 5, step: 1 }')
})

test('Range.parse(\'1,5:3\')', () => {
  assert.equal(outcome(() => Range.parse('1,5:3')), 'Range { start: 1, end: 3, step: 1 }')
})

test('Range.parse(\'1 2:3 4\')', () => {
  assert.equal(outcome(() => Range.parse('1 2:3 4')), 'Range { start: 1, end: 3, step: 1 }')
})

test('Range.parse(\'0:Infinity\')', () => {
  assert.equal(outcome(() => Range.parse('0:Infinity')), 'Range { start: 0, end: Infinity, step: 1 }')
})

test('Range.parse(\'-Infinity:0\')', () => {
  assert.equal(outcome(() => Range.parse('-Infinity:0')), 'Range { start: -Infinity, end: 0, step: 1 }')
})

test('Range.parse(\'0:Infinity:Infinity\')', () => {
  assert.equal(outcome(() => Range.parse('0:Infinity:Infinity')), 'Range { start: 0, end: Infinity, step: Infinity }')
})

test('Range.parse(\'0:0:5\')', () => {
  assert.equal(outcome(() => Range.parse('0:0:5')), 'throws Error: Step must not be zero')
})

test('Range.parse(\'0:-0:5\')', () => {
  assert.equal(outcome(() => Range.parse('0:-0:5')), 'throws Error: Step must not be zero')
})

test('Range.parse(\'5:5\')', () => {
  assert.equal(outcome(() => Range.parse('5:5')), 'Range { start: 5, end: 5, step: 1 }')
})

test('Range.parse(\'5:1\')', () => {
  assert.equal(outcome(() => Range.parse('5:1')), 'Range { start: 5, end: 1, step: 1 }')
})

test('Range.parse(\'1:1e-400:2\')', () => {
  assert.equal(outcome(() => Range.parse('1:1e-400:2')), 'throws Error: Step must not be zero')
})

test('Range.parse(\'9007199254740993:1e400\')', () => {
  assert.equal(outcome(() => Range.parse('9007199254740993:1e400')), 'Range { start: 9007199254740992, end: Infinity, step: 1 }')
})

test('Range.parse(\'a:4\')', () => {
  assert.equal(outcome(() => Range.parse('a:4')), 'null')
})

test('Range.parse(\'4:a\')', () => {
  assert.equal(outcome(() => Range.parse('4:a')), 'null')
})

test('Range.parse(\'1:a:4\')', () => {
  assert.equal(outcome(() => Range.parse('1:a:4')), 'null')
})

test('Range.parse(\'NaN:4\')', () => {
  assert.equal(outcome(() => Range.parse('NaN:4')), 'null')
})

test('Range.parse(\'1:NaN:4\')', () => {
  assert.equal(outcome(() => Range.parse('1:NaN:4')), 'null')
})

test('Range.parse(\'infinity:4\')', () => {
  assert.equal(outcome(() => Range.parse('infinity:4')), 'null')
})

test('Range.parse(\':\')', () => {
  assert.equal(outcome(() => Range.parse(':')), 'null')
})

test('Range.parse(\':4\')', () => {
  assert.equal(outcome(() => Range.parse(':4')), 'null')
})

test('Range.parse(\'4:\')', () => {
  assert.equal(outcome(() => Range.parse('4:')), 'null')
})

test('Range.parse(\'::\')', () => {
  assert.equal(outcome(() => Range.parse('::')), 'null')
})

test('Range.parse(\'1::4\')', () => {
  assert.equal(outcome(() => Range.parse('1::4')), 'null')
})

test('Range.parse(\' : \')', () => {
  assert.equal(outcome(() => Range.parse(' : ')), 'null')
})

test('Range.parse(\'3\')', () => {
  assert.equal(outcome(() => Range.parse('3')), 'null')
})

test('Range.parse(\'\')', () => {
  assert.equal(outcome(() => Range.parse('')), 'null')
})

test('Range.parse(\'abc\')', () => {
  assert.equal(outcome(() => Range.parse('abc')), 'null')
})

test('Range.parse(\'1:2:3:4\')', () => {
  assert.equal(outcome(() => Range.parse('1:2:3:4')), 'null')
})

test('Range.parse(\'1:2:3:\')', () => {
  assert.equal(outcome(() => Range.parse('1:2:3:')), 'null')
})

test('Range.parse(\'1:2:a:4\')', () => {
  assert.equal(outcome(() => Range.parse('1:2:a:4')), 'null')
})

test('Range.parse(\'-:4\')', () => {
  assert.equal(outcome(() => Range.parse('-:4')), 'null')
})

test('Range.parse(\'true:4\')', () => {
  assert.equal(outcome(() => Range.parse('true:4')), 'null')
})

test('Range.parse(\'null:4\')', () => {
  assert.equal(outcome(() => Range.parse('null:4')), 'null')
})

test('Range.parse(\'1;4\')', () => {
  assert.equal(outcome(() => Range.parse('1;4')), 'null')
})

test('Range.parse(\'\\u0661:4\')', () => {
  assert.equal(outcome(() => Range.parse('\u0661:4')), 'null')
})

// Range.parse: anything else

test('Range.parse()', () => {
  assert.equal(outcome(() => Range.parse()), 'null')
})

test('Range.parse(2)', () => {
  assert.equal(outcome(() => Range.parse(2)), 'null')
})

test('Range.parse(NaN)', () => {
  assert.equal(outcome(() => Range.parse(NaN)), 'null')
})

test('Range.parse(null)', () => {
  assert.equal(outcome(() => Range.parse(null)), 'null')
})

test('Range.parse(undefined)', () => {
  assert.equal(outcome(() => Range.parse(undefined)), 'null')
})

test('Range.parse(3n)', () => {
  assert.equal(outcome(() => Range.parse(3n)), 'null')
})

test('Range.parse(true)', () => {
  assert.equal(outcome(() => Range.parse(true)), 'null')
})

test('Range.parse([\'2:6\'])', () => {
  assert.equal(outcome(() => Range.parse(['2:6'])), 'null')
})

test('Range.parse(new String(\'2:6\'))', () => {
  assert.equal(outcome(() => Range.parse(new String('2:6'))), 'null')
})

test('Range.parse({ toString: () => \'2:6\' })', () => {
  assert.equal(outcome(() => Range.parse({ toString: () => '2:6' })), 'null')
})

test('Range.parse(Symbol(\'2:6\'))', () => {
  assert.equal(outcome(() => Range.parse(Symbol('2:6'))), 'null')
})

test('Range.parse(new Range(2, 6))', () => {
  assert.equal(outcome(() => Range.parse(new Range(2, 6))), 'null')
})

// Range.fromJSON

test('Range.fromJSON({ start: 2, end: 6, step: 2 })', () => {
  assert.equal(outcome(() => Range.fromJSON({ start: 2, end: 6, step: 2 })), 'Range { start: 2, end: 6, step: 2 }')
})

test('Range.fromJSON({ start: 2, end: 6 })', () => {
  assert.equal(outcome(() => Range.fromJSON({ start: 2, end: 6 })), 'Range { start: 2, end: 6, step: 1 }')
})

test('Range.fromJSON({})', () => {
  assert.equal(outcome(() => Range.fromJSON({})), 'Range { start: 0, end: 0, step: 1 }')
})

test('Range.fromJSON({ start: \'2\', end: \'6\', step: \'2\' })', () => {
  assert.equal(outcome(() => Range.fromJSON({ start: '2', end: '6', step: '2' })), 'Range { start: 2, end: 6, step: 2 }')
})

test('Range.fromJSON({ start: null, end: 6, step: null })', () => {
  assert.equal(outcome(() => Range.fromJSON({ start: null, end: 6, step: null })), 'Range { start: 0, end: 6, step: 1 }')
})

test('Range.fromJSON({ start: \'a\', end: 6 })', () => {
  assert.equal(outcome(() => Range.fromJSON({ start: 'a', end: 6 })), 'throws TypeError: Parameter start must be numeric, not "a"')
})

test('Range.fromJSON({ start: 2, end: \'a\' })', () => {
  assert.equal(outcome(() => Range.fromJSON({ start: 2, end: 'a' })), 'throws TypeError: Parameter end must be numeric, not "a"')
})

test('Range.fromJSON({ start: 2, end: 6, step: \'a\' })', () => {
  assert.equal(outcome(() => Range.fromJSON({ start: 2, end: 6, step: 'a' })), 'throws TypeError: Parameter step must be numeric, not "a"')
})

test('Range.fromJSON({ start: 2, end: 6, step: 0 })', () => {
  assert.equal(outcome(() => Range.fromJSON({ start: 2, end: 6, step: 0 })), 'throws Error: Step must not be zero')
})

test('Range.fromJSON({ start: true, end: 6 })', () => {
  assert.equal(outcome(() => Range.fromJSON({ start: true, end: 6 })), 'throws TypeError: Parameter start must be numeric, not "true"')
})

test('Range.fromJSON({ start: [2], end: [6] })', () => {
  assert.equal(outcome(() => Range.fromJSON({ start: [2], end: [6] })), 'Range { start: 2, end: 6, step: 1 }')
})

test('Range.fromJSON({ start: {}, end: 6 })', () => {
  assert.equal(outcome(() => Range.fromJSON({ start: {}, end: 6 })), 'throws TypeError: Parameter start must be numeric, not "[object Object]"')
})

test('Range.fromJSON({ start: 2n, end: new BigNumber(6), step: new Fraction(1, 2) })', () => {
  assert.equal(outcome(() => Range.fromJSON({ start: 2n, end: new BigNumber(6), step: new Fraction(1, 2) })), 'Range { start: 2, end: 6, step: 0.5 }')
})

test('Range.fromJSON(null)', () => {
  assert.equal(outcome(() => Range.fromJSON(null)), 'throws TypeError: Cannot read properties of null (reading \'start\')')
})

test('Range.fromJSON(undefined)', () => {
  assert.equal(outcome(() => Range.fromJSON(undefined)), 'throws TypeError: Cannot read properties of undefined (reading \'start\')')
})

// size

test('new Range().size()', () => {
  assert.equal(outcome(() => new Range().size()), '[ 0 ]')
})

test('new Range(0, 0).size()', () => {
  assert.equal(outcome(() => new Range(0, 0).size()), '[ 0 ]')
})

test('new Range(0, 0, -1).size()', () => {
  assert.equal(outcome(() => new Range(0, 0, -1).size()), '[ 0 ]')
})

test('new Range(2, 6).size()', () => {
  assert.equal(outcome(() => new Range(2, 6).size()), '[ 4 ]')
})

test('new Range(0, 8.1, 2).size()', () => {
  assert.equal(outcome(() => new Range(0, 8.1, 2).size()), '[ 5 ]')
})

test('new Range(0, 7, 2).size()', () => {
  assert.equal(outcome(() => new Range(0, 7, 2).size()), '[ 4 ]')
})

test('new Range(3, -1, -1).size()', () => {
  assert.equal(outcome(() => new Range(3, -1, -1).size()), '[ 4 ]')
})

test('new Range(3, -1.1, -2).size()', () => {
  assert.equal(outcome(() => new Range(3, -1.1, -2).size()), '[ 3 ]')
})

test('new Range(0, 10, -1).size()', () => {
  assert.equal(outcome(() => new Range(0, 10, -1).size()), '[ 0 ]')
})

test('new Range(10, 0).size()', () => {
  assert.equal(outcome(() => new Range(10, 0).size()), '[ 0 ]')
})

test('new Range(0, 1, 0.1).size()', () => {
  assert.equal(outcome(() => new Range(0, 1, 0.1).size()), '[ 10 ]')
})

test('new Range(0, 0.3, 0.1).size()', () => {
  assert.equal(outcome(() => new Range(0, 0.3, 0.1).size()), '[ 3 ]')
})

test('new Range(0, 1, 5e-324).size()', () => {
  assert.equal(outcome(() => new Range(0, 1, 5e-324).size()), '[ Infinity ]')
})

test('new Range(0, 1, 1e-300).size()', () => {
  assert.equal(outcome(() => new Range(0, 1, 1e-300).size()), '[ 9.999999999999999e+299 ]')
})

test('new Range(0, Number.MAX_VALUE).size()', () => {
  assert.equal(outcome(() => new Range(0, Number.MAX_VALUE).size()), '[ 1.7976931348623157e+308 ]')
})

test('new Range(-Number.MAX_VALUE, Number.MAX_VALUE).size()', () => {
  assert.equal(outcome(() => new Range(-Number.MAX_VALUE, Number.MAX_VALUE).size()), '[ Infinity ]')
})

test('new Range(0, Infinity).size()', () => {
  assert.equal(outcome(() => new Range(0, Infinity).size()), '[ Infinity ]')
})

test('new Range(0, -Infinity).size()', () => {
  assert.equal(outcome(() => new Range(0, -Infinity).size()), '[ 0 ]')
})

test('new Range(0, -Infinity, -1).size()', () => {
  assert.equal(outcome(() => new Range(0, -Infinity, -1).size()), '[ Infinity ]')
})

test('new Range(-Infinity, 0).size()', () => {
  assert.equal(outcome(() => new Range(-Infinity, 0).size()), '[ Infinity ]')
})

test('new Range(Infinity, 0, -1).size()', () => {
  assert.equal(outcome(() => new Range(Infinity, 0, -1).size()), '[ Infinity ]')
})

test('new Range(Infinity, Infinity).size()', () => {
  assert.equal(outcome(() => new Range(Infinity, Infinity).size()), '[ 0 ]')
})

test('new Range(-Infinity, -Infinity).size()', () => {
  assert.equal(outcome(() => new Range(-Infinity, -Infinity).size()), '[ 0 ]')
})

test('new Range(-Infinity, Infinity).size()', () => {
  assert.equal(outcome(() => new Range(-Infinity, Infinity).size()), '[ Infinity ]')
})

test('new Range(0, Infinity, Infinity).size()', () => {
  assert.equal(outcome(() => new Range(0, Infinity, Infinity).size()), '[ 0 ]')
})

test('new Range(0, -Infinity, -Infinity).size()', () => {
  assert.equal(outcome(() => new Range(0, -Infinity, -Infinity).size()), '[ 0 ]')
})

test('new Range(-Infinity, Infinity, Infinity).size()', () => {
  assert.equal(outcome(() => new Range(-Infinity, Infinity, Infinity).size()), '[ 0 ]')
})

test('new Range(-Infinity, 5, Infinity).size()', () => {
  assert.equal(outcome(() => new Range(-Infinity, 5, Infinity).size()), '[ 0 ]')
})

test('new Range(0, 10, Infinity).size()', () => {
  assert.equal(outcome(() => new Range(0, 10, Infinity).size()), '[ 0 ]')
})

test('new Range(0, -10, -Infinity).size()', () => {
  assert.equal(outcome(() => new Range(0, -10, -Infinity).size()), '[ 0 ]')
})

test('new Range(0, Infinity, -Infinity).size()', () => {
  assert.equal(outcome(() => new Range(0, Infinity, -Infinity).size()), '[ 0 ]')
})

test('new Range(\'0\', \'4\').size()', () => {
  assert.equal(outcome(() => new Range('0', '4').size()), '[ 4 ]')
})

test('new Range(0n, 4n).size()', () => {
  assert.equal(outcome(() => new Range(0n, 4n).size()), '[ 4 ]')
})

test('new Range(new BigNumber(0), new BigNumber(4)).size()', () => {
  assert.equal(outcome(() => new Range(new BigNumber(0), new BigNumber(4)).size()), '[ 4 ]')
})

test('new Range(new Fraction(0), new Fraction(1), new Fraction(1, 3)).size()', () => {
  assert.equal(outcome(() => new Range(new Fraction(0), new Fraction(1), new Fraction(1, 3)).size()), '[ 3 ]')
})

// min and max where the size is NaN or infinite

test('new Range(0, Infinity, Infinity).min()', () => {
  assert.equal(outcome(() => new Range(0, Infinity, Infinity).min()), 'undefined')
})

test('new Range(0, Infinity, Infinity).max()', () => {
  assert.equal(outcome(() => new Range(0, Infinity, Infinity).max()), 'undefined')
})

test('new Range(0, -Infinity, -Infinity).min()', () => {
  assert.equal(outcome(() => new Range(0, -Infinity, -Infinity).min()), 'undefined')
})

test('new Range(0, -Infinity, -Infinity).max()', () => {
  assert.equal(outcome(() => new Range(0, -Infinity, -Infinity).max()), 'undefined')
})

test('new Range(0, Infinity).min()', () => {
  assert.equal(outcome(() => new Range(0, Infinity).min()), '0')
})

test('new Range(0, Infinity).max()', () => {
  assert.equal(outcome(() => new Range(0, Infinity).max()), 'Infinity')
})

test('new Range(0, -Infinity, -1).min()', () => {
  assert.equal(outcome(() => new Range(0, -Infinity, -1).min()), '-Infinity')
})

test('new Range(0, -Infinity, -1).max()', () => {
  assert.equal(outcome(() => new Range(0, -Infinity, -1).max()), '0')
})

test('new Range(-Infinity, 0).min()', () => {
  assert.equal(outcome(() => new Range(-Infinity, 0).min()), '-Infinity')
})

test('new Range(-Infinity, 0).max()', () => {
  assert.equal(outcome(() => new Range(-Infinity, 0).max()), 'NaN')
})

// size of a range whose properties were assigned afterwards

test('Object.assign(new Range(0, 10), { start: NaN }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: NaN }).size()), '[ 0 ]')
})

test('Object.assign(new Range(0, 10), { end: NaN }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: NaN }).size()), '[ 0 ]')
})

test('Object.assign(new Range(0, 10), { step: NaN }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { step: NaN }).size()), '[ 0 ]')
})

test('Object.assign(new Range(0, 10), { start: undefined }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: undefined }).size()), '[ 0 ]')
})

test('Object.assign(new Range(0, 10), { end: undefined }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: undefined }).size()), '[ 0 ]')
})

test('Object.assign(new Range(0, 10), { step: undefined }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { step: undefined }).size()), '[ 0 ]')
})

test('Object.assign(new Range(0, 10), { start: null }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: null }).size()), '[ 10 ]')
})

test('Object.assign(new Range(0, 10), { end: null }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: null }).size()), '[ 0 ]')
})

test('Object.assign(new Range(0, 10), { step: null }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { step: null }).size()), '[ 0 ]')
})

test('Object.assign(new Range(0, 10), { step: 0 }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { step: 0 }).size()), '[ 0 ]')
})

test('Object.assign(new Range(0, 10), { start: \'2\' }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: '2' }).size()), '[ 8 ]')
})

test('Object.assign(new Range(0, 10), { end: \'7\' }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: '7' }).size()), '[ 7 ]')
})

test('Object.assign(new Range(0, 10), { step: \'2\' }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { step: '2' }).size()), '[ 5 ]')
})

test('Object.assign(new Range(0, 10), { start: \'a\' }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: 'a' }).size()), '[ 0 ]')
})

test('Object.assign(new Range(0, 10), { end: \'a\' }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: 'a' }).size()), '[ 0 ]')
})

test('Object.assign(new Range(0, 10), { step: \'a\' }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { step: 'a' }).size()), '[ 0 ]')
})

test('Object.assign(new Range(0, 10), { start: true }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: true }).size()), '[ 9 ]')
})

test('Object.assign(new Range(0, 10), { end: [3] }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: [3] }).size()), '[ 3 ]')
})

test('Object.assign(new Range(0, 10), { step: {} }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { step: {} }).size()), '[ 0 ]')
})

test('Object.assign(new Range(0, 10), { start: new BigNumber(2) }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: new BigNumber(2) }).size()), '[ 8 ]')
})

test('Object.assign(new Range(0, 10), { step: new BigNumber(2) }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { step: new BigNumber(2) }).size()), '[ 5 ]')
})

test('Object.assign(new Range(0, 10), { end: new Fraction(9, 2) }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: new Fraction(9, 2) }).size()), '[ 5 ]')
})

test('Object.assign(new Range(0, 10), { end: 4n }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: 4n }).size()), 'throws TypeError: Cannot mix BigInt and other types, use explicit conversions')
})

test('Object.assign(new Range(0, 10), { start: 0n, end: 4n, step: 1n }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: 0n, end: 4n, step: 1n }).size()), 'throws TypeError: Cannot convert a BigInt value to a number')
})

test('Object.assign(new Range(0, 10), { start: Symbol(\'a\') }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: Symbol('a') }).size()), 'throws TypeError: Cannot convert a Symbol value to a number')
})

test('Object.assign(new Range(0, 10), { end: Infinity, step: Infinity }).size()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: Infinity, step: Infinity }).size()), '[ 0 ]')
})

// clone

test('new Range(2, 6).clone()', () => {
  assert.equal(outcome(() => new Range(2, 6).clone()), 'Range { start: 2, end: 6, step: 1 }')
})

test('new Range(-0, 6, 0.5).clone()', () => {
  assert.equal(outcome(() => new Range(-0, 6, 0.5).clone()), 'Range { start: 0, end: 6, step: 0.5 }')
})

test('new Range(\'2\', 6n, new BigNumber(2)).clone()', () => {
  assert.equal(outcome(() => new Range('2', 6n, new BigNumber(2)).clone()), 'Range { start: 2, end: 6, step: 2 }')
})

test('new Range(0, Infinity, Infinity).clone()', () => {
  assert.equal(outcome(() => new Range(0, Infinity, Infinity).clone()), 'Range { start: 0, end: Infinity, step: Infinity }')
})

test('Object.assign(new Range(0, 10), { start: NaN }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: NaN }).clone()), 'throws TypeError: Parameter start must be numeric, not "NaN"')
})

test('Object.assign(new Range(0, 10), { end: NaN }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: NaN }).clone()), 'throws TypeError: Parameter end must be numeric, not "NaN"')
})

test('Object.assign(new Range(0, 10), { step: NaN }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { step: NaN }).clone()), 'throws TypeError: Parameter step must be numeric, not "NaN"')
})

test('Object.assign(new Range(0, 10), { start: undefined }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: undefined }).clone()), 'Range { start: 0, end: 10, step: 1 }')
})

test('Object.assign(new Range(0, 10), { end: undefined }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: undefined }).clone()), 'Range { start: 0, end: 0, step: 1 }')
})

test('Object.assign(new Range(0, 10), { step: undefined }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { step: undefined }).clone()), 'Range { start: 0, end: 10, step: 1 }')
})

test('Object.assign(new Range(0, 10), { start: null }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: null }).clone()), 'Range { start: 0, end: 10, step: 1 }')
})

test('Object.assign(new Range(0, 10), { end: null }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: null }).clone()), 'Range { start: 0, end: 0, step: 1 }')
})

test('Object.assign(new Range(0, 10), { step: null }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { step: null }).clone()), 'Range { start: 0, end: 10, step: 1 }')
})

test('Object.assign(new Range(0, 10), { step: 0 }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { step: 0 }).clone()), 'throws Error: Step must not be zero')
})

test('Object.assign(new Range(0, 10), { start: \'2\' }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: '2' }).clone()), 'Range { start: 2, end: 10, step: 1 }')
})

test('Object.assign(new Range(0, 10), { end: \'7\' }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: '7' }).clone()), 'Range { start: 0, end: 7, step: 1 }')
})

test('Object.assign(new Range(0, 10), { step: \'2\' }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { step: '2' }).clone()), 'Range { start: 0, end: 10, step: 2 }')
})

test('Object.assign(new Range(0, 10), { start: \'a\' }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: 'a' }).clone()), 'throws TypeError: Parameter start must be numeric, not "a"')
})

test('Object.assign(new Range(0, 10), { end: \'a\' }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: 'a' }).clone()), 'throws TypeError: Parameter end must be numeric, not "a"')
})

test('Object.assign(new Range(0, 10), { step: \'a\' }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { step: 'a' }).clone()), 'throws TypeError: Parameter step must be numeric, not "a"')
})

test('Object.assign(new Range(0, 10), { start: true }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: true }).clone()), 'throws TypeError: Parameter start must be numeric, not "true"')
})

test('Object.assign(new Range(0, 10), { end: [3] }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: [3] }).clone()), 'Range { start: 0, end: 3, step: 1 }')
})

test('Object.assign(new Range(0, 10), { step: {} }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { step: {} }).clone()), 'throws TypeError: Parameter step must be numeric, not "[object Object]"')
})

test('Object.assign(new Range(0, 10), { start: new BigNumber(2) }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: new BigNumber(2) }).clone()), 'Range { start: 2, end: 10, step: 1 }')
})

test('Object.assign(new Range(0, 10), { step: new BigNumber(2) }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { step: new BigNumber(2) }).clone()), 'Range { start: 0, end: 10, step: 2 }')
})

test('Object.assign(new Range(0, 10), { end: new Fraction(9, 2) }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: new Fraction(9, 2) }).clone()), 'Range { start: 0, end: 4.5, step: 1 }')
})

test('Object.assign(new Range(0, 10), { end: 4n }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: 4n }).clone()), 'Range { start: 0, end: 4, step: 1 }')
})

test('Object.assign(new Range(0, 10), { start: 0n, end: 4n, step: 1n }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: 0n, end: 4n, step: 1n }).clone()), 'Range { start: 0, end: 4, step: 1 }')
})

test('Object.assign(new Range(0, 10), { start: Symbol(\'a\') }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { start: Symbol('a') }).clone()), 'throws TypeError: Cannot convert a Symbol value to a string')
})

test('Object.assign(new Range(0, 10), { end: Infinity, step: Infinity }).clone()', () => {
  assert.equal(outcome(() => Object.assign(new Range(0, 10), { end: Infinity, step: Infinity }).clone()), 'Range { start: 0, end: Infinity, step: Infinity }')
})
