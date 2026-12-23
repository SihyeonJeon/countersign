// Shared plumbing for the GitHub and SonarQube stand-ins; the crew's checks are real.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { program } from './programs.mjs'
export const sleep = seconds => new Promise(resolve => setTimeout(resolve, seconds * 1000))
export const json = file => JSON.parse(fs.readFileSync(file, 'utf8'))
export function atomic(file, text) {
  const temp = `${file}.${process.pid}.tmp`
  const fd = fs.openSync(temp, 'w', 0o600)
  try { fs.writeFileSync(fd, text); fs.fsyncSync(fd) } finally { fs.closeSync(fd) }
  fs.renameSync(temp, file)
  const dir = fs.openSync(path.dirname(file), 'r')
  try { fs.fsyncSync(dir) } finally { fs.closeSync(dir) }
}
const identity = pid => {
  try {
    const text = execFileSync(program('ps'), ['-p', String(pid), '-o', 'lstart=', '-o', 'stat='], { encoding: 'utf8', env: { LC_ALL: 'C', TZ: 'UTC' }, stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    // R/S changes are scheduling state, not a different owner. Zombies are dead.
    const state = text.lastIndexOf(' ') + 1
    return text.startsWith('Z', state) ? '' : text.slice(0, state).trimEnd()
  } catch { return '' }
}
export async function lock(file, refuse = false) {
  // Lamport bakery tickets avoid the stale-symlink unlink/reacquire race.
  // Each contender only ever updates its own UUID-named, atomically written file.
  fs.mkdirSync(file, { recursive: true })
  const id = `${process.pid}-${randomUUID()}.json`, own = path.join(file, id)
  const owner = { pid: process.pid, identity: identity(process.pid), number: 0 }
  const release = () => { try { fs.unlinkSync(own) } catch (e) { if (e.code !== 'ENOENT') throw e } }
  const contenders = () => fs.readdirSync(file).filter(name => name.endsWith('.json') && name !== id).flatMap(name => {
    const full = path.join(file, name)
    let other
    try { other = json(full) } catch (e) { if (e.code === 'ENOENT') return []; throw e }
    if (!other.identity || identity(other.pid) !== other.identity) {
      try { fs.unlinkSync(full) } catch (e) { if (e.code !== 'ENOENT') throw e }
      return []
    }
    return [{ ...other, id: name }]
  })
  atomic(own, JSON.stringify(owner))
  try {
    owner.number = 1 + Math.max(0, ...contenders().map(other => other.number))
    atomic(own, JSON.stringify(owner))
    for (;;) {
      const blocker = contenders().find(other => other.number === 0 || other.number < owner.number || (other.number === owner.number && other.id < id))
      if (!blocker) return release
      if (refuse) throw new Error(`Session held by live process ${blocker.pid}`)
      await sleep(0.01)
    }
  } catch (e) { release(); throw e }
}
export const git = (dir, ...args) => execFileSync(program('git'), ['--git-dir', path.join(dir, 'github.git'), ...args], { encoding: 'utf8', env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' }, stdio: ['ignore', 'pipe', 'pipe'] }).trim()
export const settings = dir => json(path.join(dir, 'settings.json'))
// How long an answer takes. `held` names single ones, such as "push 1", that take longer,
// so that the plug can be pulled while the crew waits for exactly that one. The settings are
// those read before the answer's effect could be seen: whoever sees it may change them.
export const answerTime = (set, what, usual) => set.held?.[what] ?? set[usual]
export function save(dir, db) {
  atomic(path.join(dir, 'github.json'), JSON.stringify(db, null, 2) + '\n')
  recordLog(dir, db)
}
export function recordLog(dir, db) {
  atomic(path.join(dir, 'github-record.log'), db.events.map(e => `${e.time} ${e.action} PR ${e.pr} ${e.text.replaceAll('\n', ' ').replaceAll('\r', '')}`).join('\n') + (db.events.length ? '\n' : ''))
}
export function event(db, action, pr, text) { db.events.push({ time: new Date().toISOString(), action, pr, text: text.split('\n')[0] }) }
export function recover(dir, db) {
  let changed = false
  if (db.pendingMerge) {
    const pending = db.pendingMerge
    if (git(dir, 'rev-parse', 'refs/heads/main') === pending.sha) finishMerge(db, pending)
    delete db.pendingMerge
    changed = true
  }
  for (const p of db.pulls) {
    const sha = git(dir, 'rev-parse', `refs/heads/${p.head.ref}`)
    if (sha === p.head.sha) continue
    git(dir, 'update-ref', `refs/pull/${p.number}/head`, sha)
    p.head.sha = sha
    event(db, 'push', p.number, sha)
    db.analyses.push({ pr: p.number, sha, due: Date.now() + settings(dir).gateSeconds * 1000 })
    changed = true
  }
  if (changed) save(dir, db)
  else recordLog(dir, db)
}
export function finishMerge(db, pending) {
  const stored = db.pulls.find(p => p.number === pending.pr)
  if (stored.merged) return
  stored.merged = true; stored.state = 'closed'; stored.merged_at = pending.time; stored.merge_commit_sha = pending.sha
  db.merges ??= []; db.merges.push({ pr: pending.pr, sha: pending.sha })
  db.events.push({ time: pending.time, action: 'merge', pr: pending.pr, text: pending.sha })
}
export function pull(dir, db, n) {
  const p = db.pulls.find(p => p.number === Number(n))
  if (!p) throw new Error(`Unknown pull request ${n}`)
  return { ...p, head: { ...p.head, sha: git(dir, 'rev-parse', `refs/heads/${p.head.ref}`) }, base: { ...p.base, sha: git(dir, 'rev-parse', 'refs/heads/main') } }
}
