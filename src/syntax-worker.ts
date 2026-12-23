import ts from 'typescript'
import { analyze } from './source.ts'

let input = ''
for await (const data of process.stdin) input += data
const request = JSON.parse(input)
if (request.kind === 'analyze') {
  console.log(JSON.stringify(analyze(request.file, request.base, request.head, request.diff)))
} else if (request.kind === 'imports') {
  const tree = ts.createSourceFile(request.file, request.text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
  const imports: string[] = []
  let unsafe = false
  const visit = (node: ts.Node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) imports.push(node.moduleSpecifier.text)
    if ((ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword)
      || (ts.isIdentifier(node) && ['require', 'createRequire'].includes(node.text)) || ts.isImportEqualsDeclaration(node)) unsafe = true
    ts.forEachChild(node, visit)
  }
  visit(tree)
  console.log(JSON.stringify({ imports, unsafe }))
} else throw new Error('unknown syntax operation')
