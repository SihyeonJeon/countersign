import ts from 'typescript'

// For each branch that a change brings in or decides differently: one fault per side that
// only a test of that side can notice. `analyze` plants these beside its own for the line.
export interface Span { start: number; end: number }
// `unseen` says in words what no test has shown if the fault isn't noticed. `side` is the code
// that runs only then, if there is any: with `a && b` nothing more runs when `a` is false.
export interface Plant extends Span { replacement: string; unseen: string; side?: Span }
type Reader = (node: ts.Node) => Plant[]

const K = ts.SyntaxKind
const span = (node: ts.Node): Span => ({ start: node.getStart(), end: node.end })
const within = (inner: Span, outer: Span) => inner.start >= outer.start && inner.end <= outer.end
const plant = (at: ts.Node, replacement: string, deciding: string, side?: Span): Plant => ({ ...span(at), replacement, unseen: `${deciding} never decided a result`, side })
function short(node: ts.Node): string {
  const text = node.getText().replaceAll(/\s+/g, ' ')
  return '`' + (text.length > 60 ? text.slice(0, 59) + '…' : text) + '`'
}

const decision: Reader = node => {
  if (!ts.isIfStatement(node) && !ts.isConditionalExpression(node)) return []
  const [condition, yes, no] = ts.isIfStatement(node) ? [node.expression, node.thenStatement, node.elseStatement] : [node.condition, node.whenTrue, node.whenFalse]
  if (yes.getText() === no?.getText()) return []
  return [plant(condition, 'true', `${short(condition)} being false`, no && span(no)), plant(condition, 'false', `${short(condition)} being true`, span(yes))]
}

// `l op r` becomes `l` alone, and `r` alone by a literal in the place of `l`. Both keep
// their meaning without parentheses: `l` binds at least as tightly as the whole.
const logical = new Map<ts.SyntaxKind, [literal: string, deciding: string]>([
  [K.AmpersandAmpersandToken, ['true', 'being false']], [K.BarBarToken, ['false', 'being true']], [K.QuestionQuestionToken, ['undefined', 'having a value']]])
const operator: Reader = node => {
  const found = ts.isBinaryExpression(node) && logical.get(node.operatorToken.kind)
  if (!found || node.left.getText() === node.right.getText()) return []
  const { left, right } = node, [literal, deciding] = found
  return [plant(node, left.getText(), short(right), span(right)), plant(left, literal, `${short(left)} ${deciding}`)]
}

const assigning = new Set([K.AmpersandAmpersandEqualsToken, K.BarBarEqualsToken, K.QuestionQuestionEqualsToken])
const assignment: Reader = node => {
  if (!ts.isBinaryExpression(node) || !assigning.has(node.operatorToken.kind)) return []
  const left = node.left.getText(), right = node.right.getText()
  return [plant(node, `${left} = ${right}`, `${short(node.left)} keeping its value`),
    plant(node, ts.isExpressionStatement(node.parent) ? 'undefined' : left, `${short(node.left)} getting a new value`, span(node.right))]
}

// `a?.b` becomes `a.b`, which fails without `a`, and `undefined`, which it is without `a`.
const chain: Reader = node => {
  if (!(ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node) || ts.isCallExpression(node)) || !node.questionDotToken) return []
  let whole: ts.Node = node
  while ((ts.isOptionalChain(whole.parent) || ts.isNonNullExpression(whole.parent)) && whole.parent.expression === whole) whole = whole.parent
  const text = node.getText(), dot = span(node.questionDotToken), at = dot.start - node.getStart(), on = short(node.expression)
  const plain = text.slice(0, at) + (ts.isPropertyAccessExpression(node) ? '.' : '') + text.slice(at + 2)
  return [plant(node, plain, `${on} being null or undefined`),
    // `delete undefined` is a syntax error.
    plant(whole, ts.isDeleteExpression(whole.parent) ? 'void 0' : 'undefined', `${on} having a value`, { start: dot.end, end: node.end })]
}

// Of a parameter, of a destructured name, and in a pattern that is assigned to: `[a = 1] = list`.
function defaultOf(node: ts.Node): [name: ts.Node, value: ts.Expression | undefined] | undefined {
  if (ts.isParameter(node) || ts.isBindingElement(node)) return [node.name, node.initializer]
  if (ts.isShorthandPropertyAssignment(node)) return [node.name, node.objectAssignmentInitializer]
  if (!ts.isBinaryExpression(node) || node.operatorToken.kind !== K.EqualsToken) return undefined
  return ts.isArrayLiteralExpression(node.parent) || ts.isPropertyAssignment(node.parent) ? [node.left, node.right] : undefined
}
const defaulted: Reader = node => {
  const [name, value] = defaultOf(node) ?? []
  return name && value ? [plant(value, 'undefined', `leaving out ${short(name)}`, span(value))] : []
}

function outside(node: ts.Node): ts.Node { return ts.isParenthesizedExpression(node.parent) ? outside(node.parent) : node }
// In a condition, alone or beside `!`, `&&` and `||`, the faults above already ask for both sides.
function inCondition(node: ts.Node): boolean {
  const at = outside(node), p = at.parent
  if (ts.isIfStatement(p)) return true
  if (ts.isConditionalExpression(p)) return p.condition === at
  if (ts.isPrefixUnaryExpression(p)) return p.operator === K.ExclamationToken && inCondition(p)
  return ts.isBinaryExpression(p) && [K.AmpersandAmpersandToken, K.BarBarToken].includes(p.operatorToken.kind) && inCondition(p)
}
const equalities = new Set([K.EqualsEqualsToken, K.EqualsEqualsEqualsToken, K.ExclamationEqualsToken, K.ExclamationEqualsEqualsToken])
const moved = new Map<ts.SyntaxKind, string>([[K.LessThanToken, '<='], [K.LessThanEqualsToken, '<'], [K.GreaterThanToken, '>='], [K.GreaterThanEqualsToken, '>']])
const comparison: Reader = node => {
  if (!ts.isBinaryExpression(node)) return []
  const { left, right, operatorToken: { kind } } = node, other = moved.get(kind)
  if (!other && !equalities.has(kind)) return []
  const sides = inCondition(node) ? [] : [plant(node, 'true', `${short(node)} being false`), plant(node, 'false', `${short(node)} being true`)]
  return other ? [...sides, { ...span(node), replacement: `${left.getText()} ${other} ${right.getText()}`, unseen: `no test at the limit of ${short(node)}` }] : sides
}

// A number with its minus; not the name of a property, and not `void 0`.
function isNumber(node: ts.Node): boolean {
  const p = node.parent, literal = ts.isNumericLiteral(node) || ts.isBigIntLiteral(node)
  if (ts.isPrefixUnaryExpression(node)) return node.operator === K.MinusToken && isNumber(node.operand)
  return literal && !ts.isVoidExpression(p) && !('name' in p && p.name === node) && !('propertyName' in p && p.propertyName === node)
}
function raised(node: ts.Node): string {
  const [sign, literal] = ts.isPrefixUnaryExpression(node) ? ['-', node.operand] : ['', node], { text } = literal as ts.LiteralExpression
  const next = ts.isBigIntLiteral(literal) ? `${BigInt(sign + BigInt(text.slice(0, -1))) + 1n}n` : String(Number(sign + text) + 1)
  return ts.isPropertyAccessExpression(node.parent) ? `(${next})` : next
}
// A test at the limit of `n < 5` or `n >= 5` notices `6` too, and one of both sides of `n === 5`.
function askedByComparison(node: ts.Node): boolean {
  const at = outside(node), p = at.parent
  if (!ts.isBinaryExpression(p)) return false
  const { kind } = p.operatorToken
  return equalities.has(kind) || (p.right === at ? [K.LessThanToken, K.GreaterThanEqualsToken] : [K.GreaterThanToken, K.LessThanEqualsToken]).includes(kind)
}
// The others, `n > 5` and `n <= 5`, change only for a value above 5 and up to 6.
const number: Reader = node => {
  if (!isNumber(node) || isNumber(node.parent) || askedByComparison(node)) return []
  const p = outside(node).parent, next = raised(node), beside = ts.isBinaryExpression(p) && moved.has(p.operatorToken.kind)
  const unnoticed = beside ? `a value just above ${short(node)}, such as \`${next}\`,` : `when ${short(node)} is one more`
  return [{ ...span(node), replacement: next, unseen: `no test notices ${unnoticed} in ${short(p)}` }]
}
// A number also counts as changed when the calculation, comparison or call it stands in is.
function changedWith(node: ts.Node): ts.Node {
  if (!isNumber(node)) return node
  const p = outside(node).parent, kind = ts.isBinaryExpression(p) ? p.operatorToken.kind : undefined
  const calculates = kind !== undefined && !logical.has(kind) && (kind < K.FirstAssignment || kind > K.LastAssignment)
  return calculates || ts.isCallExpression(p) || ts.isNewExpression(p) ? p : node
}
const readers = [decision, operator, assignment, chain, defaulted, comparison, number]

// `nodes` are those of the file that aren't types, `touched` the changed tokens; `own` is
// where the line's own fault is.
export function branchPlants(tree: ts.SourceFile, nodes: ts.Node[], touched: Span[], own: Span): Plant[] {
  const holdsAll = (at: Span) => touched.every(t => within(t, at))
  // A change in the body of a callback isn't one of the expression around that callback.
  const bodies = nodes.filter(n => ts.isBlock(n) && ts.isFunctionLike(n.parent)).map(n => span(n)).filter(body => holdsAll(body))
  const functions = nodes.filter(n => ts.isFunctionLike(n)).map(n => span(n))
  return nodes.flatMap(node => {
    const around = changedWith(node), at = span(around)
    // Nor is a change in any function that stands beside a number in a call.
    const counts = (t: Span) => within(t, at) && (around === node || !functions.some(f => within(t, f) && within(f, at)))
    if (!touched.some(t => counts(t)) || bodies.some(body => within(body, at))) return []
    const plants = readers.flatMap(reader => reader(node))
    // A change within one side leaves the others as they were. It needs the fault of that
    // side, and not even that if the line's own fault is in there.
    const changed = plants.find(p => p.side && holdsAll(p.side))
    if (!changed) return plants
    return within(own, changed.side!) ? [] : [changed]
  }).filter(p => tree.text.slice(p.start, p.end) !== p.replacement)
}
