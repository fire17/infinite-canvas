import { trace, searchMind, follow, routeOf } from '../public/paths.js'
import { compose, readResearch } from './research.mjs'
import { progress } from './routes.mjs'
import http from 'node:http'
import fs from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomBytes, createHash } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { Graph, ensure, validCamera } from '../public/core.js'
import { provider, capabilities } from './providers.mjs'

const web = fileURLToPath(new URL('../public/', import.meta.url))
const storage = path.resolve(
  process.env.IC_HOME || fileURLToPath(new URL('../.RSI/local/', import.meta.url))
)
const port = Number(process.env.PORT || 4178)
const research = !!(
  process.env.IC_RESEARCH_ADAPTER ||
  process.env.IC_MODULES ||
  process.env.IC_PROJECTION
)
if (research && !process.env.IC_HOME) throw Error('Specify an isolated IC_HOME for local research')
let snapshot = research ? await readResearch() : null
let refreshed = Date.now()

const token = randomBytes(24).toString('hex')
await fs.mkdir(storage, { recursive: true, mode: 0o700 })
const db = new DatabaseSync(path.join(storage, research ? 'annotations.sqlite' : 'canvas.sqlite'))
db.exec(
  'PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS nodes (id TEXT PRIMARY KEY, body TEXT); CREATE TABLE IF NOT EXISTS log (rev INTEGER PRIMARY KEY, time TEXT, actor TEXT, note TEXT, changes TEXT)'
)
const put = db.prepare(
    'INSERT INTO nodes VALUES (?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body'
  ),
  drop = db.prepare('DELETE FROM nodes WHERE id=?'),
  log = db.prepare('INSERT INTO log VALUES (?,?,?,?,?)')
const rev = db.prepare('SELECT max(rev) AS rev FROM log').get().rev || 0
const localRows = () =>
  db
    .prepare('SELECT body FROM nodes')
    .all()
    .map((r) => JSON.parse(r.body))
let graph = research
  ? compose(snapshot.seed, localRows(), rev)
  : new Graph(
      rev
        ? {
            rev,
            nodes: db
              .prepare('SELECT body FROM nodes')
              .all()
              .map((r) => JSON.parse(r.body)),
          }
        : undefined
    )
if (!rev && !research) {
  db.exec('BEGIN; DELETE FROM nodes')
  for (const n of graph.nodes.values()) put.run(n.id, JSON.stringify(n))
  db.exec('COMMIT')
}
let lastView = null,
  lastFrame = null,
  errors = 0
const peers = new Set()
function emit(type, payload) {
  const wire = 'event: ' + type + '\ndata: ' + JSON.stringify(payload) + '\n\n'
  for (const p of peers) {
    if (p.writableLength > 4e6) p.destroy()
    else p.write(wire)
  }
}
const refreshMs = Math.max(1000, Number(process.env.IC_REFRESH_MS) || 15000)
let refreshing,
  stale = false,
  changedAt = refreshed
function freshness() {
  return { refreshed, changedAt, stale, refreshMs, sourceVersion: snapshot?.digest }
}
async function refreshResearch() {
  if (refreshing) return refreshing
  refreshing = readResearch()
    .then((next) => {
      const changed = next.digest !== snapshot.digest
      if (changed) {
        // Use the latest annotations after the asynchronous reader has finished.
        graph = compose(next.seed, localRows(), graph.rev)
        snapshot = next
        changedAt = Date.now()
      }
      refreshed = Date.now()
      stale = false
      emit(changed ? 'research' : 'checked', freshness())
      return { changed, ...freshness() }
    })
    .catch((err) => {
      errors++
      stale = true
      emit('researchError', freshness())
      throw err
    })
    .finally(() => {
      refreshing = null
    })
  return refreshing
}
if (research)
  setInterval(() => {
    if (peers.size) refreshResearch().catch(() => {})
  }, refreshMs).unref()
const routes = progress(db, emit)
setInterval(() => emit('beat', graph.rev), 15000).unref()
const types = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.woff2': 'font/woff2',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json',
}
async function body(req, max = 8e6) {
  const chunks = []
  let len = 0
  for await (const c of req) {
    len += c.length
    ensure(len <= max, 'Request too large')
    chunks.push(c)
  }
  return Buffer.concat(chunks)
}
async function asset(data) {
  const hash = createHash('sha256').update(data).digest('hex')
  const prefix = data.toString('hex', 0, 4)
  ensure(
    ['89504e47', 'ffd8ffe0', 'ffd8ffe1', 'ffd8ffdb', '52494646'].includes(prefix),
    'Use PNG, JPEG or WebP'
  )
  await fs.writeFile(path.join(storage, hash), data)
  return hash
}
async function handle(req, res) {
  const host = req.headers.host
  const url = new URL(req.url, 'http://localhost'),
    p = url.pathname
  function send(obj, status = 200) {
    res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
    res.end(JSON.stringify(obj))
  }
  async function serve(file, type, immutable = false) {
    const info = await fs.stat(file)
    ensure(info.isFile(), 'Not found')
    res.writeHead(200, {
      'content-type': type,
      'content-length': info.size,
      'cache-control': immutable ? 'private,max-age=86400' : 'no-cache',
    })
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res)
  }
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'"
  )
  if (
    !['127.0.0.1:' + port, 'localhost:' + port].includes(host) ||
    (req.headers.origin && req.headers.origin !== 'http://' + host) ||
    req.headers['sec-fetch-site'] === 'cross-site'
  )
    return send({ error: 'Local clients only' }, 403)
  if (req.method === 'GET') {
    if (p === '/api/session')
      return send({ token, research, ...(research ? freshness() : capabilities()) })
    if (p === '/api/state') return send(graph.snapshot())
    if (p === '/api/research' && research) {
      const key = url.searchParams.get('id') || 'sea',
        target = url.searchParams.get('target')
      const current = graph.get(key)
      if (!current) return send({ error: 'Unknown branch' }, 404)
      const brief = ({ id, name, kind, value }) => ({
        id,
        name: kind === 'reference' ? graph.get(value?.target)?.name || name : name,
        kind,
        tag: value?.tag,
        source: value?.source,
        state: value?.state,
        date: value?.date,
        detail: value?.detail,
        target: value?.target,
      })
      if (url.searchParams.has('q'))
        return send(
          searchMind(graph, url.searchParams.get('q').slice(0, 200)).slice(0, 100).map(brief)
        )
      if (target) {
        const here = lastView?.space === key ? lastView : { space: key }
        return send({
          nodes: trace(graph, key, target).map((id) => brief(graph.get(id))),
          route: follow(graph, here, target),
        })
      }
      return send({
        node: brief(current),
        stats: current.value?.counts,
        children: graph.children(key).map(brief),
        links: current.value?.links,
        refreshed,
      })
    }
    if (p === '/api/health')
      return send({
        rev: graph.rev,
        nodes: graph.nodes.size,
        watchers: peers.size,
        errors,
        uptime: process.uptime(),
        heap: process.memoryUsage().heapUsed,
      })
    if (p === '/api/graph')
      return send(
        [...graph.nodes.values()].map(({ id, parent, name, kind, version, link }) => ({
          id,
          parent,
          name,
          kind,
          version,
          link,
        }))
      )
    if (p === '/api/route') return send(routes.list())
    if (p === '/api/changes') {
      const since = Number(url.searchParams.get('since') || 0)
      ensure(Number.isSafeInteger(since) && since >= 0, 'Invalid revision')
      const rows = []
      let bytes = 0
      for (const e of db
        .prepare('SELECT * FROM log WHERE rev>? ORDER BY rev LIMIT 100')
        .iterate(since)) {
        bytes += e.changes.length
        rows.push({ ...e, changes: JSON.parse(e.changes) })
        if (bytes >= 2e6) break
      }
      return send({ head: graph.rev, events: rows })
    }
    if (p === '/api/history')
      return send(
        db.prepare('SELECT rev,time,actor,note FROM log ORDER BY rev DESC LIMIT 100').all()
      )
    if (p === '/api/view') return send(lastView)
    if (p === '/api/frame') {
      if (!lastFrame)
        return send({ error: 'Open the canvas and allow a moment for the first frame' }, 404)
      res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'no-store' })
      return res.end(lastFrame)
    }
    if (p === '/api/lab')
      return send((await fs.readdir(storage)).filter((s) => s.startsWith('lab-')))
    if (p === '/api/events') {
      res.writeHead(200, {
        'content-type': 'text/event-stream',
        'cache-control': 'no-store',
        connection: 'keep-alive',
      })
      res.write('event: beat\ndata: ' + graph.rev + '\n\n')
      if (research) res.write('event: checked\ndata: ' + JSON.stringify(freshness()) + '\n\n')
      peers.add(res)
      res.on('close', () => peers.delete(res))
      return
    }
    if (/^\/asset\/[0-9a-f]{64}$/.test(p)) {
      const f = path.join(storage, p.slice(7)),
        fd = await fs.open(f, 'r')
      const h = Buffer.alloc(4)
      try {
        await fd.read(h, 0, 4, 0)
      } finally {
        await fd.close()
      }
      return serve(f, h[0] === 137 ? 'image/png' : h[0] === 255 ? 'image/jpeg' : 'image/webp', true)
    }
    const f = p === '/' ? 'index.html' : p.slice(1)
    if (/^[\w./-]+$/.test(f) && !f.includes('..') && types[path.extname(f)])
      return serve(path.join(web, f), types[path.extname(f)])
  } else if (req.method === 'POST') {
    if (req.headers['x-canvas-token'] !== token) return send({ error: 'Session expired' }, 403)
    if (p === '/api/research/refresh' && research) {
      try {
        return send(await refreshResearch())
      } catch {
        return send({ error: 'Refresh failed. The previous snapshot is still available.' }, 503)
      }
    }
    if (research && p === '/api/agent')
      return send({ error: 'External inference is off for local research' }, 403)
    if (p === '/api/asset') return send({ src: await asset(await body(req, 20e6)) })
    if (p === '/api/frame') {
      lastFrame = await body(req, 2e6)
      return send({ ok: true })
    }
    if (p === '/api/lab') {
      const name = 'lab-' + Date.now() + '-' + randomBytes(4).toString('hex')
      const ext = req.headers['content-type']?.includes('mp4') ? '.mp4' : '.webm'
      const file = path.join(storage, name + ext)
      const fh = await fs.open(file, 'wx')
      try {
        let size = 0
        for await (const b of req) {
          size += b.length
          ensure(size <= 150e6, 'Recording exceeds 150 MB')
          await fh.writeFile(b)
        }
        ensure(size > 0, 'Empty recording')
      } catch (e) {
        await fs.unlink(file)
        throw e
      } finally {
        await fh.close()
      }
      await fs.writeFile(
        file + '.json',
        JSON.stringify({ view: lastView, revision: graph.rev, received: new Date() })
      )
      emit('lab', name + ext)
      return send({ file: name + ext })
    }
    const data = JSON.parse(await body(req))
    if (p === '/api/route') return send(routes.publish(data))
    if (p === '/api/ops') {
      const actor = String(data.actor || 'agent').slice(0, 64),
        note = String(data.note || 'Edit').slice(0, 200)
      if ('base' in data) ensure(data.base === graph.rev, 'Conflict on revision')
      if (research)
        for (const op of data.ops)
          ensure(
            !graph.get(op.id)?.generated &&
              !op.data?.generated &&
              !['gateway', 'thought'].includes(op.data?.kind),
            'Annotate the read-only research with a new layer'
          )
      const result = graph.transact(data.ops, ({ rev, changes }) => {
        db.exec('BEGIN IMMEDIATE')
        try {
          for (const { id, node } of changes)
            node ? put.run(id, JSON.stringify(node)) : drop.run(id)
          log.run(rev, new Date().toISOString(), actor, note, JSON.stringify(changes))
          db.exec('COMMIT')
        } catch (e) {
          db.exec('ROLLBACK')
          throw e
        }
      })
      emit('edit', { ...result.event, actor, note })
      return send(result)
    }
    if (p === '/api/pause') {
      lastView = lastFrame = null
      return send({ ok: true })
    }
    if (p === '/api/view') {
      ensure(validCamera(data.camera), 'Invalid camera')
      lastView = data
      return send({ ok: true })
    }
    if (p === '/api/go') {
      ensure(
        graph.get(data.id) && (!data.camera || validCamera(data.camera)),
        'Unknown destination'
      )
      if (data.chain != null) {
        ensure(Array.isArray(data.chain) && data.chain.length < 10000, 'Invalid path')
        const path = routeOf(graph, { space: data.id, chain: data.chain })
        ensure(
          path.length === data.chain.length + 1 &&
            path.slice(1).every((n, i) => (n.via || n.id) === data.chain[i]),
          'Broken path'
        )
      }
      emit('go', data)
      return send({ viewers: peers.size })
    }
    if (p === '/api/agent') {
      const result = await provider(data, storage, asset)
      return send(result)
    }
  }
  send({ error: 'Not found' }, 404)
}
const server = http.createServer((req, res) =>
  handle(req, res).catch((e) => {
    errors++
    if (res.headersSent) return res.destroy()
    res.writeHead(e.code === 'ENOENT' ? 404 : e.message?.startsWith('Conflict') ? 409 : 400, {
      'content-type': 'application/json',
    })
    res.end(JSON.stringify({ error: e.code ? 'Request failed (' + e.code + ')' : e.message }))
  })
)
server.listen(port, '127.0.0.1', () => console.log('Infinite Canvas · http://127.0.0.1:' + port))
