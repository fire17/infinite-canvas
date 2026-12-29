import { portalInfo, routeOf, stepNode, via } from './paths.js'
import { sheet, marker } from './sheet.js'
import { isThought } from './neural.js'
import { convert } from './core.js'

const tau = 2 * Math.PI
const font = '"DM Sans", Arial, sans-serif'
const display = 'Fraunces, Georgia, serif'
const networks = new WeakMap()
function connections(graph) {
  if (networks.has(graph)) return networks.get(graph)
  const coords = new Map()
  for (const n of graph.nodes.values()) {
    if (!n.generated || n.value?.role !== 'project') continue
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
function label(g, t, x, y, size, color, weight = 530, max = 1100, face = font, outline = 0) {
  if (!t) return
  g.fillStyle = color
  g.font = weight + ' ' + size + 'px ' + face
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.direction = /[\u0590-\u05ff]/.test(t) ? 'rtl' : 'ltr'
  if (outline) {
    g.lineWidth = outline
    g.lineJoin = 'round'
    g.strokeStyle = '#102329'
    g.strokeText(t, x, y, max)
  }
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
// Contours share the same relief field. Generate in local coordinates once,
// so that a coastline retains its precise shape during every change of scale.
const charts = new WeakMap()
function survey(n) {
  const seed = Array.from(n.id).reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 29)
  const rand = random(seed),
    coast = n.value.role === 'sphere'
  const field = Array.from({ length: 18 }, (_, i) => [
    rand() * tau,
    (0.75 + rand() * 0.5) * Math.pow(i + 2, -1.04),
  ])
  const angle = rand() * tau,
    steps = coast ? 204 : 64,
    relief = []
  for (let i = 0; i < steps; i++) {
    const a = (tau * i) / steps
    const k = field.reduce((total, [p, b], j) => total + Math.cos(a * (j + 2) + p) * b, 0)
    relief.push([
      Math.cos(a),
      Math.sin(a),
      Math.max(-1.3, Math.min(1.5, k)),
      Math.sin(a * 4 + angle),
      Math.sin(a * 13 - angle),
    ])
  }
  const bands = []
  for (let j = 0; j < (coast ? 22 : 7); j++) {
    const h = coast ? j - 6 : j - 1
    const pts = relief.map(([x, y, k, b, d]) => {
      const edge = coast ? 867 + 150 * k + 31 * b + 18 * d : 738 + 61 * k + 11 * b
      const radius = Math.max(
        h <= 0 ? 645 : 50,
        edge - h * (coast ? 42 : 97) - h * b * 9 + h * d * 4
      )
      return [x * radius * (coast ? 1.12 : 1) + h * 6, y * radius]
    })
    const band = new Path2D()
    for (let i = 0; i <= steps; i++) {
      const [x, y] = pts[i % steps],
        [X, Y] = pts[(i + 1) % steps]
      if (!i) band.moveTo((x + X) / 2, (y + Y) / 2)
      else band.quadraticCurveTo(x, y, (x + X) / 2, (y + Y) / 2)
    }
    band.closePath()
    bands.push(band)
  }
  const marks = new Path2D()
  if (coast)
    for (let i = 0; i < 155; i++) {
      const a = rand() * tau,
        r = 655 + rand() * 265,
        x = Math.cos(a) * r * 1.12,
        y = Math.sin(a) * r
      marks.moveTo(x, y)
      marks.lineTo(x + rand() * 12 + 4, y - 10)
    }
  return { bands, marks }
}
const waters = new Path2D()
for (let i = 0; i < 19; i++) {
  const v = i * 4
  waters.moveTo(-910, 126 + v)
  waters.bezierCurveTo(-679, 88 + v, -518, 390 - v, -291, 370 + v)
  waters.bezierCurveTo(52, 330 + v, 243, 523 - v, 414, 313 + v)
  waters.bezierCurveTo(546, 160 + v, 763, 315 - v, 899, 20 + v)
}
function root(g, c, scale, W, H, nodes, graph) {
  const s = scale * c.z,
    x = W / 2 - c.x * s,
    y = H / 2 - c.y * s
  g.fillStyle = '#0e2026'
  g.fillRect(0, 0, W, H)
  g.save()
  g.translate(x, y)
  g.scale(s, s)
  const grid = 100 * Math.pow(4, Math.ceil(Math.log(0.56 / s) / Math.log(4)))
  const left = -x / s,
    top = -y / s,
    right = (W - x) / s,
    bottom = (H - y) / s
  g.lineWidth = 0.72 / s
  g.beginPath()
  for (let X = Math.ceil(left / grid) * grid; X < right; X += grid) {
    g.moveTo(X, top)
    g.lineTo(X, bottom)
  }
  for (let Y = Math.ceil(top / grid) * grid; Y < bottom; Y += grid) {
    g.moveTo(left, Y)
    g.lineTo(right, Y)
  }
  g.strokeStyle = '#92c2be18'
  g.stroke()
  g.beginPath()
  for (let X = Math.ceil(left / grid) * grid; X < right; X += grid)
    for (let Y = Math.ceil(top / grid) * grid; Y < bottom; Y += grid) {
      g.moveTo(X - 3 / s, Y)
      g.lineTo(X + 3 / s, Y)
      g.moveTo(X, Y - 3 / s)
      g.lineTo(X, Y + 3 / s)
    }
  g.strokeStyle = '#a7cdc550'
  g.stroke()
  if (s < 70) {
    g.save()
    g.strokeStyle = '#75a9aa23'
    g.lineWidth = 0.65
    g.stroke(waters)
    g.rotate(Math.PI)
    g.stroke(waters)
    g.restore()
    // The fine threads are measured edges. The dashed lines index regions.
    for (const [tone, p] of connections(graph)) {
      g.strokeStyle = tone + '35'
      g.lineWidth = 0.85
      g.stroke(p)
    }
    const regions = nodes.filter((n) => n.generated && n.value?.role === 'sphere')
    for (const [i, n] of regions.entries()) {
      if (!i) continue
      const next = regions[i === regions.length - 1 ? 1 : i + 1]
      const x = (n.x + next.x) * 0.6,
        y = (n.y + next.y) * 0.59
      g.beginPath()
      g.moveTo(n.x, n.y)
      g.quadraticCurveTo(x, y, next.x, next.y)
      g.moveTo(n.x, n.y)
      g.quadraticCurveTo(n.x * 0.63 - n.y * 0.13, n.y * 0.48 + n.x * 0.14, 0, 0)
      g.lineWidth = 1.15
      g.strokeStyle = '#dcc697a8'
      g.setLineDash([4, 5])
      g.stroke()
      g.setLineDash([])
      const X = (n.x + next.x + 2 * x) / 4,
        Y = (n.y + next.y + 2 * y) / 4
      dot(g, X, Y, 4, '#12292f', '#dfbd82', 1)
      dot(g, X, Y, 1.4, '#e4c087')
    }
    // Compass rose.
    g.save()
    g.translate(577, -278)
    const ink = '#d9c8a4'
    for (const r of [25, 32]) dot(g, 0, 0, r, null, ink + '88', 0.8)
    for (let i = 0; i < 16; i++) {
      g.rotate(tau / 16)
      const r = i % 2 ? 16 : i % 4 ? 24 : 43
      g.beginPath()
      g.moveTo(-3, 0)
      g.lineTo(0, -r)
      g.lineTo(3, 0)
      g.fillStyle = i % 4 ? ink + '85' : ink
      g.fill()
    }
    dot(g, 0, 0, 5, '#0e2026', ink, 1.5)
    label(g, 'N', 0, -53, 13, ink, 540, 24, display)
    g.restore()
  }
  g.restore()
}
const metric = (n) => {
  const v = n.value
  return v.metric == null
    ? ''
    : [
        v.metric,
        v.unit ||
          (n.id === 'sphere-study'
            ? 'findings'
            : n.id === 'sphere-cloud' || n.id === 'purple-checks'
              ? 'checks'
              : v.tag || 'projects'),
      ].join(' ')
}
function returnMark(g, info) {
  g.fillStyle = '#2c2d24'
  g.beginPath()
  g.roundRect(-716, -292, 1432, 584, 98)
  g.fill()
  g.strokeStyle = '#eac27e'
  g.lineWidth = 12
  g.stroke()
  label(
    g,
    '↶  BACK ' + info.levels + ' LEVEL' + (info.levels === 1 ? '' : 'S'),
    0,
    -135,
    87,
    '#eac27e',
    620
  )
  label(g, info.target.name, 0, 65, 158, '#fff1cc', 560, 1210, display)
}
function region(g, n, nodes, w, info) {
  const v = n.value,
    t = v.tone,
    coast = v.role === 'sphere',
    collection = coast || v.role === 'lane'
  if (w < 21) {
    dot(g, 0, 0, 638, '#152b30', info?.index >= 0 ? '#ebbf73' : t, Math.min(354, 1530 / w))
    if (w > 4) dot(g, 0, 0, 213, v.state ? statusInk(v.state) : t)
    return
  }
  const original = n.via ? n.value : n
  if (!charts.has(original)) charts.set(original, survey(n))
  const { bands, marks } = charts.get(original)
  const edge = coast ? 6 : 1
  for (let i = 0; i < bands.length; i++) {
    if (w < 80 && i !== edge && i !== edge + 2) continue
    const path = bands[i]
    if (i === edge) {
      g.fillStyle = coast ? '#182e32' : '#102329'
      g.fill(path)
      g.fillStyle = t + (coast ? '3b' : collection ? '29' : '16')
      g.fill(path)
    } else if (i > edge && i % 3 === 0) {
      g.fillStyle = '#091c2323'
      g.fill(path)
    }
    g.strokeStyle =
      i === edge
        ? info?.index >= 0
          ? '#ffcf83'
          : t
        : t + (i < edge ? '45' : i === edge + 1 ? '8b' : '36')
    g.lineWidth = i === edge ? Math.max(3.5, 1800 / w) : coast ? 3.9 : Math.max(2, 980 / w)
    g.stroke(path)
  }
  if (coast) {
    g.strokeStyle = t + '85'
    g.lineWidth = 4
    g.stroke(marks)
  }
  if (w < 70) return
  const links = nodes.filter(isThought)
  if (collection && links.length > 1) {
    g.strokeStyle = t + '67'
    g.lineWidth = 3.3
    g.beginPath()
    for (let j = 1; j < links.length; j++) {
      const a = links[j],
        b = links[j - 1]
      g.moveTo(a.x, a.y)
      g.quadraticCurveTo((a.x + b.x) / 2 + 30, (a.y + b.y) / 2 - 29, b.x, b.y)
    }
    g.stroke()
  }
  if (w >= 255) {
    if (collection) {
      label(
        g,
        n.name,
        0,
        coast ? -601 : -565,
        coast ? 133 : 92,
        '#fff5de',
        540,
        coast ? 1360 : 972,
        display,
        14
      )
      label(g, metric(n), 0, coast ? -480 : -482, coast ? 59 : 46, '#f7ebd5', 570, 965, font, 10)
      if (n.id === 'purple-checks' && v.counts) {
        const { arrived, waiting } = v.counts,
          frac = arrived / Math.max(1, arrived + waiting)
        label(g, (frac * 100).toFixed(1) + '% reached', 0, -336, 65, '#f0ede2', 600)
        g.fillStyle = '#e29e6a'
        g.fillRect(-405, -261, 810, 19)
        g.fillStyle = '#7ec4ac'
        g.fillRect(-405, -261, 810 * frac, 19)
        label(g, arrived + ' reached', -270, 417, 50, '#9fd6bf', 620, 425)
        label(g, waiting + ' waiting', 270, 417, 50, '#ffb883', 620, 425)
      } else if (links.length < 3 && v.detail) label(g, v.detail, 0, -354, 48, '#f7e6ce', 540, 844)
    } else {
      const heading = lines(g, n.name, 1000, 64, 3)
      heading.forEach((title, i) =>
        label(
          g,
          title,
          0,
          -501 + (i - (heading.length - 1) / 2) * 66,
          64,
          '#fff3dc',
          580,
          1040,
          display,
          8
        )
      )
      const detail =
        info?.index >= 0
          ? '↶  BACK ' + info.levels + ' LEVELS'
          : [v.direction, v.tag, v.tier || v.state, v.date].filter(Boolean).join('   ·   ')
      label(g, detail, 0, -365, 43, info?.index >= 0 ? '#ffd18a' : t, 650, 1040, font, 7)
      const rows = lines(g, v.detail || '', 1080, 48, links.length > 1 ? 2 : links.length ? 4 : 12)
      rows.forEach((row, i) => label(g, row, 0, -270 + i * 54, 48, '#f3eee0', 470, 1080, font, 6))
      if (!links.length) label(g, v.source, 0, 458, 38, t, 530, 940)
      else if (links.length === 1)
        label(
          g,
          info?.index >= 0
            ? '↶  Return to ' + info.target.name
            : (v.role === 'relation' ? '↗  Linked · ' : 'Inside · ') + links[0].name,
          0,
          538,
          49,
          info?.index >= 0 ? '#ffd18a' : t,
          620,
          880,
          font,
          10
        )
    }
    if (v.counts) {
      const total = Object.values(v.counts).reduce((a, b) => a + b, 0)
      let x = -243
      for (const [state, num] of Object.entries(v.counts)) {
        const span = (486 * num) / total
        g.fillStyle = statusInk(state)
        g.fillRect(x, coast ? 702 : 635, span, 11)
        x += span
      }
    }
  }
}
function captions(g, items, W, H) {
  const used = []
  for (const { n, x, y, w, info } of items.sort((a, b) => b.w - a.w)) {
    const coast = n.value.role === 'sphere',
      returning = info?.index >= 0
    const cap = coast ? 25 : w < 100 ? 12 : 19
    const title =
      (returning ? '↶ ' : info ? '↗ ' : '') +
      (n.name.length > cap ? n.name.slice(0, cap - 1) + '…' : n.name)
    const size = coast
      ? Math.min(23, Math.max(W < 520 ? 11.75 : 13, w * 0.113))
      : Math.min(18, Math.max(11, w * 0.108))
    const face = coast ? display : font
    g.font = '570 ' + size + 'px ' + face
    const width = Math.min(
      Math.max(coast ? Math.min(W * 0.192, 92) : 51, w * (coast ? 1.36 : 1.05)),
      g.measureText(title).width + 4
    )
    const Y = y - w * (coast ? 0.373 : 0.32)
    const sub = coast && w > 93 ? metric(n) : ''
    const height = size + (sub ? 19 : 4)
    if (x + width / 2 < 0 || x - width / 2 > W || Y < 0 || Y > H) continue
    if (
      used.some(
        ([a, b, r, h]) =>
          Math.abs(x - a) < (width + r) / 2 + 5 && Math.abs(Y - b) < (height + h) / 2 + 2
      )
    )
      continue
    used.push([x, Y, width, height])
    label(
      g,
      title,
      x,
      Y,
      size,
      returning ? '#ffce86' : '#fff6de',
      570,
      width,
      face,
      coast ? 4.7 : 3.7
    )
    if (sub)
      label(
        g,
        sub,
        x,
        Y + size * 0.5 + 9,
        Math.max(11, size * 0.61),
        '#e5e7d5',
        560,
        width + 20,
        font,
        3
      )
  }
}
export function drawMind(g, graph, view, env, content, drawObject, drawArt) {
  const { W, H, scale } = env
  const path = routeOf(graph, view)
  if (path[1]?.kind === 'canvas' && !path[1].via) path.shift()
  function ground(n, c) {
    if (n.kind === 'canvas' || n.value?.frozen) sheet(g, n, c, env, graph)
    else if (graph.get('sea').theme === 'mind') root(g, c, scale, W, H, content('sea'), graph)
    else drawArt(g, c)
  }
  const cams = []
  let start = path.length - 1
  cams[start] = view.camera
  // Multi-stop flights may still report the common ancestor while the whole
  // viewport is already inside a descendant. Narrow the paint work first.
  for (let hop = 0; hop < 24 && cams[start].z > 1; hop++) {
    const c = cams[start]
    const r = Math.hypot(W, H) / (2 * scale * c.z)
    const inside = content(path[start].id).find(
      (n) =>
        isThought(n) &&
        !(n.kind === 'gateway' && !view.loops && portalInfo(graph, n, path)?.index >= 0) &&
        Math.hypot(c.x - n.x, c.y - n.y) + r < n.w * 0.38
    )
    if (!inside) break
    const gate = stepNode(graph, inside)
    path.push(gate)
    cams[++start] = convert(c, gate, true)
  }
  // Rebase at the innermost opaque region covering the viewport. Ancestors
  // contribute no pixels there. Keep overlays in normal painter's order.
  let top = 0
  for (let i = start; i > 0; i--) {
    const c = cams[i]
    if (
      (Math.hypot(c.x, c.y) + Math.hypot(W, H) / 2 / c.z / scale < 610 && isThought(path[i])) ||
      c.z > 1e11
    ) {
      top = i
      break
    }
    cams[i - 1] = convert(c, path[i], false)
  }
  if (!top) ground(path[0], cams[0])
  else {
    g.fillStyle = '#102127'
    g.fillRect(0, 0, W, H)
  }
  const tasks = [],
    labels = []
  const descend = (parent, c, i, level, lineage) => {
    const list = content(parent)
    if (view.preview?.parent === parent) tasks.push([view.preview, c, -1, level])
    for (let k = list.length - 1; k >= 0; k--) {
      const n = list[k]
      if (view.preview?.id === n.id) continue
      const a = i >= 0 && i < start && via(path[i + 1]) === n.id ? i + 1 : -1
      tasks.push([n, c, a, level, lineage])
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
    tasks.push([path[top], cams[top - 1], top, 0, path.slice(0, top)])
  } else descend(path[0].id, cams[0], 0, 0, [path[0]])
  let rendered = 0
  while (tasks.length) {
    const task = tasks.pop()
    if (!task) {
      g.restore()
      continue
    }
    const [raw, parent, i, level, lineage = []] = task
    const n = stepNode(graph, raw)
    if (!n) continue
    const c = i >= 0 ? cams[i] : convert(parent, n, true)
    const s = c.z * scale,
      w = 1600 * s,
      x = W / 2 - c.x * s,
      y = H / 2 - c.y * s
    const r = w * (n.value?.role === 'sphere' ? 0.89 : 0.62)
    if (i < 0 && (w < 0.8 || level > 64 || x + r < 0 || x - r > W || y + r < 0 || y - r > H)) {
      if (isThought(n) || w < 0.8 || level > 64) continue
    }
    const ref = graph.get(n.via || raw.id)
    const linked = ref?.kind === 'reference'
    const selected = raw.id === view.selected && !view.focus
    if (
      linked &&
      i < 0 &&
      lineage.some((a) => a.id === n.id) &&
      !view.expanding?.has(ref.id) &&
      (!view.loops || level > 8)
    ) {
      g.save()
      g.translate(x, y)
      g.scale(s, s)
      returnMark(g, portalInfo(graph, ref, lineage))
      g.restore()
      continue
    }
    if (linked || raw.copiedFrom || (selected && n.kind === 'imprint'))
      marker(
        g,
        raw,
        n,
        x,
        y,
        w,
        selected,
        ref?.value?.slot != null || (selected && !raw.copiedFrom && !linked)
      )
    if (n.kind === 'reference') continue
    if (
      (linked && (n.kind === 'canvas' || n.id === 'sea')) ||
      (n.kind === 'space' && n.value?.frozen)
    ) {
      g.save()
      g.beginPath()
      g.rect(x - w / 2, y - (w * 9) / 32, w, (w * 9) / 16)
      g.clip()
      tasks.push(null)
      ground(n, c)
    } else if (isThought(n) && n.value) {
      if (w < 1.8 && i < 0) continue
      g.save()
      g.translate(x, y)
      g.scale(s, s)
      const info = portalInfo(graph, raw, lineage)
      const folded =
        raw.kind === 'gateway' &&
        info?.index >= 0 &&
        i < 0 &&
        !view.loops &&
        !view.expanding?.has(raw.id)
      if (folded) returnMark(g, info)
      else region(g, n, content(n.id), w, info)
      g.restore()
      if (folded) continue
      if (
        !(ref?.value?.slot > 0 && w < 158) &&
        w >= (n.value.role === 'sphere' ? 27 : 54) &&
        w < 255
      )
        labels.push({ n, x, y, w, info })
      rendered++
    } else if (linked) {
      const source = graph.get(n.id)
      drawObject(g, source, convert(c, source, false))
    } else if (parent) drawObject(g, n, parent)
    if (linked && w < 2 && i < 0) continue
    if ((i >= 0 || w > 16 || !isThought(n)) && graph.byParent.has(n.id))
      descend(n.id, c, i, level + 1, [...lineage, n])
  }
  g.save()
  captions(g, labels, W, H)
  g.restore()
  view.drawn = rendered
}
