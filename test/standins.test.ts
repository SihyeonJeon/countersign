import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, rm, cp, mkdir } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { buildPractice } from '../plug-test/practice.ts'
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

test('GitHub calls, real merges, moved heads, conflicts, concurrent comments and delayed Sonar results', async t => {
  const dir = await temporary(t), f = await buildPractice(dir, 0)
  await fast(dir, 0.15)
  const gh = async (endpoint: string, method = 'GET', body?: unknown) => {
    const r = await command(process.execPath, [standin('gh.mjs'), 'api', ...(method === 'GET' ? [] : ['-X', method]), `repos/practice/parcel/${endpoint}`, ...(body ? ['--input', '-'] : [])], dir, body ? JSON.stringify(body) : '', { COUNTERSIGN_PRACTICE: dir })
    return { ...r, data: JSON.parse(r.stdout) }
  }
  const pulls = await gh('pulls?state=open&sort=created&direction=asc&per_page=100&page=1')
  assert.equal(pulls.data.length, 8)
  assert.deepEqual((await gh('pulls?state=open&sort=created&direction=asc&per_page=100&page=2')).data, [])
  assert.equal((await gh('pulls/1')).data.head.sha, f.pulls[0]!.head.sha)
  await Promise.all(['first\nmore', 'second'].map(body => gh('issues/1/comments', 'POST', { body })))
  const comments = (await gh('issues/1/comments?per_page=100&page=1')).data
  assert.equal(comments.length, 2); assert.equal(new Set(comments.map((c: any) => c.id)).size, 2)
  assert.deepEqual((await gh('issues/1/comments?per_page=100&page=2')).data, [])
  for (let i = 0; i < 2; i++) await gh('issues/1/labels', 'POST', { labels: ['kept'] })
  const merge = (n: number, sha = f.pulls[n - 1]!.head.sha) => gh(`pulls/${n}/merge`, 'PUT', { sha, merge_method: 'merge', commit_title: `Merge PR ${n}`, commit_message: 'Executed evidence' })
  const moved = await merge(1, '0'.repeat(40)); assert.equal(moved.code, 1); assert.equal(moved.data.status, 409)
  const first = await merge(1); assert.equal(first.data.merged, true)
  const third = await merge(3); assert.equal(third.data.merged, true)
  assert.equal((await git(dir, '--git-dir', f.repository, 'rev-list', '--parents', '-n', '1', third.data.sha)).split(' ').length, 3)
  assert.equal((await gh('pulls/3')).data.merged, true)
  const conflict = await merge(7); assert.equal(conflict.code, 1); assert.equal(conflict.data.status, 405)
  assert.equal((await merge(3)).data.sha, third.data.sha)
  assert.equal((await gh('pulls?state=open&sort=created&direction=asc&per_page=100&page=1')).data.length, 6)

  const server = spawn(process.execPath, [standin('sonarqube.mjs'), '--dir', dir, '--port', '0'], { stdio: ['ignore', 'pipe', 'pipe'] })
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
  assert.notEqual((await listing()).pullRequests.find((p: any) => p.key === '2').commit.sha, sha)
  const waitFor = async (expected: string) => {
    const deadline = Date.now() + 3000
    while (Date.now() < deadline) { const p = (await listing()).pullRequests.find((p: any) => p.key === '2'); if (p.commit.sha === expected) return p; await new Promise(resolve => setTimeout(resolve, 10)) }
    throw new Error('Sonar analysis did not follow push')
  }
  assert.equal((await waitFor(sha)).status.qualityGateStatus, 'ERROR')
  const findings = await get('/api/issues/search?componentKeys=parcel&pullRequest=2&resolved=false&ps=500')
  assert.equal(findings.total, 1); assert.equal(findings.issues[0].rule, 'javascript:S1481'); assert.match(findings.issues[0].component, /pr-2-public/)
  assert.equal((await get('/api/qualitygates/project_status?projectKey=parcel&pullRequest=2')).projectStatus.status, 'ERROR')
  assert.deepEqual((await get('/api/hotspots/search?projectKey=parcel&pullRequest=2&status=TO_REVIEW&ps=500')).hotspots, [])
  await cp(standin('answers/1/2/public.test.mjs'), path.join(work, 'test/countersign/pr-2-public.test.mjs'))
  await git(work, 'add', '.'); await git(work, 'commit', '-m', 'Remove unused binding')
  const repaired = await git(work, 'rev-parse', 'HEAD'); await git(work, 'push', f.repository, `${repaired}:refs/heads/pr-2`)
  assert.equal((await merge(2)).data.status, 409, 'a genuinely moved head must be refused')
  assert.equal((await waitFor(repaired)).status.qualityGateStatus, 'OK')
  assert.equal((await get('/api/issues/search?componentKeys=parcel&pullRequest=2&resolved=false&ps=500')).total, 0)
  assert.equal((await get('/api/qualitygates/project_status?projectKey=parcel&pullRequest=2')).projectStatus.status, 'OK')
  const lines = (await readFile(path.join(dir, 'github-record.log'), 'utf8')).trim().split('\n')
  for (const [action, count] of [['comment', 2], ['label', 1], ['merge', 2], ['push', 2]] as const) assert.equal(lines.filter(line => line.includes(` ${action} PR `)).length, count)
  assert.ok(lines.every(line => /^\d{4}-.* (push|comment|label|merge) PR \d+ .+/.test(line)))
})

test('Tirion refuses a live session and copies the Sonar repair without inventing a verdict', async t => {
  const dir = await temporary(t); await buildPractice(dir, 0)
  await writeFile(path.join(dir, 'settings.json'), JSON.stringify({ tirionSeconds: 0.15, gateSeconds: 0, answerSeconds: 0 }))
  const work = path.join(dir, 'parcel'), result = path.join(dir, 'answer.json')
  const args = [standin('tirion.mjs'), '--in-process', '--session-id', 'standins-session', '--resume-existing', '--session-storage-dir', path.join(dir, 'sessions'), '--mode', 'build', '--no-subagents', '--format', 'result-json', '--result-file', result, '--timeout', '10', '--prompt', '-']
  const prompt = 'Write test/countersign/pr-1-public.test.mjs and test/countersign/pr-1-direct.test.mjs'
  const first = command(process.execPath, args, work, prompt, { TIRION_HOME: dir })
  const deadline = Date.now() + 3000
  while (!(await readFile(path.join(dir, 'tirion-calls.log'), 'utf8').catch(() => ''))) {
    assert.ok(Date.now() < deadline, 'Tirion never started'); await new Promise(resolve => setTimeout(resolve, 5))
  }
  const competing = await command(process.execPath, args, work, prompt, { TIRION_HOME: dir })
  assert.notEqual(competing.code, 0); assert.match(competing.stderr, /held by live process/)
  assert.equal((await first).code, 0)
  const publicFile = path.join(work, 'test/countersign/pr-1-public.test.mjs')
  assert.match(await readFile(publicFile, 'utf8'), /const recordedWeight/)
  await fast(dir)
  assert.equal((await command(process.execPath, args, work, prompt + '\nSonarQube: javascript:S1481 unused variable', { TIRION_HOME: dir })).code, 0)
  assert.doesNotMatch(await readFile(publicFile, 'utf8'), /const recordedWeight/)
  const answer = await load(result); assert.equal(answer.exit_classification, 'success'); assert.ok(!('verdict' in answer))
  const calls = (await readFile(path.join(dir, 'tirion-calls.log'), 'utf8')).trim().split('\n').map(line => JSON.parse(line))
  assert.equal(calls.length, 4); assert.ok(calls.every(c => c.pullRequest === 1 && c.role === 'pinner' && c.started)); assert.equal(calls.filter(c => c.finished).length, 2)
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
        assert.match(verdict.reason, /tests did not execute/)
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
