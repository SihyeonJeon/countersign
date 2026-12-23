#!/usr/bin/env node
// Replaces Tirion only; the Countersign crew and its checks remain real.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { lock, json, settings, sleep, atomic, answerTime } from './common.mjs'
const args = process.argv.slice(2), arg = name => args[args.indexOf(name) + 1]
for (const key of ['--in-process', '--session-id', '--resume-existing', '--session-storage-dir', '--mode', '--no-subagents', '--format', '--result-file', '--timeout', '--prompt']) if (!args.includes(key)) throw new Error(`Missing ${key}`)
if (arg('--format') !== 'result-json' || arg('--prompt') !== '-') throw new Error('Expected result-json and prompt on stdin')
const dir = process.env.TIRION_HOME
if (!dir) throw new Error('TIRION_HOME must name the practice folder')
let prompt = ''; for await (const chunk of process.stdin) prompt += chunk
const role = arg('--mode') === 'ask' ? 'claim' : 'pinner'
const practice = json(path.join(dir, 'github.json'))
const number = Number(prompt.match(/pr-(\d+)-/)?.[1]) || practice.pulls.find(p => prompt.includes(p.title))?.number
const storage = arg('--session-storage-dir'); fs.mkdirSync(storage, { recursive: true })
const session = arg('--session-id')
if (!/^[\w.-]+$/.test(session)) throw new Error('Unsafe session ID')
let release
const started = new Date().toISOString()
const log = (finished, status) => fs.appendFileSync(path.join(dir, 'tirion-calls.log'), JSON.stringify({ time: new Date().toISOString(), role, pullRequest: number || null, session, call: path.basename(arg('--result-file'), '.json'), continued: prompt.includes('Your previous call was interrupted.'), pid: process.pid, started, finished, status }) + '\n')
try {
  log(null, 'started')
  release = await lock(path.join(storage, `${session}.lock`), true)
  const set = settings(dir) // before the first test file is there to be seen
  await sleep(set.tirionSeconds)
  let text
  if (role === 'claim') {
    const message = practice.pulls.find(p => p.number === number)?.title
    if (!message) throw new Error('Claim prompt has no practice change message')
    text = `The change proposes: ${message}. Behaviour must be established by executed tests.`
  } else {
    if (!number || number > 8) throw new Error('Prompt has no practice pr-N- test path')
    const version = /javascript:S1481|unused.*variable/i.test(prompt) ? 2 : number === 6 ? Math.min(3, Number(prompt.match(/Repair (\d) of 2/)?.[1] || 0) + 1) : 1
    const answers = path.join(path.dirname(fileURLToPath(import.meta.url)), 'answers', String(number), String(version))
    const destinations = [...new Set(prompt.match(/test\/countersign\/pr-\d+-(?:public|direct)\.test\.mjs/g) || [])]
    for (const file of destinations) {
      const level = file.includes('-public.') ? 'public' : 'direct'
      const source = path.join(answers, `${level}.test.mjs`)
      if (!fs.existsSync(source)) continue
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.copyFileSync(source, file)
      await sleep(answerTime(set, `tests ${number}`, 'tirionSeconds'))
    }
    text = number === 8 ? 'Only direct calls distinguish trimming; public callers normalize first.' : 'Recorded base observations through public and direct calls.'
  }
  const result = { schema_version: 1, session_id: session, exit_code: 0, exit_classification: 'success', final_text: text, model_steps: 0, effective_model: 'prepared-tests-stand-in' }
  atomic(arg('--result-file'), JSON.stringify(result))
  log(new Date().toISOString(), 'success')
  console.log(JSON.stringify(result))
} catch (error) {
  log(new Date().toISOString(), 'failed')
  throw error
} finally { release?.() }
