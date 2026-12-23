import { homedir, tmpdir } from 'node:os'

// Omega turns a step's exception into text, so the kind of failure travels in it.
// `unclear` is a failure nobody recognised: it may be this pull request's doing, so
// it is not waited for as long as a service that is known to be away.
export class Unavailable extends Error {
  constructor(reason: string, unclear = false) { super(`${unclear ? 'UNCLEAR ' : ''}INFRASTRUCTURE: ${reason}`) }
}
export const unavailable = (error: unknown) => String(error).includes('INFRASTRUCTURE:')
export const unclear = (error: unknown) => String(error).includes('UNCLEAR INFRASTRUCTURE:')
export const plainReason = (error: unknown) => {
  const text = String(error), mark = text.lastIndexOf('INFRASTRUCTURE:')
  return (mark < 0 ? text : text.slice(mark + 'INFRASTRUCTURE:'.length).trim()).replace(/^(?:Error:\s*|workflow failed:\s*)+/, '').trim().split('\n')[0]!.slice(0, 300)
}
export const networkFailure = (text: string) => /\b(?:ECONN\w*|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|ENETUNREACH)\b|could not resolve host|unable to access|failed to connect|couldn.t reach|connection (?:lost|refused|reset|timed out)|network|early EOF|hung up/i.test(text)
// Git says "unable to access" for a connection that failed and for GitHub's refusal; only the status tells.
export const fetchFailure = (what: string, { stderr, timedOut }: { stderr: string; timedOut?: boolean }) =>
  new Unavailable(`can't fetch ${what}: ${stderr.trim()}`, !timedOut && (/returned error: 40[134]\b/.test(stderr) || !networkFailure(stderr)))
export const duration = (ms: number) => ms < 60000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms / 60000)} minute${Math.round(ms / 60000) === 1 ? '' : 's'}`

// What a Tirion call that did not succeed says, and whether it names a service that
// is away. The words are those of Tirion 0.6.0 for a Claude plan and for a ChatGPT
// sign-in. No failed call says anything about the pull request.
export interface TirionCall { code: number; ms: number; timedOut?: boolean; classification?: string; outcome?: string; error?: string; stderr?: string }
export function tirionFailure(call: TirionCall): { reason: string; unclear: boolean } {
  const said = (call.error || call.stderr || '').trim().replace(/^(?:✖|error:|agent error:)\s*/i, '').split('\n')[0]!.trim(), after = `after ${duration(call.ms)}`
  if (call.timedOut) {
    const retried = networkFailure(said) || /provider was being retried/i.test(said)
    return { reason: `Tirion ran out of its time ${after}${retried ? ', without a connection to its provider' : ''}`, unclear: !retried }
  }
  const away = [75, 127].includes(call.code) || call.classification === 'connection_lost' || call.classification === 'budget_cap' || networkFailure(said)
    || /\bsign(?:ed)?[ -]?(?:in|out)\b|\blog(?:ged)?[ -]?(?:in|out)\b|credential|authenticat|unauthori[sz]ed|api key/i.test(said)
    || /(?:usage|rate|weekly|hour|monthly|plan's|spend|billing|extra usage) ?limit|limit.{0,20}reached|quota|credit|too many requests|usage_not_included/i.test(said) && !/(?:step|turn|continuation) limit/i.test(said)
    || /overloaded|service.?unavailable|provider (?:request|stream) failed|(?:request to|reply from) the provider|the provider's reply|didn't take the request|internal.server.error|\b(?:401|429|500|502|503|504|529)\b/i.test(said) && !/invalid.prompt|usage policy|refus/i.test(said)
  const reason = said ? `Tirion can't work: ${said}`
    : call.classification === 'connection_lost' || call.code === 75 ? `Tirion lost the connection to its provider ${after}`
    : call.classification === 'incomplete' ? `Tirion stopped with unfinished work ${after}${call.outcome ? ` (${call.outcome})` : ''}`
    : `Tirion crashed ${after}, with exit code ${call.code} and no message`
  return { reason, unclear: !away }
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

// The first /pull/7, /issues/7, /commit/abc1234 and the like in a link, and what stands before it.
function reference(link: string): { before: string[]; kind: string; id: string; rest: string } | undefined {
  const parts = link.split('/') // repeated slashes give empty parts
  for (let i = 1; i < parts.length; i++) {
    if (/[\n\r\u2028\u2029]/.test(parts[i - 1]!)) return undefined
    if (!/^(?:pulls?|issues?|merge_requests|discussions|commits?)$/i.test(parts[i]!)) continue
    let next = i + 1
    while (parts[next] === '') next++
    // GitHub leaves an underscore behind the number out of the address.
    const last = parts[next] ?? '', id = /^(?:\d+|[0-9a-f]{7,64})(?![a-z\d-])/i.exec(last)?.[0]
    if (id) return { before: parts.slice(0, i), kind: parts[i]!.toLowerCase(), id, rest: last.slice(id.length) }
  }
  return undefined
}
function closingPunctuation(text: string): string {
  let start = text.length
  while (start > 0 && '.,;:!?_'.includes(text[start - 1]!)) start--
  return text.slice(start)
}

// A link to a pull request, issue or commit as plain words; any other link as it is. One
// without a host is resolved against GitHub's own address, unless it names a file.
function inWords(link: string, relative = false): string {
  let plain = link
  try { plain = decodeURIComponent(link) } catch {}
  const found = reference(relative ? `/${plain}` : plain.replace(/^https?:\/\//i, ''))
  if (!found || relative && /^\.\w/.test(found.rest)) return link
  const { kind, id } = found, commit = kind.startsWith('commit')
  if (!commit && !/^\d+$/.test(id)) return link
  const owner = found.before.slice(1).filter(part => part && !['-', '.', '..'].includes(part)).slice(-2).join('/')
  const name = commit ? 'commit' : kind.startsWith('issue') ? 'issue' : kind.startsWith('discussion') ? 'discussion' : 'pull request'
  return `${name} ${id}${owner ? ` of ${owner}` : ''}${closingPunctuation(link)}`
}

// The one decision about what GitHub may see in a title, comment or commit message.
// Text is harmless exactly when this returns it unchanged. References become
// plain words, so the reader keeps the information and GitHub finds no link.
export function harmless(text: string): string {
  for (let before = ''; before !== text;) {
    before = text // removing one character can join the two halves of another reference
    text = text.replace(/&(?:commat|#0*64|#x0*40);/gi, '@').replace(/&(?:num|#0*35|#x0*23);/gi, '#')
      .replace(/(?:https?:\/\/|\b(?:[\w-]+\.)*github\.com(?::\d+)?\/)[^\s<>()[\]"'`]+/gi, link => inWords(link))
      // Where a link has its address: [text](address), [name]: address, href="address".
      .replace(/(\]\(\s*<?|\]:\s*<?|\bhref\s*=\s*["']?)([^\s<>()[\]"'`]+)/gi, (_, start: string, link: string) => start + inWords(link, true))
      .replace(/(?<=[\w.+-])@(?=\w)/g, ' at ').replaceAll('@', '')
      .replace(/(?<=\w)#(?=\d)/g, ' number ').replace(/#(?=\d)/g, 'number ')
      .replace(/(?<![a-z0-9])(GH)-(?=\d)/gi, '$1 ')
  }
  return text
}
// This machine's paths: the crew's own folders first, then anything that looks like one.
// A file address goes as a whole, before a folder inside it does. The mark holds a space, so
// both patterns take a mark they meet as one piece and never leave half of it.
function withoutPaths(text: string, roots: string[]): string {
  text = text.replace(/file:\/\/(?:\[local path\]|[^\s<>"'`])*/gi, '[local path]')
  // On a Mac /tmp and /var are links into /private, and programs print either form.
  for (const root of [...roots, homedir(), tmpdir()].filter(root => root.length > 1).flatMap(root => [root, `/private${root}`]).sort((a, b) => b.length - a.length)) text = text.replaceAll(root, '[local path]')
  return text.replace(/(?:\b[A-Za-z]:\\|(?<![\w.])\/(?:home|Users|root|tmp|var|private|mnt|opt|workspace|usr|srv)\/)(?:\[local path\]|[^\s<>"'`|)])*/g, '[local path]')
}
// Cleans quoted text for GitHub. One removal can uncover another, so repeat.
export function githubText(text: string, roots: string[] = []): string {
  for (let before = ''; before !== text;) { before = text; text = harmless(withoutPaths(text, roots)) }
  return text
}
// The gate in front of GitHub, for the shift and for intake: refuses what is not clean.
export function sendable(text: string, roots: string[] = []): string {
  if (harmless(text) !== text) throw new Error('refusing to send text that GitHub would turn into a reference')
  if (withoutPaths(text, roots) !== text) throw new Error("refusing to send text with this machine's paths")
  return text
}
