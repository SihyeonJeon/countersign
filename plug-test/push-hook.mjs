// Replaces GitHub's push notification only; the crew and its checks remain real.
import path from 'node:path'
import { text } from 'node:stream/consumers'
import { lock, json, settings, recover, sleep, answerTime } from './common.mjs'
// Called by the file practice.ts puts beside the Git hook, which names its own desk.
export async function pushed(dir) {
  await text(process.stdin)
  const set = settings(dir) // before the push is there to be seen
  let pr
  const release = await lock(path.join(dir, 'github.lock'))
  try {
    const db = json(path.join(dir, 'github.json'))
    // Reconcile from refs, also adopting a receive whose previous hook was killed.
    recover(dir, db)
    pr = db.events.findLast(e => e.action === 'push')?.pr
  } finally { release() }
  await sleep(answerTime(set, `push ${pr}`, 'answerSeconds'))
}
