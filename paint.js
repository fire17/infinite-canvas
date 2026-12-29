import { surface } from './boards.js'
import { mindGraph, isThought } from './neural.js'
import { drawMind } from './synapse.js'
import { plates } from './lab.js'
import { instrument } from './instruments.js'
import { lens, skyChart, room } from './cosmos.js'
import { clamp, math, convert, validAsset } from './core.js'
import { app } from './connection.js'
export const canvas = document.querySelector('#canvas'),
  ctx = canvas.getContext('2d', { alpha: false })
export const view = {
  space: 'sea',
  camera: { x: 0, y: 0, z: 1 },
  selected: null,
  preview: null,
  focus: false,
  recording: false,
  loops: localStorage.getItem('ic-repeat-links') === 'on',
}
const cache = new Map(),
  cutouts = new Map()
let W,
  H,
  ratio,
  scale,
  queued = false
export const size = () => ({ W, H, scale, ratio })
export const point = (x, y, c = view.camera) => ({
  x: c.x + (x - W / 2) / (scale * c.z),
  y: c.y + (y - H / 2) / (scale * c.z),
})
export const pixel = ({ x, y }, c = view.camera) => ({
  x: (x - c.x) * scale * c.z + W / 2,
  y: (y - c.y) * scale * c.z + H / 2,
})
export const artURL = (s) =>
  s.startsWith('data:')
    ? s
    : validAsset(s)
      ? './asset/' + s
      : globalThis.IC_DATA?.[s] || './art/' + s + '.webp'
export function picture(s) {
  if (!s) return
  if (!cache.has(s)) {
    const img = new Image()
    img.src = artURL(s)
    cache.set(s, img)
    img.onload = invalidate
    img.onerror = () => cache.delete(s)
    if (cache.size > 24) cache.delete(cache.keys().next().value)
  }
  const img = cache.get(s)
  if (img.naturalWidth) return img
}
export async function preload(n) {
  if (n?.sheet && cutouts.has(n.sheet + n.cell)) return
  const art = n?.sheet || n?.art || n?.src
  if (art) {
    picture(art)
    await cache
      .get(art)
      ?.decode()
      .catch(() => {})
  }
}
export function resize() {
  W = innerWidth
  H = innerHeight
  ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(6500000 / (W * H)))
  scale = Math.min(
    W / (H > W * 1.15 ? (app.ready && mindGraph(app.graph) ? 1510 : 840) : 1500),
    H / (app.ready && mindGraph(app.graph) ? 980 : 870)
  )
  canvas.width = Math.round(W * ratio)
  canvas.height = Math.round(H * ratio)
  invalidate()
}
export function invalidate() {
  if (!queued) {
    queued = true
    requestAnimationFrame(paint)
  }
}

export async function prepareArt() {
  await Promise.all(Object.keys(plates).map((sheet) => preload({ sheet })))
  for (const [sheet, frames] of Object.entries(plates)) {
    const img = picture(sheet)
    if (!img) throw Error('Missing ' + sheet + ' artwork')
    frames.forEach(([x, y, w, h, hull], i) => {
      const tile = document.createElement('canvas')
      tile.width = w
      tile.height = h
      const g = tile.getContext('2d')
      if (hull) {
        g.beginPath()
        for (const [x, y] of hull) g.lineTo(x, y)
        g.closePath()
        g.clip()
      }
      g.drawImage(img, x, y, w, h, 0, 0, w, h)
      cutouts.set(sheet + i, tile)
    })
    cache.delete(sheet)
  }
}
function image(g, img, w, h, x, y, s) {
  if (!img) return
  if (w * s < 16000 || g.getTransform().b) return g.drawImage(img, -w / 2, -h / 2, w, h)
  const left = Math.max(0, x - (w * s) / 2),
    top = Math.max(0, y - (h * s) / 2)
  const right = Math.min(W, x + (w * s) / 2),
    bottom = Math.min(H, y + (h * s) / 2)
  if (right <= left || bottom <= top) return
  g.setTransform(ratio, 0, 0, ratio, 0, 0)
  const u = img.width / (w * s),
    v = img.height / (h * s)
  g.drawImage(
    img,
    (left - x) * u + img.width / 2,
    (top - y) * v + img.height / 2,
    (right - left) * u,
    (bottom - top) * v,
    left,
    top,
    right - left,
    bottom - top
  )
  g.translate(x, y)
  g.scale(s, s)
}
function building(g, n) {
  if (n.value?.illustrated) {
    g.fillStyle = '#372f37'
    g.strokeStyle = '#ffdb87'
    g.lineWidth = n.w * 0.009
    g.beginPath()
    g.roundRect(-n.w * 0.435, -n.w * 0.275, n.w * 0.87, n.w * 0.55, n.w * 0.035)
    g.fill()
    g.stroke()
    return
  }
  g.save()
  g.scale(n.w / 1600, n.w / 1600)
  const rows = clamp(+n.value?.floors || 3, 1, 6),
    cols = clamp(+n.value?.rooms || 4, 1, 6)
  g.translate(-cols * 105, rows * 85)
  const t = performance.now() / 1250
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      g.save()
      g.translate(j * 210, -i * 170)
      const k = i * cols + j
      g.fillStyle = '#264460'
      g.fillRect(0, -165, 206, 161)
      g.fillStyle = ['#ffe1a5', '#b3ede0', '#f3b98e', '#a4d3fa'][k % 4]
      g.fillRect(8, -155, 190, 140)
      g.fillStyle = '#ac8663'
      g.fillRect(8, -31, 190, 16)
      g.fillStyle = '#786157'
      g.fillRect(35, -72, 90, 9)
      g.fillRect(40, -63, 5, 34)
      g.fillRect(115, -63, 5, 34)
      g.fillStyle = '#263454'
      g.fillRect(58, -102, 37, 30)
      g.fillStyle = '#84caf7'
      g.fillRect(62, -97, 29, 16)
      g.translate(145 + Math.sin(t + k) * 20, -36)
      g.fillStyle = '#513539'
      g.beginPath()
      g.arc(0, -60, 13, 0, 7)
      g.fill()
      g.fillStyle = ['#4774ca', '#b55a48', '#398584'][k % 3]
      g.fillRect(-12, -47, 24, 28)
      g.fillStyle = '#243555'
      g.fillRect(-10, -19, 7, 22)
      g.fillRect(4, -19, 7, 22)
      g.restore()
    }
  g.restore()
}
export function drawObject(g, n, c) {
  // Canvas implementations can round the translation and scale separately
  // to float32. At extreme magnification keep a few guard bits for the
  // product, then project both terms with exactly the same factor.
  const exact = scale * c.z
  const quantum = 2 ** (Math.floor(Math.log2(exact)) - 18)
  const s = exact > 32768 ? Math.round(exact / quantum) * quantum : exact
  const x = W / 2 + (n.x - c.x) * s,
    y = H / 2 + (n.y - c.y) * s,
    w = n.w,
    h = n.h
  if (!math.visible(x, y, w * s, h * s, W, H)) return
  g.save()
  g.translate(x, y)
  g.scale(s, s)
  g.rotate(((n.angle || 0) * Math.PI) / 180)
  g.globalAlpha = clamp(n.opacity ?? 1, 0, 1)
  g.strokeStyle = g.fillStyle = n.color || '#2654dd'
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.lineWidth = n.size || 3
  if (n.sheet || n.art)
    image(g, n.sheet ? cutouts.get(n.sheet + n.cell) : picture(n.art), w, h, x, y, s)
  else if (n.kind === 'room') {
    g.save()
    g.scale(w / 500, h / 404)
    room(g, n.value?.hue || 0)
    g.restore()
  } else if (n.kind === 'app' || n.kind === 'monitor' || n.kind === 'lens') {
    g.save()
    g.scale(w / 500, h / (n.kind === 'lens' ? 500 : 290))
    const source = n.kind === 'monitor' ? app.graph.get(n.value?.target) : n
    if (source?.kind === 'app') instrument(g, source)
    else if (n.kind === 'lens') lens(g)
    else {
      g.fillStyle = '#172942'
      g.fillRect(-250, -145, 500, 290)
      g.fillStyle = '#d9ebff'
      g.font = '24px system-ui'
      g.fillText('Disconnected', -86, 0)
    }
    g.restore()
  } else if (n.kind === 'building') building(g, n)
  else if (n.kind === 'stroke') {
    let pts = n.points
    let [px, py, p] = pts[0]
    if (pts.length === 1) {
      g.beginPath()
      g.arc(px, py, g.lineWidth / 2, 0, 7)
      g.fill()
    } else {
      g.beginPath()
      g.moveTo(px, py)
      for (let i = 1; i < pts.length; i++) {
        let [qx, qy, r] = pts[i]
        if (n.brush === 'pen') {
          g.beginPath()
          g.lineWidth = n.size * (0.2 + (p || 0.5) * 1.6)
          g.moveTo(px, py)
          g.lineTo(qx, qy)
          g.stroke()
        } else g.quadraticCurveTo(px, py, (px + qx) / 2, (py + qy) / 2)
        px = qx
        py = qy
        p = r
      }
      if (n.brush !== 'pen') {
        g.lineTo(px, py)
        g.stroke()
      }
    }
  } else if (n.kind === 'text') {
    g.font = '600 ' + (n.size || h * 0.68) + 'px system-ui'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    if (n.format === 'topic') {
      g.font =
        (n.heading ? '540 ' : '440 ') +
        (n.size || 42) +
        'px ' +
        (n.heading ? 'Fraunces,Georgia,serif' : '"DM Sans",Arial,sans-serif')
      g.direction = /[\u0590-\u05ff]/.test(n.value) ? 'rtl' : 'ltr'
      const rows = n.value.split('\n')
      rows.forEach((row, i) => g.fillText(row, 0, (i - (rows.length - 1) / 2) * n.size * 1.27, w))
    } else g.fillText(n.value, 0, 0, w)
  } else if (n.kind === 'rect' || n.kind === 'circle') {
    g.beginPath()
    if (n.kind === 'circle') g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7)
    else g.roundRect(-w / 2, -h / 2, w, h, Math.min(12, w / 6, h / 6))
    n.filled ? g.fill() : g.stroke()
  } else if (n.kind === 'image') {
    const img = picture(n.src)
    image(g, img, w, h, x, y, s)
  } else if (n.kind === 'chart') {
    g.translate(-w / 2, -h / 2)
    g.scale(w / 440, h / 280)
    g.fillStyle = '#f8fbff'
    g.beginPath()
    g.roundRect(0, 0, 440, 280, 24)
    g.fill()
    const vals = n.value.data.slice(-240),
      lo = Math.min(...vals),
      hi = Math.max(...vals)
    const current = n.value.simulate ? Math.sin(Date.now() / 1800) * 0.35 : 0
    vals[vals.length - 1] += current
    g.fillStyle = '#556579'
    g.font = '500 17px system-ui'
    g.fillText(n.name, 28, 41, 360)
    g.font = 'bold 39px system-ui'
    g.fillStyle = '#122341'
    g.fillText(vals.at(-1).toFixed(2) + ' ' + String(n.value.unit || ''), 27, 100, 360)
    g.beginPath()
    vals.forEach((v, i) =>
      g.lineTo(
        32 + (i * 376) / Math.max(1, vals.length - 1),
        218 - (76 * (v - lo)) / Math.max(1, hi - lo)
      )
    )
    g.strokeStyle = n.color || '#2a60eb'
    g.lineWidth = 4
    g.stroke()
    g.lineTo(408, 248)
    g.lineTo(32, 248)
    g.closePath()
    g.fillStyle = g.strokeStyle + '18'
    g.fill()
  } else if (n.kind === 'space' && !n.art && !n.link) {
    g.fillStyle = n.theme === 'navy' ? '#142339' : '#fcfbf4'
    g.beginPath()
    g.roundRect(-w / 2, -h / 2, w, h, Math.min(12, w / 10))
    g.fill()
  }
  if (view.selected === n.id && n.parent === view.space && !view.focus) {
    g.strokeStyle = '#2859ff'
    g.lineWidth = 2 / s
    g.setLineDash([5 / s, 3 / s])
    g.strokeRect(-w / 2 - 4 / s, -h / 2 - 4 / s, w + 8 / s, h + 8 / s)
    g.fillStyle = '#fff'
    g.fillRect(w / 2 - 1 / s, h / 2 - 1 / s, 10 / s, 10 / s)
    g.strokeRect(w / 2 - 1 / s, h / 2 - 1 / s, 10 / s, 10 / s)
  }
  g.restore()
}
const isVisible = (n) =>
  n.kind !== 'canvas' && !n.hidden && n.kind !== 'bookmark' && n.kind !== 'property'
const normal = new WeakMap(),
  expanded = new WeakMap()
export function showLayer(n) {
  return view.loops || !n.generated || !n.id.startsWith('context-') || !!view.chain?.includes(n.id)
}
export function content(parent) {
  const children = app.graph.children(parent)
  const sortedLayers = view.loops ? expanded : normal
  if (!sortedLayers.has(children))
    sortedLayers.set(
      children,
      children.filter(
        (n) => isVisible(n) && (view.loops || !n.generated || !n.id.startsWith('context-'))
      )
    )
  if (
    !view.loops &&
    view.chain?.length &&
    sortedLayers.get(children).length < children.length &&
    children.some((n) => n.id.startsWith('context-') && view.chain.includes(n.id))
  )
    return children.filter((n) => isVisible(n) && showLayer(n))
  return sortedLayers.get(children)
}
export function portal(n) {
  if (n.kind === 'reference') return !!app.graph.get(n.value.target)
  if (isThought(n) || n.kind === 'canvas') return true
  return (
    ['space', 'station', 'lens', 'app', 'monitor', 'room', 'building', 'chart'].includes(n.kind) ||
    !!app.graph.byParent.get(n.id)?.size
  )
}
// Cache conservative subtree bounds. Children may be drawn beyond a parent's
// silhouette. A branch can be skipped only when all of its ink is off screen.
let indexed, version, extent
function bounds(graph) {
  if (indexed === graph && version === graph.rev) return extent
  const order = [graph.get('sea')]
  for (const n of order) for (const ch of content(n.id)) order.push(ch)
  extent = new Map()
  for (let i = order.length - 1; i >= 0; i--) {
    const n = order[i]
    let r = Math.hypot(n.w, n.h) / 2 + (n.size || 0)
    for (const ch of content(n.id))
      r = Math.max(r, ((Math.hypot(ch.x, ch.y) + extent.get(ch.id)) * n.w) / 1600)
    extent.set(n.id, r)
  }
  indexed = graph
  version = graph.rev
  return extent
}
let live = false
export function paint() {
  queued = false
  if (!app.ready) return
  if (!cutouts.size && !mindGraph(app.graph)) return
  if (!app.graph.get(view.space)) view.space = 'sea'
  render(ctx)
  app.overlay?.()
}
let refRevision, refGraph, hasRefs
function render(ctx) {
  if (!mindGraph(app.graph) && (refGraph !== app.graph || refRevision !== app.graph.rev)) {
    refGraph = app.graph
    refRevision = refGraph.rev
    hasRefs = [...refGraph.nodes.values()].some(
      (n) => n.kind === 'reference' || n.kind === 'imprint'
    )
  }
  if (mindGraph(app.graph) || surface(app.graph, view) !== 'sea' || hasRefs) {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    drawMind(ctx, app.graph, view, size(), content, drawObject, (g, c) => {
      const { x, y } = pixel({ x: 0, y: 0 }, c)
      skyChart(g, x, y, scale * c.z)
      const root = app.graph.get('sea')
      if (root.art) drawObject(g, root, c)
    })
    live =
      content(view.space).some((n) => {
        const source = n.kind === 'reference' ? app.graph.get(n.value.target) : n
        return source?.value?.simulate || ['app', 'monitor', 'building'].includes(source?.kind)
      }) || ['app', 'monitor', 'building'].includes(app.graph.get(view.space)?.kind)
    return
  }
  const path = app.graph.path(view.space)
  const cameras = new Map([[view.space, view.camera]])
  for (let i = path.length - 1; i > 0; i--) {
    const n = path[i],
      c = convert(cameras.get(n.id), n, false)
    if (!Number.isFinite(c.z) || c.z > 1e13) break
    cameras.set(n.parent, c)
  }
  const c = cameras.get('sea'),
    g = ctx
  g.setTransform(ratio, 0, 0, ratio, 0, 0)
  if (c) {
    const { x, y } = pixel({ x: 0, y: 0 }, c)
    skyChart(g, x, y, scale * c.z)
    if (path[0].art) drawObject(g, path[0], c)
  } else {
    g.fillStyle = '#080f26'
    g.fillRect(0, 0, W, H)
  }
  const root = path.find((n) => cameras.has(n.id))
  const radii = bounds(app.graph)
  const stack = []
  function descend(parent, cam) {
    const children = content(parent)
    if (view.preview?.parent === parent) stack.push([view.preview, cam])
    for (let i = children.length - 1; i >= 0; i--) {
      const n = children[i]
      if (view.preview?.id !== n.id) stack.push([n, cam])
    }
  }
  live = false
  descend(root.id, cameras.get(root.id))
  while (stack.length) {
    const [n, cam] = stack.pop(),
      s = cam.z * scale,
      p = pixel(n, cam)
    const radius = (radii.get(n.id) || Math.max(n.w, n.h)) * s
    if (
      !cameras.has(n.id) &&
      !view.preview &&
      (radius < 0.13 || !math.visible(p.x, p.y, radius, radius, W, H))
    )
      continue
    if (Math.max(n.w, n.h) * s > 0.25) {
      drawObject(g, n, cam)
      if (
        (n.kind === 'building' && !n.value?.illustrated) ||
        (n.kind === 'monitor' && n.w * s > 12) ||
        n.value?.simulate ||
        (n.kind === 'app' &&
          n.value.source === 'mock' &&
          !n.value.hold &&
          n.value.mode !== 'route' &&
          n.w * s > 12)
      )
        live = true
    }
    if (app.graph.byParent.has(n.id)) descend(n.id, cameras.get(n.id) || convert(cam, n, true))
  }
}
setInterval(() => {
  if (!document.hidden && live) invalidate()
}, 500)

// Synchronous, isolated paint pass. Reuse vector paths, fonts, clipping,
// culling and world transforms without moving the user's camera or selection.
export function frameImage(f, width = 1600) {
  const dest = document.createElement('canvas')
  dest.width = width
  dest.height = Math.round((width * 9) / 16)
  const saved = { ...view },
    previous = [W, H, scale, ratio, live]
  try {
    W = 1600
    H = 900
    scale = H / 870
    ratio = width / W
    Object.assign(view, {
      space: f.space,
      chain: f.chain,
      camera: f.camera,
      preview: null,
      selected: null,
      focus: true,
      expanding: null,
    })
    render(dest.getContext('2d', { alpha: false }))
    return dest
  } finally {
    ;[W, H, scale, ratio, live] = previous
    Object.assign(view, saved)
  }
}
