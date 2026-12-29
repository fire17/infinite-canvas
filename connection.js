globalThis.IC_STATIC=true;globalThis.IC_MODULES={"names":["Engine","Agents","Navigation","Sync","API","Instruments","Interface","Studio","Renderer"],"nodes":[{"id":"core","label":"core.js","source":"public/core.js","lane":"area0","group":"Engine modules","state":"320 lines","detail":"Exports · id, clamp, home, math, convert, ensure, validCamera, validAsset, check, Graph, add, stroke"},{"id":"neural","label":"neural.js","source":"public/neural.js","lane":"area0","group":"Engine modules","state":"421 lines","detail":"Exports · isThought, mindGraph, pack, buildMind"},{"id":"paths","label":"paths.js","source":"public/paths.js","lane":"area0","group":"Engine modules","state":"130 lines","detail":"Exports · stepNode, routeOf, via, trace, normalize, searchMind, follow, portalInfo, routeLabel"},{"id":"boards","label":"boards.js","source":"public/boards.js","lane":"area0","group":"Engine modules","state":"322 lines","detail":"Exports · isBoard, boards, surface, atHome, position, restorable, createCanvas, transferable, original, sizeFor, placement, linkOp, copyOps, transfer, inbound, remapNode"},{"id":"agents","label":"agents.js","source":"public/agents.js","lane":"area1","group":"Agents modules","state":"629 lines","detail":"Exports · shareView, agentPanel, agentAction, runPrompt, loadImage, voice, record"},{"id":"probe","label":"probe.js","source":"public/probe.js","lane":"area1","group":"Agents modules","state":"41 lines","detail":"Exports · probe"},{"id":"navigation","label":"navigation.js","source":"public/navigation.js","lane":"area2","group":"Navigation modules","state":"300 lines","detail":"Exports · flying, interrupt, frame, jump, visualPath, back, enter, fly, settlePan, zoom"},{"id":"atlas","label":"atlas.js","source":"public/atlas.js","lane":"area2","group":"Navigation modules","state":"165 lines","detail":"Exports · worldMap"},{"id":"tunnel","label":"tunnel.js","source":"public/tunnel.js","lane":"area2","group":"Navigation modules","state":"478 lines","detail":"Exports · tunnel"},{"id":"depth","label":"depth.js","source":"public/depth.js","lane":"area2","group":"Navigation modules","state":"50 lines","detail":"Exports · origin, fork, pose, cameraAt, project"},{"id":"motion","label":"motion.js","source":"public/motion.js","lane":"area2","group":"Navigation modules","state":"27 lines","detail":"Exports · animateFrames, interpolate"},{"id":"path-editor","label":"path-editor.js","source":"public/path-editor.js","lane":"area2","group":"Navigation modules","state":"134 lines","detail":"Exports · pathEditor"},{"id":"connection","label":"connection.js","source":"public/connection.js","lane":"area3","group":"Sync modules","state":"257 lines","detail":"Exports · actor, app, post, get, connect, commit, canUndo, historyStep, storeImage"},{"id":"start","label":"start.mjs","source":"server/start.mjs","lane":"area4","group":"API modules","state":"405 lines","detail":"Module initialization"},{"id":"providers","label":"providers.mjs","source":"server/providers.mjs","lane":"area4","group":"API modules","state":"56 lines","detail":"Exports · capabilities, provider"},{"id":"routes","label":"routes.mjs","source":"server/routes.mjs","lane":"area4","group":"API modules","state":"64 lines","detail":"Exports · progress"},{"id":"research","label":"research.mjs","source":"server/research.mjs","lane":"area4","group":"API modules","state":"32 lines","detail":"Exports · readResearch, compose"},{"id":"instruments","label":"instruments.js","source":"public/instruments.js","lane":"area5","group":"Instruments modules","state":"143 lines","detail":"Exports · readings, stages, metric, actions, control, instrument"},{"id":"lab","label":"lab.js","source":"public/lab.js","lane":"area5","group":"Instruments modules","state":"366 lines","detail":"Exports · plates, instruments, journey, seed"},{"id":"ui","label":"ui.js","source":"public/ui.js","lane":"area6","group":"Interface modules","state":"125 lines","detail":"Exports · esc, icon, btn, box, toast, dialog, askName, download, showRoute, initialize"},{"id":"mind-ui","label":"mind-ui.js","source":"public/mind-ui.js","lane":"area6","group":"Interface modules","state":"360 lines","detail":"Exports · showResearch, refreshSource, initMind, updateMind, openRoots, mindTrip, traceFlight, runMind"},{"id":"icons","label":"icons.js","source":"public/icons.js","lane":"area6","group":"Interface modules","state":"2 lines","detail":"Module initialization"},{"id":"board-ui","label":"board-ui.js","source":"public/board-ui.js","lane":"area6","group":"Interface modules","state":"771 lines","detail":"Exports · requestedCanvas, freshButton, crossTools, initBoards"},{"id":"explorer","label":"explorer.js","source":"public/explorer.js","lane":"area6","group":"Interface modules","state":"183 lines","detail":"Exports · initExplorer, connections"},{"id":"studio","label":"studio.js","source":"public/studio.js","lane":"area7","group":"Studio modules","state":"1016 lines","detail":"Module initialization"},{"id":"input","label":"input.js","source":"public/input.js","lane":"area7","group":"Studio modules","state":"382 lines","detail":"Exports · tool, choose, setOption, newObject, bindInput"},{"id":"story","label":"story.js","source":"public/story.js","lane":"area7","group":"Studio modules","state":"774 lines","detail":"Exports · refreshStory, storyCommand, initStory"},{"id":"story-model","label":"story-model.js","source":"public/story-model.js","lane":"area7","group":"Studio modules","state":"180 lines","detail":"Exports · format, stories, capture, locate, cleanStory, saveStory, moveFrame, fitFrame, outlineOps, relativeFrame"},{"id":"stage","label":"stage.js","source":"public/stage.js","lane":"area7","group":"Studio modules","state":"550 lines","detail":"Exports · playing, present"},{"id":"documents","label":"documents.js","source":"public/documents.js","lane":"area7","group":"Studio modules","state":"167 lines","detail":"Exports · readSlides, caption, exportDeck"},{"id":"paint","label":"paint.js","source":"public/paint.js","lane":"area8","group":"Renderer modules","state":"503 lines","detail":"Exports · canvas, view, size, point, pixel, artURL, picture, preload, resize, invalidate, prepareArt, drawObject, showLayer, content, portal, paint"},{"id":"synapse","label":"synapse.js","source":"public/synapse.js","lane":"area8","group":"Renderer modules","state":"220 lines","detail":"Exports · drawMind"},{"id":"cosmos","label":"cosmos.js","source":"public/cosmos.js","lane":"area8","group":"Renderer modules","state":"234 lines","detail":"Exports · skyChart, lens, room"},{"id":"sheet","label":"sheet.js","source":"public/sheet.js","lane":"area8","group":"Renderer modules","state":"287 lines","detail":"Exports · sheet, marker"},{"id":"orbits","label":"orbits.js","source":"public/orbits.js","lane":"area8","group":"Renderer modules","state":"444 lines","detail":"Exports · type, statusInk, disc, label, pickSpoke, smallRecord, instrument, region, root, captions"},{"id":"network","label":"network.js","source":"public/network.js","lane":"area8","group":"Renderer modules","state":"131 lines","detail":"Exports · topology, curve, nearestBundle, caption"}],"edges":[[0,18,"imports","core.js imports lab.js"],[1,3,"imports","neural.js imports boards.js"],[3,0,"imports","boards.js imports core.js"],[3,2,"imports","boards.js imports paths.js"],[4,3,"imports","agents.js imports boards.js"],[4,5,"imports","agents.js imports probe.js"],[4,12,"imports","agents.js imports connection.js"],[4,0,"imports","agents.js imports core.js"],[4,30,"imports","agents.js imports paint.js"],[4,6,"imports","agents.js imports navigation.js"],[4,19,"imports","agents.js imports ui.js"],[5,0,"imports","probe.js imports core.js"],[5,18,"imports","probe.js imports lab.js"],[6,10,"imports","navigation.js imports motion.js"],[6,3,"imports","navigation.js imports boards.js"],[6,2,"imports","navigation.js imports paths.js"],[6,1,"imports","navigation.js imports neural.js"],[6,0,"imports","navigation.js imports core.js"],[6,12,"imports","navigation.js imports connection.js"],[6,30,"imports","navigation.js imports paint.js"],[7,12,"imports","atlas.js imports connection.js"],[7,30,"imports","atlas.js imports paint.js"],[7,6,"imports","atlas.js imports navigation.js"],[7,19,"imports","atlas.js imports ui.js"],[7,0,"imports","atlas.js imports core.js"],[8,12,"imports","tunnel.js imports connection.js"],[8,30,"imports","tunnel.js imports paint.js"],[8,6,"imports","tunnel.js imports navigation.js"],[8,2,"imports","tunnel.js imports paths.js"],[8,19,"imports","tunnel.js imports ui.js"],[8,9,"imports","tunnel.js imports depth.js"],[8,0,"imports","tunnel.js imports core.js"],[8,10,"imports","tunnel.js imports motion.js"],[8,34,"imports","tunnel.js imports orbits.js"],[8,35,"imports","tunnel.js imports network.js"],[11,12,"imports","path-editor.js imports connection.js"],[11,30,"imports","path-editor.js imports paint.js"],[11,6,"imports","path-editor.js imports navigation.js"],[11,27,"imports","path-editor.js imports story-model.js"],[11,0,"imports","path-editor.js imports core.js"],[12,3,"imports","connection.js imports boards.js"],[12,1,"imports","connection.js imports neural.js"],[12,0,"imports","connection.js imports core.js"],[13,2,"imports","start.mjs imports paths.js"],[13,16,"imports","start.mjs imports research.mjs"],[13,15,"imports","start.mjs imports routes.mjs"],[13,0,"imports","start.mjs imports core.js"],[13,14,"imports","start.mjs imports providers.mjs"],[14,0,"imports","providers.mjs imports core.js"],[15,0,"imports","routes.mjs imports core.js"],[16,1,"imports","research.mjs imports neural.js"],[16,0,"imports","research.mjs imports core.js"],[19,21,"imports","ui.js imports icons.js"],[19,12,"imports","ui.js imports connection.js"],[20,23,"imports","mind-ui.js imports explorer.js"],[20,22,"imports","mind-ui.js imports board-ui.js"],[20,12,"imports","mind-ui.js imports connection.js"],[20,30,"imports","mind-ui.js imports paint.js"],[20,31,"imports","mind-ui.js imports synapse.js"],[20,1,"imports","mind-ui.js imports neural.js"],[20,6,"imports","mind-ui.js imports navigation.js"],[20,2,"imports","mind-ui.js imports paths.js"],[20,19,"imports","mind-ui.js imports ui.js"],[20,8,"imports","mind-ui.js imports tunnel.js"],[22,12,"imports","board-ui.js imports connection.js"],[22,0,"imports","board-ui.js imports core.js"],[22,1,"imports","board-ui.js imports neural.js"],[22,2,"imports","board-ui.js imports paths.js"],[22,3,"imports","board-ui.js imports boards.js"],[22,30,"imports","board-ui.js imports paint.js"],[22,6,"imports","board-ui.js imports navigation.js"],[22,25,"imports","board-ui.js imports input.js"],[22,19,"imports","board-ui.js imports ui.js"],[23,34,"imports","explorer.js imports orbits.js"],[23,12,"imports","explorer.js imports connection.js"],[23,30,"imports","explorer.js imports paint.js"],[23,35,"imports","explorer.js imports network.js"],[23,19,"imports","explorer.js imports ui.js"],[23,2,"imports","explorer.js imports paths.js"],[24,23,"imports","studio.js imports explorer.js"],[24,22,"imports","studio.js imports board-ui.js"],[24,3,"imports","studio.js imports boards.js"],[24,2,"imports","studio.js imports paths.js"],[24,26,"imports","studio.js imports story.js"],[24,30,"imports","studio.js imports paint.js"],[24,1,"imports","studio.js imports neural.js"],[24,6,"imports","studio.js imports navigation.js"],[24,20,"imports","studio.js imports mind-ui.js"],[24,18,"imports","studio.js imports lab.js"],[24,17,"imports","studio.js imports instruments.js"],[24,0,"imports","studio.js imports core.js"],[24,12,"imports","studio.js imports connection.js"],[24,25,"imports","studio.js imports input.js"],[24,7,"imports","studio.js imports atlas.js"],[24,19,"imports","studio.js imports ui.js"],[24,4,"imports","studio.js imports agents.js"],[25,0,"imports","input.js imports core.js"],[25,12,"imports","input.js imports connection.js"],[25,30,"imports","input.js imports paint.js"],[25,6,"imports","input.js imports navigation.js"],[25,19,"imports","input.js imports ui.js"],[26,12,"imports","story.js imports connection.js"],[26,11,"imports","story.js imports path-editor.js"],[26,0,"imports","story.js imports core.js"],[26,1,"imports","story.js imports neural.js"],[26,18,"imports","story.js imports lab.js"],[26,2,"imports","story.js imports paths.js"],[26,6,"imports","story.js imports navigation.js"],[26,30,"imports","story.js imports paint.js"],[26,27,"imports","story.js imports story-model.js"],[26,28,"imports","story.js imports stage.js"],[26,29,"imports","story.js imports documents.js"],[26,19,"imports","story.js imports ui.js"],[27,0,"imports","story-model.js imports core.js"],[27,2,"imports","story-model.js imports paths.js"],[27,1,"imports","story-model.js imports neural.js"],[28,12,"imports","stage.js imports connection.js"],[28,30,"imports","stage.js imports paint.js"],[28,25,"imports","stage.js imports input.js"],[28,6,"imports","stage.js imports navigation.js"],[28,27,"imports","stage.js imports story-model.js"],[28,29,"imports","stage.js imports documents.js"],[28,19,"imports","stage.js imports ui.js"],[29,0,"imports","documents.js imports core.js"],[29,27,"imports","documents.js imports story-model.js"],[29,12,"imports","documents.js imports connection.js"],[29,30,"imports","documents.js imports paint.js"],[29,19,"imports","documents.js imports ui.js"],[29,2,"imports","documents.js imports paths.js"],[30,3,"imports","paint.js imports boards.js"],[30,1,"imports","paint.js imports neural.js"],[30,31,"imports","paint.js imports synapse.js"],[30,18,"imports","paint.js imports lab.js"],[30,17,"imports","paint.js imports instruments.js"],[30,32,"imports","paint.js imports cosmos.js"],[30,0,"imports","paint.js imports core.js"],[30,12,"imports","paint.js imports connection.js"],[31,2,"imports","synapse.js imports paths.js"],[31,33,"imports","synapse.js imports sheet.js"],[31,1,"imports","synapse.js imports neural.js"],[31,0,"imports","synapse.js imports core.js"],[31,34,"imports","synapse.js imports orbits.js"],[33,2,"imports","sheet.js imports paths.js"],[34,35,"imports","orbits.js imports network.js"],[34,0,"imports","orbits.js imports core.js"]],"date":"Source tree"};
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
