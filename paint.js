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
}
const cache = new Map(),
  layer = document.createElement('canvas'),
  mask = layer.getContext('2d')
let W,
  H,
  ratio,
  scale,
  queued = false,
  last = 0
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
  const art = n?.link ? 'whale' : n?.art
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
  scale = Math.max(W / 1600, Math.min(H / 900, W / 1230))
  for (const el of [canvas, layer]) {
    el.width = Math.round(W * ratio)
    el.height = Math.round(H * ratio)
  }
  invalidate()
}
export function invalidate() {
  if (!queued) {
    queued = true
    requestAnimationFrame(paint)
  }
}
let beacon
function lanternDetail(g, c, s) {
  const img = picture('beacon')
  if (!img || c.z < 1.3) return
  if (!beacon) {
    beacon = document.createElement('canvas')
    beacon.width = img.width
    beacon.height = img.height
    const b = beacon.getContext('2d')
    b.drawImage(img, 0, 0)
    b.globalCompositeOperation = 'destination-in'
    b.scale(img.width, img.height)
    const r = b.createRadialGradient(0.5, 0.5, 0.24, 0.5, 0.5, 0.5)
    r.addColorStop(0, 'black')
    r.addColorStop(1, 'transparent')
    b.fillStyle = r
    b.fillRect(0, 0, 1, 1)
  }
  const p = pixel({ x: 2, y: -212 }, c)
  g.save()
  g.globalAlpha = clamp((c.z - 1.3) / 2, 0, 1)
  g.drawImage(beacon, p.x - 75 * s, p.y - 40 * s, 150 * s, 84.375 * s)
  g.restore()
}
function backdrop(g, n, c) {
  const vertical = n.art === 'whale' && W / H < 0.93
  const img = picture(vertical ? 'portrait' : n.art),
    s = scale * c.z
  const a = pixel({ x: 0, y: 0 }, c)
  const w = 1600 * s,
    h = 900 * s,
    x = a.x - w / 2,
    y = a.y - h / 2
  const navy = n.theme === 'navy' || n.kind === 'building'
  g.fillStyle = navy ? '#101e34' : '#f6f5ee'
  g.fillRect(0, 0, W, H)
  if (img) {
    if (vertical) g.drawImage(img, a.x - 625 * s, a.y - 1360 * s, 1250 * s, 2910 * s)
    else {
      // On narrow screens, darken the margins without distortion of the art.
      if (y > 0 || y + h < H) {
        g.fillStyle = '#132339'
        g.fillRect(x, 0, w, H)
        for (const [start, end] of [
          [y, y - 85 * s],
          [y + h, y + h + 85 * s],
        ]) {
          const grad = g.createLinearGradient(0, start, 0, end)
          grad.addColorStop(0, '#213751')
          grad.addColorStop(1, '#132339')
          g.fillStyle = grad
          g.fillRect(x, start, w, end - start)
        }
      }
      g.drawImage(img, x, y, w, h)
    }
    if (n.art === 'whale') lanternDetail(g, c, s)
  } else {
    let step = 32 * s
    while (step < 18) step *= 4
    while (step > 80) step /= 4
    g.fillStyle = navy ? '#30405b' : '#d1d4cf'
    for (let i = a.x % step; i < W; i += step)
      for (let j = a.y % step; j < H; j += step) g.fillRect(i, j, 1.5, 1.5)
    if (n.kind === 'building') building(g, n, c)
    if (n.kind === 'chart') drawObject(g, { ...n, x: 0, y: 0, w: 840, h: 430 }, c)
    if (
      n.kind !== 'space' &&
      n.kind !== 'building' &&
      n.kind !== 'chart' &&
      !app.graph.children(n.id).length
    )
      drawObject(g, { ...n, x: 0, y: 0, w: Math.min(700, n.w), h: Math.min(400, n.h) }, c)
  }
}
function building(g, n, c) {
  const p = pixel({ x: 0, y: 0 }, c)
  g.save()
  g.translate(p.x, p.y)
  g.scale(scale * c.z, scale * c.z)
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
  const { x, y } = pixel(n, c),
    s = scale * c.z,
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
  if (n.kind === 'stroke') {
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
    g.fillText(n.value, 0, 0, w)
  } else if (n.kind === 'rect' || n.kind === 'circle') {
    g.beginPath()
    if (n.kind === 'circle') g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7)
    else g.roundRect(-w / 2, -h / 2, w, h, Math.min(12, w / 6, h / 6))
    n.filled ? g.fill() : g.stroke()
  } else if (n.kind === 'image') {
    const img = picture(n.src)
    if (img) g.drawImage(img, -w / 2, -h / 2, w, h)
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
  } else if (n.kind === 'space' && !n.art && !n.link && !n.theme) {
    g.fillStyle = '#ffffffda'
    g.beginPath()
    g.roundRect(-w / 2, -h / 2, w, h, Math.min(12, w / 10))
    g.fill()
    g.fillStyle = '#1e3357'
    g.textAlign = 'center'
    g.font = '600 ' + w * 0.084 + 'px system-ui'
    g.fillText(n.name, 0, h * 0.28, w * 0.9)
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
const isVisible = (n) => !n.hidden && n.kind !== 'bookmark' && n.kind !== 'property'
const sortedLayers = new WeakMap()
export function content(parent) {
  const children = app.graph.children(parent)
  if (!sortedLayers.has(children)) sortedLayers.set(children, children.filter(isVisible))
  return sortedLayers.get(children)
}
export function portal(n) {
  return ['space', 'building', 'chart'].includes(n.kind) || !!app.graph.byParent.get(n.id)?.size
}
function scene(g, n, c) {
  backdrop(g, n, c)
  for (const obj of content(n.id)) if (view.preview?.id !== obj.id) drawObject(g, obj, c)
  if (view.preview?.parent === n.id) drawObject(g, view.preview, c)
}
// Parent and child use exactly inverse transforms. A soft local mask opens up
// until the child covers the viewport. Camera ownership then changes without a cut.
function blend(n, c) {
  const p = pixel(n, c),
    child = convert(c, n, true),
    z = child.z
  if (
    z < (n.kind === 'chart' ? 0.38 : 0.065) ||
    !math.visible(p.x, p.y, 2000 * z * scale, 2000 * z * scale, W, H)
  )
    return
  const dest = app.graph.get(n.link || n.id)
  if (dest.art && !picture(dest.art)) return
  const a = clamp((z - (n.kind === 'chart' ? 0.38 : 0.065)) / 0.24, 0, 1)
  const r = Math.max(
    1,
    z * scale * (430 + Math.max(1200, H / scale) * clamp((z - 0.25) / 0.6, 0, 1))
  )
  scene(mask, dest, child)
  mask.globalCompositeOperation = 'destination-in'
  const fade = mask.createRadialGradient(p.x, p.y, r * 0.59, p.x, p.y, r)
  fade.addColorStop(0, 'rgba(0,0,0,' + a + ')')
  fade.addColorStop(1, 'transparent')
  mask.fillStyle = fade
  mask.fillRect(0, 0, W, H)
  if (dest.art) {
    // Feather against the four paint edges as well as the radial reveal.
    const softness = clamp((1 - z) * 0.38, 0.0001, 0.24)
    for (const horizontal of [true, false]) {
      const half = (horizontal ? 800 : 450) * z * scale
      const g = horizontal
        ? mask.createLinearGradient(p.x - half, 0, p.x + half, 0)
        : mask.createLinearGradient(0, p.y - half, 0, p.y + half)
      g.addColorStop(0, 'transparent')
      g.addColorStop(softness, '#000')
      g.addColorStop(1 - softness, '#000')
      g.addColorStop(1, 'transparent')
      mask.fillStyle = g
      mask.fillRect(0, 0, W, H)
    }
  }
  mask.globalCompositeOperation = 'source-over'
  ctx.drawImage(layer, 0, 0, W, H)
}
export function paint(time = performance.now()) {
  queued = false
  last = time
  if (!app.graph.get(view.space)) view.space = 'sea'
  const n = app.graph.get(view.space),
    c = view.camera
  for (const g of [ctx, mask]) g.setTransform(ratio, 0, 0, ratio, 0, 0)
  if (n.parent && c.z < 1) {
    const parent = app.graph.get(n.parent),
      parentCam = convert(c, n, false)
    scene(ctx, parent, parentCam)
    blend(n, parentCam)
  } else {
    scene(ctx, n, c)
    for (const child of content(n.id))
      if (portal(child) && view.preview?.id !== child.id) blend(child, c)
  }
  app.overlay?.()
}
setInterval(() => {
  if (document.hidden) return
  if (
    app.graph.get(view.space)?.kind === 'building' ||
    content(view.space).some((n) => n.value?.simulate)
  )
    invalidate()
}, 100)
