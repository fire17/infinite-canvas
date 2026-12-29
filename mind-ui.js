import { initExplorer } from './explorer.js'
import { crossTools, freshButton } from './board-ui.js'
import { app, post } from './connection.js'
import { invalidate, view, content } from './paint.js'
import { statusInk } from './synapse.js'
import { isThought } from './neural.js'
import { fly, enter, back, visualPath, interrupt } from './navigation.js'
import { portalInfo, routeLabel, stepNode, trace, follow, normalize, searchMind } from './paths.js'
import { $, box, btn, esc, icon, toast } from './ui.js'
import { tunnel } from './tunnel.js'
const node = (id) => app.graph.get(id)
const find = (q) => searchMind(app.graph, q)
const meta = (n) =>
  [n.value?.tag, n.value?.state, n.value?.tier, n.value?.date].filter(Boolean).join(' · ')
function row(n, caption) {
  if (n.kind === 'reference') n = { ...n, name: stepNode(app.graph, n).name }
  const local = n.parent === view.space
  const info = portalInfo(app.graph, n, visualPath())
  if (info) caption = routeLabel(info)
  return (
    '<div class="itemLine">' +
    btn(
      (local ? 'into:' : 'go:') + n.id,
      null,
      n.name,
      '<i style="--tone:' +
        (/^#[\da-f]{6}$/i.test(n.value?.tone) ? n.value.tone : '#9f99ff') +
        '"></i><div dir="auto"><strong>' +
        esc(n.name) +
        '</strong><small>' +
        esc(caption || meta(n) || n.value?.source || n.kind) +
        '</small></div>',
      'result'
    ) +
    (local && info?.index >= 0 && !view.loops
      ? btn('repeat:' + n.id, 'arrow-up-right', 'Keep nesting this link')
      : '') +
    btn('source:' + n.id, 'chevron-right', 'Details · ' + n.name) +
    '</div>'
  )
}
const summary = () => {
  const v = node('sea').value
  return (
    '<div class="statLine">' +
    [
      [v.projects, v.unit],
      [v.edges, 'links'],
      [v.groups, 'fields'],
    ]
      .map(([c, k]) => '<div><strong>' + c + '</strong>' + k + '</div>')
      .join('') +
    '</div>'
  )
}
export function showResearch(id = null, q = '') {
  const n = stepNode(app.graph, node(id))
  if (!n) {
    box(
      'panel',
      'Mind index',
      summary() +
        '<label class="loop-toggle"><input id="allowLoops" type="checkbox" ' +
        (view.loops ? 'checked' : '') +
        '> Allow recursive links &amp; leaf shortcuts</label>' +
        '<input dir="auto" class="field" id="seek" type="search" placeholder="Find a project, insight or connection"><section id="results"></section>' +
        (app.session.research && app.server
          ? '<hr>' +
            btn('rescan', 'history', 'Refresh local sources', 'Refresh sources', 'wide soft')
          : '')
    )
    const render = () => {
      const query = $('seek').value.trim(),
        found = query ? find(query) : content('sea')
      $('results').innerHTML =
        '<h3>' +
        (query ? found.length + ' matches' : 'Branches') +
        '</h3>' +
        found
          .slice(0, 80)
          .map((n) =>
            row(
              n,
              n.value?.role === 'sphere'
                ? String(n.value.metric) +
                    ' · ' +
                    (n.value.unit ||
                      (n.id === 'sphere-study'
                        ? 'findings'
                        : n.id === 'sphere-cloud'
                          ? 'checks'
                          : 'projects'))
                : null
            )
          )
          .join('')
    }
    $('allowLoops').onchange = (e) => {
      view.loops = e.target.checked
      localStorage.setItem('ic-repeat-links', view.loops ? 'on' : 'off')
      last = ''
      app.changed()
      invalidate()
      render()
    }
    $('seek').value = q
    $('seek').oninput = render
    render()
    $('seek').focus()
    return
  }
  const v = n.value || {}
  const items = content(n.id)
  const path = app.graph.path(n.id).slice(0, -1)
  box(
    'panel',
    'Source & paths',
    '<div class="ancestors">' +
      path
        .slice(-4)
        .map((a) => btn('go:' + a.id, null, a.name, esc(a.name)))
        .join('›') +
      '</div>' +
      '<article data-research="' +
      esc(id) +
      '" dir="auto"><h2>' +
      esc(n.name) +
      '</h2><small>' +
      esc(meta(n)) +
      '</small>' +
      (v.detail ? '<p dir="auto">' + esc(v.detail) + '</p>' : '') +
      (v.more ? '<p dir="auto">' + esc(v.more) + '</p>' : '') +
      '<p class="origin" dir="auto">' +
      esc(v.source || 'Canvas') +
      '</p></article>' +
      (v.counts
        ? '<div class="splitBar">' +
          Object.entries(v.counts)
            .map(([k, v]) => '<i style="flex:' + v + ';background:' + statusInk(k) + '"></i>')
            .join('') +
          '</div><section class="legend">' +
          Object.entries(v.counts)
            .map(
              ([k, v]) =>
                '<span><b style="background:' +
                statusInk(k) +
                '"></b>' +
                esc(k) +
                ' ' +
                v +
                '</span>'
            )
            .join('') +
          '</section>'
        : '') +
      (n.id === 'sea' ? summary() : btn('go:' + n.id, 'orbit', 'Focus', 'Focus', 'wide blue')) +
      crossTools(n) +
      (items.length
        ? '<h3>Inside · ' +
          items.length +
          '</h3>' +
          items
            .map((m) => row(m, m.value?.direction ? m.value.direction + ' ' + m.value.tag : null))
            .join('')
        : '') +
      btn('index', 'layers', 'Index', 'Mind index', 'soft wide')
  )
}
export async function refreshSource() {
  try {
    const { changed } = await post('research/refresh', {})
    toast(changed ? 'Research updated' : 'Sources checked · up to date')
  } catch (e) {
    toast(e.message)
  }
}
export function initMind() {
  document.body.classList.add('mind')
  document.title = node('sea').name + ' · Infinite Canvas'
  const set = (key, markup, title) => {
    const el = document.querySelector('[data-do="' + key + '"]')
    el.innerHTML = markup
    el.title = title
    el.setAttribute('aria-label', title)
  }
  initExplorer()
  document.querySelector('.brand img').outerHTML = icon('infinity')
  set('map', icon('box') + '<span>Depth</span>', 'Depth view (M)')
  set('apps', icon('search') + '<span>Find</span>', 'Mind index')
  set('tour', icon('route') + '<span>Guided tour</span>', 'Trace a path')
  $('prompt').placeholder =
    node('sea').value.unit === 'modules'
      ? 'Find a module, trace an import, draw…'
      : 'Find a project, trace a connection, draw…'
  $('hud').insertAdjacentHTML('beforeend', '<div id="lensInfo"></div>')
  document.addEventListener('keydown', (e) => {
    if (
      !e.target.matches('input,textarea,select') &&
      e.key.toLowerCase() === 'g' &&
      !$('dialog').open
    )
      showResearch()
  })
}
let last = ''
export function updateMind() {
  const here = node(view.space) || node('sea')
  const path = visualPath(),
    n = path.length - 1
  const stamp =
    here.id +
    '|' +
    path
      .slice(-3)
      .map((n) => n.via || n.id)
      .join('/') +
    '|' +
    n +
    '|' +
    app.graph.rev +
    '|' +
    (app.session.refreshed || 0)
  if (stamp === last || !$('lensInfo')) return
  last = stamp
  const v = node('sea').value
  const text =
    here.id === 'sea'
      ? v.projects + ' ' + v.unit + ' · ' + v.edges + ' links · ' + v.date
      : here.kind === 'canvas'
        ? (here.value?.source || 'Canvas') + ' · ' + (v.date || '')
        : 'Depth ' + n + '  ·  ' + (here.value?.state || here.value?.source || here.name)
  $('lensInfo').innerHTML = btn(
    'source:' + here.id,
    null,
    'Source & paths',
    '<b></b><span>' + esc(text) + '</span>' + icon('chevron-right')
  )
  if (here.id === 'sea' || here.kind === 'canvas') $('lensInfo').innerHTML += freshButton()
  if (here.id === 'sea')
    $('lensInfo').innerHTML += btn(
      'connections',
      'share-2',
      'Connections',
      '<span>Connections</span>'
    )
  const outgoing = content(here.id)
    .map((n) => [n, portalInfo(app.graph, n, path)])
    .find(([, i]) => i?.index >= 0)
  if (outgoing) {
    const [n, i] = outgoing
    $('lensInfo').innerHTML +=
      btn(
        'into:' + n.id,
        null,
        routeLabel(i),
        esc(view.loops ? '↻  Loop to ' + i.target.name : routeLabel(i)),
        'returnLink'
      ) +
      (!view.loops ? btn('repeat:' + n.id, 'arrow-up-right', 'Continue inside · Shift-click') : '')
  } else if (path.at(-1).via)
    $('lensInfo').innerHTML += btn('back', null, 'Back through link', '↗ Linked view')
}
export function openRoots() {
  interrupt()
  tunnel()
}
export function mindTrip() {
  const root =
    content(node('lane-mind') ? 'lane-mind' : 'lane-area0')
      .filter((n) => n.value?.role === 'project')
      .sort((a, b) => b.value.links.length - a.value.links.length)[0] ||
    [...app.graph.nodes.values()].find((n) => n.value?.role === 'project')
  if (!root) return ['sea']
  const next = content(root.id)[0]
  return [
    ...app.graph.path(root.id).map((n) => n.id),
    next?.id,
    content(next?.id)[0]?.id,
    'sea',
  ].filter(Boolean)
}
export function traceFlight(from, to) {
  const route = follow(app.graph, from === view.space ? view : { space: from }, to)
  if (route) fly(route.id, undefined, false, route.chain)
  else toast('No verified route')
}
function routePanel(path) {
  if (!path.length) {
    toast('No verified path between these projects')
    return
  }
  box(
    'panel',
    'Connected path',
    '<p>' +
      (path.length - 1) +
      ' links · both directions</p>' +
      btn(
        'flight:' + path[0] + ':' + path.at(-1),
        'waypoints',
        'Follow path',
        'Fly through connections',
        'wide blue'
      ) +
      path
        .map((id, i) => {
          const edge = node(path[i - 1])?.value?.links?.find((l) => l.to === id)
          return (
            (edge ? '<p dir="auto">' + esc(edge.why || edge.type) + '</p>' : '') + row(node(id))
          )
        })
        .join('')
  )
}
export function runMind(t) {
  const parts = t.match(/^(?:trace|path|קשר|מסלול)\s+(.+?)\s+(?:to|→|->|אל|ל)\s+(.+)/i)
  if (parts) {
    routePanel(trace(app.graph, find(parts[1])[0]?.id, find(parts[2])[0]?.id))
    return true
  }
  const dest = t.match(/^(?:follow|דרך)\s+(.+)/i)
  if (dest) {
    traceFlight(view.space, find(dest[1])[0]?.id)
    return true
  }
  if (/^(?:inside|connections|מקור|קשרים|מה בפנים)$/i.test(t)) {
    showResearch(view.space)
    return true
  }
  if (/^(?:forward|deeper|המשך|קדימה)$/i.test(t)) {
    const path = visualPath()
    const next = content(view.space).find(
      (n) => isThought(n) && (view.loops || !(portalInfo(app.graph, n, path)?.index >= 0))
    )
    if (next) enter(next)
    else toast('End of this branch · Back to retrace your steps')
    return true
  }
  if (/^(?:back|אחורה)$/i.test(t)) {
    back()
    return true
  }
  const q = t.replace(/^(?:go to|find|open|enter|fly to|חפש|פתח|קח אותי אל|הצג)\s+/i, '')
  if (!q) return false
  if (
    q !== t ||
    (t.length < 100 && !/^(draw|write|create|add|launch|\[)/i.test(t) && find(q).length)
  ) {
    const result = find(q)
    if (!result.length) showResearch(null, q)
    else if (
      result.length === 1 ||
      [result[0].id, result[0].name, result[0].value?.tag].map(normalize).includes(normalize(q))
    )
      fly(result[0].id)
    else showResearch(null, q)
    return true
  }
  return false
}
