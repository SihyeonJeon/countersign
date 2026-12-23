import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { rename } from 'node:fs/promises'
import { shiftFixture } from './shift-fixture.ts'
import { until } from './workflow-fixture.ts'
import { checks } from '../plug-test/checks.ts'
import type { Records } from '../plug-test/checks.ts'

type Fixture = Awaited<ReturnType<typeof shiftFixture>>
async function finish(f: Fixture) {
  const result = await f.start().finished
  assert.equal(result.code, 0, `${result.output}\n${await f.log().catch(() => '')}`)
}
async function killAt(f: Fixture, file: string) {
  const crew = f.start()
  await until(() => f.text(file), Boolean)
  crew.child.kill('SIGKILL'); await crew.finished
}
// The plug test's own check: no finished step starts again, and one that was cut off is marked as continued.
async function marked(f: Fixture, pulls: number[], cutOff: string[]) {
  const { ok, seen } = checks.find(c => c.name === 'steps')!.run({ events: await f.events(), expected: pulls.map(pull => ({ pull })), kills: cutOff.map(step => ({ step, pull: 1 })) } as unknown as Records)
  assert.ok(ok, seen)
}
const crewFailed = /cannot tell|the crew failed/
const everything = ['comment 1', 'merge 2', 'push 2']
// Pull request 1 changes behaviour, 2 keeps it.
const both = { 1: { change: 'aDiffers' }, 2: { change: 'b' } } as const
// Each carries the other verdict from an earlier review, and a label of somebody else.
const earlier = { 1: ['countersign: kept', 'bug'], 2: ['countersign: changed', 'bug'] }

// GitHub refuses one kind of call every time. `first`: what is true after that start,
// as action, verdict and what is missing.
const labelMissing = (words: string, what = 'the label is still missing') => ({ 1: ['not finished', 'changed', `${what}: GitHub: ${words}`], 2: ['merged', 'kept', `${what}: GitHub: ${words}`] })
const refusals = [
  { name: 'the label, with 404', refuse: { label: 404 }, first: labelMissing('Not Found'), effects: everything, labelled: [], merged: 1 },
  { name: 'the label, with 422', refuse: { label: 422 }, first: labelMissing('Validation Failed'), effects: everything, labelled: [], merged: 1 },
  { name: 'the removal of the earlier label', refuse: { unlabel: 422 }, first: labelMissing('Validation Failed', 'the label of an earlier review is still there'), effects: everything, labelled: ['1', '2'], merged: 1 },
  { name: 'the comment', refuse: { comment: 404 }, first: { 1: ['not finished', 'changed', 'the comment and the label are still missing: GitHub: Not Found'], 2: ['merged', 'kept', undefined] }, effects: ['merge 2', 'push 2'], labelled: ['2'], merged: 1 },
  { name: 'the pull request', refuse: { pull: 404 }, first: { 1: ['not finished', 'changed', 'the label is still missing: GitHub: Not Found'], 2: ['not finished', 'kept', 'stopped at the push: GitHub: Not Found'] }, effects: ['comment 1'], labelled: [], merged: 0 }
]

// The crew itself fails: GitHub's answer is null, which no step expects.
const errors = [
  { name: 'at the label of a merged one', change: 'a', forge: { next: { merge: ['pull', 'pull'] } }, outcome: ['merged', 'kept', 'the crew failed at the label'], effects: ['push 1', 'merge 1'], label: 'kept' },
  { name: 'at a merge that landed', change: 'a', forge: { lost: ['merge'], next: { merge: ['pull'] } }, outcome: ['merged', 'kept', 'the crew failed at the merge'], effects: ['push 1', 'merge 1'], label: 'kept' },
  { name: "at a merge that didn't land", change: 'a', forge: { broken: ['merge', 'merge'] }, outcome: ['not merged', 'kept', 'the crew failed at the merge'], effects: ['push 1', 'comment 1'], label: 'kept', comment: /wasn't merged automatically[^]*Why it wasn't merged: the crew failed at the merge\./ },
  { name: "at a merge that didn't land, and is killed in the last word", change: 'a', stop: 'comment', forge: { broken: ['merge', 'merge'] }, outcome: ['not merged', 'kept', 'the crew failed at the merge'], effects: ['push 1', 'comment 1'], label: 'kept', cutOff: ['merge', 'comment'], comment: /Why it wasn't merged: the crew failed at the merge\./ },
  { name: 'at the comment', change: 'aDiffers', forge: { broken: ['comment', 'comment'] }, outcome: ['commented', 'changed', 'the crew failed at the comment'], effects: ['comment 1'], label: 'changed', comment: /This change alters behaviour/ },
  { name: 'at the comment, in the last word too', change: 'aDiffers', forge: { broken: ['comment', 'comment', 'comment'] }, outcome: ['labelled only', 'changed', 'the crew failed at the comment; no comment on GitHub: '], effects: [], label: 'changed' },
  { name: 'before any verdict', change: 'a', noRef: true, forge: {}, outcome: ['commented', 'cannot tell', 'the crew failed on this one'], effects: ['comment 1'], label: 'cannot tell', comment: /The check itself stopped with an error/ }
] as const

describe('refused by GitHub', { concurrency: 2 }, () => {
for (const { name, refuse, first, effects, labelled, merged } of refusals) test(`${name}, every time: set aside with what is true, and a later start does the rest once`, async t => {
  const f = await shiftFixture(t, both)
  await f.json('forge.json', { ...await f.forge(), labels: earlier, refuse })
  await finish(f)
  const forge = await f.forge(), log = await f.log(), report = await f.text('runs/night/report.md'), ends = log.slice(log.lastIndexOf('published') + 1)
  assert.deepEqual([...forge.effects].sort(), effects); assert.deepEqual(forge.labelled ?? [], labelled)
  assert.doesNotMatch(log, crewFailed); assert.doesNotMatch(report, crewFailed)
  for (const [n, [action, verdict, missing]] of Object.entries(first)) {
    const outcome = await f.outcome(Number(n))
    assert.deepEqual([outcome.action, outcome.verdict, outcome.missing], [action, verdict, missing])
    assert.equal(outcome.mergeCommit, forge.pulls[Number(n) - 1].merged ?? null)
    if (!missing) continue
    const words = `${action === 'merged' ? 'merged' : verdict}; ${missing}`
    assert.equal(outcome.finishedAt, null); assert.ok(outcome.reason.includes(missing))
    assert.ok(ends.includes(`set aside, to be tried again later: ${words}\n`), ends)
    assert.ok(ends.includes(`not finished, a later start tries again: ${words}\n`), ends)
    assert.ok(report.includes(missing), report)
  }
  assert.match(log, new RegExp(`end of the shift: 2 of 2 reviewed, ${merged} merged, 1 changed behaviour`))
  assert.equal(report.includes('1 was merged.'), merged === 1); assert.match(report, /1 changed behaviour/)

  await f.json('forge.json', { ...forge, refuse: {} })
  await finish(f)
  const after = await f.forge(), calls = (await f.text('tirion-calls.jsonl')).split('\n').filter(Boolean).length
  assert.deepEqual([...after.effects].sort(), everything); for (const list of [after.labelled, after.unlabelled]) assert.deepEqual([...list].sort(), ['1', '2'])
  assert.deepEqual(after.labels, { 1: ['bug', 'countersign: changed'], 2: ['bug', 'countersign: kept'] })
  assert.equal(calls, 4) // a claim and a Pinner for each, all in the first start
  for (const [n, action, verdict] of [[1, 'commented', 'changed'], [2, 'merged', 'kept']] as const) {
    const outcome = await f.outcome(n)
    assert.deepEqual([outcome.action, outcome.verdict, outcome.missing], [action, verdict, undefined]); assert.ok(outcome.finishedAt)
    assert.equal(outcome.mergeCommit, after.pulls[n - 1].merged ?? null)
  }
  assert.ok(!(await f.text('runs/night/report.md')).includes('still missing: GitHub: Not Found. A later'))
  await finish(f)
  assert.match(await f.log(), /this shift is finished/); assert.deepEqual((await f.forge()).effects, after.effects)
  await marked(f, [1, 2], [])
})

for (const c of errors) test(`the crew fails twice ${c.name}: the last word agrees with what was reached`, async t => {
  const f = await shiftFixture(t, { 1: { change: c.change, noRef: 'noRef' in c } }, 'stop' in c ? { stop: [c.stop] } : {})
  await f.json('forge.json', { ...await f.forge(), ...c.forge })
  if ('stop' in c) await killAt(f, `stopped-${c.stop}`)
  await finish(f)
  const forge = await f.forge(), outcome = await f.outcome(1), [action, verdict, reason] = c.outcome
  assert.deepEqual([outcome.action, outcome.verdict], [action, verdict]); assert.ok(outcome.reason.startsWith(reason), outcome.reason)
  assert.ok(outcome.finishedAt); assert.equal(outcome.mergeCommit, forge.pulls[0].merged ?? null)
  assert.deepEqual(forge.effects, c.effects); assert.deepEqual(forge.labels, { 1: [`countersign: ${c.label}`] })
  const comments = forge.comments['1'] ?? []
  assert.equal(comments.length, 'comment' in c ? 1 : 0)
  if ('comment' in c) assert.match(comments[0].body, c.comment)
  assert.equal((await f.load('runs/night/test-repo-1/verdict.json')).verdict, verdict)
  await marked(f, [1], 'cutOff' in c ? [...c.cutOff] : [])
})

test('one label: killed before and after the earlier one comes off, and when somebody else removed it', async t => {
  const f = await shiftFixture(t, { 1: { change: 'a' }, 2: { change: 'c' } }, { stop: ['label', 'unlabel'] })
  await f.json('forge.json', { ...await f.forge(), labels: { 1: earlier[2], 2: earlier[2] } })
  for (const [file, labels] of [['stopped-label', [...earlier[2], 'countersign: kept']], ['stopped-unlabel', ['bug', 'countersign: kept']]] as const) {
    await killAt(f, file)
    assert.deepEqual((await f.forge()).labels['1'], labels)
  }
  await f.json('forge.json', { ...await f.forge(), gone: true })
  await finish(f)
  const forge = await f.forge(), one = ['bug', 'countersign: kept']
  assert.deepEqual(forge.labels, { 1: one, 2: one }); assert.deepEqual([forge.labelled, forge.unlabelled], [['1', '2'], ['1']])
  assert.deepEqual(forge.effects, ['push 1', 'merge 1', 'push 2', 'merge 2']); assert.doesNotMatch(await f.log(), /waiting \d|an error in the crew/)
})

test('the repository refused before any verdict: no verdict, and reviewed by a later start', async t => {
  const f = await shiftFixture(t, { 1: { change: 'a' } }), away = `${f.origin}-away`
  await rename(f.origin, away)
  await finish(f)
  const outcome = await f.outcome(1), log = await f.log()
  assert.deepEqual([outcome.action, outcome.verdict], ['not finished', null]); assert.doesNotMatch(log, crewFailed)
  assert.match(log, /set aside without a verdict, to be tried again later: can't fetch the pull request: /)
  await rename(away, f.origin)
  await finish(f)
  assert.equal((await f.outcome(1)).action, 'merged'); assert.deepEqual((await f.forge()).effects, ['push 1', 'merge 1'])
})

test('refused after it waited for SonarQube: not lost, and finished by a later start', async t => {
  const f = await shiftFixture(t, { 1: { change: 'a' } }, { sonar: { held: [1] } })
  await finish(f)
  await f.json('sonar.json', {}); await f.json('forge.json', { ...await f.forge(), labels: {}, labelled: [], refuse: { label: 404 } })
  await finish(f)
  assert.match(await f.log(), /not finished, a later start tries again: merged; the label is still missing: GitHub: Not Found/)
  await f.json('forge.json', { ...await f.forge(), refuse: {} })
  await finish(f)
  const forge = await f.forge()
  assert.deepEqual([forge.effects, forge.labelled], [['push 1', 'merge 1'], ['1']]); assert.equal((await f.outcome(1)).action, 'merged')
})
})
