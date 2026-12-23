// GitHub for the shift tests: `node fake-forge.mjs FOLDER api|git ...`. State is in
// forge.json, the repository is real Git. `stop` hangs a call after its effect
// landed and before it answers, which is where the tests kill the crew.
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { program } from '../plug-test/programs.mjs'
const [folder, mode, ...args] = process.argv.slice(2)
const file = path.join(folder, 'forge.json'), origin = path.join(folder, 'origin')
const db = JSON.parse(readFileSync(file, 'utf8'))
const env = { ...process.env, GIT_AUTHOR_NAME: 'Fake', GIT_AUTHOR_EMAIL: 'fake@example.invalid', GIT_COMMITTER_NAME: 'Fake', GIT_COMMITTER_EMAIL: 'fake@example.invalid' }
const git = (...argv) => execFileSync(program('git'), argv, { cwd: origin, encoding: 'utf8', env }).trim()
const find = n => db.pulls.find(p => p.number === Number(n))
const answer = p => ({ number: p.number, title: p.title, body: '', state: p.merged ? 'closed' : 'open', merged: !!p.merged, merge_commit_sha: p.merged ?? null, html_url: 'https://example.invalid/' + p.number, labels: (db.labels[p.number] ?? []).map(name => ({ name })),
  head: { ref: p.branch, sha: git('rev-parse', p.branch), repo: { full_name: 'test/repo' } }, base: { ref: 'base', sha: git('rev-parse', 'base') } })
let effect, output = ''
db.calls.push([process.env.TEST_PREFIX_SEEN ?? '', mode, ...args.slice(0, 5)].join(' ').trim())
if (mode === 'git') {
  if (!['push', 'ls-remote', 'fetch'].includes(args[0])) throw new Error(`unexpected git call ${args}`)
  output = execFileSync(program('git'), args, { encoding: 'utf8' }).trimEnd()
  const branch = args[0] === 'push' && args[2].split(':refs/heads/')[1], p = db.pulls.find(p => p.branch === branch)
  if (p) { git('update-ref', `refs/pull/${p.number}/head`, branch); db.effects.push(`push ${p.number}`); effect = 'push' }
} else {
  const endpoint = args.find(a => a === 'user' || a.startsWith('repos/test/repo/')).replace('repos/test/repo/', ''), n = /^(?:pulls|issues)\/(\d+)/.exec(endpoint)?.[1]
  let body
  if (args.includes('--input')) { let text = ''; for await (const chunk of process.stdin) text += chunk; body = JSON.parse(text) }
  if (endpoint === 'user') output = { login: 'crew' }
  else if (args.includes('PATCH')) {
    const [number, list] = Object.entries(db.comments).find(([, list]) => list.some(c => `issues/comments/${c.id}` === endpoint))
    output = list.find(c => `issues/comments/${c.id}` === endpoint); output.body = body.body; output.updated_at = new Date().toISOString(); db.effects.push(`update ${number}`); effect = 'update'
  } else if (endpoint.startsWith('pulls?')) output = db.pulls.filter(p => !p.merged).map(answer)
  else if (/^pulls\/\d+$/.test(endpoint)) {
    const p = find(n)
    if (p.moves) { delete p.moves; git('update-ref', `refs/heads/${p.branch}`, git('commit-tree', `${p.branch}^{tree}`, '-p', p.branch, '-m', 'someone else')) }
    output = answer(p)
  } else if (endpoint.includes('/comments')) {
    db.comments[n] ??= []
    if (!body) output = db.comments[n]
    else { output = { id: 100 * n + db.comments[n].length, body: body.body, html_url: 'https://example.invalid/comment', user: { login: 'crew' }, created_at: '2026-12-23T05:57:12Z' }; db.comments[n].push(output); db.effects.push(`comment ${n}`); effect = 'comment' }
  } else if (endpoint.endsWith('/labels')) { db.labels[n] = [...new Set([...(db.labels[n] ?? []), ...body.labels])]; output = db.labels[n].map(name => ({ name })); effect = 'label' }
  else if (endpoint.endsWith('/merge')) {
    const p = find(n)
    if (git('rev-parse', p.branch) !== body.sha) { console.log(JSON.stringify({ message: 'head moved', status: '409' })); process.exit(1) }
    const tree = git('merge-tree', '--write-tree', 'base', body.sha)
    p.merged = git('commit-tree', tree, '-p', 'base', '-p', body.sha, '-m', `${body.commit_title}\n\n${body.commit_message}`)
    git('update-ref', 'refs/heads/base', p.merged)
    db.effects.push(`merge ${n}`); output = { merged: true, sha: p.merged }; effect = 'merge'
  } else throw new Error(`unexpected endpoint ${endpoint}`)
}
const hang = effect && db.stop.indexOf(effect) + 1
if (hang) db.stop.splice(hang - 1, 1)
writeFileSync(file, JSON.stringify(db))
if (hang) { writeFileSync(path.join(folder, `stopped-${effect}`), 'now'); setInterval(() => {}, 1000); await new Promise(() => {}) }
console.log(typeof output === 'string' ? output : JSON.stringify(output))
