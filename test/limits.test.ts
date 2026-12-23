import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('docs/limits.md shows every example with the row it gets today', async () => {
  const page = await readFile(path.join(root, 'docs/limits.md'), 'utf8')
  const { stdout } = await promisify(execFile)(process.execPath, ['examples/limits/run.ts'], { cwd: root })
  const printed = stdout.trimEnd().split('\n')
  assert.deepEqual(printed, page.split('\n').filter(line => /^\| [^|]+ \| `/.test(line)))

  const named = [...page.matchAll(/^\*\*(.+)\*\*\n\n```diff$/gm)].map(([, name]) => name!.toLowerCase())
  assert.equal(named.length, page.split('```diff').length - 1, 'every diff has a name')
  assert.deepEqual(named, printed.map(line => line.split(' | ')[0]!.slice(2).toLowerCase()), 'each diff has a row and each row a diff')
})
