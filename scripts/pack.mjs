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
const html = (await readFile('public/index.html', 'utf8'))
  .replace(
    /<link.*\n<link.*<\/head>/,
    '<style>' + (await readFile('public/studio.css', 'utf8')) + '</style></head>'
  )
  .replace(
    './mark.svg',
    'data:image/svg+xml;base64,' + (await readFile('public/mark.svg')).toString('base64')
  )
  .replace(
    '<script type="module" src="./studio.js"></script>',
    () =>
      '<script>globalThis.IC_DATA=' +
      JSON.stringify(embedded) +
      ';if(!crypto.randomUUID)crypto.randomUUID=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");' +
      code.outputFiles[0].text +
      '</script>'
  )
await mkdir('build/assets', { recursive: true })
await writeFile('build/assets/index.html', html)
console.log('Standalone studio · ' + (html.length / 1e6).toFixed(2) + ' MB')
