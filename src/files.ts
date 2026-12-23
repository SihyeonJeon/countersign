import path from 'node:path'
import { git } from './clerk.ts'
import { namesInText } from './syntax.ts'
import type { ChangedFile, CodeLine, Context } from './contracts.ts'

// What the crew does with each changed file of a pull request.
export interface FileChange { file: string; oldMode: string; mode: string; letter: string }
// A renamed file counts under both names, as one deleted and one added.
export async function fileChanges(ctx: Context, base: string, head: string): Promise<FileChange[]> {
  const parts = (await git(ctx, ['diff', '--raw', '-z', '--no-renames', base, head])).split('\0'), changes: FileChange[] = []
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const [oldMode = '', mode = '', , , letter = ''] = parts[i]!.slice(1).split(' ')
    changes.push({ file: parts[i + 1]!, oldMode, mode, letter })
  }
  return changes
}

const none = '000000'
// Neither a symbolic link nor a submodule, on either side.
const plainFile = (c: FileChange) => [c.oldMode, c.mode].every(mode => mode === none || mode.startsWith('100'))
const modeChanged = (c: FileChange) => c.oldMode !== c.mode && c.oldMode !== none && c.mode !== none
const isSource = (file: string) => /\.(?:[cm]?js|jsx|tsx?)$/.test(file)
const isExcluded = (ctx: Context, file: string) => ctx.target.excluded.some(p => file === p || file.startsWith(p))
export const sourceFiles = (ctx: Context, changes: FileChange[]) => changes.filter(c => isSource(c.file) && plainFile(c) && !isExcluded(ctx, c.file)).map(c => c.file)

const wellKnown = /^(?:authors|changelog|changes|code_of_conduct|contributing|contributors|copying|copyright|history|licen[cs]e|maintainers|notice|patents|readme|security|thanks)(?:-[\w-]+)?$/i
const isDocumentation = (c: FileChange) => plainFile(c) && (/\.(?:md|markdown|rst|txt)$/i.test(c.file) || wellKnown.test(path.posix.basename(c.file)))

// Which of these files a source file names, before or after the change: that one may read it.
async function readBySource(ctx: Context, revisions: string[], files: string[]): Promise<Map<string, string>> {
  const found = new Map<string, string>(), names = [...new Set(files.map(f => path.posix.basename(f)))]
  if (!names.length) return found
  for (const revision of revisions) {
    const hits = await ctx.exec(['git', 'grep', '-l', '-z', '-F', ...names.flatMap(name => ['-e', name]), revision, '--'], ctx.mirror, 'git')
    if (hits.exitCode > 1) throw new Error(`git grep: ${hits.stderr || hits.stdout}`)
    const sources = hits.stdout.split('\0').filter(Boolean).map(hit => hit.slice(revision.length + 1)).filter(f => isSource(f) && !isExcluded(ctx, f))
    const texts = await Promise.all(sources.map(async file => ({ file, text: await git(ctx, ['show', `${revision}:${file}`]) })))
    for (const { file, names: named } of texts.length ? await namesInText(texts, names) : []) for (const name of named) found.set(name, file)
  }
  return found
}

function sourceStatus(c: FileChange, lines: CodeLine[]): ChangedFile {
  const { file } = c
  if (modeChanged(c)) return { file, status: 'not checkable', why: 'its file mode changed' }
  if (lines.some(l => l.file === file)) return { file, status: 'checked' }
  // Without a line to run, no test shows whether another file still loads it.
  if (c.letter === 'D' && !/\.d\.[cm]?ts$/.test(file)) return { file, status: 'not checkable', why: 'it was deleted and held no code that could run' }
  return { file, status: 'no executable change' }
}
// `lines` are those of the analysis; without it the change was too large to look at.
export async function listFiles(ctx: Context, changes: FileChange[], revisions: string[], lines?: CodeLine[]): Promise<ChangedFile[]> {
  const read = await readBySource(ctx, revisions, changes.filter(c => isDocumentation(c) && !isExcluded(ctx, c.file)).map(c => c.file))
  return changes.map((c): ChangedFile => {
    const { file } = c, reader = read.get(path.posix.basename(file))
    if (isExcluded(ctx, file)) return { file, status: 'excluded' }
    if (isSource(file) && plainFile(c)) return lines ? sourceStatus(c, lines) : { file, status: 'not checkable', why: 'the change exceeds the limits' }
    if (!isDocumentation(c)) return { file, status: 'not checkable' }
    return reader ? { file, status: 'not checkable', why: `${reader} names it` } : { file, status: 'documentation' }
  })
}

// The changed files that no test result speaks for. With one of them "kept" is impossible.
export const unchecked = (files: ChangedFile[] | undefined) => (files ?? []).filter(f => f.status === 'not checkable')
export function uncheckedText(files: ChangedFile[]): string {
  const names = files.slice(0, 5).map(f => f.file + (f.why ? ` (${f.why})` : '')), more = files.length - names.length
  return `no check covers ${names.join(', ')}${more ? ` and ${more} more` : ''}, which this pull request also changes`
}
