#!/usr/bin/env node
// Only the external test author is scripted; the provider, workflow, Referee,
// coverage, faults, processes and stores are the real implementations.
import { readFile, writeFile, mkdir, appendFile } from 'node:fs/promises'
import { spawn, execFileSync } from 'node:child_process'
import path from 'node:path'
const args = process.argv.slice(2), arg = name => args[args.indexOf(name) + 1]
for (const required of ['--in-process', '--session-id', '--resume-existing', '--no-subagents', '--timeout', '--format', '--result-file']) if (!args.includes(required)) throw new Error(`missing ${required}`)
if (arg('--format') !== 'result-json') throw new Error('expected result-json')
let prompt = ''; for await (const data of process.stdin) prompt += data
const config = JSON.parse(await readFile('fixture.json', 'utf8'))
const directory = arg('--session-storage-dir'); await mkdir(directory, { recursive: true })
const role = arg('--mode') === 'ask' ? 'claim' : 'pinner'
const callsFile = path.join(directory, 'scripted-calls.jsonl')
const previous = (await readFile(callsFile, 'utf8').catch(() => '')).split('\n').filter(Boolean).map(line => JSON.parse(line))
const lock = path.join(directory, role + '.pid')
const oldPid = Number(await readFile(lock, 'utf8').catch(() => '0'))
if (oldPid) {
  const status = (() => { try { return execFileSync('/bin/ps', ['-p', String(oldPid), '-o', 'stat='], { encoding: 'utf8' }).trim() } catch { return '' } })()
  if (status && !status.startsWith('Z')) throw new Error(`Session ${arg('--session-id')} runs in another Tirion process`)
}
await writeFile(lock, String(process.pid))
await writeFile(path.join(directory, `.${arg('--session-id')}.session-alias.json`), '{}') // as Tirion 0.6.0 does
// Compare code units, not localeCompare: the order must not depend on the machine's locale.
const env = Object.keys(process.env).sort((a, b) => Number(a > b) - Number(a < b))
await appendFile(callsFile, JSON.stringify({ role, cwd: process.cwd(), pid: process.pid, session: arg('--session-id'), prompt, env }) + '\n')
const call = previous.filter(p => p.role === role).length + 1
const remembered = role === 'pinner' && config.rememberWork && call > 1
if (remembered && !prompt.includes('was interrupted')) throw new Error('Resumed session was not told about the interruption')
if (role === 'pinner' && !remembered) {
  const cases = (config.never || (config.repair && call === 1)) ? [['f(1)', '999']] : config.cases ?? [['f(1)', '2']]
  for (const [file, entry] of [['public.test.mjs', './index.js'], ...(config.direct ? [['direct.test.mjs', './module.js']] : [])]) {
    const text = `import { test } from 'node:test'\nimport assert from 'node:assert/strict'\nimport { inspect } from 'node:util'\nimport { f } from '${entry}'\nconst outcome = fn => { try { return inspect(fn()) } catch (e) { return 'throws ' + e.name + ': ' + e.message } }\n`
      + `const rows = [\n${cases.map(([input, expected]) => `  [() => ${input}, ${expected.includes('\\') ? 'String.raw' : ''}\`${expected}\`]`).join(',\n')}\n]\nfor (const [call, expected] of rows) test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))\n`
    await writeFile(file, text + "assert.equal(process.env.COUNTERSIGN_TEST_SECRET, undefined)\nassert.ok(process.env.HOME.includes('/homes/command-'))\n")
  }
}
if (role === 'pinner' && config.hangFirst && call === 1) {
  // Persist a session memory after writing: a resumed call claims to be done
  // without writing again, just as a real interrupted Tirion can.
  await writeFile(path.join(directory, 'work-written'), 'done')
  const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' })
  await writeFile(path.join(directory, 'grandchild.pid'), String(child.pid))
  setInterval(() => {}, 1000)
  await new Promise(() => {})
}
const failed = role === 'claim' && call <= (config.claimFailures ?? 0)
const result = { schema_version: 1, session_id: arg('--session-id'), exit_code: failed ? 1 : 0, exit_classification: failed ? 'failed' : 'success', error: failed ? 'scripted claim failure' : undefined,
  final_text: role === 'claim' ? 'CLAIM_ONLY_MARKER: changes f arithmetic.' : 'Recorded public inputs; the direct route was omitted unless requested.', model_steps: 2, effective_model: 'fixture-model',
  usage: { turn: { input_tokens: 123, cached_input_tokens: 23, output_tokens: 31 } } }
await writeFile(arg('--result-file'), JSON.stringify(result))
console.log(JSON.stringify(result))
process.exitCode = result.exit_code
