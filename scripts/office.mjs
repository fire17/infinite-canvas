// Rebuild the lazy, self-hosted document codecs without any runtime CDN.
import { build } from 'esbuild'
import { readFile, readdir, writeFile } from 'node:fs/promises'
const packages = new Set()
for (const [name, contents] of Object.entries({
  office:
    "export {PDFDocument} from 'pdf-lib';export {default as PptxGenJS} from 'pptxgenjs';export {unzipSync,strFromU8} from 'fflate'",
  pdfreader:
    "import * as worker from 'pdfjs-dist/build/pdf.worker.min.mjs';globalThis.pdfjsWorker=worker; export {getDocument} from 'pdfjs-dist/build/pdf.min.mjs'",
})) {
  const result = await build({
    metafile: true,
    stdin: { contents, resolveDir: process.cwd() },
    outfile: 'public/vendor/' + name + '.js',
    bundle: true,
    format: 'esm',
    minify: true,
    target: 'es2022',
    platform: 'browser',
    legalComments: 'inline',
  })
  for (const file of Object.keys(result.metafile.inputs)) {
    const root = file.match(/^(.+node_modules\/|node_modules\/)((?:@[^/]+\/)?[^/]+)/)
    if (root) packages.add(root[0])
  }
}
let notice = 'Third-party document libraries\n'
for (const dir of [...packages].sort()) {
  const license = (await readdir(dir)).find((f) => /^license(?:\.|$)/i.test(f))
  if (!license) throw Error('Missing redistribution notice for ' + dir)
  const raw = await readFile(dir + '/' + license, 'utf8')
  notice +=
    '\n' +
    dir.split('node_modules/').at(-1) +
    '\n\n' +
    raw
      .replace(/\r/g, '')
      .split('\n')
      .map((s) => s.trimEnd())
      .join('\n')
      .trim() +
    '\n'
}
await writeFile('public/vendor/NOTICES.txt', notice)
