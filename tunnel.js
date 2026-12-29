import { app } from './connection.js'
import { view, content, portal } from './paint.js'
import { visualPath, fly } from './navigation.js'
import { portalInfo, stepNode, via } from './paths.js'
import { dialog, $, icon } from './ui.js'

const tau = 2 * Math.PI
function circle(g, x, y, r, ink, line = 0) {
  g.beginPath()
  g.arc(x, y, r, 0, tau)
  if (line) {
    g.strokeStyle = ink
    g.lineWidth = line
    g.stroke()
  } else {
    g.fillStyle = ink
    g.fill()
  }
}
// Coordinates are in a camera-facing 3D tree. Every level is one unit
// farther down +Z. Translation through the selected gate rebases at its origin.
function place(i, total) {
  const a = total === 1 ? 0 : total <= 9 ? (tau * i) / total - 0.92 : i * 2.39996 - 0.42
  const r = total === 1 ? 0 : total <= 9 ? 0.79 : 0.24 + 0.68 * Math.sqrt((i + 0.5) / total)
  if (total === 9 && i === 0) return { x: 0, y: 0, z: 1 }
  const t = total === 9 ? (tau * (i - 1)) / 8 - 0.83 : a
  return { x: Math.cos(t) * r, y: Math.sin(t) * r, z: 1 }
}
export function tunnel() {
  const d = dialog(
    'Roots 3D',
    '<canvas id="tunnel" aria-label="Forward branch navigator"></canvas><section id="forward"><div id="position"></div><h2 id="current"></h2><div id="tip3d">Click a branch or scroll to travel · Drag to look around</div></section><section class="deck"><button id="prev">' +
      icon('chevron-left') +
      'Back</button><button id="land" class="blue">' +
      icon('orbit') +
      'Open on canvas</button><button id="forwardStep">Enter ' +
      icon('arrow-up-right') +
      '</button></section>'
  )
  d.className = 'rootView'
  const canvas = $('tunnel'),
    g = canvas.getContext('2d', { alpha: false })
  let route = visualPath(),
    W,
    H,
    unit,
    sx,
    sy,
    px = 0,
    py = 0,
    drag,
    hot = 0,
    hits = [],
    pending = 0,
    travel = null,
    raf = 0
  function children(id) {
    return content(id)
      .filter(portal)
      .map((n) => stepNode(app.graph, n))
  }
  function resize() {
    W = d.clientWidth
    H = d.clientHeight
    const s = Math.min(devicePixelRatio || 1, 2)
    unit = Math.min(W * 0.48, H * 0.415)
    sx = unit * Math.min(1.58, W / H)
    sy = unit
    if (W < H) {
      sx = W * 0.421
      sy = Math.min(0.335 * H, 0.72 * W)
    }
    canvas.width = W * s
    canvas.height = H * s
    g.setTransform(s, 0, 0, s, 0, 0)
    draw()
  }
  function draw() {
    if (!d.open) return
    g.fillStyle = '#070a14'
    g.fillRect(0, 0, W, H)
    const focus = route.at(-1),
      nodes = children(focus.id)
    const t = travel?.t || 0
    const shift = travel?.shift || { x: 0, y: 0 }
    const cam = { x: t * shift.x, y: t * shift.y, z: t }
    const f = 1.1
    const project = (p) => {
      const depth = p.z - cam.z + 0.1
      if (depth < 0.055) return null
      return {
        x: W * 0.5 + ((p.x - cam.x) * sx * f) / depth + px * (0.6 + 0.5 / depth),
        y: H * 0.515 + ((p.y - cam.y) * sy * f) / depth + py * (0.6 + 0.5 / depth),
        s: f / depth,
      }
    }
    const space = g.createRadialGradient(
      W * 0.5 + px,
      H * 0.5 + py,
      6,
      W * 0.5,
      H * 0.5,
      Math.max(W, H) * 0.61
    )
    space.addColorStop(0, '#294344')
    space.addColorStop(0.61, '#132529')
    space.addColorStop(1, '#0d1c20')
    g.fillStyle = space
    g.fillRect(0, 0, W, H)
    for (let i = 0; i < 400; i++) {
      const a = i * 2.39996,
        r = 1.6 + Math.sin(i * 741) * 1.3
      const p = project({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        z: ((i * 0.12823 - t + 6) % 5) + t,
      })
      if (p && p.x > 0 && p.y > 0 && p.x < W && p.y < H)
        circle(g, p.x, p.y, Math.min(2, 0.2 + p.s * 0.57), '#b4caff69')
    }
    for (let i = 0; i < 17; i++) {
      const point = project({ x: cam.x, y: cam.y, z: i * 0.31 + 0.14 })
      if (!point) continue
      g.beginPath()
      g.ellipse(point.x, point.y, sx * point.s * 1.12, sy * point.s * 1.12, 0, 0, tau)
      g.strokeStyle = '#d5e3d72b'
      g.lineWidth = 0.75
      g.stroke()
    }
    const list = [],
      near = [],
      start = { x: 0, y: 0, z: 0 }
    const add = (parent, items, depth, ancestor, path = route) => {
      const count = items.length
      for (const [i, n] of items.entries()) {
        const delta = place(i, count),
          point = { x: parent.x + delta.x, y: parent.y + delta.y, z: parent.z + 1 }
        const info = portalInfo(app.graph, n, path),
          returning = info?.index >= 0,
          tone = returning ? '#f3bd68' : n.value?.tone || '#b7d9d0',
          ix = depth === 1 ? i : ancestor
        const a = project(point)
        const entry = { returning, n, point, parent, a, depth, tone, ix, delta }
        list.push(entry)
        if (depth === 1 && a) near.push(entry)
        if (
          (view.loops || !returning) &&
          depth < 3 &&
          list.length < 1450 &&
          (depth === 1 || ix === hot || (depth === 2 && i < 4))
        )
          add(point, children(n.id), depth + 1, ix, [...path, n])
      }
    }
    add(start, nodes, 1, 0)
    for (const item of list.reverse()) {
      const { point, parent, tone, depth, a, ix } = item
      if (!a) continue
      const main = depth === 1,
        lit = ix === hot
      if (!main && (a.x < -W || a.x > 2 * W || a.y < -H || a.y > 2 * H)) continue
      const tracks = main ? 6 : depth === 2 ? 3 : 1
      for (let j = 0; j < tracks; j++) {
        const wave = 0.12 * Math.sin(j * 50 + ix * 41)
        g.beginPath()
        for (let k = 0; k <= 16; k++) {
          const t = k / 16,
            e = t * t * (3 - 2 * t)
          const z = parent.z + t,
            side = Math.sin(t * Math.PI) * wave
          const dx = point.x - parent.x,
            dy = point.y - parent.y
          const xx = parent.x + dx * e + side * dy,
            yy = parent.y + dy * e - side * dx
          // In the near field the fibers enter the lens from its perimeter.
          const v = project({
            x: xx + (main ? dx * 0.27 * (1 - e) : 0),
            y: yy + (main ? dy * 0.27 * (1 - e) : 0),
            z,
          })
          if (v) g.lineTo(v.x, v.y)
        }
        g.strokeStyle = tone + (main ? (j === 0 ? 'ef' : lit ? '60' : '2d') : lit ? '74' : '37')
        g.lineWidth = main ? 1.4 : 0.73
        g.stroke()
      }
      if (!main) {
        circle(g, a.x, a.y, a.s * (depth === 2 ? 6 : 3.8), tone + (lit ? 'ed' : '9e'))
      }
    }
    hits = []
    for (const item of near) {
      const { n, tone, a, ix } = item,
        selected = ix === hot
      const r = (selected ? 31 : 22) * a.s * Math.min(1, W / 710)
      if (r > W) continue
      circle(g, a.x, a.y, r * 1.6, tone + '15')
      circle(g, a.x, a.y, r, '#112626')
      circle(g, a.x, a.y, r, tone, selected ? 2 : 1.3)
      circle(g, a.x, a.y, r * 0.7, tone + '67', 0.8)
      circle(g, a.x, a.y, r * 0.32, tone)
      const title = item.returning
        ? '↶ ' + n.name
        : n.name.length > 24
          ? n.name.slice(0, 23) + '…'
          : n.name
      g.font = (selected ? '650 ' : '530 ') + (W < 650 ? 12 : 15) + 'px system-ui'
      const width = Math.min(W < 650 ? 112 : 215, g.measureText(title).width + 25)
      const y = a.y + r + 21
      g.fillStyle = '#0e2023f0'
      g.beginPath()
      g.roundRect(a.x - width / 2, y - 14, width, 29, 10)
      g.fill()
      g.textBaseline = 'middle'
      g.textAlign = 'center'
      g.fillStyle = selected ? tone : '#f2f3ff'
      g.fillText(title, a.x, y, width - 12)
      hits.push({ x: a.x, y: a.y, w: width, r, ix, n, shift: item.delta })
    }
    $('prev').disabled = route.length < 2
    $('position').textContent =
      'DEPTH  ' +
      String(route.length - 1).padStart(2, '0') +
      '     /     ' +
      nodes.length +
      ' BRANCHES'
    $('current').textContent = focus.name
    $('forwardStep').disabled = !nodes[hot]
    const info = portalInfo(app.graph, nodes[hot], route)
    $('forwardStep').title = nodes[hot]?.name || ''
    $('forwardStep').innerHTML =
      info?.index >= 0
        ? view.loops
          ? '↻ Continue'
          : '↶ Back ' + info.levels
        : 'Enter ' + icon('arrow-up-right')
  }
  function move(reverse) {
    if (travel) return
    if (reverse && route.length < 2) return
    const last = route.at(-1)
    if (reverse) route.pop()
    const options = children(route.at(-1).id)
    if (reverse) hot = options.findIndex((n) => via(n) === via(last))
    const next = options[hot]
    if (!next) {
      if (reverse) route.push(last)
      return
    }
    const info = portalInfo(app.graph, next, route)
    if (!reverse && !view.loops && info?.index >= 0) {
      route.length = info.index + 1
      hot = px = py = 0
      draw()
      return
    }
    travel = { shift: place(hot, options.length), t: reverse ? 1 : 0 }
    $('land').disabled = true
    const start = performance.now(),
      length = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 780
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / length),
        z = progress * progress * (3 - 2 * progress)
      travel.t = reverse ? 1 - z : z
      if (progress < 1) {
        draw()
        raf = requestAnimationFrame(tick)
      } else {
        if (!reverse) route.push(next)
        travel = null
        hot = 0
        px = py = 0
        $('land').disabled = false
        draw()
      }
    }
    raf = requestAnimationFrame(tick)
  }
  function pick(e) {
    const x = e.offsetX,
      y = e.offsetY
    let d = Infinity,
      best
    for (const h of hits) {
      if (Math.abs(x - h.x) < h.w / 2 && Math.abs(y - h.y - h.r - 21) < 16) return h.ix
      const l = Math.hypot(x - h.x, y - h.y)
      if (l < d) {
        d = l
        best = h.ix
      }
    }
    return best ?? 0
  }
  canvas.onpointerdown = (e) => {
    if (!travel) {
      canvas.setPointerCapture(e.pointerId)
      drag = [e.offsetX, e.offsetY, px, py]
    }
  }
  canvas.onpointermove = (e) => {
    if (travel) return
    if (drag) {
      px = drag[2] + e.offsetX - drag[0]
      py = drag[3] + e.offsetY - drag[1]
      draw()
      return
    }
    const i = pick(e)
    if (i !== hot) {
      hot = i
      draw()
    }
  }
  canvas.onpointerup = (e) => {
    if (!drag) return
    const click = Math.hypot(drag[0] - e.offsetX, drag[1] - e.offsetY) < 6
    drag = null
    if (click) {
      hot = pick(e)
      move(false)
    }
  }
  canvas.onpointercancel = () => (drag = null)
  canvas.onwheel = (e) => {
    e.preventDefault()
    if (travel) return
    hot = pick(e)
    pending += e.deltaY
    if (Math.abs(pending) > 36) {
      move(pending > 0)
      pending = 0
    }
  }
  $('prev').onclick = () => move(true)
  $('forwardStep').onclick = () => move(false)
  $('land').onclick = () => {
    if (travel) return
    d.close()
    fly(route.at(-1).id, null, false, route.slice(1).map(via))
  }
  d.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const length = hits.length || 1
      hot = (hot + (e.key === 'ArrowLeft' ? -1 : 1) + length) % length
      draw()
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      move(e.key === 'ArrowDown')
      e.preventDefault()
    }
  }
  d.addEventListener(
    'close',
    () => {
      cancelAnimationFrame(raf)
      removeEventListener('resize', resize)
      d.onkeydown = null
    },
    { once: true }
  )
  addEventListener('resize', resize)
  resize()
}
