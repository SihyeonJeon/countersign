import { lstat, readFile } from 'node:fs/promises'
import path from 'node:path'
import { inspectImports } from './syntax.ts'
import type { ClerkResult, Context } from './contracts.ts'

export interface TestFiles { files: Record<string, string>; present: string[]; omitted: string[]; errors: string[] }
const level = (ctx: Context, file: string) => file === ctx.target.publicTest ? 'public' : 'direct'
export { level }
export function resolveImport(file: string, specifier: string): string | undefined {
  return specifier.startsWith('.') ? path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier)) : undefined
}

export const unexpected = (file: string) => `only the two new test files may be added; unexpected change: ${file}`
async function listFiles(ctx: Context, ...args: string[]) {
  const r = await ctx.exec(['git', ...args], ctx.pinner, 'git')
  if (r.exitCode) throw new Error(r.stderr || r.stdout)
  return r.stdout.split('\0').filter(Boolean)
}
export async function changedFiles(ctx: Context): Promise<string[]> {
  return [...new Set([...await listFiles(ctx, 'diff', '--name-only', '-z', 'HEAD'), ...await listFiles(ctx, 'ls-files', '--others', '-z', '--exclude=node_modules/')])]
}

// This is a labelling/scope check, not a sandbox for hostile test authors.
export async function checkPolicy(ctx: Context, clerk: ClerkResult): Promise<TestFiles> {
  const allowed = [ctx.target.publicTest, ctx.target.directTest]
  const result: TestFiles = { files: {}, present: [], omitted: [], errors: [] }
  const originals = new Set(await listFiles(ctx, 'ls-tree', '-r', '--name-only', '-z', 'HEAD'))
  for (const file of await changedFiles(ctx)) if (!allowed.includes(file) || originals.has(file)) result.errors.push(unexpected(file))
  if (result.errors.length) return result
  for (const file of allowed) {
    if (path.isAbsolute(file) || file.split('/').includes('..')) { result.errors.push(`unsafe test path: ${file}`); continue }
    let text: string
    try {
      if (!(await lstat(path.join(ctx.pinner, file))).isFile()) { result.errors.push(`test must be a regular file: ${file}`); continue }
      text = await readFile(path.join(ctx.pinner, file), 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      result.omitted.push(level(ctx, file)); continue
    }
    result.files[file] = text; result.present.push(level(ctx, file))
    const { imports, unsafe } = await inspectImports(file, text)
    if (file === ctx.target.publicTest && unsafe) result.errors.push(`${file}: no dynamic import, require or createRequire in public tests`)
    if (file === ctx.target.publicTest) {
      for (const spec of imports) if (!['node:test', 'node:assert', 'node:assert/strict', 'node:util'].includes(spec)
        && resolveImport(file, spec) !== ctx.target.publicEntry) result.errors.push(`${file}: public file imports forbidden entry ${spec}`)
      if (!imports.some(spec => resolveImport(file, spec) === ctx.target.publicEntry)) result.errors.push(`${file}: must import the public entry ${ctx.target.publicEntry}`)
    } else if (!imports.some(spec => { const resolved = resolveImport(file, spec); return resolved !== undefined && clerk.files.includes(resolved) })) result.errors.push(`${file}: direct file must import a changed module`)
  }
  if (!result.present.length) result.errors.push('add at least one of the configured test files')
  return result
}
