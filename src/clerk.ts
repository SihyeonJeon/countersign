import { mkdir, readFile, writeFile, access } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { analyzeSyntax } from './syntax.ts'
import type { ClerkResult, Context } from './contracts.ts'

async function git(ctx: Context, args: string[], cwd = ctx.mirror): Promise<string> {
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
  if (!await exists(path.join(ctx.mirror, 'HEAD'))) {
    await mkdir(ctx.mirror, { recursive: true })
    await git(ctx, ['init', '--bare', ctx.mirror], ctx.root)
  }
  await git(ctx, ['fetch', '--no-tags', '--force', ctx.target.repository,
    `+refs/heads/${ctx.target.branch}:refs/heads/review-base`, `+refs/pull/${match[3]}/head:refs/heads/review-head`])
  return inventory(ctx)
}

// Separately usable after an explicitly supervised fetch of these pinned refs.
export async function inventory(ctx: Context): Promise<ClerkResult> {
  await mkdir(ctx.artifacts, { recursive: true })
  const head = await git(ctx, ['rev-parse', 'refs/heads/review-head'])
  const base = await git(ctx, ['merge-base', 'refs/heads/review-base', head])
  const diff = await git(ctx, ['diff', '--no-ext-diff', '--no-renames', '--unified=0', base, head, '--'])
  const message = await git(ctx, ['show', '-s', '--format=%B', head])
  await writeFile(path.join(ctx.artifacts, 'diff.patch'), diff + '\n')
  const files = (await git(ctx, ['diff', '--name-only', '-z', '--no-renames', base, head])).split('\0').filter(Boolean)
  const source = files.filter(f => /\.(?:[cm]?js|jsx|tsx?)$/.test(f) && !ctx.target.excluded.some(p => f === p || f.startsWith(p)))
  const result: ClerkResult = { status: 'ready', base, head, diff, message, files: source, lines: [], faults: [] }
  const out = (reason: string) => ({ ...result, status: 'out of scope' as const, reason })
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
      throw new Error(`cannot read ${revision}:${file}: ${found.stderr}`)
    }
    const patch = await git(ctx, ['diff', '--no-ext-diff', '--no-renames', '--unified=0', base, head, '--', file])
    const analyzed = await analyzeSyntax(file, await contents(base), await contents(head), patch)
    result.lines.push(...analyzed.lines); result.faults.push(...analyzed.faults)
  }
  if (!result.lines.length) return out('source changes contain no executable code (comments, whitespace or types only)')
  await writeFile(path.join(ctx.artifacts, 'clerk.json'), JSON.stringify(result, null, 2) + '\n')
  return result
}

export async function checkout(ctx: Context, revision: string, folder: string): Promise<void> {
  await mkdir(path.dirname(folder), { recursive: true })
  if (!await exists(path.join(folder, '.git'))) await git(ctx, ['clone', '--no-checkout', ctx.mirror, folder], ctx.root)
  await git(ctx, ['fetch', '--no-tags', ctx.mirror, revision], folder)
  await git(ctx, ['reset', '--hard', revision], folder)
  await git(ctx, ['clean', '-ffd', '-e', 'node_modules/'], folder)
  // The receipt lives outside the checkout, so source resets cannot erase it.
  const manifests = await Promise.all(['package.json', 'package-lock.json', 'npm-shrinkwrap.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lock', 'bun.lockb'].map(async file => {
    try { return [file, (await readFile(path.join(folder, file))).toString('base64')] }
    catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [file, null]; throw error }
  }))
  const fingerprint = createHash('sha256').update(JSON.stringify([ctx.target.install, manifests])).digest('hex')
  await mkdir(ctx.state, { recursive: true })
  const receipt = path.join(ctx.state, `install-${createHash('sha256').update(path.resolve(folder)).digest('hex')}.json`)
  const previous = await readFile(receipt, 'utf8').catch(() => '')
  if (ctx.target.install.length && previous !== fingerprint) {
    const install = await ctx.exec(ctx.target.install, folder, 'target')
    if (install.exitCode || install.timedOut) throw new Error(`target install failed: ${install.stderr || install.stdout}`)
    await git(ctx, ['reset', '--hard', revision], folder)
    await git(ctx, ['clean', '-ffd', '-e', 'node_modules/'], folder)
    await writeFile(receipt, fingerprint)
  }
}
