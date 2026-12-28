import { app } from './connection.js'
import { view, portal } from './paint.js'
import { fly } from './navigation.js'
import { dialog, icon } from './ui.js'
import { clamp } from './core.js'
export function worldMap() {
  const d = dialog(
    'World map',
    '<p>Drag to orbit · Scroll to zoom · Select a place to fly there</p><canvas id="atlas" aria-label="Three-dimensional route map"></canvas><div class="spread"><span id="stats"></span><button type="button" id="resetMap">Reset camera</button></div>'
  )
  d.className = 'map'
  const canvas = d.querySelector('canvas'),
    ctx = canvas.getContext('2d')
  const places = [],
    links = [],
    route = app.graph.path(view.space).map((n) => n.id)
  const stack = [{ id: 'sea', depth: 0, angle: 0, parent: null }]
  let depth = 0,
    yaw = 0.03,
    pitch = -0.07,
    z = 1,
    down,
    ratio = 2
  while (stack.length) {
    const p = stack.pop()
    places.push(p)
    depth = Math.max(p.depth, depth)
    if (p.parent) links.push([p.parent, p])
    const nodes = app.graph
      .children(p.id)
      .filter(
        (n) =>
          portal(n) &&
          n.kind !== 'bookmark' &&
          (route.includes(n.id) || !['app', 'sprite', 'monitor', 'room'].includes(n.kind))
      )
    nodes.forEach((n, i) =>
      stack.push({
        id: n.id,
        depth: p.depth + 1,
        angle: p.depth
          ? p.angle + (i - (nodes.length - 1) / 2) * 0.54
          : (Math.PI * 2 * i) / nodes.length + Math.PI / 2,
        parent: p,
      })
    )
  }
  d.querySelector('#stats').textContent = places.length + ' places · ' + (depth + 1) + ' levels'
  function draw() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    canvas.width = w * ratio
    canvas.height = h * ratio
    ctx.scale(ratio, ratio)
    const size = Math.min(w * 0.31, h * 0.53),
      dy = (h - 182) / Math.max(1, depth)
    function project(x, y, b) {
      const yy = y * Math.cos(pitch) - b * Math.sin(pitch),
        zz = y * Math.sin(pitch) + b * Math.cos(pitch)
      const s = (z * 950) / Math.max(200, 1000 - zz)
      return { x: w * 0.5 + x * s, y: h * 0.5 + yy * s, s }
    }
    for (let i = 0; i <= depth; i++) {
      const y = (i - depth * 0.5) * dy
      ctx.beginPath()
      for (let j = 0; j <= 96; j++) {
        const ang = (j / 48) * Math.PI,
          p = project(Math.sin(ang) * size * 1.15, y, Math.cos(ang) * size * 1.15)
        ctx.lineTo(p.x, p.y)
      }
      ctx.strokeStyle = '#8cc7ff26'
      ctx.stroke()
    }
    for (const p of places) {
      const r = p.depth ? size * (0.77 + p.depth * 0.07) : 0
      Object.assign(
        p,
        project(
          r * Math.cos(p.angle + yaw),
          (p.depth - depth * 0.5) * dy,
          r * Math.sin(p.angle + yaw) * 0.7
        )
      )
    }
    for (const [a, b] of links) {
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.bezierCurveTo(a.x, (a.y + b.y) / 2, b.x, (a.y + b.y) / 2, b.x, b.y)
      ctx.strokeStyle = route.includes(b.id) ? '#ffc779' : '#58a4ffbc'
      ctx.lineWidth = 2
      ctx.stroke()
    }
    ctx.font = '500 ' + (w < 500 ? 11 : 13) + 'px system-ui'
    ctx.textAlign = 'center'
    const labels = []
    for (const p of places) {
      const n = app.graph.get(p.id),
        active = p.id === view.space
      ctx.fillStyle = active ? '#ffbe5e' : '#73c3ff'
      ctx.shadowColor = ctx.fillStyle
      ctx.shadowBlur = 18
      ctx.beginPath()
      ctx.arc(p.x, p.y, active ? 9 : 6, 0, 7)
      ctx.fill()
      ctx.shadowBlur = 0
      const t = n.link ? '↻ Return' : n.name.replace(' · sample', '').slice(0, w < 520 ? 12 : 23),
        width = ctx.measureText(t).width + 14
      p.tx = clamp(p.x, width / 2, w - width / 2)
      p.tw = width
      p.ty = p.y + 22
      while (
        labels.some(
          (l) => Math.abs(l.tx - p.tx) < (l.tw + p.tw) / 2 + 4 && Math.abs(l.ty - p.ty) < 23
        )
      )
        p.ty += 24
      labels.push(p)
      ctx.fillStyle = '#0b1c34dc'
      ctx.beginPath()
      ctx.roundRect(p.tx - width / 2, p.ty - 11, width, 22, 9)
      ctx.fill()
      ctx.fillStyle = active ? '#ffce87' : 'white'
      ctx.fillText(t, p.tx, p.ty + 4)
    }
  }
  canvas.onpointerdown = (e) => {
    down = { x: e.clientX, y: e.clientY, yaw, pitch }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!down) return
    yaw = down.yaw + (e.clientX - down.x) * 0.009
    pitch = clamp(down.pitch + (e.clientY - down.y) * 0.004, -1, 1)
    draw()
  }
  canvas.onpointerup = (e) => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8) {
      const p = places.find(
        (p) =>
          Math.hypot(e.offsetX - p.x, e.offsetY - p.y) < 14 ||
          (Math.abs(p.tx - e.offsetX) < p.tw / 2 && Math.abs(p.ty - e.offsetY) < 12)
      )
      if (p) {
        d.close()
        fly(p.id)
      }
    }
    down = null
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    z = clamp(z * Math.exp(-e.deltaY * 0.002), 0.2, 4)
    draw()
  }
  d.querySelector('#resetMap').onclick = () => {
    yaw = 0.03
    pitch = -0.07
    z = 1
    draw()
  }
  const observer = new ResizeObserver(draw)
  observer.observe(canvas)
  d.addEventListener('close', () => observer.disconnect(), { once: true })
  draw()
}
