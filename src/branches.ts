import ts from 'typescript'

// For each branch that a change brings in or decides differently: one fault per side that
// only a test of that side can notice. `analyze` plants these beside its own for the line.
export interface Span { start: number; end: number }
// `deciding` says in words what a test has to show. `side` is the code that runs only then,
// if there is any: with `a && b` nothing more runs when `a` is false.
export interface Plant extends Span { replacement: string; deciding: string; side?: Span }
type Reader = (node: ts.Node) => Plant[]

const K = ts.SyntaxKind
const span = (node: ts.Node): Span => ({ start: node.getStart(), end: node.end })
const within = (inner: Span, outer: Span) => inner.start >= outer.start && inner.end <= outer.end
const plant = (at: ts.Node, replacement: string, deciding: string, side?: Span): Plant => ({ ...span(at), replacement, deciding, side })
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
const readers = [decision, operator, assignment, chain, defaulted]

const quiet = new Set([K.OpenBraceToken, K.CloseBraceToken, K.OpenParenToken, K.CloseParenToken, K.CommaToken, K.SemicolonToken, K.EndOfFileToken, K.SyntaxList])
// The changed tokens as the tree has them: a scan of one line goes wrong after `${a} it's`.
function changedTokens(node: ts.Node, change: Span): Span[] {
  const at = span(node), touches = change.start === change.end ? at.start <= change.start && at.end >= change.start : at.start < change.end && at.end > change.start
  if (!touches || (node.kind >= K.FirstJSDocNode && node.kind <= K.LastJSDocNode)) return []
  const children = node.getChildren()
  if (children.length) return children.flatMap(child => changedTokens(child, change))
  return quiet.has(node.kind) ? [] : [at]
}

// `nodes` are those of the file that aren't types; `own` is where the line's own fault is.
export function branchPlants(tree: ts.SourceFile, nodes: ts.Node[], change: Span, own: Span): Plant[] {
  const touched = changedTokens(tree, change)
  const holdsAll = (at: Span) => touched.every(t => within(t, at))
  // A change in the body of a callback isn't one of the expression around that callback.
  const bodies = nodes.filter(n => ts.isBlock(n) && ts.isFunctionLike(n.parent)).map(span).filter(holdsAll)
  return nodes.flatMap(node => {
    const at = span(node)
    if (!touched.some(t => within(t, at)) || bodies.some(body => within(body, at))) return []
    const plants = readers.flatMap(reader => reader(node))
    // A change within one side leaves the others as they were. It needs the fault of that
    // side, and not even that if the line's own fault is in there.
    const changed = plants.find(p => p.side && holdsAll(p.side))
    if (!changed) return plants
    return within(own, changed.side!) ? [] : [changed]
  }).filter(p => tree.text.slice(p.start, p.end) !== p.replacement)
}
