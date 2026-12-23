#!/usr/bin/env node
// Tirion for the shift tests: writes prepared tests for the pull request named in
// the prompt. TIRION_HOME is the test's folder; tirion.json says what to do.
import { readFileSync, writeFileSync, mkdirSync, appendFileSync } from 'node:fs'
import path from 'node:path'
const args = process.argv.slice(2), arg = name => args[args.indexOf(name) + 1], home = process.env.TIRION_HOME
let prompt = ''; for await (const data of process.stdin) prompt += data
const config = JSON.parse(readFileSync(path.join(home, 'tirion.json'), 'utf8')), role = arg('--mode') === 'ask' ? 'claim' : 'pinner'
const [, number] = /pr-(\d+)-public/.exec(prompt) ?? []
mkdirSync(arg('--session-storage-dir'), { recursive: true }); writeFileSync(path.join(arg('--session-storage-dir'), 'session'), 'x')
appendFileSync(path.join(home, 'tirion-calls.jsonl'), JSON.stringify({ role, number: Number(number), session: arg('--session-id'), prompt, prefix: process.env.TEST_PREFIX_SEEN }) + '\n')
const finish = (code, more) => {
  const result = { schema_version: 1, exit_code: code, exit_classification: code ? 'failed' : 'success', effective_model: 'prepared', usage: { turn: { input_tokens: 100, output_tokens: 10 } }, ...more }
  writeFileSync(arg('--result-file'), JSON.stringify(result)); console.log(JSON.stringify(result)); process.exit(code)
}
if (config.down) finish(1, { error: config.down })
if (role === 'claim') finish(0, { final_text: config.claim ?? 'Rewrites one expression and mentions the network login quota.' })
if (config.crash?.includes(Number(number))) process.exit(9)
if (config.limits > 0) {
  writeFileSync(path.join(home, 'tirion.json'), JSON.stringify({ ...config, limits: config.limits - 1 }))
  finish(1, { error: 'You have reached your usage limit' })
}
if (config.hang === Number(number)) { writeFileSync(path.join(home, 'hanging'), 'x'); writeFileSync(path.join(home, 'tirion.json'), JSON.stringify({ ...config, hang: 0 })); setInterval(() => {}, 1000); await new Promise(() => {}) }
const { cases, unused, copies, direct } = config.pulls[number], repair = copies !== 'stuck' && /SonarQube repair (\d) of 2/.exec(prompt)?.[1] || 0, text = value => (value.includes('\\') ? 'String.raw`' : '`') + value + '`', file = `test/countersign/pr-${number}-public.test.mjs`
mkdirSync(path.dirname(file), { recursive: true })
writeFileSync(file, `import { test } from 'node:test'\nimport assert from 'node:assert/strict'\nimport { inspect } from 'node:util'\nimport { a, b, c, h } from '../../index.js'\n${unused && !prompt.includes('javascript:S1481') ? 'const unused = 1\n' : ''}`
  + `const outcome = fn => { try { return inspect(fn()) } catch (e) { return 'throws ' + e.name + ': ' + e.message } }\nassert.equal(process.env.TEST_PREFIX_SEEN, undefined)\n`
  + (copies === 'always' || copies && !repair ? `// copied rows ${repair}\n` : '')
  // The form the Pinner's prompt asks for.
  + `// every kind of input\nconst rows = [\n${cases.map(([input, expected]) => `  [() => ${input}, ${text(expected)}]`).join(',\n')}\n]\nfor (const [call, expected] of rows) {\n  test(String(call).replace('() => ', ''), () => assert.equal(outcome(call), expected))\n}\n`)
if (direct) {
  const name = /^\w+/.exec(cases[0][0])[0]
  writeFileSync(file.replace('public', 'direct'), readFileSync(file, 'utf8').replace("{ a, b, c, h } from '../../index.js'", `{ ${name} } from '../../${name}.js'`))
}
finish(0, { final_text: 'Recorded the public inputs.' })
