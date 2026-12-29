import { pickSpoke } from './orbits.js'
import { app } from './connection.js'
import { view, canvas, size, invalidate } from './paint.js'
import { topology, nearestBundle, caption } from './network.js'
import { $, box, btn, esc, icon } from './ui.js'
import { normalize } from './paths.js'

const title = (p) => p.a.name + '  ↔  ' + p.b.name
const count = (n) => n + (n === 1 ? ' link' : ' links')
function hitPair(p) {
  if (view.space !== 'sea' || view.chain?.length) return
  return nearestBundle(topology(app.graph), p.x, p.y, 9 / (size().scale * view.camera.z))
}
function highlight(id, group, key) {
  if (view.hotObject === id && view.hotGroup === group && view.bundle === key) return
  view.hotObject = id
  view.hotGroup = group
  view.bundle = key
  invalidate()
}
export function initExplorer() {
  $('hud').insertAdjacentHTML('beforeend', '<div id="routeTip" hidden></div>')
  let source = app.graph
  app.refreshConnections = () => {
    if (source === app.graph) return
    source = app.graph
    const panel = $('panel'),
      list = $('pairList'),
      field = $('filterLinks')
    if (!panel.hidden && list && field) {
      const y = panel.scrollTop,
        focused = document.activeElement === field,
        pos = field.selectionStart
      connections(list.dataset.focus, field.value)
      if (focused) {
        $('filterLinks').focus({ preventScroll: true })
        $('filterLinks').setSelectionRange(pos, pos)
      }
      panel.scrollTop = y
    }
    app.clearHover()
  }
  const tip = $('routeTip')
  app.clearHover = () => {
    tip.hidden = true
    highlight(
      undefined,
      undefined,
      $('panel').hidden ? undefined : $('pairList')?.dataset.focus || undefined
    )
  }
  app.spoke = (n, x, y) => (!n || n.generated ? pickSpoke(app.graph, view, x, y) : undefined)
  app.hover = (n, p, e) => {
    if (view.focus) return
    const pin = app.spoke(n, e.clientX, e.clientY)
    if (pin) n = pin.row
    const pair = !n && hitPair(p)
    const group = pin ? pin.group : n?.generated && view.space === 'sea' ? n.id : undefined
    if (!pair && !n?.generated) {
      app.clearHover()
      return false
    }
    highlight(n?.id, group, pair?.key)
    const v = n?.value
    const text = pair ? title(pair) : pin ? '↗  ' + n.name : n.name
    const detail = pair
      ? count(pair.edges.length) + ' · Click to see records'
      : v?.detail ||
        [caption(n), v?.links?.length ? count(v.links.length) : '', v?.source]
          .filter(Boolean)
          .join(' · ')
    if (tip.hidden || tip.dataset.record !== (pair?.key || n?.id)) {
      tip.dataset.record = pair?.key || n?.id
      tip.innerHTML =
        '<strong dir="auto">' + esc(text) + '</strong><span dir="auto">' + esc(detail) + '</span>'
    }
    tip.hidden = false
    tip.style.left = Math.max(8, Math.min(e.clientX + 19, innerWidth - 300)) + 'px'
    tip.style.top = (e.clientY > innerHeight - 150 ? e.clientY - 125 : e.clientY + 20) + 'px'
    return !!(pin || pair)
  }
  canvas.addEventListener('pointerleave', () => app.clearHover())
  canvas.addEventListener('wheel', () => app.clearHover(), { passive: true })
  canvas.addEventListener('pointerdown', () => {
    app.pendingBundle = null
    app.clearHover()
  })
  app.pickBundle = (p) => {
    app.pendingBundle = hitPair(p)?.key
  }
}
export function connections(key = '', filter = '') {
  const net = topology(app.graph)
  const current = net.bundles.get(key)
  const pairs = net.pairs.slice().reverse()
  const panel = $('panel')
  const header = current
    ? btn('connections', 'chevron-left', 'All connections', 'All connections', 'allPairs') +
      '<h3>' +
      esc(title(current)) +
      '</h3>'
    : '<p>Choose a pair to see its evidence. Each strand is one link. Hover over the outer ticks to preview records, then click to open one.</p>'
  box(
    'panel',
    'Connections',
    '<div id="pairList" data-focus="' +
      esc(current?.key || '') +
      '">' +
      header +
      '<input id="filterLinks" type="search" class="field" dir="auto" placeholder="Filter names or evidence" aria-label="Filter links"><div id="matches"></div></div>'
  )
  panel.scrollTop = 0
  const field = $('filterLinks'),
    matches = $('matches')
  function render() {
    const q = normalize(field.value)
    const keep = (e) =>
      !q || normalize([e.source.name, e.target.name, e.link.why, e.link.type].join(' ')).includes(q)
    if (current) {
      const records = normalize(title(current)).includes(q)
        ? current.edges
        : current.edges.filter(keep)
      matches.innerHTML =
        '<p>' +
        count(records.length) +
        '</p>' +
        records
          .map(
            ({ source, target, link }) =>
              '<article><small>' +
              esc(link.type) +
              '</small><h4><bdi>' +
              esc(source.name) +
              '</bdi> → <bdi>' +
              esc(target.name) +
              '</bdi></h4><p dir="auto">' +
              esc(link.why || source.value?.detail || source.value?.source) +
              '</p><div>' +
              btn('source:' + source.id, 'database', 'Show source', 'Source') +
              btn(
                'flight:' + source.id + ':' + target.id,
                'route',
                'Fly from ' + source.name + ' to ' + target.name,
                'Trace link'
              ) +
              '</div></article>'
          )
          .join('')
    } else {
      const visible = pairs.filter((p) => normalize(title(p)).includes(q) || p.edges.some(keep))
      matches.innerHTML =
        '<p>' +
        visible.length +
        ' region pairs</p>' +
        visible
          .map((p) => {
            const w = (100 * p.edges.length) / pairs[0].edges.length
            return (
              '<button data-pair="' +
              esc(p.key) +
              '"><span>' +
              esc(title(p)) +
              '</span><strong>' +
              p.edges.length +
              '</strong><i style="width:' +
              w +
              '%"></i></button>'
            )
          })
          .join('')
      for (const b of matches.querySelectorAll('[data-pair]')) {
        b.onfocus = b.onpointerenter = () => highlight(undefined, undefined, b.dataset.pair)
        b.onclick = () => connections(b.dataset.pair, field.value)
      }
      matches.onpointerleave = () => highlight()
    }
    if (!matches.querySelector('button')) matches.innerHTML = '<p>No matching links.</p>'
  }
  field.oninput = render
  field.value = filter
  render()
  highlight(undefined, undefined, current?.key)
}
