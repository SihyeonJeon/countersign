import ts from 'typescript'
import { stripTypeScriptTypes } from 'node:module'

// The code of a file, line by line, as the parsed tree has it. One line scanned on its own
// can look like something else: inside a long template, after `${a} it's`, in a comment.
export interface Token { kind: ts.SyntaxKind; start: number; end: number }
export interface Source { text: string; starts: number[]; tokens: Token[][]; code: (line: number) => string }

const K = ts.SyntaxKind
export function typeOnly(node: ts.Node): boolean {
  return ts.isTypeNode(node) || ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)
    || (ts.isImportDeclaration(node) && !!node.importClause?.isTypeOnly)
    || (ts.isExportDeclaration(node) && node.isTypeOnly)
}
// The compiler also calls these type nodes: the `void` of `void 0` and the `B` of `extends B`.
const runs = new Set([K.VoidKeyword, K.ExpressionWithTypeArguments])
const isComment = (node: ts.Node) => node.kind >= K.FirstJSDocNode && node.kind <= K.LastJSDocNode

// Node blanks types out in place, so offsets stay the same. What it can't do that with (an
// enum, .tsx) it doesn't run either; there only what is a type as a whole is left out.
function withoutTypes(file: string, text: string): string {
  if (!/\.[cm]?ts$/.test(file)) return text
  try { const plain = stripTypeScriptTypes(text); return plain.length === text.length ? plain : text } catch { return text }
}
function tokensOf(tree: ts.SourceFile): Token[] {
  const found: Token[] = []
  const visit = (node: ts.Node) => {
    if (isComment(node) || (typeOnly(node) && !runs.has(node.kind))) return
    const children = node.getChildren(tree)
    for (const child of children) visit(child)
    if (children.length || (ts.isJsxText(node) && node.containsOnlyTriviaWhiteSpaces)) return
    const start = ts.isJsxText(node) ? node.pos : node.getStart(tree)
    if (start < node.end && node.kind !== K.SyntaxList) found.push({ kind: node.kind, start, end: node.end })
  }
  visit(tree)
  return found
}
export function readSource(file: string, text: string): Source {
  // Git and the coverage count lines by \n alone; the compiler knows more line breaks.
  const starts = [0, ...[...text.matchAll(/\n/g)].map(m => m.index + 1)], tokens: Token[][] = starts.map(() => [])
  const plain = withoutTypes(file, text), endOf = (line: number) => (starts[line] ?? text.length + 1) - 1
  let line = 1
  for (const token of tokensOf(ts.createSourceFile(file, plain, ts.ScriptTarget.Latest, true))) {
    while (endOf(line) < token.start) line++
    for (let on = line; on <= starts.length && starts[on - 1]! < token.end; on++) tokens[on - 1]!.push(token)
  }
  // Two lines with the same code differ only in comments, blanks between tokens or types.
  const code = (line: number) => (tokens[line - 1] ?? []).map(({ kind, start, end }) => {
    const from = Math.max(start, starts[line - 1]!), to = Math.min(end, endOf(line))
    return `${kind} ${plain.slice(from, to).replace(/\r$/, '')}`
  }).join('\n')
  return { text, starts, tokens, code }
}

const quiet = new Set([K.OpenBraceToken, K.CloseBraceToken, K.OpenParenToken, K.CloseParenToken, K.CommaToken, K.SemicolonToken])
// The tokens that a change from `from` to `to` in this line touches. Brackets, commas and
// semicolons have no value of their own: for a change of those, their neighbours in the line,
// with a range that reaches them.
export function touchedTokens(source: Source, line: number, from: number, to: number): { touched: Token[]; from: number; to: number } {
  const own = (source.tokens[line - 1] ?? []).filter(t => !quiet.has(t.kind))
  const touched = own.filter(t => from === to ? t.start <= from && t.end >= from : t.start < to && t.end > from)
  if (touched.length) return { touched, from, to }
  const before = own.findLast(t => t.end <= from), after = own.find(t => t.start >= to)
  return { touched: [before, after].filter(t => t !== undefined), from: before?.start ?? from, to: after?.end ?? to }
}

const separators = new Set([K.CommaToken, K.SemicolonToken])
// Such a line can't run by itself, but it can be a hole in an array or the body of a loop.
export function onlySeparators(source: Source, line: number): boolean {
  const tokens = source.tokens[line - 1] ?? []
  return tokens.length > 0 && tokens.every(t => separators.has(t.kind))
}

// Whether a string or a piece of a template in this file holds the name of another file.
export function namesIn(file: string, text: string, names: string[]): string[] {
  const texts: string[] = []
  const visit = (node: ts.Node) => {
    if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) texts.push(node.text)
    ts.forEachChild(node, visit)
  }
  visit(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true))
  return names.filter(name => texts.some(text => text.split(name).some((part, i, parts) => i > 0 && !/[\w-]$/.test(parts[i - 1]!) && !/^[\w-]/.test(part))))
}
