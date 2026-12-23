import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { constants, existsSync } from 'node:fs'
import { mkdtemp, open, readFile, readdir, rename, writeFile, rm, cp, mkdir } from 'node:fs/promises'
import type { FileHandle } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { buildPractice } from '../plug-test/practice.ts'
import { Forge } from '../src/forge.ts'
import { unclear } from '../src/outside.ts'
import type { Context } from '../src/contracts.ts'
import type { Recovery } from '../src/recovery.ts'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const standin = (name: string) => path.join(root, 'plug-test', name)
async function command(program: string, args: string[], cwd: string, input = '', extra: Record<string, string> = {}) {
  return await new Promise<{ code: number | null; stdout: string; stderr: string }>((resolve, reject) => {
    const child = spawn(program, args, { cwd, env: { ...process.env, ...extra }, stdio: ['pipe', 'pipe', 'pipe'] })
    let stdout = '', stderr = ''
    child.stdout.on('data', chunk => { stdout += chunk }); child.stderr.on('data', chunk => { stderr += chunk })
    child.stdin.on('error', error => { if ((error as NodeJS.ErrnoException).code !== 'EPIPE') reject(error) })
    child.on('error', reject); child.on('close', code => resolve({ code, stdout, stderr })); child.stdin.end(input)
  })
}
async function git(cwd: string, ...args: string[]) {
  const r = await command('git', args, cwd, '', { GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.invalid', GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.invalid' })
  assert.equal(r.code, 0, r.stderr); return r.stdout.trim()
}
async function temporary(t: { after: (fn: () => Promise<void>) => void }) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'countersign-standins-'))
  t.after(() => rm(dir, { recursive: true, force: true })); return dir
}
async function fast(dir: string, gateSeconds = 0) { await writeFile(path.join(dir, 'settings.json'), JSON.stringify({ tirionSeconds: 0.001, gateSeconds, answerSeconds: 0.001 })) }
const load = async (file: string) => JSON.parse(await readFile(file, 'utf8'))

test('practice has reproducible commits and a passing package test', async t => {
  const dir = await temporary(t)
  const a = await buildPractice(path.join(dir, 'a'), 9001), b = await buildPractice(path.join(dir, 'b'), 9002)
  assert.deepEqual(a.pulls.map(p => p.head.sha), b.pulls.map(p => p.head.sha))
  assert.equal(await git(a.dir, '--git-dir', a.repository, 'show-ref'), await git(b.dir, '--git-dir', b.repository, 'show-ref'))
  const r = await command(process.execPath, ['--test', 'test/parcel.test.mjs'], path.join(a.dir, 'parcel'))
  assert.equal(r.code, 0, r.stdout + r.stderr)
  assert.equal((await load(a.targetFile)).gate.url, 'http://127.0.0.1:9001')
  assert.equal((await load(a.shiftFile)).targets[0].target, a.targetFile)
})

test('the crew finds and changes its own comment, not one by somebody else with the same marker', async t => {
  const dir = await temporary(t), f = await buildPractice(dir, 0), mark = '<!-- countersign x -->'
  await fast(dir)
  const { pullRequests } = await load(f.targetFile)
  const forge = (number: number) => new Forge({ root: dir, state: dir, artifacts: dir, pr: `practice/parcel#${number}`, target: { pullRequests } } as unknown as Context, { exec: async (argv: string[], cwd: string, _kind: string, stdin?: string) => {
    const r = await command(argv[0]!, argv.slice(1), cwd, stdin, { COUNTERSIGN_PRACTICE: dir }); return { ...r, exitCode: r.code, timedOut: false }
  } } as unknown as Recovery)
  await forge(2).api('issues/2/comments', 'POST', { body: `ours ${mark}` })
  // A full page by somebody else comes first, so ours is only on the second.
  const db = await load(path.join(dir, 'github.json')), list = db.pulls[1].comments
  for (let i = 0; i < 100; i++) list.unshift({ ...list.at(-1), id: 1000 + i, body: `theirs ${mark}`, user: { login: 'someone' } })
  await writeFile(path.join(dir, 'github.json'), JSON.stringify(db))
  const [own, ...more] = await forge(2).ourComments()
  assert.deepEqual(more, []); assert.equal(own!.body, `ours ${mark}`)
  await forge(2).api(`issues/comments/${own!.databaseId}`, 'PATCH', { body: `updated ${mark}` })
  assert.deepEqual((await forge(2).ourComments()).map(c => c.body), [`updated ${mark}`])
  assert.equal((await load(path.join(dir, 'github.json'))).pulls[1].comments.filter((c: any) => c.body === `theirs ${mark}`).length, 100)
  await assert.rejects(forge(99).ourComments(), error => unclear(error) && /Could not resolve to a PullRequest/.test(String(error)))
})

test('GitHub calls, real merges, moved heads, conflicts, concurrent comments and delayed Sonar results', async t => {
  const dir = await temporary(t), f = await buildPractice(dir, 0)
  // No analysis becomes due by itself here: the test moves its time (see makeDue).
  await fast(dir, 60)
  const gh = async (endpoint: string, method = 'GET', body?: unknown) => {
    const r = await command(process.execPath, [standin('gh.mjs'), 'api', ...(method === 'GET' ? [] : ['-X', method]), `repos/practice/parcel/${endpoint}`, ...(body ? ['--input', '-'] : [])], dir, body ? JSON.stringify(body) : '', { COUNTERSIGN_PRACTICE: dir })
    return { ...r, data: JSON.parse(r.stdout) }
  }
  const pulls = await gh('pulls?state=open&sort=created&direction=asc&per_page=100&page=1')
  assert.equal(pulls.data.length, 8)
  assert.deepEqual((await gh('pulls?state=open&sort=created&direction=asc&per_page=100&page=2')).data, [])
  assert.equal((await gh('pulls/1')).data.head.sha, f.pulls[0]!.head.sha)
  // Recovery must not let simultaneous writers steal one another's new lock.
  await mkdir(path.join(dir, 'github.lock'), { recursive: true })
  await writeFile(path.join(dir, 'github.lock', 'dead-owner.json'), JSON.stringify({ pid: 2147483647, identity: 'dead', number: 0 }))
  await Promise.all(['first\nmore', 'second'].map(body => gh('issues/1/comments', 'POST', { body })))
  const comments = (await gh('issues/1/comments?per_page=100&page=1')).data
  assert.equal(comments.length, 2); assert.equal(new Set(comments.map((c: any) => c.id)).size, 2)
  assert.deepEqual(comments.map((c: any) => c.body).sort(), ['first\nmore', 'second'])
  assert.deepEqual((await gh('issues/1/comments?per_page=100&page=2')).data, [])
  for (let i = 0; i < 2; i++) await gh('issues/1/labels', 'POST', { labels: ['kept'] })
  // Another label comes and goes; removing it once more is GitHub's 404.
  await gh('issues/1/labels', 'POST', { labels: ['countersign: changed'] })
  const unlabel = () => gh(`issues/1/labels/${encodeURIComponent('countersign: changed')}`, 'DELETE')
  assert.deepEqual((await unlabel()).data, [{ name: 'kept' }]); assert.deepEqual((await gh('pulls/1')).data.labels, ['kept'])
  const absent = await unlabel(); assert.equal(absent.code, 1); assert.equal(absent.data.status, '404')
  const merge = (n: number, sha = f.pulls[n - 1]!.head.sha) => gh(`pulls/${n}/merge`, 'PUT', { sha, merge_method: 'merge', commit_title: `Merge PR ${n}`, commit_message: 'Executed evidence' })
  const moved = await merge(1, '0'.repeat(40)); assert.equal(moved.code, 1); assert.equal(moved.data.status, 409)
  const first = await merge(1); assert.equal(first.data.merged, true)
  const third = await merge(3); assert.equal(third.data.merged, true)
  assert.equal((await git(dir, '--git-dir', f.repository, 'rev-list', '--parents', '-n', '1', third.data.sha)).split(' ').length, 3)
  assert.equal((await gh('pulls/3')).data.merged, true)
  const conflict = await merge(7); assert.equal(conflict.code, 1); assert.equal(conflict.data.status, 405)
  assert.equal((await merge(3)).data.sha, third.data.sha)
  assert.equal((await gh('pulls?state=open&sort=created&direction=asc&per_page=100&page=1')).data.length, 6)

  const server = spawn(process.execPath, [path.join(dir, 'sonarqube.mjs'), '--port', '0'], { stdio: ['ignore', 'pipe', 'pipe'] })
  t.after(async () => { server.kill(); await new Promise<void>(resolve => { if (server.exitCode !== null || server.signalCode !== null) resolve(); else server.once('close', () => resolve()) }) })
  const url = await new Promise<string>((resolve, reject) => {
    let output = ''
    server.stdout.on('data', chunk => { output += chunk; const port = output.match(/127\.0\.0\.1:(\d+)/)?.[1]; if (port) resolve(`http://127.0.0.1:${port}`) })
    server.on('error', reject); server.on('exit', code => reject(new Error(`Sonar server exited ${code}`)))
  })
  const get = async (endpoint: string) => { const response = await fetch(url + endpoint); assert.equal(response.status, 200); return await response.json() as any }
  const listing = () => get('/api/project_pull_requests/list?project=parcel')
  const work = path.join(dir, 'parcel')
  await git(work, 'checkout', 'pr-2')
  await mkdir(path.join(work, 'test/countersign'), { recursive: true })
  await cp(standin('answers/1/1/public.test.mjs'), path.join(work, 'test/countersign/pr-2-public.test.mjs'))
  await git(work, 'add', '.'); await git(work, 'commit', '-m', 'Characterize weights with an unused binding')
  const sha = await git(work, 'rev-parse', 'HEAD')
  await git(work, 'push', f.repository, `${sha}:refs/heads/pr-2`)
  assert.equal(await git(work, 'ls-remote', f.repository, 'refs/heads/pr-2'), `${sha}\trefs/heads/pr-2`)
  assert.equal(await git(work, '--git-dir', f.repository, 'rev-parse', 'refs/pull/2/head'), sha)
  const shown = async () => (await listing()).pullRequests.find((p: any) => p.key === '2')
  // Nothing else writes github.json now: the push hook has ended and the server only writes while answering.
  const makeDue = async (pushed: string) => {
    const file = path.join(dir, 'github.json'), db = await load(file)
    const analysis = db.analyses.find((a: any) => a.pr === 2 && a.sha === pushed)
    assert.ok(analysis, 'the push must have scheduled an analysis')
    analysis.due = Date.now() - 1000
    await writeFile(file, JSON.stringify(db))
  }
  assert.equal((await shown()).commit.sha, f.pulls[1]!.head.sha, 'the earlier commit is shown until the analysis is due')
  await makeDue(sha)
  const flawed = await shown()
  assert.equal(flawed.commit.sha, sha); assert.equal(flawed.status.qualityGateStatus, 'ERROR')
  const findings = await get('/api/issues/search?componentKeys=parcel&pullRequest=2&resolved=false&ps=500')
  assert.equal(findings.total, 1); assert.equal(findings.issues[0].rule, 'javascript:S1481'); assert.match(findings.issues[0].component, /pr-2-public/)
  assert.equal((await get('/api/qualitygates/project_status?projectKey=parcel&pullRequest=2')).projectStatus.status, 'ERROR')
  assert.deepEqual((await get('/api/hotspots/search?projectKey=parcel&pullRequest=2&status=TO_REVIEW&ps=500')).hotspots, [])
  await cp(standin('answers/1/2/public.test.mjs'), path.join(work, 'test/countersign/pr-2-public.test.mjs'))
  await git(work, 'add', '.'); await git(work, 'commit', '-m', 'Remove unused binding')
  const repaired = await git(work, 'rev-parse', 'HEAD'); await git(work, 'push', f.repository, `${repaired}:refs/heads/pr-2`)
  assert.equal((await merge(2)).data.status, 409, 'a genuinely moved head must be refused')
  assert.equal((await shown()).commit.sha, sha, 'the flawed commit is shown until the repair is analysed')
  await makeDue(repaired)
  const clean = await shown()
  assert.equal(clean.commit.sha, repaired); assert.equal(clean.status.qualityGateStatus, 'OK')
  assert.equal((await get('/api/issues/search?componentKeys=parcel&pullRequest=2&resolved=false&ps=500')).total, 0)
  assert.equal((await get('/api/qualitygates/project_status?projectKey=parcel&pullRequest=2')).projectStatus.status, 'OK')
  const lines = (await readFile(path.join(dir, 'github-record.log'), 'utf8')).trim().split('\n')
  for (const [action, count] of [['comment', 2], ['label', 2], ['unlabel', 1], ['merge', 2], ['push', 2]] as const) assert.equal(lines.filter(line => line.includes(` ${action} PR `)).length, count)
  assert.ok(lines.every(line => /^\d{4}-.* (push|comment|label|unlabel|merge) PR \d+ .+/.test(line)))
})

test('Tirion refuses a live session and copies the Sonar repair without inventing a verdict', async t => {
  const dir = await temporary(t); await buildPractice(dir, 0)
  await writeFile(path.join(dir, 'settings.json'), JSON.stringify({ tirionSeconds: 600, gateSeconds: 0, answerSeconds: 0 }))
  const work = path.join(dir, 'parcel'), result = path.join(dir, 'answer.json')
  const args = [standin('tirion.mjs'), '--in-process', '--session-id', 'standins-session', '--resume-existing', '--session-storage-dir', path.join(dir, 'sessions'), '--mode', 'build', '--no-subagents', '--format', 'result-json', '--result-file', result, '--timeout', '10', '--prompt', '-']
  const prompt = 'Write test/countersign/pr-1-public.test.mjs and test/countersign/pr-1-direct.test.mjs'
  // The first call holds its session until it is killed, however slow the machine is.
  const first = spawn(process.execPath, args, { cwd: work, env: { ...process.env, TIRION_HOME: dir }, stdio: ['pipe', 'ignore', 'ignore'] })
  const ended = new Promise<void>(resolve => first.once('close', () => resolve()))
  try {
    first.stdin.end(prompt)
    // Its log line comes before the lock, so wait for the numbered ticket itself.
    const locks = path.join(dir, 'sessions/standins-session.lock')
    const held = async () => {
      for (const name of await readdir(locks).catch(() => [])) if (name.endsWith('.json') && (await load(path.join(locks, name))).number > 0) return true
      return false
    }
    while (!await held()) {
      assert.ok(first.exitCode === null && first.signalCode === null, 'Tirion ended without holding its session')
      await new Promise(resolve => setTimeout(resolve, 10))
    }
    const competing = await command(process.execPath, args, work, prompt, { TIRION_HOME: dir })
    assert.notEqual(competing.code, 0); assert.match(competing.stderr, /held by live process/)
  } finally { first.kill('SIGKILL'); await ended }
  // A dead holder's session is taken over.
  await fast(dir)
  assert.equal((await command(process.execPath, args, work, prompt, { TIRION_HOME: dir })).code, 0)
  const publicFile = path.join(work, 'test/countersign/pr-1-public.test.mjs')
  assert.match(await readFile(publicFile, 'utf8'), /const recordedWeight/)
  assert.equal((await command(process.execPath, args, work, prompt + '\nSonarQube: javascript:S1481 unused variable', { TIRION_HOME: dir })).code, 0)
  assert.doesNotMatch(await readFile(publicFile, 'utf8'), /const recordedWeight/)
  const answer = await load(result); assert.equal(answer.exit_classification, 'success'); assert.ok(!('verdict' in answer))
  const calls = (await readFile(path.join(dir, 'tirion-calls.log'), 'utf8')).trim().split('\n').map(line => JSON.parse(line))
  // Killed (started only), refused, first version, repair.
  assert.equal(calls.length, 7); assert.ok(calls.every(c => c.pullRequest === 1 && c.role === 'pinner' && c.started))
  assert.equal(calls.filter(c => c.finished && c.status === 'success').length, 2)
  assert.equal(calls.filter(c => c.finished && c.status === 'failed').length, 1)
})

test('a stand-in takes its waiting time from before its effect can be seen', async t => {
  const dir = await temporary(t), f = await buildPractice(dir, 0), work = path.join(dir, 'parcel'), file = path.join(dir, 'settings.json')
  const db = () => load(path.join(dir, 'github.json')), publicFile = path.join(work, 'test/countersign/pr-1-public.test.mjs')
  await git(dir, '--git-dir', f.repository, 'update-ref', 'refs/heads/pr-2', f.pulls[2]!.head.sha) // a push whose hook hasn't run
  const cases: [name: string, args: string[], input: string, seen: () => Promise<boolean>][] = [
    ['push hook', [path.join(f.repository, 'hooks/pushed.mjs')], '', async () => (await db()).events.some((e: any) => e.action === 'push')],
    ['GitHub', [standin('gh.mjs'), 'api', '-X', 'POST', 'repos/practice/parcel/issues/1/comments', '--input', '-'], '{"body":"x"}', async () => (await db()).events.some((e: any) => e.action === 'comment')],
    ['Tirion', [standin('tirion.mjs'), '--in-process', '--session-id', 'order', '--resume-existing', '--session-storage-dir', path.join(dir, 'sessions'), '--mode', 'build', '--no-subagents', '--format', 'result-json', '--result-file', path.join(dir, 'answer.json'), '--timeout', '10', '--prompt', '-'],
      'Write test/countersign/pr-1-public.test.mjs and test/countersign/pr-1-direct.test.mjs', async () => existsSync(publicFile)]
  ]
  for (const [name, args, input, seen] of cases) {
    // Reading a named pipe waits for its writer, so the stand-in stands still at its first look at the settings.
    await rm(file); assert.equal((await command('mkfifo', [file], dir)).code, 0)
    const child = spawn(process.execPath, args, { cwd: work, env: { ...process.env, TIRION_HOME: dir, COUNTERSIGN_PRACTICE: dir }, stdio: ['pipe', 'ignore', 'inherit'], timeout: 20000 })
    const ended = new Promise<number | null>(resolve => child.once('close', resolve)); child.stdin.end(input)
    let pipe: FileHandle | undefined
    while (!pipe) {
      assert.ok(child.exitCode === null && child.signalCode === null, `${name} ended without reading the settings`)
      pipe = await open(file, constants.O_WRONLY | constants.O_NONBLOCK).catch(error => { if (error.code !== 'ENXIO') throw error; return undefined })
      if (!pipe) await new Promise(resolve => setTimeout(resolve, 10))
    }
    const early = await seen()
    // Whoever looks again from here on would wait ten minutes.
    await writeFile(`${file}.new`, JSON.stringify({ tirionSeconds: 600, gateSeconds: 0, answerSeconds: 600 })); await rename(`${file}.new`, file)
    await pipe.writeFile(JSON.stringify({ tirionSeconds: 0, gateSeconds: 0, answerSeconds: 0 })); await pipe.close()
    assert.equal(await ended, 0, `${name} looked at the settings again`)
    assert.equal(early, false, `${name} showed its effect before it read the settings`); assert.equal(await seen(), true, name)
  }
})

describe('prepared tests go through the real review crew', { concurrency: 3 }, () => {
  for (const [n, expected, level] of [[1, 'kept', null], [2, 'changed', 'public'], [3, 'kept', null], [4, 'out of scope', null], [5, 'changed', 'public'], [6, 'cannot tell', null], [7, 'kept', null], [8, 'changed', 'direct']] as const) {
    test(`PR ${n}: ${expected}${level ? ` at ${level}` : ''}`, async t => {
      const dir = await temporary(t), f = await buildPractice(dir, 0); await fast(dir)
      const target = await load(f.targetFile)
      target.publicTest = target.publicTest.replace('{number}', String(n)); target.directTest = target.directTest.replace('{number}', String(n))
      const file = path.join(dir, `target-${n}.json`); await writeFile(file, JSON.stringify(target))
      const r = await command(process.execPath, [path.join(root, 'src/cli.ts'), 'review', '--target', file, '--state', path.join(dir, 'state'), '--run', 'standins', `practice/parcel#${n}`], dir, '', { TIRION_HOME: dir })
      assert.equal(r.code, 0, r.stderr + r.stdout)
      const verdict = await load(path.join(dir, `runs/standins/practice-parcel-${n}/verdict.json`))
      assert.equal(verdict.verdict, expected, JSON.stringify(verdict))
      if (level) {
        assert.ok(verdict.failures.some((f: any) => f.level === level))
        if (level === 'direct') assert.ok(verdict.failures.every((f: any) => f.level === 'direct'))
      } else if (expected === 'kept') assert.deepEqual(verdict.evidence.present.sort(), ['direct', 'public'])
      else if (n === 6) {
        const calls = (await readFile(path.join(dir, 'tirion-calls.log'), 'utf8')).trim().split('\n').map(line => JSON.parse(line))
        assert.equal(calls.filter(c => c.role === 'pinner' && c.finished).length, 3)
        assert.match(verdict.reason, /tests didn't execute/)
      }
      if (n === 1) {
        const calls = await readFile(path.join(dir, 'tirion-calls.log'), 'utf8')
        const again = await command(process.execPath, [path.join(root, 'src/cli.ts'), 'review', '--target', file, '--state', path.join(dir, 'state'), '--run', 'standins', 'practice/parcel#1'], dir, '', { TIRION_HOME: dir })
        assert.equal(again.code, 0, again.stderr)
        assert.equal(await readFile(path.join(dir, 'tirion-calls.log'), 'utf8'), calls)
      }
    })
  }
})
