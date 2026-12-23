// Replaces GitHub's push notification only; the crew and its checks remain real.
import path from 'node:path'
import { lock, json, recover, sleep, settings } from './common.mjs'
const dir = process.argv[2]
let input = ''; for await (const chunk of process.stdin) input += chunk
const release = await lock(path.join(dir, 'github.lock'))
try {
  const db = json(path.join(dir, 'github.json'))
  // Reconcile from refs, also adopting a receive whose previous hook was killed.
  recover(dir, db)
} finally { release() }
await sleep(settings(dir).answerSeconds)
