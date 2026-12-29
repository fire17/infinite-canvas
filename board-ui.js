import { app, commit } from './connection.js'
import { home, ensure } from './core.js'
import { mindGraph } from './neural.js'
import { searchMind, routeOf, via } from './paths.js'
import {
  boards,
  isBoard,
  atHome,
  surface,
  position,
  restorable,
  createCanvas,
  readingOps,
  transfer,
  copyOps,
  transferable,
  original,
  inbound,
} from './boards.js'
import { view, frameImage } from './paint.js'
import { jump, interrupt, fly } from './navigation.js'
import { choose } from './input.js'
import { $, esc, icon, dialog, askName, toast } from './ui.js'

const get = (k) => app.graph.get(k)
const active = () => surface(app.graph, view)
const list = () => boards(app.graph)
const boardOf = (id) => surface(app.graph, { space: id })
const key = (id) => 'ic-surface-' + (mindGraph(app.graph) ? 'mind-' : 'art-') + id
let galleryStamp,
  closePanel,
  clipboard,
  previewVersion = '',
  picker,
  comparing
function saved(id) {
  try {
    const v = JSON.parse(localStorage.getItem(key(id)))
    if (restorable(app.graph, v, id)) return v
  } catch {}
  return atHome(get(id))
}
function remember() {
  if (!get(view.space)) return
  try {
    localStorage.setItem(key(active()), JSON.stringify(position(app.graph, view)))
  } catch {}
}
export function requestedCanvas() {
  const id = new URLSearchParams(location.hash.slice(1)).get('canvas')
  return id ? list().find((n) => n.id === id) : null
}
function open(id, location) {
  if (!get(id)) return toast('Canvas unavailable')
  remember()
  interrupt()
  closePanel()
  choose('hand')
  $('dialog').close()
  if (requestedCanvas() && requestedCanvas().id !== id)
    history.replaceState(null, '', window.location.pathname + window.location.search)
  const v = location || saved(id)
  jump(v.space, v.camera, v.chain)
  remember()
}
const button = (cmd, ic, label, caption = label, cl = '') =>
  '<button type="button" class="' +
  cl +
  '" data-board="' +
  esc(cmd) +
  '" aria-label="' +
  esc(label) +
  '" title="' +
  esc(label) +
  '">' +
  (ic ? icon(ic) : '') +
  esc(caption) +
  '</button>'
const choices = (id, omit) =>
  list()
    .filter((n) => n.id !== omit)
    .map(
      (n) =>
        '<option value="' +
        n.id +
        '" ' +
        (id === n.id ? 'selected' : '') +
        '>' +
        esc(n.name) +
        '</option>'
    )
    .join('')
function logButton() {
  if (!app.server || !app.session.research) return ''
  return button(
    'updates',
    'chart-line',
    'Source updates',
    'Updates' + (app.sourceLog.length ? ' · ' + app.sourceLog.length : ''),
    'sourceLog'
  )
}
function logRows() {
  return (
    app.sourceLog
      .map((entry) => {
        const time = new Date(entry.at).toLocaleTimeString()
        const meta = '<small>' + esc(time + ' · ' + entry.change) + '</small>'
        const text = '<strong dir="auto">' + esc(entry.name) + '</strong>' + meta
        return get(entry.id)
          ? '<button type="button" data-board="read:' +
              entry.id +
              '"><span>' +
              text +
              '</span>' +
              icon('arrow-up-right') +
              '</button>'
          : '<div>' + text + '</div>'
      })
      .join('') || '<p>No research records have changed since this page opened.</p>'
  )
}
function updates() {
  const d = dialog(
    'Source updates',
    '<div class="boardTools">' +
      button('library', 'chevron-left', 'Canvases') +
      freshButton() +
      '</div><h3>' +
      esc(get('sea').value.source) +
      '</h3><p>Source date · <span id="sourceDate">' +
      esc(get('sea').value.date) +
      '</span><br>Checks every ' +
      esc(app.session.refreshMs / 1000) +
      ' seconds while connected. Select the clock to check now.</p><section id="sourceLogList">' +
      logRows() +
      '</section><small>Up to 100 changes since this page opened. History clears on reload.</small>'
  )
  d.className = 'canvasLibrary transferBoard'
}
function freshness() {
  if (!app.server) return 'Offline example'
  const s = app.session
  const time = new Date(s.refreshed).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  return (
    (app.offline
      ? 'Disconnected · last check '
      : s.stale
        ? 'Refresh failed · last good '
        : 'Checked ') + time
  )
}
export function freshButton() {
  if (!app.server || !app.session.research) return ''
  return button(
    'refresh',
    'history',
    'Refresh local research',
    freshness(),
    (app.offline || app.session.stale ? 'stale ' : '') + 'freshLink'
  )
}
const desc = (n) => {
  const a = app.graph.children(n.id).filter((o) => !o.hidden && transferable(o) && !isBoard(o))
  const links = a.filter((o) => o.kind === 'reference').length
  return [
    n.id === 'sea' && mindGraph(app.graph)
      ? get('sea').value.projects + ' ' + get('sea').value.unit
      : a.length + ' layers',
    links ? links + ' linked' : null,
  ]
    .filter(Boolean)
    .join(' · ')
}
function renderPreviews(force = false) {
  const d = $('dialog')
  if (!d.open || !d.querySelector('[data-preview]')) return
  const version = [app.graph.rev, app.session.sourceVersion].join('/')
  if (!force && version === previewVersion) return
  previewVersion = version
  for (const target of d.querySelectorAll('[data-preview]')) {
    const id = target.dataset.preview
    if (!get(id)) {
      target.textContent = 'Unavailable'
      continue
    }
    const image = frameImage(comparing ? saved(id) : atHome(get(id)), comparing ? 1000 : 492)
    target.replaceChildren(image)
  }
}
function galleryKey() {
  return JSON.stringify(list().map((n) => [n.id, n.name, desc(n)]))
}
function library() {
  galleryStamp = galleryKey()
  interrupt()
  remember()
  closePanel()
  comparing = null
  picker = null
  const name = original(app.graph, get(view.selected || view.space))
  const focus = name && !isBoard(name) && name.id !== 'sea' ? name : null
  const d = dialog(
    'Canvases',
    '<div class="boardTools">' +
      button('new', 'plus', 'New canvas', 'New canvas', 'boardPrimary') +
      button('bring', 'layers', 'Bring in', 'Bring in') +
      (list().length > 1 ? button('compare', 'panels-top-left', 'Compare') : '') +
      (focus
        ? button('send:' + focus.id, 'arrow-up-right', 'Send to canvas', 'Send selection')
        : '') +
      (get(clipboard) ? button('paste', 'copy', 'Paste to this view', 'Paste here') : '') +
      '</div><div class="boardGrid">' +
      list()
        .map(
          (n) =>
            '<section class="boardCard ' +
            (active() === n.id ? 'current' : '') +
            '">' +
            '<button type="button" class="boardCover" data-board="open:' +
            n.id +
            '" aria-label="Open ' +
            esc(n.name) +
            '"><div data-preview="' +
            n.id +
            '"></div><strong dir="auto">' +
            esc(n.name) +
            '</strong><small>' +
            esc(desc(n)) +
            '</small></button>' +
            '<div class="boardFoot">' +
            (active() === n.id ? '<span>Current</span>' : '') +
            button('address:' + n.id, 'link', 'Copy local link to ' + n.name, '') +
            button('home:' + n.id, 'orbit', 'Show overview of ' + n.name, '') +
            (!n.generated && isBoard(n)
              ? button('rename:' + n.id, 'square-pen', 'Rename ' + n.name, '')
              : '') +
            (isBoard(n) ? button('duplicate:' + n.id, 'copy', 'Duplicate ' + n.name, '') : '') +
            (!n.generated && isBoard(n)
              ? button('delete:' + n.id, 'trash', 'Remove ' + n.name, '')
              : '') +
            '</div></section>'
        )
        .join('') +
      '</div>' +
      '<div class="boardStatus">' +
      (mindGraph(app.graph)
        ? esc(get('sea').value.source) +
          ' · ' +
          esc(get('sea').value.date) +
          ' ' +
          (freshButton() || ' · Example data') +
          logButton()
        : 'Each canvas remembers your last view.') +
      '</div>'
  )
  d.className = 'canvasLibrary'
  renderPreviews(true)
}
function compare(pair = [active(), list().find((n) => n.id !== active()).id]) {
  remember()
  comparing = pair
  const d = dialog(
    'Compare canvases',
    '<div class="compareGrid">' +
      pair
        .map(
          (id, i) =>
            '<section><select class="field" aria-label="Canvas ' +
            (i + 1) +
            '" data-side="' +
            i +
            '">' +
            choices(id) +
            '</select><button class="boardCover" type="button" data-board="open:' +
            id +
            '"><div data-preview="' +
            id +
            '"></div><strong>Open ' +
            esc(get(id).name) +
            ' ↗</strong></button></section>'
        )
        .join('') +
      '</div><div class="boardTools">' +
      button('library', 'chevron-left', 'Canvases') +
      button(
        'exchange',
        'link',
        'Transfer left to right',
        'Transfer left to right',
        'boardPrimary'
      ) +
      '</div>'
  )
  d.className = 'canvasLibrary comparing'
  for (const el of d.querySelectorAll('[data-side]'))
    el.onchange = () => {
      pair[+el.dataset.side] = el.value
      compare(pair)
    }
  renderPreviews(true)
}
const children = (id) => app.graph.children(id).filter((n) => transferable(n) && !isBoard(n))
function selectSource({ send, from, to, repair } = {}) {
  remember()
  const here = active(),
    focus = get(send),
    src = from || (focus ? boardOf(send) : list().find((n) => n.id !== here)?.id || here)
  const dest = to || (focus ? list().find((n) => n.id !== src)?.id : here) || here
  const inside = here !== view.space && view.space !== 'sea' && !isBoard(get(view.space))
  const hereId = !focus && !to && inside ? view.space : dest
  picker = { src, dest: hereId, trail: [src], chosen: new Set(focus ? [send] : []), repair }
  comparing = null
  const d = dialog(
    repair ? 'Replace missing source' : focus ? 'Send to canvas' : 'Bring in from a canvas',
    '<div class="boardTools">' +
      button('library', 'chevron-left', 'Canvases') +
      '</div>' +
      '<div class="boardPair"><label>From<select id="boardFrom" class="field">' +
      choices(src) +
      '</select></label>' +
      (repair
        ? ''
        : '<label>To<select id="boardTo" class="field">' +
          (inside
            ? '<option value="' +
              view.space +
              '" ' +
              (hereId === view.space ? 'selected' : '') +
              '>Inside · ' +
              esc(get(view.space).name) +
              '</option>'
            : '') +
          choices(hereId) +
          '<option value="+">＋ New canvas…</option></select></label>') +
      '</div>' +
      '<input type="search" dir="auto" class="field" id="boardSearch" placeholder="Search names, notes and sources">' +
      '<div id="boardTrail"></div><div id="boardRows"></div><div id="boardChosen"></div><div class="boardError" role="status"></div>' +
      '<div class="boardTools sendTools">' +
      (!repair && mindGraph(app.graph)
        ? button('readings', 'book-open', 'New reading board')
        : '') +
      (!repair ? button('copy', 'copy', 'Copy') : '') +
      button(
        'link',
        'link',
        repair ? 'Relink' : 'Link live',
        repair ? 'Relink' : 'Link live',
        'boardPrimary'
      ) +
      '</div>' +
      '<small class="transferHelp">Copy saves an independent snapshot. Link live follows the original, including drawings added inside it.</small>'
  )
  d.className = 'canvasLibrary transferBoard'
  $('boardFrom').onchange = (e) => {
    picker.src = e.target.value
    picker.trail = [picker.src]
    $('boardSearch').value = ''
    renderPicker()
  }
  if (!repair)
    $('boardTo').onchange = (e) => {
      if (e.target.value === '+') {
        const s = e.target
        s.value = picker.dest
        if (!$('inlineName')) {
          s.insertAdjacentHTML(
            'afterend',
            '<input id="inlineName" class="field" placeholder="New canvas name" maxlength="100" required>'
          )
          $('inlineName').focus()
          s.value = '+'
        } else s.value = '+'
      } else {
        $('inlineName')?.remove()
        picker.dest = e.target.value
      }
    }
  $('boardSearch').oninput = () => {
    clearTimeout(picker.timer)
    picker.timer = setTimeout(renderPicker, 90)
  }
  renderPicker()
}
function renderPicker() {
  if (!$('boardRows') || !picker) return
  picker.revision = app.graph.rev + '-' + app.session.sourceVersion
  const { src, trail, chosen } = picker,
    q = $('boardSearch').value.trim(),
    current = trail.at(-1)
  const rows = q
    ? searchMind(app.graph, q).filter((n) => transferable(n) && boardOf(n.id) === src)
    : [get(current), ...children(current)].filter(Boolean)
  $('boardTrail').innerHTML = q
    ? esc(rows.length + ' matches')
    : trail.map((k, i) => button('crumb:' + i, null, get(k)?.name || 'Missing')).join(' / ')
  $('boardRows').innerHTML =
    rows
      .slice(0, 100)
      .map((n) => {
        const target = original(app.graph, n)
        const label =
          n.id === src
            ? 'Entire canvas'
            : n.id === current
              ? 'This branch'
              : target?.value?.role || n.kind
        const count = target ? children(target.id).length : 0
        return (
          '<div class="boardRow"><button type="button" data-board="pick:' +
          n.id +
          '" aria-pressed="' +
          chosen.has(n.id) +
          '" ' +
          (!target ? 'disabled' : '') +
          '><i>' +
          (chosen.has(n.id) ? icon('check') : n.kind === 'reference' ? icon('link') : '') +
          '</i><span dir="auto">' +
          esc(target?.name || n.name) +
          '</span><small>' +
          esc(label) +
          '</small></button>' +
          (target &&
          count &&
          n.id !== current &&
          !trail.includes(target.id) &&
          boardOf(target.id) === src
            ? button('browse:' + target.id, 'chevron-right', 'Browse ' + target.name, String(count))
            : '') +
          '</div>'
        )
      })
      .join('') || '<p>No matches on this canvas.</p>'
  $('boardChosen').innerHTML = [...chosen]
    .map((k) => button('pick:' + k, 'x', get(k)?.name || 'Missing'))
    .join('')
  for (const b of document.querySelectorAll('.sendTools button')) b.disabled = !chosen.size
  const desk = document.querySelector('[data-board=readings]')
  if (desk) {
    desk.hidden =
      chosen.size > 6 ||
      [...chosen].some((k) => !['thought', 'imprint'].includes(original(app.graph, get(k))?.kind))
    desk.title = 'Arrange up to six research records on a new linked board'
  }
}
async function place(keys, dest, mode, make) {
  const g = app.graph
  const local = dest === view.space && !make
  const v = local
    ? position(g, view)
    : make
      ? { space: make.id, chain: [make.id], camera: home() }
      : atHome(get(dest))
  if (!local && !make && !isBoard(get(dest)) && dest !== 'sea')
    v.chain = g.path(dest).slice(1).map(via)
  const working = make ? new g.constructor(g.snapshot()) : g
  if (make) working.transact([make])
  const ops = transfer(working, keys, dest, mode, v.camera)
  const first = ops[0],
    roots = ops.filter((o) => o.data.parent === dest).map((o) => o.data)
  const a = Math.min(...roots.map((n) => n.x - n.w / 2)),
    b = Math.max(...roots.map((n) => n.x + n.w / 2))
  const c = Math.min(...roots.map((n) => n.y - n.h / 2)),
    d = Math.max(...roots.map((n) => n.y + n.h / 2))
  const z = Math.min(v.camera.z, 1120 / (b - a), 580 / (d - c))
  if (
    !(await commit(
      make ? [make, ...ops] : ops,
      mode === 'link' ? 'Link from canvas' : 'Copy from canvas'
    ))
  )
    throw Error('Transfer failed. Check the source and try again.')
  if (
    z < v.camera.z ||
    Math.abs((a + b) / 2 - v.camera.x) * z > 470 ||
    Math.abs((c + d) / 2 - v.camera.y) * z > 184
  )
    v.camera = { x: (a + b) / 2, y: (c + d) / 2, z }
  open(dest, v)
  toast(
    (mode === 'link' ? 'Linked · ' : 'Copied · ') +
      (roots.length > 1 ? roots.length + ' objects' : first.data.name)
  )
}
async function handle(cmd, arg) {
  switch (cmd) {
    case 'library':
      return library()
    case 'updates':
      return updates()
    case 'read': {
      $('dialog').close()
      closePanel()
      return app.readRecord?.(arg)
    }
    case 'refresh':
      return app.refreshResearch?.()
    case 'open':
      return open(arg)
    case 'address': {
      const url = new URL(location.href)
      url.hash = 'canvas=' + arg
      try {
        await navigator.clipboard.writeText(url.href)
        const status = document.querySelector('.boardStatus')
        if (status) {
          status.querySelector('.linkNotice')?.remove()
          status.insertAdjacentHTML(
            'afterbegin',
            '<span class="linkNotice">Link copied · opens in this studio.</span>'
          )
        }
      } catch {
        dialog(
          'Local canvas link',
          '<input class="field" readonly value="' +
            esc(url.href) +
            '"><p>Opens in this studio with access to the same data.</p>'
        )
        $('dialog').querySelector('input').select()
      }
      return
    }
    case 'home':
      return open(arg, atHome(get(arg)))
    case 'compare':
      return compare()
    case 'exchange':
      return selectSource({ from: comparing[0], to: comparing[1] })
    case 'new':
      return dialog(
        'New canvas',
        '<label>Name<input class="field" name="name" required maxlength="100" placeholder="Untitled"></label><label>Surface<select class="field" name="paper"><option value="ink">Midnight</option><option value="paper">Ivory</option></select></label>',
        async (f) => {
          const op = createCanvas(f.get('name'), f.get('paper'))
          if (await commit([op], 'New canvas')) open(op.id)
        },
        'Create'
      )
    case 'rename':
      return askName(
        'Rename canvas',
        get(arg).name,
        async (name) => {
          await commit([{ op: 'set', id: arg, data: { name } }], 'Rename canvas')
          library()
          return false
        },
        'Save'
      )
    case 'duplicate': {
      const ops = copyOps(
        app.graph,
        arg,
        'sea',
        { x: 0, y: 0, w: 1600, h: 900 },
        { duplicate: true }
      )
      if (await commit(ops, 'Duplicate canvas')) open(ops[0].id)
      return
    }
    case 'delete': {
      const count = inbound(app.graph, arg).length
      return dialog(
        'Remove ' + get(arg).name + '?',
        '<p>This removes the canvas and its contents. Links to removed objects will need a new source. You can undo this action.</p>' +
          (count ? '<p>Direct links to this canvas · ' + count + '</p>' : ''),
        async () => {
          if (await commit([{ op: 'delete', id: arg }], 'Remove canvas')) library()
          return false
        },
        'Remove'
      )
    }
    case 'send':
      return selectSource({ send: arg })
    case 'repair':
      return selectSource({ repair: arg })
    case 'bring':
      return selectSource()
    case 'paste':
      return selectSource({ send: clipboard, to: view.space })
    case 'browse':
      picker.trail.push(arg)
      $('boardSearch').value = ''
      return renderPicker()
    case 'crumb':
      picker.trail.splice(+arg + 1)
      return renderPicker()
    case 'pick': {
      const { chosen, repair } = picker
      if (chosen.has(arg)) chosen.delete(arg)
      else {
        if (repair) chosen.clear()
        chosen.add(arg)
      }
      return renderPicker()
    }
    case 'readings': {
      const ids = [...picker.chosen]
      return askName('Name your reading board', 'Research notes', async (name) => {
        const ops = readingOps(app.graph, name, ids)
        if (await commit(ops, 'Create linked reading board')) open(ops[0].id)
      })
    }
    case 'copy':
    case 'link': {
      const keys = [...picker.chosen]
      if (picker.repair) {
        const n = get(picker.repair),
          target = original(app.graph, get(keys[0]))
        ensure(target && target.id !== n.parent, 'Choose a different source')
        if (
          await commit(
            [
              {
                op: 'set',
                id: n.id,
                ifVersion: n.version,
                data: { name: target.name, value: { ...n.value, target: target.id } },
              },
            ],
            'Relink source'
          )
        )
          $('dialog').close()
        return
      }
      const field = $('inlineName')
      if (field && !field.reportValidity()) return
      const make = field ? createCanvas(field.value) : null
      return place(keys, make?.id || picker.dest, cmd, make)
    }
    case 'origin': {
      closePanel()
      choose('hand')
      return fly(arg, null, false, app.graph.path(arg).slice(1).map(via))
    }
    case 'used': {
      const n = get(arg)
      const parent = get(n.parent)
      open(boardOf(arg), {
        space: parent.id,
        camera: { x: n.x, y: n.y, z: Math.min(2, 530 / n.w, 390 / n.h) },
        chain: app.graph.path(parent.id).slice(1).map(via),
      })
      return
    }
  }
}
export function crossTools(n) {
  if (!transferable(n)) return ''
  const target = original(app.graph, n)
  const links = inbound(app.graph, target?.id)
  return (
    '<div class="crossTools">' +
    (target
      ? button(
          'send:' + target.id,
          'arrow-up-right',
          'Send to canvas',
          'Send to canvas',
          'soft wide'
        )
      : '') +
    (n.kind === 'reference'
      ? button('repair:' + n.id, 'link', 'Change source', 'Change source', 'wide')
      : '') +
    (target &&
    (n.kind === 'reference' ||
      n.via ||
      (routeOf(app.graph, view).at(-1)?.via && view.space === n.id))
      ? button('origin:' + target.id, 'orbit', 'Open original', 'Open original', 'wide')
      : '') +
    (links.length
      ? '<h3>Linked from</h3>' +
        links
          .map((m) =>
            button('used:' + m.id, 'link', get(boardOf(m.id)).name, get(boardOf(m.id)).name, 'wide')
          )
          .join('')
      : '') +
    '</div>'
  )
}
export function initBoards(close) {
  closePanel = close
  app.rememberBoard = remember
  window.addEventListener('hashchange', () => {
    const n = requestedCanvas()
    if (n) open(n.id, atHome(n))
  })
  app.openBoard = open
  app.freshness = () => {
    for (const b of document.querySelectorAll('.freshLink')) b.outerHTML = freshButton()
    for (const b of document.querySelectorAll('.sourceLog')) b.outerHTML = logButton()
    if ($('dialog').open && $('sourceLogList')) {
      $('sourceLogList').innerHTML = logRows()
      $('sourceDate').textContent = get('sea').value.date
    }
    if (
      picker &&
      $('dialog').open &&
      $('boardRows') &&
      picker.revision !== app.graph.rev + '-' + app.session.sourceVersion
    )
      renderPicker()
    if (
      $('dialog').open &&
      $('dialog').querySelector('.boardGrid') &&
      galleryKey() !== galleryStamp
    ) {
      const offset = $('dialog').scrollTop
      library()
      $('dialog').scrollTop = offset
    } else renderPreviews()
  }
  document
    .querySelector('.brand')
    .insertAdjacentHTML(
      'beforeend',
      '<button type="button" data-board="library" title="Canvases (C)" aria-label="Canvases">' +
        icon('panels-top-left') +
        '<span>Canvases</span></button>'
    )
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-board]')
    if (!b || b.disabled) return
    b.disabled = true
    try {
      await handle(...b.dataset.board.split(':'))
    } catch (err) {
      const error = document.querySelector('#dialog[open] .boardError')
      if (error) error.textContent = err.message
      else toast(err.message)
    } finally {
      b.disabled = false
    }
  })
  document.addEventListener('keydown', (e) => {
    if (
      e.defaultPrevented ||
      $('dialog').open ||
      view.focus ||
      e.target.matches('input,textarea,select,[contenteditable]')
    )
      return
    const k = e.key.toLowerCase()
    if (!e.ctrlKey && !e.metaKey) {
      if (k === 'c' && !e.altKey) library()
      return
    }
    if (k === 'c' && window.getSelection().isCollapsed) {
      const n = get(view.selected || view.space)
      if (!transferable(n)) return
      e.preventDefault()
      clipboard = n.id
      toast(n.name + ' · Paste a copy or Shift-paste a link')
    } else if (k === 'v' && get(clipboard)) {
      e.preventDefault()
      place([clipboard], view.space, e.shiftKey ? 'link' : 'copy').catch((err) =>
        toast(err.message)
      )
    }
  })
  window.addEventListener('pagehide', remember)
}
