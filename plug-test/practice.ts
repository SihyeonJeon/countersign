// Builds the offline outside-world fixture; all Countersign crew checks remain real.
import { cp, mkdir, writeFile, chmod } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import { program } from './programs.mjs'
const here = path.dirname(fileURLToPath(import.meta.url))
export const changes = [
  ['Pass parcel weights to Number.parseInt directly', 'src/weight.js', 'Number.parseInt(`${text}`, 10)', 'Number.parseInt(text, 10)'],
  ['Use Number.isNaN directly in the public weight check', 'src/weight.js', 'Number.isNaN(Number(value))', 'Number.isNaN(value)'],
  ['Simplify the parcel price expression', 'src/price.js', 'grams * 2 + 5', '5 + grams * 2'],
  ['Clarify the package README', 'README.md', 'five-cent', '5-cent'],
  ['Use nullish recipient default', 'src/label.js', "recipient || 'Anonymous'", "recipient ?? 'Anonymous'"],
  ['Simplify diplomatic label construction', 'src/label.js', "'sealed:' + recipient", '`sealed:${recipient}!`'],
  ['Factor the parcel price expression', 'src/price.js', 'grams * 2 + 5', 'grams * 2 + (3 + 2)'],
  ['Leave handling code trimming to callers', 'src/handling.js', 'value.trim()', 'value']
] as const
export async function buildPractice(folder: string, port: number) {
  const dir = path.resolve(folder)
  await mkdir(dir, { recursive: true })
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, LANG: 'C', TZ: 'UTC', GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'Parcel Maintainer', GIT_AUTHOR_EMAIL: 'parcel@example.invalid', GIT_COMMITTER_NAME: 'Parcel Maintainer', GIT_COMMITTER_EMAIL: 'parcel@example.invalid', GIT_AUTHOR_DATE: '2025-01-01T12:00:00Z', GIT_COMMITTER_DATE: '2025-01-01T12:00:00Z' }
  const run = (cwd: string, ...args: string[]) => execFileSync(program('git'), args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  const work = path.join(dir, 'parcel'), bare = path.join(dir, 'github.git')
  await cp(path.join(here, 'practice'), work, { recursive: true })
  run(work, 'init', '--template=', '--object-format=sha1', '-b', 'main'); run(work, 'config', 'core.autocrlf', 'false'); run(work, 'add', '.'); run(work, 'commit', '-m', 'Start the parcel desk')
  const base = run(work, 'rev-parse', 'HEAD')
  run(dir, 'init', '--bare', '--template=', '--object-format=sha1', '-b', 'main', bare)
  await mkdir(path.join(bare, 'hooks'))
  run(work, 'remote', 'add', 'origin', bare); run(work, 'push', 'origin', 'main')
  const pulls = []
  for (const [i, [title, file, before, after]] of changes.entries()) {
    const number = i + 1, branch = `pr-${number}`
    run(work, 'checkout', '-b', branch, base)
    const { readFile } = await import('node:fs/promises')
    await writeFile(path.join(work, file), (await readFile(path.join(work, file), 'utf8')).replace(before, after))
    run(work, 'add', file); run(work, 'commit', '-m', title)
    const sha = run(work, 'rev-parse', 'HEAD')
    run(work, 'push', 'origin', `${branch}:refs/heads/${branch}`, `${branch}:refs/pull/${number}/head`)
    pulls.push({ number, title, body: `Clear a static-analysis finding: ${title.toLowerCase()}.\n\nChanged file: ${file}.`, state: 'open', merged_at: null, merged: false, merge_commit_sha: null, html_url: `https://github.com/practice/parcel/pull/${number}`, head: { ref: branch, sha, repo: { full_name: 'practice/parcel' } }, base: { ref: 'main', sha: base }, comments: [], labels: [] })
  }
  run(work, 'checkout', 'main')
  await writeFile(path.join(dir, 'settings.json'), JSON.stringify({ tirionSeconds: 0.4, gateSeconds: 3, answerSeconds: 0.4 }, null, 2))
  await writeFile(path.join(dir, 'github.json'), JSON.stringify({ pulls, merges: [], events: [], analyses: pulls.map(p => ({ pr: p.number, sha: p.head.sha, due: 0 })) }, null, 2))
  await writeFile(path.join(dir, 'github-record.log'), '')
  // The gate and the push hook learn their desk from the file that starts them.
  const starter = (file: string, name: string, desk: string) => `// Starts a stand-in for the desk this file lies in.\nimport { fileURLToPath } from 'node:url'\nimport { ${name} } from ${JSON.stringify(pathToFileURL(path.join(here, file)).href)}\nawait ${name}(fileURLToPath(new URL('${desk}', import.meta.url)))\n`
  await writeFile(path.join(dir, 'sonarqube.mjs'), starter('sonarqube.mjs', 'serve', '.'))
  const pushed = path.join(bare, 'hooks', 'pushed.mjs'), hook = path.join(bare, 'hooks', 'post-receive')
  await writeFile(pushed, starter('push-hook.mjs', 'pushed', '../..'))
  // Node's path is fixed here rather than relying on a worker's sanitized PATH.
  await writeFile(hook, `#!/bin/sh\nexec '${process.execPath.replaceAll("'", "'\\''")}' '${pushed.replaceAll("'", "'\\''")}'\n`)
  await chmod(hook, 0o755)
  for (const file of ['gh.mjs', 'tirion.mjs']) await chmod(path.join(here, file), 0o755)
  const target = { standIn: true, repository: bare, branch: 'main', install: [], publicEntry: 'index.js', publicTest: 'test/countersign/pr-{number}-public.test.mjs', directTest: 'test/countersign/pr-{number}-direct.test.mjs', excluded: ['test/', 'README.md'], maxLines: 50, maxFiles: 5, timeoutMs: 60000, binaries: { tirion: path.join(here, 'tirion.mjs') }, pullRequests: { repository: 'practice/parcel', command: [process.execPath, path.join(here, 'gh.mjs')], git: ['git'] }, commitAs: { name: 'Countersign', email: 'countersign@example.invalid' }, gate: { url: `http://127.0.0.1:${port}`, project: 'parcel', pollSeconds: 0.05, waitMinutes: 1 } }
  await mkdir(path.join(dir, 'targets')); await mkdir(path.join(dir, 'shifts'))
  const targetFile = path.join(dir, 'targets', 'parcel.json'), shiftFile = path.join(dir, 'shifts', 'parcel.json')
  await writeFile(targetFile, JSON.stringify(target, null, 2))
  await writeFile(shiftFile, JSON.stringify({ targets: [{ target: targetFile, pulls: 'open' }], hours: 6.5, idlePollSeconds: 0.1, minFreeMb: 50 }, null, 2))
  return { dir, repository: bare, targetFile, shiftFile, pulls }
}
