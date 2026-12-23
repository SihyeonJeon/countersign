import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import type { CodeLine, Fault } from './contracts.ts'

// The compiler is large and its ASTs are short-lived. Do not retain either in
// the long-lived Omega crew. This trusted helper parses text; it never runs it.
async function parse(request: unknown): Promise<any> {
  return new Promise((resolve, reject) => {
    const child = execFile(process.execPath, [fileURLToPath(new URL('./syntax-worker.ts', import.meta.url))], {
      timeout: 30000, maxBuffer: 32 * 1024 * 1024, env: { PATH: '/usr/bin:/bin', ...(process.env.NODE_COMPILE_CACHE ? { NODE_COMPILE_CACHE: process.env.NODE_COMPILE_CACHE } : {}) }
    }, (error, stdout) => {
      if (error) reject(error)
      else { try { resolve(JSON.parse(stdout)) } catch (error) { reject(error) } }
    })
    child.stdin!.on('error', error => { if ((error as NodeJS.ErrnoException).code !== 'EPIPE') reject(error) })
    child.stdin!.end(JSON.stringify(request))
  })
}
export const analyzeSyntax = (file: string, base: string, head: string, diff: string): Promise<{ lines: CodeLine[]; faults: Fault[] }> => parse({ kind: 'analyze', file, base, head, diff })
export const namesInText = (files: { file: string; text: string }[], names: string[]): Promise<{ file: string; names: string[] }[]> => parse({ kind: 'names', files, names })
export const inspectImports = (file: string, text: string): Promise<{ imports: string[]; unsafe: boolean }> => parse({ kind: 'imports', file, text })
