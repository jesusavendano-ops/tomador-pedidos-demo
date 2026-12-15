import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const [proposalPath = 'dist/index.html', outputPath = 'docs/index.html'] = process.argv.slice(2)
const read = path => readFileSync(path, 'utf8').replace(/^\uFEFF/, '')
const fromProject = path => read(new URL('../' + path, import.meta.url))
const asset = href => read(join(dirname(proposalPath), 'assets', href.split('/').at(-1)))
const entry = read(proposalPath)
const scriptTag = /<script type="module" crossorigin src="([^"]+)"><\/script>/
const styleTag = /<link rel="stylesheet" crossorigin href="([^"]+)">/

let proposal
if (scriptTag.test(entry) && styleTag.test(entry)) {
  proposal = entry
    .replace(scriptTag, (_, href) => '<script type="module">\n' + asset(href).replace(/<\/script/gi, '<\\/script') + '\n</script>')
    .replace(styleTag, (_, href) => '<style>\n' + asset(href) + '\n</style>')
} else if (/<script type="module"[^>]*>\s*[^<]/.test(entry) && /<style\b/.test(entry)) {
  proposal = entry
} else {
  throw new Error('Usa el index.html de la propuesta generado por Vite.')
}

const scriptString = html => JSON.stringify(html).replace(/</g, '\\u003c')
const output = fromProject('comparador/index.html')
  .replace('/* ACTUAL_HTML */', () => scriptString(fromProject('comparador/actual.html')))
  .replace('/* PROPOSAL_HTML */', () => scriptString(proposal))

writeFileSync(outputPath, output)
console.log('Comparador generado en ' + outputPath)
