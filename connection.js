globalThis.IC_STATIC=true;globalThis.IC_MODULES={"names":["Engine","Agents","Navigation","Sync","API","Instruments","Interface","Studio","Renderer"],"nodes":[{"id":"core","label":"core.js","source":"public/core.js","lane":"area0","group":"Engine modules","state":"311 lines","detail":"Exports · id, clamp, home, math, convert, ensure, validCamera, validAsset, check, Graph, add, stroke"},{"id":"neural","label":"neural.js","source":"public/neural.js","lane":"area0","group":"Engine modules","state":"364 lines","detail":"Exports · isThought, mindGraph, pack, buildMind"},{"id":"paths","label":"paths.js","source":"public/paths.js","lane":"area0","group":"Engine modules","state":"117 lines","detail":"Exports · stepNode, routeOf, via, trace, normalize, searchMind, follow, portalInfo, routeLabel"},{"id":"agents","label":"agents.js","source":"public/agents.js","lane":"area1","group":"Agents modules","state":"614 lines","detail":"Exports · shareView, agentPanel, agentAction, runPrompt, loadImage, voice, record"},{"id":"probe","label":"probe.js","source":"public/probe.js","lane":"area1","group":"Agents modules","state":"41 lines","detail":"Exports · probe"},{"id":"navigation","label":"navigation.js","source":"public/navigation.js","lane":"area2","group":"Navigation modules","state":"253 lines","detail":"Exports · flying, interrupt, frame, jump, visualPath, back, enter, fly, settlePan, zoom"},{"id":"atlas","label":"atlas.js","source":"public/atlas.js","lane":"area2","group":"Navigation modules","state":"165 lines","detail":"Exports · worldMap"},{"id":"tunnel","label":"tunnel.js","source":"public/tunnel.js","lane":"area2","group":"Navigation modules","state":"362 lines","detail":"Exports · tunnel"},{"id":"path-editor","label":"path-editor.js","source":"public/path-editor.js","lane":"area2","group":"Navigation modules","state":"133 lines","detail":"Exports · pathEditor"},{"id":"connection","label":"connection.js","source":"public/connection.js","lane":"area3","group":"Sync modules","state":"231 lines","detail":"Exports · actor, app, post, get, connect, commit, canUndo, historyStep, storeImage"},{"id":"start","label":"start.mjs","source":"server/start.mjs","lane":"area4","group":"API modules","state":"395 lines","detail":"Module initialization"},{"id":"providers","label":"providers.mjs","source":"server/providers.mjs","lane":"area4","group":"API modules","state":"56 lines","detail":"Exports · capabilities, provider"},{"id":"routes","label":"routes.mjs","source":"server/routes.mjs","lane":"area4","group":"API modules","state":"64 lines","detail":"Exports · progress"},{"id":"research","label":"research.mjs","source":"server/research.mjs","lane":"area4","group":"API modules","state":"32 lines","detail":"Exports · readResearch, compose"},{"id":"instruments","label":"instruments.js","source":"public/instruments.js","lane":"area5","group":"Instruments modules","state":"143 lines","detail":"Exports · readings, stages, metric, actions, control, instrument"},{"id":"lab","label":"lab.js","source":"public/lab.js","lane":"area5","group":"Instruments modules","state":"366 lines","detail":"Exports · plates, instruments, journey, seed"},{"id":"ui","label":"ui.js","source":"public/ui.js","lane":"area6","group":"Interface modules","state":"125 lines","detail":"Exports · esc, icon, btn, box, toast, dialog, askName, download, showRoute, initialize"},{"id":"mind-ui","label":"mind-ui.js","source":"public/mind-ui.js","lane":"area6","group":"Interface modules","state":"342 lines","detail":"Exports · showResearch, refreshSource, initMind, updateMind, openRoots, mindTrip, traceFlight, runMind"},{"id":"icons","label":"icons.js","source":"public/icons.js","lane":"area6","group":"Interface modules","state":"2 lines","detail":"Module initialization"},{"id":"studio","label":"studio.js","source":"public/studio.js","lane":"area7","group":"Studio modules","state":"943 lines","detail":"Module initialization"},{"id":"input","label":"input.js","source":"public/input.js","lane":"area7","group":"Studio modules","state":"361 lines","detail":"Exports · tool, choose, setOption, newObject, bindInput"},{"id":"story","label":"story.js","source":"public/story.js","lane":"area7","group":"Studio modules","state":"774 lines","detail":"Exports · refreshStory, storyCommand, initStory"},{"id":"story-model","label":"story-model.js","source":"public/story-model.js","lane":"area7","group":"Studio modules","state":"174 lines","detail":"Exports · format, stories, capture, locate, cleanStory, saveStory, moveFrame, fitFrame, outlineOps, relativeFrame"},{"id":"stage","label":"stage.js","source":"public/stage.js","lane":"area7","group":"Studio modules","state":"550 lines","detail":"Exports · playing, present"},{"id":"documents","label":"documents.js","source":"public/documents.js","lane":"area7","group":"Studio modules","state":"167 lines","detail":"Exports · readSlides, caption, exportDeck"},{"id":"paint","label":"paint.js","source":"public/paint.js","lane":"area8","group":"Renderer modules","state":"477 lines","detail":"Exports · canvas, view, size, point, pixel, artURL, picture, preload, resize, invalidate, prepareArt, drawObject, showLayer, content, portal, paint"},{"id":"synapse","label":"synapse.js","source":"public/synapse.js","lane":"area8","group":"Renderer modules","state":"590 lines","detail":"Exports · statusInk, drawMind"},{"id":"cosmos","label":"cosmos.js","source":"public/cosmos.js","lane":"area8","group":"Renderer modules","state":"234 lines","detail":"Exports · skyChart, lens, room"}],"edges":[[0,15,"imports","core.js imports lab.js"],[3,4,"imports","agents.js imports probe.js"],[3,9,"imports","agents.js imports connection.js"],[3,0,"imports","agents.js imports core.js"],[3,25,"imports","agents.js imports paint.js"],[3,5,"imports","agents.js imports navigation.js"],[3,16,"imports","agents.js imports ui.js"],[4,0,"imports","probe.js imports core.js"],[4,15,"imports","probe.js imports lab.js"],[5,2,"imports","navigation.js imports paths.js"],[5,1,"imports","navigation.js imports neural.js"],[5,0,"imports","navigation.js imports core.js"],[5,9,"imports","navigation.js imports connection.js"],[5,25,"imports","navigation.js imports paint.js"],[6,9,"imports","atlas.js imports connection.js"],[6,25,"imports","atlas.js imports paint.js"],[6,5,"imports","atlas.js imports navigation.js"],[6,16,"imports","atlas.js imports ui.js"],[6,0,"imports","atlas.js imports core.js"],[7,9,"imports","tunnel.js imports connection.js"],[7,25,"imports","tunnel.js imports paint.js"],[7,5,"imports","tunnel.js imports navigation.js"],[7,2,"imports","tunnel.js imports paths.js"],[7,16,"imports","tunnel.js imports ui.js"],[8,9,"imports","path-editor.js imports connection.js"],[8,25,"imports","path-editor.js imports paint.js"],[8,5,"imports","path-editor.js imports navigation.js"],[8,22,"imports","path-editor.js imports story-model.js"],[8,0,"imports","path-editor.js imports core.js"],[9,1,"imports","connection.js imports neural.js"],[9,0,"imports","connection.js imports core.js"],[10,2,"imports","start.mjs imports paths.js"],[10,13,"imports","start.mjs imports research.mjs"],[10,12,"imports","start.mjs imports routes.mjs"],[10,0,"imports","start.mjs imports core.js"],[10,11,"imports","start.mjs imports providers.mjs"],[11,0,"imports","providers.mjs imports core.js"],[12,0,"imports","routes.mjs imports core.js"],[13,1,"imports","research.mjs imports neural.js"],[13,0,"imports","research.mjs imports core.js"],[16,18,"imports","ui.js imports icons.js"],[16,9,"imports","ui.js imports connection.js"],[17,9,"imports","mind-ui.js imports connection.js"],[17,25,"imports","mind-ui.js imports paint.js"],[17,26,"imports","mind-ui.js imports synapse.js"],[17,1,"imports","mind-ui.js imports neural.js"],[17,5,"imports","mind-ui.js imports navigation.js"],[17,2,"imports","mind-ui.js imports paths.js"],[17,16,"imports","mind-ui.js imports ui.js"],[17,7,"imports","mind-ui.js imports tunnel.js"],[19,21,"imports","studio.js imports story.js"],[19,25,"imports","studio.js imports paint.js"],[19,1,"imports","studio.js imports neural.js"],[19,5,"imports","studio.js imports navigation.js"],[19,17,"imports","studio.js imports mind-ui.js"],[19,15,"imports","studio.js imports lab.js"],[19,14,"imports","studio.js imports instruments.js"],[19,0,"imports","studio.js imports core.js"],[19,9,"imports","studio.js imports connection.js"],[19,20,"imports","studio.js imports input.js"],[19,6,"imports","studio.js imports atlas.js"],[19,16,"imports","studio.js imports ui.js"],[19,3,"imports","studio.js imports agents.js"],[20,0,"imports","input.js imports core.js"],[20,9,"imports","input.js imports connection.js"],[20,25,"imports","input.js imports paint.js"],[20,5,"imports","input.js imports navigation.js"],[20,16,"imports","input.js imports ui.js"],[21,9,"imports","story.js imports connection.js"],[21,8,"imports","story.js imports path-editor.js"],[21,0,"imports","story.js imports core.js"],[21,1,"imports","story.js imports neural.js"],[21,15,"imports","story.js imports lab.js"],[21,2,"imports","story.js imports paths.js"],[21,5,"imports","story.js imports navigation.js"],[21,25,"imports","story.js imports paint.js"],[21,22,"imports","story.js imports story-model.js"],[21,23,"imports","story.js imports stage.js"],[21,24,"imports","story.js imports documents.js"],[21,16,"imports","story.js imports ui.js"],[22,0,"imports","story-model.js imports core.js"],[22,2,"imports","story-model.js imports paths.js"],[22,1,"imports","story-model.js imports neural.js"],[23,9,"imports","stage.js imports connection.js"],[23,25,"imports","stage.js imports paint.js"],[23,20,"imports","stage.js imports input.js"],[23,5,"imports","stage.js imports navigation.js"],[23,22,"imports","stage.js imports story-model.js"],[23,24,"imports","stage.js imports documents.js"],[23,16,"imports","stage.js imports ui.js"],[24,0,"imports","documents.js imports core.js"],[24,22,"imports","documents.js imports story-model.js"],[24,9,"imports","documents.js imports connection.js"],[24,25,"imports","documents.js imports paint.js"],[24,16,"imports","documents.js imports ui.js"],[24,2,"imports","documents.js imports paths.js"],[25,1,"imports","paint.js imports neural.js"],[25,26,"imports","paint.js imports synapse.js"],[25,15,"imports","paint.js imports lab.js"],[25,14,"imports","paint.js imports instruments.js"],[25,27,"imports","paint.js imports cosmos.js"],[25,0,"imports","paint.js imports core.js"],[25,9,"imports","paint.js imports connection.js"],[26,2,"imports","synapse.js imports paths.js"],[26,1,"imports","synapse.js imports neural.js"],[26,0,"imports","synapse.js imports core.js"]],"date":"Source tree"};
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
    let fetching = false
    const sync = async () => {
      if (fetching) return
      fetching = true
      try {
        app.session = await get('session')
        const state = await get('state')
        if (state.rev >= app.graph.rev) {
          app.graph = new Graph(state)
          app.changed()
        }
      } catch {
        app.notify('Waiting for the studio server…')
      } finally {
        fetching = false
      }
    }
    sse.addEventListener('research', sync)
    sse.addEventListener('researchError', () =>
      app.notify('Refresh failed · keeping the last verified snapshot')
    )
    sse.onopen = () => {
      if (app.offline) sync()
      app.offline = false
    }
    sse.onerror = () => {
      app.offline = true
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
