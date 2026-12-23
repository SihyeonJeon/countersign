// Do the values stay equal? For the merges in README.md whose tests missed a fault of today's rules.
//   node runs/night/note/same-results.mjs        all of them
//   node runs/night/note/same-results.mjs 14     only #14
import { inspect } from 'node:util'

const asked = process.argv[2]
const show = (title, rows) => { console.log(`\n${title}`); console.table(rows) }
const result = (f, x) => { try { return f(x) } catch (e) { return `throws ${e.name}` } }
const same = (...all) => all.every(one => Object.is(one, all[0])) ? 'yes' : 'NO'

const values = [1, -2.5, Number.MAX_VALUE, 0, -0, NaN, Infinity, -Infinity, '7', '', 'abc', 'NaN', null, undefined, 5n, { valueOf: () => 3 }, Symbol('s')]
const compare = (before, after, fault) => values.map(x => {
  const [old, now, planted] = [before, after, fault].map(f => result(f, x))
  return { value: inspect(x), old, new: now, 'old = new': same(old, now), 'with the fault': planted, 'fault changes it': same(old, planted) === 'yes' ? 'no' : 'YES' }
})

if (!asked || ['14', '52'].includes(asked)) {
  show('#14, #52  src/json/replacer.js:21  fault: `|| isNaN(value)` left out', compare(
    value => typeof value === 'number' && (!Number.isFinite(value) || isNaN(value)),
    value => typeof value === 'number' && (!Number.isFinite(value) || Number.isNaN(value)),
    value => typeof value === 'number' && !Number.isFinite(value)))
}
if (!asked || ['28', '64'].includes(asked)) {
  show('#28, #64  src/type/fraction/function/fraction.js:55  fault: `|| isNaN(x)` left out', compare(
    x => !Number.isFinite(x) || isNaN(x),
    x => !Number.isFinite(x) || Number.isNaN(x),
    x => !Number.isFinite(x)))
}

// erf(y) for 4 < y < 2 ** 53, as in erf.js: 1 - erfc3(y). `divisor` is the number on line 125.
const P = [3.05326634961232344e-1, 3.60344899949804439e-1, 1.25781726111229246e-1, 1.60837851487422766e-2, 6.58749161529837803e-4, 1.63153871373020978e-2]
const Q = [2.56852019228982242, 1.87295284992346047, 5.27905102951428412e-1, 6.05183413124413191e-2, 2.33520497626869185e-3]
function erf (y, divisor) {
  let ysq = 1 / (y * y), xnum = P[5] * ysq, xden = ysq
  for (let i = 0; i < 4; i++) { xnum = (xnum + P[i]) * ysq; xden = (xden + Q[i]) * ysq }
  const part = (5.6418958354775628695e-1 - ysq * (xnum + P[4]) / (xden + Q[4])) / y
  ysq = parseInt(y * 16) / divisor
  return 1 - Math.exp(-ysq * ysq) * Math.exp(-(y - ysq) * (y + ysq)) * part
}

if (!asked || ['46', '53'].includes(asked)) {
  console.log('\n#46, #53  src/function/special/erf.js:99 and 125')
  console.log('parseInt === Number.parseInt:', parseInt === Number.parseInt)
  const steps = 400_000
  let differ = 0
  for (let i = 1; i <= steps; i++) if (erf(4 + 2 * i / steps, 16) !== erf(4 + 2 * i / steps, 17)) differ++
  console.log(`line 125, / 16 against / 17: ${steps} even steps from 4 to 6, ${differ} differ`)
  show('line 125, single values, the first four from a finer search', [4.019710061666666, 4.122729341666667, 4.135557011666666, 4.218760556666667, 5].map(y =>
    ({ y, '/ 16': erf(y, 16), '/ 17': erf(y, 17), 'fault changes it': erf(y, 16) === erf(y, 17) ? 'no' : 'YES' })))
}
