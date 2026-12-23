import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { review } from '../src/state.ts'
const [root, state, target] = process.argv.slice(2) as [string, string, string]
await review({ root, state, target, run: 'test-run', pr: 'test/repo#1' }, {
  afterActivity: async key => {
    if (!key.includes(':fault:')) return
    await writeFile(path.join(root, 'fault-barrier'), key)
    await new Promise(() => setInterval(() => {}, 1000))
  }
})
