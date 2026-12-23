#!/usr/bin/env node
// Replaces SonarQube only; the Countersign crew and its checks remain real.
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { git, json, lock, recover } from './common.mjs'
// Deliberately small S1481 subset: simple const/let/var bindings in JS tests.
// Strip comments and quoted strings so a name in prose is not counted as a use.
export function unused(source) {
  const clean = source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, text => text.replace(/[^\n]/g, ' '))
  const findings = []
  for (const match of clean.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/g)) {
    const name = match[1]
    const words = clean.match(/[A-Za-z_$][\w$]*/g) || []
    if (words.filter(word => word === name).length === 1) findings.push({ line: clean.slice(0, match.index).split('\n').length, message: `Remove the declaration of the unused '${name}' variable.` })
  }
  return findings
}
export function startSonarqube(dir, port) {
  let idle
  const server = http.createServer(async (request, response) => {
    clearTimeout(idle); idle = setTimeout(() => server.close(), 15 * 60 * 1000); idle.unref()
    try {
      const url = new URL(request.url, 'http://127.0.0.1'), project = url.searchParams.get('project') || url.searchParams.get('projectKey') || url.searchParams.get('componentKeys')
      if (request.method !== 'GET' || project !== 'parcel') { response.writeHead(404).end(); return }
      const release = await lock(path.join(dir, 'github.lock'))
      let db
      try { db = json(path.join(dir, 'github.json')); recover(dir, db) } finally { release() }
      const analysis = pr => db.analyses.filter(a => a.pr === Number(pr) && a.due <= Date.now()).at(-1)
      const issues = a => {
        if (!a) return []
        return git(dir, 'ls-tree', '-r', '--name-only', a.sha).split('\n').filter(file => file.startsWith('test/') && /\.[cm]?js$/.test(file)).flatMap(file => unused(git(dir, 'show', `${a.sha}:${file}`)).map(f => ({ ...f, key: `${a.sha}:${file}:${f.line}`, rule: 'javascript:S1481', severity: 'MINOR', component: `${project}:${file}` })))
      }
      const a = analysis(url.searchParams.get('pullRequest')), findings = issues(a)
      let result
      if (url.pathname === '/api/project_pull_requests/list') result = { pullRequests: db.pulls.flatMap(p => { const a = analysis(p.number); return a ? [{ key: String(p.number), commit: { sha: a.sha }, status: { qualityGateStatus: issues(a).length ? 'ERROR' : 'OK' }, analysisDate: new Date(a.due || Date.parse('2025-01-01T12:00:00Z')).toISOString() }] : [] }) }
      else if (url.pathname === '/api/qualitygates/project_status') result = { projectStatus: { status: findings.length ? 'ERROR' : 'OK', conditions: [{ status: findings.length ? 'ERROR' : 'OK', metricKey: 'new_violations', comparator: 'GT', errorThreshold: '0', actualValue: String(findings.length) }] } }
      else if (url.pathname === '/api/issues/search') result = { total: findings.length, issues: findings }
      else if (url.pathname === '/api/hotspots/search') result = { hotspots: [] }
      else { response.writeHead(404).end(); return }
      response.writeHead(200, { 'content-type': 'application/json' }); response.end(JSON.stringify(result))
    } catch (e) { response.writeHead(500).end(JSON.stringify({ error: e.message })) }
  })
  server.listen(port, '127.0.0.1')
  idle = setTimeout(() => server.close(), 15 * 60 * 1000); idle.unref()
  server.on('close', () => clearTimeout(idle))
  return server
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), get = key => args[args.indexOf(key) + 1]
  if (!args.includes('--dir') || !args.includes('--port')) throw new Error('usage: sonarqube.mjs --dir DIR --port PORT')
  const server = startSonarqube(path.resolve(get('--dir')), Number(get('--port')))
  server.on('listening', () => console.log(`SonarQube stand-in listening on 127.0.0.1:${server.address().port}`))
}
