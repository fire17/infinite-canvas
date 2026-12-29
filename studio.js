import { connections } from './explorer.js'
import { initBoards, crossTools, requestedCanvas } from './board-ui.js'
import { copyOps, remapNode, isBoard, transferable } from './boards.js'
import { stepNode, routeOf, via } from './paths.js'
import { initStory, refreshStory, storyCommand } from './story.js'
import { showLayer } from './paint.js'
import { mindGraph, isThought } from './neural.js'
import { visualPath, back, enter } from './navigation.js'
import {
  refreshSource,
  initMind,
  updateMind,
  showResearch,
  openRoots,
  runMind,
  mindTrip,
  traceFlight,
} from './mind-ui.js'
import { journey } from './lab.js'
import { metric, control, actions } from './instruments.js'
import { id, add, home, Graph, math, clamp } from './core.js'
import { app, commit, connect, historyStep, canUndo, get, post, storeImage } from './connection.js'
import {
  canvas,
  view,
  content,
  size,
  pixel,
  point,
  resize,
  portal,
  artURL,
  invalidate,
  preload,
  prepareArt,
} from './paint.js'
import { fly, jump, zoom, interrupt, flying } from './navigation.js'
import { tool, bindInput, choose, setOption, newObject } from './input.js'
import { worldMap } from './atlas.js'
import {
  $,
  icon,
  btn,
  box,
  esc,
  initialize,
  askName,
  dialog,
  toast,
  download,
  showRoute,
} from './ui.js'
import {
  agentPanel,
  runPrompt,
  voice,
  shareView,
  record,
  agentAction,
  loadImage,
} from './agents.js'
let panel = '',
  pins = '',
  saveTimer,
  tour = false,
  active = 0
const now = () => app.graph.get(view.space)
const getN = (id) => app.graph.get(id)
const set = (n, data, note = 'Update object') =>
  commit([{ op: 'set', id: n.id, ifVersion: n.version, data }], note)
const all = () => [...app.graph.nodes.values()]
const delay = (ms) => new Promise((r) => setTimeout(r, ms))
function close() {
  panel = ''
  $('panel').hidden = $('popover').hidden = true
  app.clearHover?.()
}
function selected(key) {
  view.selected = key
  if (key) openPanel('inspect')
  else if (panel === 'inspect') close()
  invalidate()
}
app.selected = selected
function remove(ids) {
  const del = async () => {
    if (
      await commit(
        ids.map((id) => ({ op: 'delete', id })),
        'Remove objects'
      )
    )
      selected(null)
  }
  if (ids.some((id) => app.graph.byParent.has(id)))
    dialog(
      'Remove branch?',
      '<p>All objects inside this branch will also be removed. You can undo this here.</p>',
      del,
      'Remove'
    )
  else del()
}
app.remove = remove
function pathLabel(key) {
  return app.graph
    .path(key)
    .map((n) => n.name)
    .join(' / ')
}
function pinHTML(n) {
  return (
    '<button class="pin" data-do="go:' +
    n.id +
    '" data-key="' +
    n.id +
    '" aria-label="Enter ' +
    esc(n.name) +
    '"><span>' +
    esc(n.name) +
    icon('arrow-up-right') +
    '</span></button>'
  )
}
let latestView = ''
function overlay() {
  app.pathPaint?.()
  app.stagePaint?.()
  if (mindGraph(app.graph)) updateMind()
  const c = view.camera,
    z = c.z
  const { W, H, scale } = size()
  const pinsOn = !view.focus && tool.name === 'hand' && !flying
  $('pins').hidden = !pinsOn
  if (pinsOn)
    for (const b of $('pins').children) {
      const n = getN(b.dataset.key)
      if (!n) continue
      const p = pixel(n)
      p.y += n.h * scale * z * 0.49 + 13
      const width = n.w * scale * z
      b.hidden =
        p.x < 0 ||
        p.x > W ||
        p.y < 76 ||
        p.y > H - 72 ||
        width > W * 0.69 ||
        width < (journey.includes(n.id) ? 12 : W < 600 ? 40 : 56) ||
        (W < 600 && n.parent === 'sea' && n.id !== 'light')
      b.style.left = p.x + 'px'
      b.style.top = p.y + 'px'
    }
  const globalZoom = visualPath()
    .slice(1)
    .reduce((a, n) => (a * 1600) / n.w, z)
  $('level').textContent = !Number.isFinite(globalZoom)
    ? '∞'
    : globalZoom > 1e12
      ? globalZoom.toExponential(1) + '×'
      : globalZoom < 10
        ? Math.round(globalZoom * 100) + '%'
        : new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(
            globalZoom
          ) + '×'
  const stamp = [
    view.space,
    c.x,
    c.y,
    c.z,
    view.selected,
    view.chain?.join('/'),
    app.session.sourceVersion,
    app.graph.rev,
    W,
    H,
  ].join('|')
  if (stamp === latestView || !app.ready) return
  latestView = stamp
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    localStorage.setItem(
      mindGraph(app.graph) ? 'ic-view-mind' : 'ic-view-astral',
      JSON.stringify({ space: view.space, camera: view.camera, chain: view.chain })
    )
    app.rememberBoard?.()
    shareView()
  }, 230)
}
app.overlay = overlay
function refresh() {
  const path = routeOf(app.graph, view)
  if (
    !now() ||
    (view.chain &&
      (path.length !== view.chain.length + 1 || view.chain.some((k, i) => via(path[i + 1]) !== k)))
  ) {
    const board = getN(view.chain?.[0])
    view.space = isBoard(board) ? board.id : 'sea'
    view.chain = isBoard(board) ? [board.id] : []
    view.camera = home()
  }
  refreshStory()
  app.refreshConnections?.()
  app.refreshDepth?.()
  app.freshness?.()
  if (
    !$('panel').hidden &&
    $('panel').querySelector('[data-research]') &&
    !$('panel').contains(document.activeElement)
  ) {
    const id = $('panel').querySelector('[data-research]').dataset.research
    const y = $('panel').scrollTop
    if (getN(id)) {
      showResearch(id)
      $('panel').scrollTop = y
    } else close()
  }
  const root = now()
  if (!getN(view.selected)) view.selected = null
  $('crumb').innerHTML =
    (root.parent || view.chain?.length
      ? btn('back', 'chevron-left', 'Parent world') + btn('go:sea', 'orbit', getN('sea').name)
      : '') +
    btn(
      'places',
      'map-pin',
      'Navigate worlds',
      '<span class="ellipsis">' + esc(root.name) + '</span>' + icon('chevron-down')
    )
  const list = content(root.id)
    .filter((n) => !isThought(n) && n.kind !== 'reference')
    .filter((n) => portal(n) && n.kind !== 'room' && !n.id.startsWith('tram-'))
  const markup = list.map(pinHTML).join('')
  if (pins !== markup) {
    pins = markup
    $('pins').innerHTML = markup
  }
  for (const b of ['undo', 'redo'])
    document.querySelector('[data-do="' + b + '"]').disabled = !canUndo(b === 'undo')
  if (panel && (!$('panel').contains(document.activeElement) || panel === 'layers'))
    openPanel(panel)
  invalidate()
}
app.changed = refresh
function entry(n, action = 'go', buttons = '') {
  if (n.kind === 'reference')
    n = { ...n, name: '↗ ' + (getN(n.value.target)?.name || 'Missing · ' + n.name) }
  const ic =
    {
      space: 'orbit',
      app: 'chart-line',
      station: 'orbit',
      lens: 'orbit',
      chart: 'chart-line',
      stroke: 'pencil',
      text: 'type',
      image: 'image',
      building: 'boxes',
      bookmark: 'bookmark',
      property: 'database',
    }[n.kind] || 'shapes'
  return (
    '<div class="row">' +
    btn(
      action + ':' + n.id,
      n.art ? null : ic,
      n.name,
      (n.art ? '<img alt="" src="' + esc(artURL(n.art)) + '">' : '') +
        '<span class="ellipsis">' +
        esc(n.name) +
        '</span>',
      'grow'
    ) +
    buttons +
    '</div>'
  )
}
function inspect(n) {
  if (!n) return close()
  const root = n.id === 'sea'
  const labels = ['x', 'y', 'w', 'h']
    .map(
      (k) =>
        '<label>' +
        k.toUpperCase() +
        '<input class="field" name="' +
        k +
        '" type="number" step="any" value="' +
        Number(n[k].toFixed(4)) +
        '"></label>'
    )
    .join('')
  box(
    'panel',
    'Object',
    crossTools(n) +
      '<form id="props"><label>Name<input class="field" name="name" required maxlength="150" value="' +
      esc(n.name) +
      '"></label><div class="line">' +
      labels +
      '</div>' +
      '<div class="line"><label>Opacity<input type="range" name="opacity" min="0" max="1" step=".01" value="' +
      (n.opacity ?? 1) +
      '"></label><label>Angle<input class="field" name="angle" type="number" value="' +
      (n.angle || 0) +
      '"></label><input name="color" type="color" value="' +
      (n.color || '#2858f5') +
      '"></div>' +
      '<label>Value · ' +
      esc(n.kind) +
      '<textarea name="value">' +
      esc(n.kind === 'text' ? n.value : JSON.stringify(n.value, null, 2)) +
      '</textarea></label><button class="blue wide">Apply changes</button></form>' +
      btn('go:' + n.id, 'arrow-up-right', 'Enter object', 'Enter object', 'soft wide') +
      '<div class="line">' +
      btn('property:' + n.id, 'plus', 'Add child', 'Add child', 'grow') +
      (!root
        ? btn('duplicate:' + n.id, 'copy', 'Duplicate') +
          btn('delete:' + n.id, 'trash', 'Delete', '', 'danger')
        : '') +
      '</div>' +
      app.graph
        .children(n.id)
        .map((c) => entry(c, 'inspect'))
        .join('')
  )
  $('props').onsubmit = async (e) => {
    e.preventDefault()
    const fields = Object.fromEntries(new FormData(e.target))
    try {
      for (const k of ['x', 'y', 'w', 'h', 'angle', 'opacity']) fields[k] = Number(fields[k])
      if (n.kind !== 'text') fields.value = JSON.parse(fields.value)
      if (await set(n, fields)) {
        toast('Changes saved')
        openPanel('inspect')
      }
    } catch {
      toast('Enter a valid JSON value')
    }
  }
}
app.control = async (n, i) => {
  if (n.value.source === 'external' && n.value.mode !== 'route' && i) return
  await set(n, { value: control(n.value, i) }, n.name + ' · ' + actions(n.value)[i])
}
function updateMetrics() {
  if (panel !== 'apps' || document.hidden) return
  for (const span of document.querySelectorAll('[data-reading]')) {
    const n = getN(span.dataset.reading)
    if (n?.kind === 'app') span.textContent = metric(n)
  }
}
setInterval(updateMetrics, 1000)
async function openPanel(name) {
  panel = name
  $('popover').hidden = true
  if (name === 'inspect') return inspect(getN(view.selected))
  if (name === 'layers') {
    const items = app.graph
      .children(view.space)
      .filter((n) => n.kind !== 'bookmark' && !isBoard(n) && showLayer(n))
      .reverse()
    box(
      'panel',
      'Layers',
      '<p>' +
        esc(now().name) +
        '</p>' +
        items
          .map((n) =>
            entry(
              n,
              'inspect',
              n.generated
                ? btn('into:' + n.id, 'arrow-up-right', 'Enter')
                : btn('toggle:' + n.id, n.hidden ? 'eye-off' : 'eye', 'Show or hide') +
                    btn('lock:' + n.id, n.locked ? 'lock' : 'lock-open', 'Lock or unlock') +
                    btn('raise:' + n.id, 'chevrons-up', 'Bring to front')
            )
          )
          .join('') +
        '<hr>' +
        entry(now(), 'inspect') +
        btn('new', 'plus', 'Add a portal', 'Add portal', 'wide soft') +
        btn('dashboard', 'chart-line', 'Add a live panel', 'Add live panel', 'wide')
    )
  }
  if (name === 'bookmarks') {
    const items = all().filter((n) => n.kind === 'bookmark')
    box(
      'panel',
      'Bookmarks',
      btn('save', 'bookmark-plus', 'Save this view', 'Save this view', 'blue wide') +
        (items.length
          ? items.map((n) => entry(n, 'recall', btn('delete:' + n.id, 'trash', 'Delete'))).join('')
          : '<p>Keep the exact zoom and position of a place you want to revisit.</p>')
    )
  }
  if (name === 'apps') {
    const apps = all().filter((n) => n.kind === 'app')
    box(
      'panel',
      'Lab apps',
      '<p>' +
        apps.length +
        ' instruments · Simulated data unless marked Feed. Select an instrument to zoom to its controls.</p>' +
        btn('launch', 'sparkles', 'Launch a probe', 'Launch a probe', 'blue wide') +
        (getN('crew')
          ? btn('go:crew', 'boxes', 'Open workrooms', 'Open workrooms', 'soft wide')
          : '') +
        '<input type="search" id="findApp" class="field" placeholder="Find an app or station…"><div id="instruments"></div>'
    )
    function render(q = '') {
      const groups = new Map()
      for (const n of apps) {
        const station = app.graph.path(n.id)[1].name
        if (!(station + ' ' + n.name).toLowerCase().includes(q.toLowerCase())) continue
        if (!groups.has(station)) groups.set(station, [])
        groups.get(station).push(n)
      }
      $('instruments').innerHTML =
        Array.from(
          groups,
          ([station, items]) =>
            '<h3>' +
            esc(station) +
            '</h3>' +
            items
              .map((n) =>
                btn(
                  'go:' + n.id,
                  null,
                  n.name,
                  '<span>' +
                    esc(n.name) +
                    (n.value.source === 'external' ? ' · Feed' : '') +
                    '</span><small data-reading="' +
                    n.id +
                    '"></small>',
                  'reading'
                )
              )
              .join('')
        ).join('') || '<p>No matching app.</p>'
      updateMetrics()
    }
    $('findApp').oninput = (e) => render(e.target.value)
    render()
  }
  if (name === 'places') {
    const route = app.graph.path(view.space)
    box(
      'panel',
      'Explore',
      '<input id="search" class="field" type="search" placeholder="Find a place or object…"><div id="list"><h3>Current path</h3>' +
        route.map((n) => entry(n)).join('') +
        '<h3>Inside ' +
        esc(now().name) +
        '</h3>' +
        content(view.space)
          .filter(portal)
          .map((n) => entry(n))
          .join('') +
        '<hr>' +
        btn('map', 'waypoints', 'Map', 'Open world map', 'wide soft') +
        '</div>'
    )
    $('search').oninput = (e) => {
      $('list').innerHTML =
        all()
          .filter(
            (n) =>
              n.kind !== 'bookmark' && n.name.toLowerCase().includes(e.target.value.toLowerCase())
          )
          .slice(0, 100)
          .map((n) => entry(n))
          .join('') || '<p>No matches</p>'
    }
  }
  if (name === 'agent') agentPanel()
  if (name === 'status') {
    const h = app.server ? await get('health') : null,
      log = app.server ? await get('history') : []
    if (panel !== 'status') return
    box(
      'panel',
      'Activity',
      '<p>' +
        esc(app.backend) +
        '<br>' +
        app.graph.nodes.size +
        ' objects · revision ' +
        app.graph.rev +
        '<br>' +
        (h
          ? h.watchers +
            ' connected · ' +
            (h.heap / 1e6).toFixed(1) +
            ' MB server heap · ' +
            h.errors +
            ' rejected requests'
          : 'Device storage') +
        '</p>' +
        log
          .slice(0, 20)
          .map(
            (r) =>
              '<hr><b>' +
              esc(r.note) +
              '</b><p>' +
              esc(r.actor) +
              ' · ' +
              esc(new Date(r.time).toLocaleTimeString()) +
              '</p>'
          )
          .join('')
    )
  }
}
function menu() {
  const items = [
    ...(globalThis.IC_MODULES
      ? [
          [
            'switchWorld',
            'waypoints',
            mindGraph(app.graph) ? 'Open Astral Cooperative' : 'Explore vector workspace',
          ],
          null,
        ]
      : []),
    ['blank', 'file-plus', 'New blank canvas'],
    ['new', 'orbit', 'New portal', 'P'],
    ['dashboard', 'chart-line', 'Add live panel'],
    ['building', 'boxes', 'Add a building'],
    null,
    ['export', 'download', 'Save artwork as PNG'],
    ['exportfile', 'file-down', mindGraph(app.graph) ? 'Export local annotations' : 'Export world'],
    ['import', 'file-up', 'Import as branch'],
    null,
    ['status', 'activity', 'Activity'],
    ['help', 'keyboard', 'Controls', '?'],
  ]
  $('popover').innerHTML = items
    .map((t) =>
      t ? btn(...[t[0], t[1], t[2], t[2] + (t[3] ? '<kbd>' + t[3] + '</kbd>' : '')]) : '<hr>'
    )
    .join('')
  $('popover').hidden = false
}
function focus(flag) {
  view.focus = flag
  $('hud').hidden = flag
  $('unfocus').hidden = !flag
  close()
  invalidate()
}
app.stopTour = () => {
  if (tour) {
    active++
    tour = false
    showRoute('')
    refresh()
  }
}
async function startTour() {
  if (tour) return interrupt()
  interrupt()
  close()
  choose('hand')
  tour = true
  const code = ++active
  const steps = (mindGraph(app.graph) ? mindTrip() : [...journey, 'sea']).filter((k) => getN(k))
  try {
    for (const [i, key] of steps.entries()) {
      if (active !== code) break
      showRoute('Tour  ' + (i + 1) + ' / ' + steps.length + '   ·   ' + getN(key).name, interrupt)
      await fly(key, undefined, true)
      await delay(i === 0 ? 700 : key === 'canvas-feed' ? 2800 : 900)
    }
  } finally {
    if (code === active) app.stopTour()
  }
}
async function exportWorld() {
  const snapshot = structuredClone(app.graph.snapshot())
  if (mindGraph(app.graph)) {
    snapshot.nodes = snapshot.nodes.filter((n) => !n.generated)
    const ids = new Set(snapshot.nodes.map((n) => n.id))
    for (const n of snapshot.nodes)
      if (!ids.has(n.parent)) {
        n.origin = n.parent
        n.parent = 'sea'
      }
    snapshot.nodes.unshift({
      id: 'sea',
      name: 'Annotations',
      kind: 'space',
      parent: null,
      x: 0,
      y: 0,
      w: 1600,
      h: 900,
    })
  }
  for (const n of snapshot.nodes)
    for (const k of ['src', 'art'])
      if (/^[a-f0-9]{64}$/.test(n[k])) {
        const b = await (await fetch(artURL(n[k]))).blob()
        n[k] = await new Promise((resolve, reject) => {
          const r = new FileReader()
          r.onload = () => resolve(r.result)
          r.onerror = reject
          r.readAsDataURL(b)
        })
      }
  download(
    new Blob([JSON.stringify(snapshot)], { type: 'application/json' }),
    'Infinite Canvas.json'
  )
}
async function importWorld(file) {
  try {
    const src = new Graph(JSON.parse(await file.text())),
      keys = new Map([...src.nodes.keys()].map((k) => [k, id()]))
    const ops = []
    for (const n of src.nodes.values()) {
      for (const k of ['src', 'art'])
        if (n[k]?.startsWith('data:image/')) {
          const raw = atob(n[k].split(',')[1])
          n[k] = await storeImage(
            new Blob([Uint8Array.from(raw, (a) => a.charCodeAt(0))], {
              type: n[k].split(';')[0].slice(5),
            })
          )
        }
      ops.push({
        op: 'add',
        id: keys.get(n.id),
        data: {
          ...remapNode(n, keys),
          parent: isBoard(n)
            ? 'sea'
            : getN(n.origin)?.generated
              ? n.origin
              : keys.get(n.parent) || view.space,
          ...(n.id === 'sea'
            ? { ...center(), w: 230 / view.camera.z, h: 130 / view.camera.z }
            : {}),
        },
      })
    }
    if (await commit(ops, 'Import world')) fly(keys.get('sea'))
  } catch (e) {
    toast('Import failed · ' + e.message)
  }
}
const center = () => ({ x: view.camera.x, y: view.camera.y })
async function action(key) {
  const [act, arg] = key.split(':'),
    n = getN(arg)
  if (act === 'menu') {
    const open = !$('popover').hidden
    close()
    if (!open) menu()
    return
  }
  $('popover').hidden = true
  if (act === 'go' && arg === 'sea') {
    close()
    choose('hand')
    return fly('sea', null, false, [])
  }
  if (mindGraph(app.graph)) {
    if (['apps', 'places', 'index', 'source'].includes(act)) {
      close()
      return showResearch(act === 'source' ? arg || view.space : null)
    }
    if (act === 'connections') {
      close()
      return connections(arg)
    }
    if (act === 'flight') {
      close()
      return traceFlight(arg, key.split(':')[2])
    }
    if (act === 'rescan') return refreshSource()
    if (act === 'map') {
      close()
      choose('hand')
      return openRoots()
    }
    if (act === 'up-path') {
      close()
      return back()
    }
    if ((act === 'into' || act === 'repeat') && n) {
      close()
      choose('hand')
      return enter(n, act === 'repeat')
    }
    if (act === 'go' && n?.parent === view.space) {
      close()
      choose('hand')
      return enter(n)
    }
    if (act === 'inspect' && n?.generated) return showResearch(arg)
  }
  if (['apps', 'layers', 'bookmarks', 'places', 'status', 'agent'].includes(act))
    return panel === act ? close() : openPanel(act)
  switch (act) {
    case 'switchWorld': {
      const next = new URL(location.href)
      next.search = mindGraph(app.graph) ? '' : '?mind=1'
      location.assign(next)
      return
    }
    case 'dismiss':
      $('dialog').close()
      break
    case 'close':
      close()
      break
    case 'undo':
      return historyStep()
    case 'redo':
      return historyStep(false)
    case 'tool':
      close()
      choose(arg)
      break
    case 'setopt':
      setOption(arg)
      break
    case 'launch':
      interrupt()
      close()
      choose('hand')
      return runPrompt('Launch a probe', true)
    case 'go':
      close()
      choose('hand')
      return fly(arg)
    case 'back':
      if (now().parent || view.chain?.length) return back()
      break
    case 'map':
      close()
      worldMap()
      break
    case 'tour':
      return startTour()
    case 'fit':
      return fly(view.space)
    case 'out':
      zoom(0.65)
      break
    case 'in':
      zoom(1.55)
      break
    case 'focus':
      focus(!view.focus)
      break
    case 'inspect':
      if (tool.name !== 'select') choose('select')
      selected(arg)
      break
    case 'delete':
      remove([arg])
      break
    case 'duplicate': {
      if (transferable(n) && !isBoard(n)) {
        const ops = copyOps(
          app.graph,
          n.id,
          n.parent,
          { x: n.x + 30 / view.camera.z, y: n.y, w: n.w, h: n.h },
          { duplicate: true }
        )
        if (await commit(ops, 'Duplicate branch')) selected(ops[0].id)
        break
      }
      const op = {
        op: 'add',
        id: id(),
        data: { ...n, name: n.name + ' copy', x: n.x + 30 / view.camera.z },
      }
      if (await commit([op], 'Duplicate')) selected(op.id)
      break
    }
    case 'property':
      askName('Add a child property', 'New property', async (name) => {
        const op = add(arg, 'property', name)
        if (await commit([op], 'Add child')) selected(op.id)
      })
      break
    case 'toggle':
      return set(n, { hidden: !n.hidden })
    case 'lock':
      return set(n, { locked: !n.locked })
    case 'raise':
      return set(n, { order: Date.now() })
    case 'save': {
      const camera = { ...view.camera, chain: view.chain },
        parent = view.space
      askName(
        'Bookmark this view',
        now().name,
        async (name) => {
          await commit([add(parent, 'bookmark', name, { value: camera })], 'Save bookmark')
          openPanel('bookmarks')
        },
        'Save'
      )
      break
    }
    case 'recall':
      close()
      return fly(n.parent, n.value, false, n.value.chain)
    case 'new':
      newObject('space', center())
      break
    case 'blank': {
      const op = add(view.space, 'space', 'Untitled', {
        ...center(),
        w: 230 / view.camera.z,
        h: 130 / view.camera.z,
      })
      if (await commit([op], 'Blank canvas')) return fly(op.id)
      break
    }
    case 'dashboard':
    case 'building': {
      const chart = act === 'dashboard'
      const op = add(
        view.space,
        chart ? 'chart' : 'building',
        chart ? 'Live series' : 'Studio building',
        {
          ...center(),
          w: 380 / view.camera.z,
          h: 240 / view.camera.z,
          value: chart
            ? { data: [5, 7, 4, 9, 12, 8, 14], unit: '', simulate: true }
            : { floors: 3, rooms: 4 },
        }
      )
      if (await commit([op], 'Insert ' + op.data.name)) {
        close()
        if (chart) selected(op.id)
        else fly(op.id)
      }
      break
    }
    case 'record':
      return record()
    case 'voice':
      return voice()
    case 'export':
      canvas.toBlob((b) => download(b, now().name + '.png'))
      break
    case 'exportfile':
      return exportWorld()
    case 'import':
      $('importFile').click()
      break
    case 'help':
      dialog(
        'Controls',
        (mindGraph(app.graph)
          ? '<p>Scroll or pinch toward a detail. Tap a branch to enter. Esc retraces your path. G searches the index. Click the source below your location to read evidence. Use M to move forward through the roots. Try “connections” or “forward” in the prompt.</p><hr>'
          : '<p>Drag to pan. Pinch or scroll to zoom. Tap an island to visit it. Open Lab apps to fly to an instrument. Use Hand to press its controls. Press Esc to go up one level. Use the map to jump across branches.</p><hr>') +
          '<p>V Select · H Hand · B Brush · E Erase · R Shape · T Text · I Image · P Portal</p><p>Double-click a layer with Select to enter it. Drag its bottom corner to resize. Edit its value in the Object panel.</p><p>0 Reset · F Focus · L Layers · K Bookmarks · M World map · / Ask · ⌘Z Undo</p>'
      )
      break
    default:
      return agentAction(act, arg)
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]')
  if (b) action(b.dataset.do).catch((e) => toast(e.message))
  else if (e.target === canvas && app.pendingBundle) {
    const key = app.pendingBundle
    app.pendingBundle = null
    close()
    connections(key)
  } else if (e.target === canvas && panel !== 'inspect') close()
})
document.addEventListener('keydown', (e) => {
  if ($('dialog').open || e.target.matches('input,textarea,select,[contenteditable]')) return
  const k = e.key.toLowerCase()
  if (e.ctrlKey || e.metaKey) {
    if (k === 'z') {
      e.preventDefault()
      historyStep(!e.shiftKey)
    }
    return
  }
  if (k === 'escape') {
    if (mindGraph(app.graph) && !$('panel').hidden) {
      close()
      return
    }
    if (flying || tour) interrupt()
    else if (view.focus) focus(false)
    else if (panel || !$('popover').hidden) close()
    else if (tool.name !== 'hand') choose('hand')
    else action('back')
    return
  }
  if ((k === 'backspace' || k === 'delete') && view.selected && view.selected !== 'sea') {
    remove([view.selected])
    return
  }
  if (k === '/') {
    e.preventDefault()
    $('prompt').focus()
    return
  }
  const cmd = {
    m: 'map',
    l: 'layers',
    k: 'bookmarks',
    v: 'tool:select',
    h: 'tool:hand',
    b: 'tool:draw',
    e: 'tool:erase',
    r: 'tool:shape',
    i: 'tool:image',
    t: 'tool:text',
    p: 'tool:space',
    0: 'fit',
    '-': 'out',
    '=': 'in',
    '+': 'in',
    '?': 'help',
    f: 'focus',
  }[k]
  if (cmd) action(cmd)
})
$('ask').onsubmit = (e) => {
  e.preventDefault()
  const text = $('prompt').value.trim()
  if (!text) return openPanel('agent')
  close()
  $('prompt').value = ''
  if (storyCommand(text)) return
  if (mindGraph(app.graph) && runMind(text)) return
  runPrompt(text)
}
for (const [input, handler] of [
  ['importFile', importWorld],
  ['importImage', loadImage],
])
  $(input).onchange = (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (file) handler(file)
  }
window.addEventListener('dragover', (e) => e.preventDefault())
window.addEventListener('drop', (e) => {
  e.preventDefault()
  const f = e.dataTransfer.files[0]
  if (f) loadImage(f, point(e.clientX, e.clientY))
})
window.addEventListener('paste', (e) => {
  const f = e.clipboardData.files[0]
  if (f) loadImage(f)
})
async function boot() {
  initialize()
  resize()
  choose('hand')
  bindInput()
  window.addEventListener('resize', resize)
  window.addEventListener('pagehide', () => {
    if (app.ready)
      localStorage.setItem(
        mindGraph(app.graph) ? 'ic-view-mind' : 'ic-view-astral',
        JSON.stringify({ space: view.space, camera: view.camera, chain: view.chain })
      )
  })
  try {
    await connect()
    if (mindGraph(app.graph)) {
      initMind()
      resize()
    } else await prepareArt()
    app.refreshResearch = refreshSource
    app.readRecord = showResearch
    initStory(close)
    Promise.all([
      document.fonts.load('540 18px Fraunces'),
      document.fonts.load('570 16px "DM Sans"'),
    ])
      .then(invalidate)
      .catch(() => {})
    const saved = JSON.parse(
      localStorage.getItem(mindGraph(app.graph) ? 'ic-view-mind' : 'ic-view-astral') || 'null'
    )
    const initial = requestedCanvas()
    if (initial) jump(initial.id, home(), initial.id === 'sea' ? [] : [initial.id])
    else if (saved && getN(saved.space)) jump(saved.space, saved.camera, saved.chain)
    initBoards(close)
    await preload(now())
    refresh()
    for (const n of content(view.space)) preload(n)
    if (!app.server && 'serviceWorker' in navigator)
      navigator.serviceWorker.register('./sw.js').catch(() => {})
  } catch (e) {
    toast('Could not open canvas · ' + e.message)
    console.error(e)
  }
}
boot()
