import { routeOf, stepNode, via } from './paths.js'
import { isThought } from './neural.js'
import { convert } from './core.js'

const tau = 2 * Math.PI
const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif'
const networks = new WeakMap()
function connections(graph) {
  if (networks.has(graph)) return networks.get(graph)
  const coords = new Map()
  for (const n of graph.nodes.values()) {
    if (n.value?.role !== 'project') continue
    let x = 0,
      y = 0
    const path = graph.path(n.id)
    for (let i = path.length - 1; i > 0; i--) {
      const a = path[i]
      x = a.x + (x * a.w) / 1600
      y = a.y + (y * a.w) / 1600
    }
    coords.set(n.id, { x, y, group: path[1]?.id })
  }
  const paths = new Map()
  for (const [id, a] of coords) {
    const n = graph.get(id)
    for (const l of n.value.links || []) {
      const b = coords.get(l.to)
      if (!l.out || !b || b.group === a.group) continue
      const t = n.value.tone
      if (!paths.has(t)) paths.set(t, new Path2D())
      const p = paths.get(t)
      p.moveTo(a.x, a.y)
      p.bezierCurveTo(a.x * 0.69, a.y * 0.57, b.x * 0.66, b.y * 0.64, b.x, b.y)
    }
  }
  networks.set(graph, paths)
  return paths
}
export const statusInk = (k) =>
  ({
    בשימוש: '#46e4c3',
    'יצא לדרך': '#87abff',
    arrived: '#52dfce',
    waiting: '#ffae6f',
    הושלם: '#50e5c1',
    'פתוח להמשך': '#f6b161',
    ישן: '#b99aff',
    ננטש: '#eb8eaa',
    הוחלף: '#e1c589',
  })[k] || '#838ca7'
function meter(g, counts) {
  const sum = Object.values(counts).reduce((a, b) => a + b, 0)
  let a = 1.98
  for (const [state, num] of Object.entries(counts)) {
    const arc = (0.82 * num) / sum
    if (arc > 0.002) {
      g.beginPath()
      g.arc(0, 0, 690, a - arc + 0.001, a - 0.001)
      g.strokeStyle = statusInk(state)
      g.lineWidth = 24
      g.stroke()
    }
    a -= arc
  }
}
const bundles = new Map()
function dot(g, x, y, r, fill, stroke, width) {
  g.beginPath()
  g.arc(x, y, r, 0, tau)
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = width
    g.stroke()
  }
}
function ring(g, r, stroke, width, dash = []) {
  g.setLineDash(dash)
  dot(g, 0, 0, r, null, stroke, width)
  g.setLineDash([])
}
function halo(g, x, y, r, color) {
  const a = g.createRadialGradient(x, y, 0, x, y, r)
  a.addColorStop(0, color)
  a.addColorStop(1, color.slice(0, 7) + '00')
  g.fillStyle = a
  g.fillRect(x - r, y - r, r * 2, r * 2)
}
function label(g, t, x, y, size, color, weight = 530, max = 1100) {
  if (!t) return
  g.fillStyle = color
  g.font = weight + ' ' + size + 'px ' + font
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.direction = /[\u0590-\u05ff]/.test(t) ? 'rtl' : 'ltr'
  g.fillText(t, x, y, max)
}
function lines(g, str, width, size, limit) {
  g.font = '500 ' + size + 'px ' + font
  const rows = []
  for (const w of String(str).split(/\s+/)) {
    const prev = rows.at(-1)
    if (prev && g.measureText(prev + ' ' + w).width < width) rows[rows.length - 1] += ' ' + w
    else rows.push(w)
  }
  if (rows.length > limit) {
    rows.length = limit
    rows[limit - 1] += '…'
  }
  return rows
}
function random(seed) {
  let x = seed + 907
  return () => ((x = Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296
}
// Fibers are parametric paths, never flattened into an image at a fixed scale.
function bundle(key, x, y, X, Y, span, count, curve) {
  if (bundles.has(key)) return bundles.get(key)
  const rand = random(key.length * 13 + Math.floor(27 * span))
  const d = Math.hypot(X - x, Y - y) || 1,
    u = (y - Y) / d,
    v = (X - x) / d
  const p = new Path2D(),
    dots = new Path2D(),
    spine = new Path2D()
  for (let i = 0; i < count; i++) {
    const bend = (rand() - 0.5) * span
    const a = curve + bend * 0.8,
      b = curve * 0.45 - bend * 0.95
    const ax = x + (X - x) * 0.34 + u * a,
      ay = y + (Y - y) * 0.34 + v * a
    const bx = x + (X - x) * 0.63 + u * b,
      by = y + (Y - y) * 0.63 + v * b
    p.moveTo(x, y)
    p.bezierCurveTo(ax, ay, bx, by, X, Y)
    if (i % 12 === 0) {
      spine.moveTo(x, y)
      spine.bezierCurveTo(ax, ay, bx, by, X, Y)
    }
    for (let k = 0; k < 4; k++) {
      const t = rand(),
        z = 1 - t,
        r = (0.003 + rand() ** 3 * 0.009) * span
      const px = z ** 3 * x + 3 * z * z * t * ax + 3 * z * t * t * bx + t ** 3 * X,
        py = z ** 3 * y + 3 * z * z * t * ay + 3 * z * t * t * by + t ** 3 * Y
      dots.moveTo(px + r, py)
      dots.arc(px, py, r, 0, tau)
    }
  }
  const result = { p, dots, spine }
  if (bundles.size > 230) bundles.clear()
  bundles.set(key, result)
  return result
}
function strands(g, b, color, scale = 1) {
  g.strokeStyle = color + '29'
  g.lineWidth = 0.58 * scale
  g.stroke(b.p)
  g.strokeStyle = color + '99'
  g.lineWidth = 0.95 * scale
  g.stroke(b.spine)
  g.fillStyle = color + 'c2'
  g.fill(b.dots)
}
function root(g, c, scale, W, H, nodes, graph) {
  const s = scale * c.z,
    x = W / 2 - c.x * s,
    y = H / 2 - c.y * s
  g.fillStyle = '#080b16'
  g.fillRect(0, 0, W, H)

  g.save()
  g.translate(x, y)
  g.scale(s, s)
  halo(g, 5, 4, 660, '#45258a36')
  const grid = 23
  g.fillStyle = '#c2cfff25'
  if (s > 0.34) {
    g.beginPath()
    for (let X = Math.floor(-x / s / grid) * grid; X < (W - x) / s; X += grid)
      for (let Y = Math.floor(-y / s / grid) * grid; Y < (H - y) / s; Y += grid) {
        g.moveTo(X + 0.78, Y)
        g.arc(X, Y, 0.78, 0, tau)
      }
    g.fill()
  }
  for (const [t, p] of connections(graph)) {
    g.strokeStyle = t + '25'
    g.lineWidth = 0.78
    g.stroke(p)
  }
  const group = nodes.filter((n) => n.value?.role === 'sphere')
  for (const [i, n] of group.entries()) {
    const tone = n.value.tone
    halo(g, n.x, n.y, n.w * 0.95, tone + '29')
    if (i === 0) continue
    const next = group[i === group.length - 1 ? 1 : i + 1]
    strands(g, bundle('root' + i, 0, 0, n.x, n.y, 169, 44, i % 2 ? -85 : 88), tone)
    strands(g, bundle('side' + i, n.x, n.y, next.x, next.y, 109, 13, -82), tone, 0.78)
  }
  g.restore()
}
function orb(g, n, nodes, w) {
  const v = n.value,
    t = v.tone
  if (w < 24) {
    dot(g, 0, 0, 773, '#11162b', t + 'd0', Math.min(322, 1590 / w))
    if (v.state) dot(g, 0, 0, 198, statusInk(v.state))
    return
  }
  const grad = g.createRadialGradient(-70, -62, 50, 0, 0, 801)
  grad.addColorStop(0, '#11172b')
  grad.addColorStop(0.78, '#0b1020')
  grad.addColorStop(1, '#161831')
  dot(g, 0, 0, 793, grad, t, Math.max(4, 1060 / w))
  ring(g, 773, t + '66', 5)
  if (w < 36) return
  ring(g, 741, t + '5a', 5, [2, 21])
  if (w > 84) {
    ring(g, 759, t + '45', 2)
    for (let i = 0; i < 48; i++) {
      const a = (tau * i) / 48
      const r = i % 6 ? 6 : 13
      dot(g, Math.cos(a) * 784, Math.sin(a) * 784, r, i % 6 ? t + '88' : t)
    }
    for (let j = 0; j < 4; j++) {
      g.beginPath()
      const a = (j * tau) / 4 + 0.14
      g.arc(0, 0, 799, a, a + 0.67)
      g.lineWidth = 7
      g.strokeStyle = t
      g.stroke()
    }
  }
  const links = nodes.filter(isThought)
  if (links.length && w > 75) {
    for (let j = 0; j < links.length; j++) {
      const next = links[j],
        second = links[(j + 1) % links.length]
      if (links.length > 1) {
        if (w > 165 && links.length < 10)
          strands(
            g,
            bundle(
              n.id + '-' + j + '-' + links.length,
              next.x,
              next.y,
              second.x,
              second.y,
              145,
              16,
              62
            ),
            t,
            1.7
          )
        g.beginPath()
        g.moveTo(next.x, next.y)
        g.quadraticCurveTo(0, 55, second.x, second.y)
        g.lineWidth = 3
        g.strokeStyle = t + '71'
        g.stroke()
      }
    }
  }
  const sphere = v.role === 'sphere',
    collection = v.role === 'lane' || sphere
  const top = collection ? -560 : -508
  if (w >= (sphere ? 177 : 204)) {
    if (!collection && n.name.length > 27) {
      const title = lines(g, n.name, 1030, 49, 3)
      title.forEach((line, i) =>
        label(g, line, 0, top + (i - (title.length - 1) / 2) * 54, 49, '#f6f4ff', 650, 1030)
      )
    } else label(g, n.name, 0, top, sphere ? 100 : 82, '#f6f4ff', 670, collection ? 934 : 1070)
    const line = collection
      ? [
          v.metric,
          v.unit ||
            v.tag ||
            (n.id === 'sphere-cloud' || n.id === 'purple-checks' || n.id.startsWith('check-')
              ? 'checks'
              : n.id === 'sphere-study'
                ? 'findings'
                : n.id.startsWith('purple-')
                  ? 'items'
                  : 'projects'),
        ]
      : [v.direction, v.tag, v.tier || v.state, v.date]
    label(
      g,
      line.filter(Boolean).join('  ·  '),
      0,
      top + (sphere ? 90 : n.name.length > 27 ? 117 : 82),
      43,
      t,
      620,
      1024
    )
    if (n.id === 'purple-checks') {
      const done = v.counts.arrived,
        all = done + v.counts.waiting
      if (all) {
        const frac = done / all
        label(g, (100 * frac).toFixed(1) + '% reached', 0, -329, 65, '#dfedff', 640, 860)
        g.fillStyle = '#ffae6f'
        g.fillRect(-405, -252, 810, 14)
        g.fillStyle = '#52dfce'
        g.fillRect(-405, -252, 810 * frac, 14)
        label(g, done + ' reached', -270, 417, 50, '#52dfce', 620, 426)
        label(g, v.counts.waiting + ' waiting', 270, 417, 50, '#ffae6f', 620, 426)
      }
    } else if (collection && links.length < 3 && v.detail)
      label(g, v.detail, 0, -363, 44, '#c9d8f2', 530, 845)
    if (!collection && v.links?.length > 1 && links.length > 1) {
      label(g, links.length + ' connections', 0, 665, 37, t, 600, 560)
    }
  }
  if (!collection && w > 123 && v.detail) {
    const limit = links.length > 1 ? 1 : links[0]?.w > 400 ? 5 : 8
    const rows = lines(g, v.detail, 1110, 42, limit)
    rows.forEach((s, i) => label(g, s, 0, -323 + i * 49, 42, '#e0e6ff', 480, 1110))
  }
  if (!collection && links.length === 1 && w > 102) {
    label(g, links[0].name, 0, 532, 46, t, 620, 878)
    label(
      g,
      '↳  ' + (v.role === 'relation' ? 'FOLLOW CONNECTION' : 'OPEN CONTEXT'),
      0,
      610,
      27,
      '#b8c3db',
      650,
      700
    )
  }
  if (v.counts) meter(g, v.counts)
}
function captions(g, items, W, H) {
  const used = []
  for (const { n, x, y, w } of items.sort((a, b) => b.w - a.w)) {
    const limit = w < 65 ? 11 : 17
    const title = n.name.length > limit ? n.name.slice(0, limit - 1) + '…' : n.name
    const size = w < 65 ? 10.5 : 12.5
    g.font = '570 ' + size + 'px ' + font
    const width = Math.min(Math.max(50, w * 1.36), g.measureText(title).width + 11)
    const Y = y - w * (n.value.role === 'sphere' || n.value.role === 'lane' ? 0.35 : 0.318)
    if (used.some(([a, b, r]) => Math.abs(x - a) < (width + r) / 2 + 3 && Math.abs(Y - b) < 19))
      continue
    if (x < 0 || x > W || Y < 0 || Y > H) continue
    used.push([x, Y, width])
    g.beginPath()
    g.roundRect(x - width / 2, Y - 9, width, 18, 6)
    g.fillStyle = '#10152cf7'
    g.fill()
    label(g, title, x, Y + 0.4, size, '#f1efff', 570, width - 7)
  }
}
export function drawMind(g, graph, view, env, content, drawObject) {
  const { W, H, scale } = env
  const path = routeOf(graph, view)
  const cams = []
  let start = path.length - 1
  cams[start] = view.camera
  // Multi-stop flights may still report the common ancestor while the whole
  // viewport is already inside a descendant. Narrow the paint work first.
  for (let hop = 0; hop < 24 && cams[start].z > 1; hop++) {
    const c = cams[start]
    const r = Math.hypot(W, H) / (2 * scale * c.z)
    const inside = content(path[start].id).find(
      (n) => isThought(n) && Math.hypot(c.x - n.x, c.y - n.y) + r < n.w * 0.45
    )
    if (!inside) break
    const gate = stepNode(graph, inside)
    path.push(gate)
    cams[++start] = convert(c, gate, true)
  }
  // Rebase at the innermost opaque disc covering the viewport. Ancestors
  // contribute no pixels there. Keep overlays in normal painter's order.
  let top = 0
  for (let i = start; i > 0; i--) {
    const c = cams[i]
    if (
      (Math.hypot(c.x, c.y) + Math.hypot(W, H) / 2 / c.z / scale < 723 && isThought(path[i])) ||
      c.z > 1e11
    ) {
      top = i
      break
    }
    cams[i - 1] = convert(c, path[i], false)
  }
  if (!top) root(g, cams[0], scale, W, H, content('sea'), graph)
  else {
    g.fillStyle = '#0b1020'
    g.fillRect(0, 0, W, H)
  }
  const tasks = [],
    labels = []
  const descend = (parent, c, i, level) => {
    const list = content(parent)
    if (view.preview?.parent === parent) tasks.push([view.preview, c, -1, level])
    for (let k = list.length - 1; k >= 0; k--) {
      const n = list[k]
      if (view.preview?.id === n.id) continue
      const a = i >= 0 && i < start && via(path[i + 1]) === n.id ? i + 1 : -1
      tasks.push([n, c, a, level])
    }
  }
  if (top) {
    // A pen mark placed on top of a parent remains in front at deeper scales.
    // Skip only the already occluded backdrop and its geometry.
    let earliest = top
    for (let i = top; i > 0 && cams[i].z < 1e9; i--) {
      cams[i - 1] = convert(cams[i], path[i], false)
      earliest = i - 1
    }
    for (let j = earliest; j < top; j++) {
      const list = content(path[j].id)
      const border = list.findIndex((n) => n.id === via(path[j + 1]))
      if (view.preview?.parent === path[j].id) tasks.push([view.preview, cams[j], -1, 0])
      for (let k = list.length - 1; k > border; k--) {
        const n = list[k]
        if (!n.generated && view.preview?.id !== n.id) tasks.push([n, cams[j], -1, 0])
      }
    }
    tasks.push([path[top], cams[top - 1], top, 0])
  } else descend('sea', cams[0], 0, 0)
  let rendered = 0
  while (tasks.length) {
    const [raw, parent, i, level] = tasks.pop()
    const n = stepNode(graph, raw)
    if (!n) continue
    const c = i >= 0 ? cams[i] : convert(parent, n, true)
    const s = c.z * scale,
      w = 1600 * s,
      x = W / 2 - c.x * s,
      y = H / 2 - c.y * s
    const r = w * 0.516
    if (i < 0 && (w < 0.8 || level > 64 || x + r < 0 || x - r > W || y + r < 0 || y - r > H)) {
      if (isThought(n) || w < 0.8 || level > 64) continue
    }
    if (isThought(n) && n.value) {
      if (w < 1.8 && i < 0) continue
      g.save()
      g.translate(x, y)
      g.scale(s, s)
      orb(g, n, content(n.id), w)
      g.restore()
      if (w >= 37 && w < (n.value.role === 'sphere' ? 177 : 204)) labels.push({ n, x, y, w })
      rendered++
    } else if (parent) drawObject(g, n, parent)
    if ((i >= 0 || w > 16 || !isThought(n)) && graph.byParent.has(n.id))
      descend(n.id, c, i, level + 1)
  }
  g.save()
  captions(g, labels, W, H)
  g.restore()
  view.drawn = rendered
}
