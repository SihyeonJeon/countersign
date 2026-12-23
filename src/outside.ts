import { homedir, tmpdir } from 'node:os'

// Omega turns a step's exception into text, so the kind of failure travels in it.
export class Unavailable extends Error {
  constructor(reason: string) { super(`INFRASTRUCTURE: ${reason}`) }
}
export const unavailable = (error: unknown) => String(error).includes('INFRASTRUCTURE:')
export const plainReason = (error: unknown) => {
  const text = String(error), mark = text.lastIndexOf('INFRASTRUCTURE:')
  return (mark < 0 ? text : text.slice(mark + 'INFRASTRUCTURE:'.length).trim()).replace(/^(?:Error:\s*|workflow failed:\s*)+/, '').trim().split('\n')[0]!.slice(0, 300)
}
export const networkFailure = (text: string) => /\b(?:ECONN\w*|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|ENETUNREACH)\b|could not resolve host|unable to access|failed to connect|connection (?:lost|refused|reset|timed out)|network|early EOF|hung up/i.test(text)

// Only a failed call's own error counts. The answer of a successful call may well
// speak of a login or a network. A call that ran out of its time is an attempt.
export function tirionUnavailable(call: { code: number; timedOut?: boolean; success?: boolean; error: string }): boolean {
  if (call.success || call.timedOut || call.code === 143) return false
  return call.code === 75 || call.code === 127 || networkFailure(call.error)
    || /usage.?limit|rate.?limit|too many requests|quota|overloaded|service.?unavailable|sign(?:ed)?[ -]?(?:in|out)\b|log(?:ged)?[ -]?(?:in|out)\b|authenticat|unauthori[sz]ed|credential|\b(?:401|429|502|503|504|529)\b/i.test(call.error)
}

// Shell words, not a shell: quotes/backslashes work; substitutions never run.
export function words(text: string): string[] {
  const result: string[] = []; let word = '', quote = '', active = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!
    if (c === '\\' && quote !== "'") { if (++i >= text.length) throw new Error('unfinished prefix escape'); word += text[i]; active = true }
    else if (quote) { if (c === quote) quote = ''; else word += c }
    else if (c === '"' || c === "'") { quote = c; active = true }
    else if (/\s/.test(c)) { if (active) result.push(word); word = ''; active = false }
    else { word += c; active = true }
  }
  if (quote) throw new Error('unfinished prefix quote')
  if (active) result.push(word)
  return result
}
export const forgePrefix = (repository: string, text = process.env.COUNTERSIGN_FORGE_PREFIX ?? '') => words(text).map(word => word.replaceAll('{repository}', repository))

// The one function in front of every text sent to GitHub, quoted inputs included.
// Removing one thing can join its neighbours into another, so repeat until stable.
export function githubText(text: string, roots: string[] = []): string {
  const local = [...roots, homedir(), tmpdir()].filter(root => root.length > 1).sort((a, b) => b.length - a.length)
  for (let before = ''; before !== text;) {
    before = text
    for (const root of local) text = text.replaceAll(root, '[local path]')
    text = text.replaceAll('@', '')
      .replace(/(?:https?:\/\/)?(?:www\.)?github\.com\/[\w.-]+\/[\w.-]+\/(?:pull|pulls|issues|discussions|commit)\/\w+[^\s<>"')\],]*/gi, '[link removed]')
      .replace(/https?:\/\/[^\s<>"')\]]*\/(?:pull|pulls|issues)\/\d+[^\s<>"')\],]*/gi, '[link removed]')
      .replace(/(?:\b[\w.-]+\/[\w.-]+)?#\d+/g, '[number removed]')
      .replace(/\bGH-\d+/gi, '[number removed]')
      .replace(/file:\/\/[^\s<>"'`]*/gi, '[local path]')
      .replace(/(?:\b[A-Za-z]:\\|(?<![\w.])\/(?:home|Users|root|tmp|var|private|mnt|opt|workspace|usr|srv)\/)[^\s<>"'`|)]*/g, '[local path]')
  }
  return text
}
