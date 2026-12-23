import ts from 'typescript'
import { branchPlants } from './branches.ts'
import type { Plant } from './branches.ts'
import type { CodeLine, Fault } from './contracts.ts'

type Change = { line: number; from: number; to: number }
type Side = 'base' | 'head'

// Zero-context hunks retain the exact old/new line correspondence. Narrow paired
// replacements to the changed characters, rather than mutating an unrelated call.
function changes(diff: string): Record<Side, Change[]> {
  const result: Record<Side, Change[]> = { base: [], head: [] }
  let old = 0, next = 0, inHunk = false
  let removed: { line: number; text: string }[] = [], added: typeof removed = []
  const flush = () => {
    for (let i = 0; i < Math.max(removed.length, added.length); i++) {
      const a = removed[i], b = added[i]
      let prefix = 0, suffix = 0
      if (a && b) {
        while (prefix < Math.min(a.text.length, b.text.length) && a.text[prefix] === b.text[prefix]) prefix++
        while (suffix < Math.min(a.text.length, b.text.length) - prefix && a.text.at(-1 - suffix) === b.text.at(-1 - suffix)) suffix++
      }
      const hasCode = (text: string) => ts.createScanner(ts.ScriptTarget.Latest, true, ts.LanguageVariant.Standard, text).scan() !== ts.SyntaxKind.EndOfFileToken
      if (a && b && !hasCode(a.text.slice(prefix, a.text.length - suffix)) && !hasCode(b.text.slice(prefix, b.text.length - suffix))) continue
      if (a) result.base.push({ line: a.line, from: prefix, to: a.text.length - suffix })
      if (b) result.head.push({ line: b.line, from: prefix, to: b.text.length - suffix })
    }
    removed = []; added = []
  }
  for (const line of diff.split('\n')) {
    const hunk = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line)
    if (hunk) { flush(); old = Number(hunk[1]); next = Number(hunk[2]); inHunk = true; continue }
    if (line.startsWith('diff --git')) { flush(); inHunk = false }
    if (!inHunk) continue
    if (line.startsWith('-')) removed.push({ line: old++, text: line.slice(1) })
    else if (line.startsWith('+')) added.push({ line: next++, text: line.slice(1) })
    else if (line.startsWith(' ')) { flush(); old++; next++ }
  }
  flush()
  return result
}

function condition(node: ts.Node): ts.Expression | undefined {
  if (ts.isIfStatement(node) || ts.isWhileStatement(node) || ts.isDoStatement(node)) return node.expression
  if (ts.isForStatement(node) || ts.isConditionalExpression(node)) return node.condition
  return undefined
}
function typeOnly(node: ts.Node): boolean {
  return ts.isTypeNode(node) || ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)
    || (ts.isImportDeclaration(node) && !!node.importClause?.isTypeOnly)
    || (ts.isExportDeclaration(node) && node.isTypeOnly)
}
function valueExpression(node: ts.Node): node is ts.Expression {
  if (!ts.isExpression(node)) return false
  if (ts.isIdentifier(node) || ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) {
    const p = node.parent
    return (ts.isReturnStatement(p) || ts.isThrowStatement(p)) && p.expression === node
      || ts.isVariableDeclaration(p) && p.initializer === node
      || ts.isPropertyAssignment(p) && p.initializer === node
      || ts.isBinaryExpression(p) && (p.right === node || p.operatorToken.kind < ts.SyntaxKind.FirstAssignment || p.operatorToken.kind > ts.SyntaxKind.LastAssignment)
      || (ts.isCallExpression(p) || ts.isNewExpression(p)) && !!p.arguments?.some(a => a === node)
      || ts.isArrayLiteralExpression(p) && p.elements.some(a => a === node)
      || ts.isConditionalExpression(p) || ts.isParenthesizedExpression(p)
      || ts.isArrowFunction(p) && p.body === node
      || (ts.isForOfStatement(p) || ts.isForInStatement(p) || ts.isSwitchStatement(p)) && p.expression === node
  }
  if (ts.isStringLiteral(node) && (ts.isImportDeclaration(node.parent) || ts.isExportDeclaration(node.parent))) return false
  if (ts.isLiteralExpression(node) && ts.isPropertyAssignment(node.parent) && node.parent.name === node) return false
  return !ts.isArrowFunction(node) && !ts.isFunctionExpression(node) && !ts.isClassExpression(node)
}
function alternatives(node: ts.Expression): string[] {
  if (node.kind === ts.SyntaxKind.TrueKeyword) return ['false']
  if (node.kind === ts.SyntaxKind.FalseKeyword) return ['true']
  if (ts.isNumericLiteral(node)) return [`(${Number(node.text) === 0 ? 1 : 0})`]
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return ['""', '"fault"']
  if (ts.isCallExpression(node) && node.arguments.length) return [`(${node.arguments[0]!.getText()})`]
  return ['false', '(0)', '""']
}

// The faults for the sides of changed branches, after those of the lines themselves and
// without the ones that are already there. Each is named by its place, since a line can have many.
function forSides(file: string, side: Side, tree: ts.SourceFile, plants: Plant[], own: Fault[]): Fault[] {
  const key = (f: { start: number; end: number; replacement: string }) => `${f.start}-${f.end}:${f.replacement}`
  const planted = new Set(own.filter(f => f.side === side).map(key))
  return plants.filter(p => !planted.has(key(p)) && planted.add(key(p))).map(({ start, end, replacement, deciding }) => {
    const at = tree.getLineAndCharacterOfPosition(start), line = at.line + 1, original = tree.text.slice(start, end)
    return { id: `${side}:${file}:${line}:${at.character + 1}-${at.character + 1 + end - start}:${replacement}`, file, line, side, start, end, replacement, original,
      description: `${side} ${file}:${line}: ${original} -> ${replacement}`, deciding }
  })
}

export function analyze(file: string, base: string, head: string, diff: string): { lines: CodeLine[]; faults: Fault[] } {
  const inventory = changes(diff), lines: CodeLine[] = [], faults: Fault[] = []
  for (const side of ['base', 'head'] as const) {
    const text = side === 'base' ? base : head
    const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
    const starts = tree.getLineStarts()
    const nodes: ts.Node[] = [], plants: Plant[] = []
    const visit = (node: ts.Node) => { if (!typeOnly(node)) { nodes.push(node); ts.forEachChild(node, visit) } }
    visit(tree)
    for (const change of inventory[side]) {
      const offset = starts[change.line - 1]
      if (offset === undefined) continue
      const end = starts[change.line] ?? text.length
      const scanner = ts.createScanner(ts.ScriptTarget.Latest, true, tree.languageVariant, text.slice(offset, end))
      const tokens: { start: number; end: number }[] = []
      for (let token = scanner.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scanner.scan()) {
        if ([ts.SyntaxKind.OpenBraceToken, ts.SyntaxKind.CloseBraceToken, ts.SyntaxKind.SemicolonToken,
          ts.SyntaxKind.CommaToken, ts.SyntaxKind.OpenParenToken, ts.SyntaxKind.CloseParenToken].includes(token)) continue
        const start = offset + scanner.getTokenPos(), stop = offset + scanner.getTextPos()
        if (nodes.some(n => n !== tree && n.getStart(tree) <= start && n.end >= stop && !typeOnly(n))) tokens.push({ start, end: stop })
      }
      // Ignore changes confined to comments/trivia, including a comment on a code line.
      const from = offset + change.from, to = offset + change.to
      const touched = tokens.filter(t => from === to ? t.start <= from && t.end >= from : t.start < to && t.end > from)
      if (!touched.length) continue
      const obligation: CodeLine = { file, line: change.line, side }
      lines.push(obligation)
      const overlaps = (n: ts.Node) => from === to
        ? n.getStart(tree) <= from && n.end >= from
        : n.getStart(tree) < to && n.end > from
      const wholeLine = change.from === 0 && change.to >= text.slice(offset, end).trimEnd().length
      const covers = (n: ts.Node) => wholeLine || touched.every(t => n.getStart(tree) <= t.start && n.end >= t.end)
      const smallest = <T extends ts.Node>(list: T[]) => list.sort((a, b) => (a.end - a.getStart(tree)) - (b.end - b.getStart(tree)))[0]
      // Never escape a return/assignment/etc. to mutate a surrounding factory
      // call, function expression or module initializer.
      const statement = smallest(nodes.filter(n => ts.isStatement(n) && !ts.isBlock(n) && overlaps(n) && covers(n)))
      const inside = (n: ts.Node) => !!statement && n.getStart(tree) >= statement.getStart(tree) && n.end <= statement.end
      const conditions = nodes.filter(inside).map(condition).filter((n): n is ts.Expression => !!n && overlaps(n) && covers(n))
      let selected: ts.Node | undefined = smallest(conditions)
      let replacements: string[] = selected ? ['true', 'false'] : []
      if (!selected) {
        const values = nodes.filter(n => inside(n) && valueExpression(n) && overlaps(n) && covers(n))
        const atom = (n: ts.Node) => ts.isIdentifier(n) || ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n)
        selected = wholeLine ? smallest(values.filter(n => !atom(n))) ?? smallest(values) : smallest(values)
        if (selected) replacements = ['undefined']
      }
      if (!selected) {
        selected = smallest(nodes.filter(n => (ts.isExpressionStatement(n) || ts.isThrowStatement(n)
          || ts.isBreakStatement(n) || ts.isContinueStatement(n) || (ts.isReturnStatement(n) && !n.expression)) && inside(n) && overlaps(n) && covers(n)))
        if (selected) replacements = ['']
      }
      if (!selected && statement) {
        // A keyword or a name changed along with its value, so no expression holds the
        // whole change (`return a` became `if (b) return a`). Take the statement's own
        // value: the condition of the first statement the change touches, else the first whole expression.
        const touching = nodes.filter(n => inside(n) && overlaps(n))
        selected = touching.filter(n => ts.isStatement(n)).map(condition).find(n => n && overlaps(n))
        if (selected) replacements = ['true', 'false']
        else {
          selected = touching.find(valueExpression)
          if (selected) replacements = ['undefined']
        }
      }
      if (!selected) { obligation.noFault = 'changed code has no supported expression or removable statement'; continue }
      const start = selected.getStart(tree), stop = selected.end
      for (const replacement of replacements) {
        faults.push({ id: `${side}:${file}:${change.line}:${replacement || 'remove'}`, file, line: change.line,
          side, start, end: stop, replacement, original: text.slice(start, stop),
          description: `${side} ${file}:${change.line}: ${text.slice(start, stop)} -> ${replacement || '(remove statement)'}`,
          ...(replacement === 'undefined' ? { alternatives: alternatives(selected as ts.Expression) } : {}) })
      }
      plants.push(...branchPlants(tree, nodes, { start: from, end: to }, { start, end: stop }))
    }
    faults.push(...forSides(file, side, tree, plants, faults))
  }
  return { lines, faults }
}
