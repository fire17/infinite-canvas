import { modules } from './modules.mjs'
import { build } from 'esbuild'
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises'
const code = await build({
  entryPoints: ['public/studio.js'],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2022',
})
const embedded = { wasm: (await readFile('public/lens.wasm')).toString('base64') }
for (const f of await readdir('public/art'))
  embedded[f.split('.')[0]] =
    'data:image/webp;base64,' + (await readFile('public/art/' + f)).toString('base64')
// Windows runners may check out text files with CRLF. Binary assets stay byte-exact.
const source = async (name) => (await readFile('public/' + name, 'utf8')).replace(/\r\n?/g, '\n')
const atlas = JSON.stringify(await modules())
const html = (await source('index.html'))
  .replace(
    /<link\b[^>]*>[\s\S]*?<\/head>/,
    '<style>' + (await source('studio.css')) + '</style></head>'
  )
  .replace(
    './mark.svg',
    'data:image/svg+xml;base64,' + Buffer.from(await source('mark.svg')).toString('base64')
  )
  .replace(
    '<script type="module" src="./studio.js"></script>',
    () =>
      '<script>globalThis.IC_DATA=' +
      JSON.stringify(embedded) +
      ';if(!crypto.randomUUID)crypto.randomUUID=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");' +
      'globalThis.IC_MODULES=' +
      atlas +
      ';' +
      code.outputFiles[0].text +
      '</script>'
  )
if (
  !html.includes('<style>:root') ||
  !html.includes('<script>globalThis.IC_DATA=') ||
  !html.includes('data:image/svg+xml;base64,') ||
  /<(?:link|script|img)\b[^>]*(?:src|href)="\.\//.test(html)
) {
  throw Error('The offline app still has an external dependency or is missing an embedded resource')
}
await mkdir('build/assets', { recursive: true })
await writeFile('build/assets/index.html', html)
console.log('Standalone studio · ' + (html.length / 1e6).toFixed(2) + ' MB')
