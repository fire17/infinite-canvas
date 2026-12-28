import { modules } from './modules.mjs'
import { cp, rm, readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
await rm('dist', { recursive: true, force: true })
await cp('public', 'dist', { recursive: true })
await writeFile(
  'dist/connection.js',
  'globalThis.IC_STATIC=true;globalThis.IC_MODULES=' +
    JSON.stringify(await modules()) +
    ';\n' +
    (await readFile('dist/connection.js', 'utf8'))
)
const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((d) => d.isFile())
  .map((d) => d.parentPath.replaceAll('\\', '/').replace(/^.*dist/, '.') + '/' + d.name)
  .sort()
const hash = createHash('sha256').update('vector-navigation-v1')
for (const file of files) hash.update(await readFile('dist/' + file))
const version = 'ic-' + hash.digest('hex').slice(0, 16)
const worker = `const CACHE='${version}', files=${JSON.stringify(files)}
self.oninstall=e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll([...files,'./'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(names=>Promise.all(names.filter(n=>n.startsWith('ic-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 if(e.request.method==='GET'&&!e.request.url.includes('/api/')) e.respondWith(caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:e.request.mode==='navigate'})).then(hit=>hit||fetch(e.request)))
}`
await writeFile('dist/sw.js', worker)
console.log('Offline studio', version, files.length, 'assets')
