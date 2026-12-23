import { mkdir, readFile, rename, rm, writeFile, access } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { analyzeSyntax } from './syntax.ts'
import { fileChanges, listFiles, sourceFiles } from './files.ts'
import { fetchFailure, networkFailure, Unavailable } from './outside.ts'
import type { ClerkResult, CodeLine, Context } from './contracts.ts'

export async function git(ctx: Context, args: string[], cwd = ctx.mirror): Promise<string> {
  const result = await ctx.exec(['git', ...args], cwd, 'git')
  if (result.exitCode !== 0) throw new Error(`git ${args[0]}: ${result.stderr || result.stdout}`)
  return result.stdout.trimEnd()
}
async function exists(file: string) { try { await access(file); return true } catch { return false } }

export async function clerk(ctx: Context): Promise<ClerkResult> {
  const match = /^([\w.-]+)\/([\w.-]+)#([1-9]\d*)$/.exec(ctx.pr)
  if (!match) throw new Error('pull request must be owner/repository#number')
  await mkdir(ctx.artifacts, { recursive: true })
  await mkdir(path.dirname(ctx.mirror), { recursive: true })
  await mkdir(ctx.mirror, { recursive: true })
  await git(ctx, ['init', '--bare', ctx.mirror], ctx.root) // completes a half-made one
  const fetched = await ctx.exec(['git', 'fetch', '--no-tags', '--force', ctx.target.repository,
    `+refs/heads/${ctx.target.branch}:refs/heads/review-base`, `+refs/pull/${match[3]}/head:refs/heads/review-head`], ctx.mirror, 'git')
  // GitHub answered, and there is no such pull request: waiting doesn't change that.
  if (fetched.exitCode && fetched.stderr.includes("couldn't find remote ref refs/pull/")) throw new Error(`can't fetch the pull request: ${fetched.stderr.trim()}`)
  if (fetched.exitCode || fetched.timedOut) throw fetchFailure('the pull request', fetched)
  return inventory(ctx)
}

// Separately usable after an explicitly supervised fetch of these pinned refs.
export async function inventory(ctx: Context): Promise<ClerkResult> {
  await mkdir(ctx.artifacts, { recursive: true })
  const head = await git(ctx, ['rev-parse', 'refs/heads/review-head'])
  const base = await git(ctx, ['merge-base', 'refs/heads/review-base', head])
  if (ctx.reviewId) for (const [name, sha] of [['base', base], ['head', head]]) await git(ctx, ['update-ref', `refs/countersign/${ctx.reviewId}/${name}`, sha!])
  // Our own tests from an earlier review of this pull request are not part of the change.
  const all = await fileChanges(ctx, base, head)
  const tests = [ctx.target.publicTest, ctx.target.directTest], files = all.filter(c => !tests.includes(c.file))
  const others = files.length < all.length ? ['.', ...tests.map(f => `:(exclude,literal)${f}`)] : []
  const diff = await git(ctx, ['diff', '--no-ext-diff', '--no-renames', '--unified=0', base, head, '--', ...others])
  const message = others.length && await git(ctx, ['log', '-1', '--format=%B', `${base}..${head}`, '--', ...others]) || await git(ctx, ['show', '-s', '--format=%B', head])
  await writeFile(path.join(ctx.artifacts, 'diff.patch'), diff + '\n')
  const source = sourceFiles(ctx, files)
  const result: ClerkResult = { status: 'ready', base, head, diff, message, files: source, lines: [], faults: [] }
  const list = (lines?: CodeLine[]) => listFiles(ctx, files, [base, head], lines)
  const out = async (reason: string, lines?: CodeLine[]) => ({ ...result, status: 'out of scope' as const, reason, changed: await list(lines) })
  if (!source.length) return out('no included source changes (non-source or excluded files only)')
  let count = 0, inHunk = false
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git')) inHunk = false
    if (line.startsWith('@@ ')) inHunk = true
    else if (inHunk && /^[+-]/.test(line)) count++
  }
  if (source.length > ctx.target.maxFiles || count > ctx.target.maxLines) return out(`change exceeds limits: ${source.length}/${ctx.target.maxFiles} source files, ${count}/${ctx.target.maxLines} changed lines`)
  for (const file of source) {
    const contents = async (revision: string) => {
      const found = await ctx.exec(['git', 'show', `${revision}:${file}`], ctx.mirror, 'git')
      if (!found.exitCode) return found.stdout
      const listed = await git(ctx, ['ls-tree', '--name-only', revision, '--', file])
      if (!listed) return ''
      throw new Error(`can't read ${revision}:${file}: ${found.stderr}`)
    }
    // As text also where an attribute of the repository calls the file binary.
    const patch = await git(ctx, ['diff', '--text', '--no-ext-diff', '--no-renames', '--unified=0', base, head, '--', file])
    const analyzed = await analyzeSyntax(file, await contents(base), await contents(head), patch)
    result.lines.push(...analyzed.lines); result.faults.push(...analyzed.faults)
  }
  if (!result.lines.length) return out('source changes contain no executable code (comments, whitespace or types only)', [])
  result.changed = await list(result.lines)
  await writeFile(path.join(ctx.artifacts, 'clerk.json'), JSON.stringify(result, null, 2) + '\n')
  return result
}

export async function checkout(ctx: Context, revision: string, folder: string): Promise<void> {
  await mkdir(path.dirname(folder), { recursive: true })
  const place = async () => {
    if (!await exists(path.join(folder, '.git'))) {
      // A crash during the clone must not leave half a repository under the final name.
      await rm(`${folder}.new`, { recursive: true, force: true })
      await git(ctx, ['clone', '--no-checkout', ctx.mirror, `${folder}.new`], ctx.root)
      await rm(folder, { recursive: true, force: true }); await rename(`${folder}.new`, folder)
    }
    await git(ctx, ['fetch', '--no-tags', ctx.mirror, revision], folder)
    await git(ctx, ['reset', '--hard', revision], folder)
    await git(ctx, ['clean', '-ffd', '-e', 'node_modules/'], folder)
  }
  try { await place() } catch (error) {
    // Many reviews share this folder; a damaged one is made again, once.
    if (!/^Error: git /.test(String(error))) throw error
    await rm(folder, { recursive: true, force: true }); await rm(receiptFile(ctx, folder), { force: true })
    await place()
  }
  await install(ctx, revision, folder)
}
const receiptFile = (ctx: Context, folder: string) => path.join(ctx.state, `install-${createHash('sha256').update(path.resolve(folder)).digest('hex')}.json`)
// Installs dependencies when the manifests of the checked-out revision ask for others.
export async function install(ctx: Context, revision: string, folder: string): Promise<void> {
  // The receipt lives outside the checkout, so source resets cannot erase it.
  const manifests = await Promise.all(['package.json', 'package-lock.json', 'npm-shrinkwrap.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lock', 'bun.lockb'].map(async file => {
    try { return [file, (await readFile(path.join(folder, file))).toString('base64')] }
    catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [file, null]; throw error }
  }))
  const fingerprint = createHash('sha256').update(JSON.stringify([ctx.target.install, manifests])).digest('hex')
  await mkdir(ctx.state, { recursive: true })
  const receipt = receiptFile(ctx, folder)
  const previous = await readFile(receipt, 'utf8').catch(() => '')
  if (ctx.target.install.length && previous !== fingerprint) {
    const install = await ctx.exec(ctx.target.install, folder, 'target')
    if (install.exitCode || install.timedOut) throw new (networkFailure(install.stderr) ? Unavailable : Error)(`target install failed: ${(install.stderr || install.stdout).trim()}`)
    await git(ctx, ['reset', '--hard', revision], folder)
    await git(ctx, ['clean', '-ffd', '-e', 'node_modules/'], folder)
    await writeFile(receipt, fingerprint)
  }
}
