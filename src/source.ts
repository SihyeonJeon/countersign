import ts from 'typescript'
import { branchPlants } from './branches.ts'
import type { Plant } from './branches.ts'
import { onlySeparators, readSource, touchedTokens, typeOnly } from './tokens.ts'
import type { Source } from './tokens.ts'
import type { CodeLine, Fault } from './contracts.ts'

type Change = { line: number; from: number; to: number }
type Side = 'base' | 'head'

type Line = { line: number; text: string }
const lineText = ({ text, starts }: Source, line: number) => text.slice(starts[line - 1], starts[line] === undefined ? undefined : starts[line] - 1)
// Narrow paired replacements to the changed characters, rather than mutating an unrelated call.
function alike(a: string, b: string): [prefix: number, suffix: number] {
  const shorter = Math.min(a.length, b.length)
  let prefix = 0, suffix = 0
  while (prefix < shorter && a[prefix] === b[prefix]) prefix++
  while (suffix < shorter - prefix && a.at(-1 - suffix) === b.at(-1 - suffix)) suffix++
  return [prefix, suffix]
}
// A line that stayed can change too: between two new lines `/*` and `*/` it's a comment now.
function otherCode(base: Source, head: Source, from: Record<Side, number>, until: number): Record<Side, Change>[] {
  const found: Record<Side, Change>[] = []
  for (let old = from.base, next = from.head; old < until && next <= head.starts.length; old++, next++) {
    const text = lineText(base, old), whole = { from: 0, to: text.length }
    if (text === lineText(head, next) && base.code(old) !== head.code(next)) found.push({ base: { line: old, ...whole }, head: { line: next, ...whole } })
  }
  return found
}

// Zero-context hunks retain the exact old/new line correspondence. Whether a pair holds
// changed code is decided by the tokens of both whole lines.
function changes(diff: string, base: Source, head: Source): Record<Side, Change[]> {
  const result: Record<Side, Change[]> = { base: [], head: [] }
  let old = 0, next = 0, inHunk = false, after = { base: 1, head: 1 }
  const stayed = (until: number) => otherCode(base, head, after, until).forEach(c => { result.base.push(c.base); result.head.push(c.head) })
  let removed: Line[] = [], added: Line[] = []
  const flush = () => {
    for (let i = 0; i < Math.max(removed.length, added.length); i++) {
      const a = removed[i], b = added[i]
      if (a && b && base.code(a.line) === head.code(b.line)) continue
      const [prefix, suffix] = a && b ? alike(a.text, b.text) : [0, 0]
      if (a) result.base.push({ line: a.line, from: prefix, to: a.text.length - suffix })
      if (b) result.head.push({ line: b.line, from: prefix, to: b.text.length - suffix })
    }
    removed = []; added = []
  }
  for (const line of diff.split('\n')) {
    const hunk = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line)
    if (hunk) {
      const [, oldStart, oldCount = 1, nextStart, nextCount = 1] = hunk.map(n => n === undefined ? n : Number(n)) as [number, number, number | undefined, number, number | undefined]
      flush(); old = oldStart; next = nextStart; inHunk = true
      // Without lines on a side, a hunk names the line before it.
      stayed(oldCount ? oldStart : oldStart + 1)
      after = { base: oldStart + (oldCount || 1), head: nextStart + (nextCount || 1) }
      continue
    }
    if (line.startsWith('diff --git')) { flush(); inHunk = false }
    if (!inHunk) continue
    if (line.startsWith('-')) removed.push({ line: old++, text: line.slice(1) })
    else if (line.startsWith('+')) added.push({ line: next++, text: line.slice(1) })
    else if (line.startsWith(' ')) { flush(); old++; next++ }
  }
  flush()
  stayed(base.starts.length + 1)
  return result
}

function condition(node: ts.Node): ts.Expression | undefined {
  if (ts.isIfStatement(node) || ts.isWhileStatement(node) || ts.isDoStatement(node)) return node.expression
  if (ts.isForStatement(node) || ts.isConditionalExpression(node)) return node.condition
  return undefined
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
  if (ts.isTaggedTemplateExpression(node.parent) && node.parent.template === node) return false // `tag` needs a template
  if (ts.isLiteralExpression(node) && ts.isPropertyAssignment(node.parent) && node.parent.name === node) return false
  return !ts.isArrowFunction(node) && !ts.isFunctionExpression(node) && !ts.isClassExpression(node)
}
function alternatives(node: ts.Expression): string[] {
  if (node.kind === ts.SyntaxKind.TrueKeyword) return ['false']
  if (node.kind === ts.SyntaxKind.FalseKeyword) return ['true']
  if (ts.isNumericLiteral(node)) return [`(${Number(node.text) === 0 ? 1 : 0})`]
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return ['""', '"fault"']
  // One matches nothing, the other everything.
  if (ts.isRegularExpressionLiteral(node)) return ['(?!)', '(?:)'].map(never => `/${never}/${node.text.slice(node.text.lastIndexOf('/') + 1)}`)
  if (ts.isCallExpression(node) && node.arguments.length) return [`(${node.arguments[0]!.getText()})`]
  return ['false', '(0)', '""']
}

// The faults for the sides of changed branches, after those of the lines themselves and
// without the ones that are already there. Each is named by its place, since a line can have many.
function forSides(file: string, side: Side, { text, starts }: Source, plants: Plant[], own: Fault[]): Fault[] {
  const key = (f: { start: number; end: number; replacement: string }) => `${f.start}-${f.end}:${f.replacement}`
  const planted = new Set(own.filter(f => f.side === side).map(key))
  return plants.filter(p => !planted.has(key(p)) && planted.add(key(p))).map(({ start, end, replacement, unseen }) => {
    const line = starts.findLastIndex(s => s <= start) + 1, column = start - starts[line - 1]! + 1, original = text.slice(start, end)
    return { id: `${side}:${file}:${line}:${column}-${column + end - start}:${replacement}`, file, line, side, start, end, replacement, original,
      description: `${side} ${file}:${line}: ${original} -> ${replacement}`, unseen }
  })
}

export function analyze(file: string, base: string, head: string, diff: string): { lines: CodeLine[]; faults: Fault[] } {
  const sources = { base: readSource(file, base), head: readSource(file, head) }
  const inventory = changes(diff, sources.base, sources.head), lines: CodeLine[] = [], faults: Fault[] = []
  for (const side of ['base', 'head'] as const) {
    const source = sources[side], { text, starts } = source
    const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
    const nodes: ts.Node[] = [], plants: Plant[] = []
    const visit = (node: ts.Node) => { if (!typeOnly(node)) { nodes.push(node); ts.forEachChild(node, visit) } }
    visit(tree)
    for (const change of inventory[side]) {
      const offset = starts[change.line - 1]
      if (offset === undefined) continue
      const end = starts[change.line] ?? text.length
      const { touched, from, to } = touchedTokens(source, change.line, offset + change.from, offset + change.to)
      if (!touched.length) {
        if (onlySeparators(source, change.line)) lines.push({ file, line: change.line, side, unrunnable: true, noFault: "a line of only commas or semicolons can change a result, but it can't run by itself and no fault can be planted on it" })
        continue
      }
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
      plants.push(...branchPlants(tree, nodes, touched, { start, end: stop }))
    }
    faults.push(...forSides(file, side, source, plants, faults))
  }
  return { lines, faults }
}
