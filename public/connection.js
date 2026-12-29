import { sourceChanges } from './boards.js'
import { buildMind } from './neural.js'
import { Graph, math } from './core.js'
export const actor = 'studio-' + crypto.randomUUID().slice(0, 8)
export const app = {
  graph: new Graph(),
  ready: false,
  server: false,
  actor,
  backend: 'JavaScript',
  session: {},
  sourceLog: [],
  notify: () => {},
  changed: () => {},
  fly: () => {},
}
let db,
  queue = Promise.resolve(),
  undo = [],
  redo = []
async function request(url, opts = {}) {
  const res = await fetch(url, opts)
  if (!res.ok) {
    const error = await res.json().catch(() => ({}))
    throw Error(error.error || 'Server unavailable')
  }
  return res.json()
}
export const post = (name, data) =>
  request('./api/' + name, {
    method: 'POST',
    headers: {
      'x-canvas-token': app.session.token,
      'Content-Type': data instanceof Blob ? data.type : 'application/json',
    },
    body: data instanceof Blob ? data : JSON.stringify(data),
  })
export const get = (name) => request('./api/' + name)
function local(mode, key, value) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('world', mode)
    const store = tx.objectStore('world')
    const req = mode === 'readonly' ? store.get(key) : store.put(value, key)
    tx.oncomplete = () => resolve(req.result)
    tx.onabort = () => reject(tx.error)
  })
}
async function loadLocalGraph() {
  const saved = await local('readonly', 'state')
  if (app.session.research) {
    const data = buildMind(globalThis.IC_MODULES)
    const annotations = saved?.nodes.filter((n) => !n.generated) || []
    const ids = new Set([...data.nodes, ...annotations].map((n) => n.id))
    for (const n of annotations) if (!ids.has(n.parent)) n.parent = 'sea'
    data.nodes.push(...annotations)
    data.rev = saved?.rev || 0
    app.graph = new Graph(data)
  } else app.graph = new Graph(saved)
}
export async function connect() {
  const embed = globalThis.IC_DATA
  const kernel = embed
    ? WebAssembly.instantiate(Uint8Array.from(atob(embed.wasm), (c) => c.charCodeAt(0)))
    : WebAssembly.instantiateStreaming(fetch('./lens.wasm'))
  kernel
    .then(({ instance: { exports: e } }) => {
      e.__wasm_call_ctors?.()
      for (const k of Object.keys(math)) if (e[k]) math[k] = e[k]
      app.backend = 'Blood · WebAssembly'
    })
    .catch(() => {})
  const session = embed || globalThis.IC_STATIC ? null : await get('session').catch(() => null)
  if (session?.token) {
    app.session = session
    app.server = true
    app.graph = new Graph(await get('state'))
    const sse = new EventSource('./api/events')
    let fetching = false,
      pending = false
    const sync = async () => {
      if (fetching) {
        pending = true
        return
      }
      fetching = true
      try {
        const session = await get('session')
        const state = await get('state')
        if (state.rev >= app.graph.rev) {
          const next = new Graph(state)
          if (session.research && session.sourceVersion !== app.session.sourceVersion) {
            const changes = sourceChanges(app.graph, next, session.changedAt)
            app.sourceLog = [...changes, ...app.sourceLog].slice(0, 100)
          }
          app.session = session
          app.graph = next
          app.changed()
        }
      } catch {
        app.notify('Waiting for the studio server…')
      } finally {
        fetching = false
        if (pending) {
          pending = false
          sync()
        }
      }
    }
    sse.addEventListener('research', sync)
    const status = (e) => {
      const next = JSON.parse(e.data)
      if (next.sourceVersion !== app.session.sourceVersion || fetching) return sync()
      const failed = !app.session.stale && next.stale
      Object.assign(app.session, next)
      if (failed) app.notify('Refresh failed · keeping the last verified snapshot')
      app.freshness?.()
    }
    sse.addEventListener('checked', status)
    sse.addEventListener('researchError', status)
    sse.onopen = () => {
      const reconnected = app.offline
      app.offline = false
      app.freshness?.()
      if (reconnected) sync()
    }
    sse.onerror = () => {
      app.offline = true
      app.freshness?.()
      app.notify('Reconnecting to studio…')
    }
    sse.addEventListener('beat', (e) => {
      if (+e.data !== app.graph.rev) sync()
    })
    sse.addEventListener('edit', (e) => {
      const ev = JSON.parse(e.data)
      try {
        app.graph.receive(ev)
        app.changed(ev)
      } catch {
        sync()
      }
    })
    sse.addEventListener('route', (e) => {
      const r = JSON.parse(e.data)
      if (r.actor !== actor)
        app.notify(
          r.title +
            ' · ' +
            (r.index + 1) +
            '/' +
            r.steps.length +
            ' · ' +
            r.steps[r.index] +
            ' (' +
            r.status +
            ')'
        )
    })
    sse.addEventListener('go', (e) => {
      const g = JSON.parse(e.data)
      app.fly(g.id, g.camera, false, g.chain)
    })
  } else {
    const vector = globalThis.IC_MODULES && new URLSearchParams(location.search).has('mind')
    if (vector) app.session.research = true
    db = await new Promise((resolve, reject) => {
      const r = indexedDB.open(
        vector
          ? 'infinite-canvas-sources'
          : location.search.includes('legacy=1')
            ? 'infinite-canvas'
            : 'infinite-canvas-astral',
        1
      )
      r.onupgradeneeded = () => r.result.createObjectStore('world')
      r.onsuccess = () => resolve(r.result)
      r.onerror = () => reject(r.error)
    })
    await loadLocalGraph()
  }
  app.ready = true
}
function edit(ops, note, history, target) {
  const job = queue.then(async () => {
    let res
    if (app.server) {
      res = await post('ops', { actor, note, ops })
      try {
        app.graph.receive(res.event)
      } catch {
        app.graph = new Graph(await get('state'))
      }
    } else {
      if (
        app.session.research &&
        ops.some(
          (op) =>
            app.graph.get(op.id)?.generated ||
            op.data?.generated ||
            ['thought', 'gateway'].includes(op.data?.kind)
        )
      )
        throw Error('Read-only source. Add a layer instead.')
      res = app.graph.transact(ops)
      try {
        await local('readwrite', 'state', app.graph.snapshot())
      } catch (e) {
        await loadLocalGraph()
        app.changed()
        throw e
      }
    }
    if (history) {
      target.push({ ops: res.inverse, note })
      if (target.length > 80) target.shift()
    }
    if (target === undo && history === 'edit') redo = []
    app.changed()
    return res.event
  })
  queue = job.catch(() => {})
  return job.catch((e) => {
    app.notify(e.message)
    return null
  })
}
export const commit = (ops, note = 'Edit') => edit(ops, note, 'edit', undo)
export function canUndo(back = true) {
  return (back ? undo : redo).length > 0
}
export async function historyStep(back = true) {
  await queue
  const list = back ? undo : redo,
    op = list.pop()
  if (!op) return
  const res = await edit(op.ops, (back ? 'Undo · ' : 'Redo · ') + op.note, true, back ? redo : undo)
  if (!res) return
  // Rebase only the next local expectation on the same object.
  for (const { id, node } of res.changes) {
    for (let i = list.length - 1; i >= 0; i--) {
      const next = list[i].ops.find((o) => o.id === id)
      if (next) {
        next.ifVersion = node?.version ?? null
        break
      }
    }
  }
}
export async function storeImage(blob) {
  if (app.server) return (await post('asset', blob)).src
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = reject
    r.readAsDataURL(blob)
  })
}
