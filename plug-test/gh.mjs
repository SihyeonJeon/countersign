#!/usr/bin/env node
// Replaces GitHub only; the Countersign crew and all its checks remain real.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { lock, json, settings, git, save, event, pull, answerTime, sleep, recover, finishMerge } from './common.mjs'
import { program } from './programs.mjs'
const dir = process.env.COUNTERSIGN_PRACTICE
if (!dir) throw new Error('COUNTERSIGN_PRACTICE must name the practice folder')
let input = ''; for await (const chunk of process.stdin) input += chunk
const args = process.argv.slice(2)
if (args.shift() !== 'api') throw new Error('Only gh api is supported')
const method = args.includes('-X') ? args[args.indexOf('-X') + 1] : 'GET'
const us = 'countersign-practice[bot]' // a GitHub App, as in real use: it has no account to ask for
const graphql = args[0] === 'graphql', field = name => args.find(a => a.startsWith(`${name}=`))?.slice(name.length + 1)
if (graphql && (!field('query')?.includes('viewerDidAuthor') || field('o') !== 'practice' || field('r') !== 'parcel')) throw new Error('Unsupported query')
const endpoint = graphql ? `repos/practice/parcel/issues/${field('n')}` : args.find(a => a.startsWith('repos/'))
const commentId = Number(/^repos\/practice\/parcel\/issues\/comments\/(\d+)$/.exec(endpoint)?.[1])
const match = commentId ? [] : endpoint?.match(/^repos\/practice\/parcel\/(pulls|issues)(?:\/(\d+)(?:\/(comments|labels|merge)(?:(?<=\/labels)\/([^/?]+))?)?)?(?:\?(.*))?$/)
if (!match) throw new Error(`Unsupported endpoint ${endpoint}`)
const [, resource, number, operation, name, query] = match
const body = input ? JSON.parse(input) : {}, page = Number(new URLSearchParams(query).get('page') ?? 1)
const release = await lock(path.join(dir, 'github.lock'))
let changed = false, result, done = '', set
try {
  set = settings(dir) // before the effect is there to be seen
  const db = json(path.join(dir, 'github.json')); recover(dir, db)
  const stored = number ? db.pulls.find(p => p.number === Number(number)) : undefined
  const p = stored || !graphql && number ? pull(dir, db, number) : undefined
  if (graphql && !stored) {
    result = { data: { repository: { pullRequest: null } }, errors: [{ type: 'NOT_FOUND', message: `Could not resolve to a PullRequest with the number of ${number}.` }] }; process.exitCode = 1
  } else if (graphql) {
    const start = Number(field('after') ?? 0), end = start + 100
    result = { data: { repository: { pullRequest: { comments: { pageInfo: { hasNextPage: end < stored.comments.length, endCursor: String(end) },
      nodes: stored.comments.slice(start, end).map(c => ({ databaseId: c.id, viewerDidAuthor: c.user.login === us, body: c.body, url: c.html_url, createdAt: c.created_at, updatedAt: c.updated_at })) } } } } }
  } else if (commentId) {
    if (method !== 'PATCH') throw new Error(`Unsupported call ${method} ${endpoint}`)
    const owner = db.pulls.find(p => p.comments.some(c => c.id === commentId)); result = owner?.comments.find(c => c.id === commentId)
    if (!result) { result = { message: 'Not Found', status: '404' }; process.exitCode = 1 }
    else { result.body = body.body; result.updated_at = new Date().toISOString(); event(db, 'comment-update', owner.number, body.body); changed = true }
  } else if (method === 'GET' && resource === 'pulls' && !number) result = page === 1 ? db.pulls.filter(p => p.state === 'open').map(p => pull(dir, db, p.number)) : []
  else if (method === 'GET' && resource === 'pulls' && !operation) result = p
  else if (method === 'GET' && resource === 'issues' && operation === 'comments') result = stored.comments.slice((page - 1) * 100, page * 100)
  else if (method === 'POST' && resource === 'issues' && operation === 'comments') {
    const id = 1 + db.pulls.reduce((n, p) => n + p.comments.length, 0)
    const time = new Date().toISOString()
    result = { id, body: body.body, html_url: `${p.html_url}#issuecomment-${id}`, user: { login: us }, created_at: time, updated_at: time }
    stored.comments.push(result); event(db, 'comment', p.number, body.body); changed = true
  } else if (method === 'DELETE' && resource === 'issues' && name) {
    const label = decodeURIComponent(name), at = stored.labels.indexOf(label)
    if (at < 0) { result = { message: 'Label does not exist', status: '404' }; process.exitCode = 1 }
    else { stored.labels.splice(at, 1); event(db, 'unlabel', p.number, label); changed = true; result = stored.labels.map(name => ({ name })) }
  } else if (method === 'POST' && resource === 'issues' && operation === 'labels' && !name) {
    for (const label of body.labels) if (!stored.labels.includes(label)) { stored.labels.push(label); event(db, 'label', p.number, label); changed = true }
    result = stored.labels.map(name => ({ name }))
  } else if (method === 'PUT' && resource === 'pulls' && operation === 'merge') {
    if (body.merge_method !== 'merge') throw new Error('Only merge commits are supported')
    if (body.sha !== p.head.sha) { result = { message: 'Head branch was modified', status: 409 }; process.exitCode = 1 }
    else if (stored.merged) result = { sha: stored.merge_commit_sha, merged: true, message: 'Already merged' }
    else {
      const work = fs.mkdtempSync(path.join(os.tmpdir(), 'parcel-merge-'))
      const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'Countersign', GIT_AUTHOR_EMAIL: 'countersign@example.invalid', GIT_COMMITTER_NAME: 'Countersign', GIT_COMMITTER_EMAIL: 'countersign@example.invalid' }
      const run = (...args) => execFileSync(program('git'), args, { cwd: work, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
      try {
        run('clone', '--quiet', path.join(dir, 'github.git'), '.')
        try { run('merge', '--no-ff', p.head.sha, '-m', body.commit_title || p.title, '-m', body.commit_message || '') }
        catch { result = { message: 'Pull request is not mergeable', status: 405 }; process.exitCode = 1 }
        if (!result) {
          const sha = run('rev-parse', 'HEAD')
          git(dir, 'fetch', '--quiet', work, sha)
          const pending = { pr: p.number, sha, base: p.base.sha, head: p.head.sha, time: new Date().toISOString() }
          db.pendingMerge = pending; save(dir, db)
          try {
            execFileSync(program('git'), ['--git-dir', path.join(dir, 'github.git'), 'update-ref', '--stdin'], { env, input: `start\nverify refs/heads/${p.head.ref} ${p.head.sha}\nupdate refs/heads/main ${sha} ${p.base.sha}\nprepare\ncommit\n`, stdio: ['pipe', 'pipe', 'pipe'] })
            finishMerge(db, pending); changed = true
            result = { sha, merged: true, message: 'Pull request successfully merged' }
          } catch {
            result = { message: 'Head or base branch was modified', status: 409 }; process.exitCode = 1
          }
          delete db.pendingMerge; save(dir, db)
        }
      } finally { fs.rmSync(work, { recursive: true, force: true }) }
    }
  } else throw new Error(`Unsupported call ${method} ${endpoint}`)
  if (changed) { save(dir, db); const { action, pr } = db.events.at(-1); done = `${action} ${pr}` }
} finally { release() }
if (changed) await sleep(answerTime(set, done, 'answerSeconds'))
console.log(JSON.stringify(result))
