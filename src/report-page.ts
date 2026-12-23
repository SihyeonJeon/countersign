import { visible } from './report.ts'
import type { Block, Inline, Page, Rich } from './report.ts'

const style = `
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{margin:0;background:#ffffff;color:#1f2328;font:400 16px/25.6px ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;overflow-wrap:break-word}
main{max-width:721px;margin:0 auto;padding:64px 32px 96px}
h1{font-size:32px;line-height:40px;font-weight:600;margin:0}
h2{font-size:24px;line-height:30px;font-weight:600;margin:96px 0 16px}
h1+.quiet{margin:8px 0 0}
h1+.quiet+h2{margin-top:48px}
p{margin:0 0 24px}
h3{font-size:16px;line-height:25.6px;font-weight:600;color:#191034;margin:0 0 8px}
article{margin:0 0 56px}
article>:last-child,section>:last-child{margin-bottom:0}
.quiet{font-size:14px;color:#59636e;margin-bottom:8px}
a{color:#0969da;text-decoration:underline}
a:hover,a:focus,summary:hover,summary:focus{background:#ddf4ff}
a:focus-visible,summary:focus-visible{outline:2px solid #0969da;outline-offset:2px}
code,pre{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
code{font-size:14.4px;line-height:1;overflow-wrap:anywhere;white-space:break-spaces}
pre{background:#f6f8fa;padding:16px;border-radius:6px;font-size:13.6px;line-height:19.7px;margin:0 0 24px;white-space:pre-wrap;overflow-wrap:anywhere}
pre code{font-size:inherit;line-height:inherit}
table{border-collapse:collapse;font-size:14px;line-height:20px;margin:0 0 24px;position:relative;left:50%;transform:translateX(-50%);width:max-content;min-width:100%;max-width:min(846px,calc(100vw - 80px))}
th,td{padding:6px 13px;border:1px solid #d1d9e0;text-align:left;vertical-align:top;overflow-wrap:break-word}
th{font-weight:600}
tbody tr:nth-child(even){background:#f6f8fa}
td code{font-size:14px}
summary{font-size:16px;font-weight:600;cursor:pointer;padding:4px 0}
details[open]>summary{margin-bottom:16px}
table+article{margin-top:56px}
@media (min-width:641px){
.changes td:first-child{min-width:290px}
.inputs td:nth-child(2){min-width:225px}
.inputs td:last-child{min-width:225px}
}
@media (max-width:640px){
main{padding:32px 16px 64px}
h1{font-size:26px;line-height:33px}
h2{margin-top:64px}
table{display:block;left:0;transform:none;width:100%;max-width:100%}
thead,tbody{display:block}
.changes tr{display:grid;grid-template-columns:1fr 1fr}
.changes th,.changes td{margin:0 -1px -1px 0}
.changes th:first-child,.changes td:first-child{grid-column:1/-1}
.changes th:nth-child(n+4){display:none}
.changes td:nth-child(4):last-child{grid-column:1/-1}
.changes td[data-name]::before{content:attr(data-name) ": ";color:#59636e}
.stack thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.stack tr{display:block;border:1px solid #d1d9e0;margin-bottom:-1px;padding:6px 13px}
.stack td{display:block;border:0;padding:2px 0}
.stack td[data-name]::before{content:attr(data-name) ": ";color:#59636e}
}
@media print{
body,h3,.quiet,a,summary,td[data-name]::before{color:#000}
body,pre,tbody tr:nth-child(even){background:#fff}
main{max-width:none;padding:0}
pre{border:1px solid #000}
h2{margin-top:40px}
h2,h3{break-after:avoid}
tr,pre{break-inside:avoid}
table{left:0;transform:none;width:100%;max-width:100%}
a[href^="http"]::after{content:" (" attr(href) ")";overflow-wrap:anywhere}
summary{list-style:none}
details::details-content{display:block;content-visibility:visible;block-size:auto;opacity:1}
}
`
const escape = (text: string) => visible(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
function inline(item: Inline): string {
  if (typeof item === 'string') return escape(item)
  if ('code' in item) return item.code ? `<code>${escape(item.code)}</code>` : '(empty)'
  return item.href === undefined ? escape(item.text) : `<a href="${escape(item.href)}">${escape(item.text)}</a>`
}
const html = (rich: Rich): string => rich.map(inline).join('')
// From column `named` on, a narrow screen repeats the column's name before the value.
// The roles keep a table a table where a narrow screen lays it out as blocks.
const table = (kind: string, head: string[], rows: string[][], named: number) => `<table class="${kind}" role="table"><thead role="rowgroup"><tr role="row">${head.map(h => `<th role="columnheader" scope="col">${escape(h)}</th>`).join('')}</tr></thead><tbody role="rowgroup">
${rows.map(cells => `<tr role="row">${cells.map((cell, i) => `<td role="cell"${i >= named ? ` data-name="${escape(head[i]!)}"` : ''}>${cell}</td>`).join('')}</tr>`).join('\n')}
</tbody></table>`
function block(b: Block): string {
  if (b.kind === 'heading') return `<h2>${escape(b.text)}</h2>`
  if (b.kind === 'paragraph') return `<p${b.quiet ? ' class="quiet"' : ''}>${html(b.text)}</p>`
  if (b.kind === 'entry') return `<article>\n<h3>${html(b.title)}</h3>\n${b.blocks.map(block).join('\n')}\n</article>`
  if (b.kind === 'changes') return table('changes', ['Input', 'Before', 'After', ...b.rows[0]?.numbers.map(([name]) => name) ?? []], b.rows.map(r => [...[r.input, r.before, r.after].map(lines => lines.map(html).join('<br>')), ...r.numbers.map(([, value]) => escape(value))]), 3)
  if (b.kind === 'table') return table(b.inputs ? 'stack inputs' : 'stack', b.head, b.rows.map(cells => cells.map(html)), b.head.length > 2 ? 1 : Infinity)
  if (b.kind === 'command') return `<pre><code>${escape(b.text)}</code></pre>`
  return `<details>\n<summary>${escape(b.summary)}</summary>\n${b.blocks.map(block).join('\n')}\n</details>`
}
// One file that asks for nothing: the policy in its head refuses scripts and every request.
export function page(document: Page): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(document.title)}</title>
<style>${style}</style>
</head>
<body>
<main>
<h1>${escape(document.title)}</h1>
<p class="quiet">${escape(document.note)}</p>
${document.blocks.map(block).join('\n')}
</main>
</body>
</html>
`
}
