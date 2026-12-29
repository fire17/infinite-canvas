import { app } from './connection.js'
import { view, content, portal } from './paint.js'
import { visualPath, fly } from './navigation.js'
import { portalInfo, stepNode, via } from './paths.js'
import { dialog, $, icon } from './ui.js'
import { origin, pose, project, fork, cameraAt } from './depth.js'
import { clamp } from './core.js'
import { animateFrames } from './motion.js'
import { instrument, disc, type, label } from './orbits.js'
import { caption } from './network.js'

const forward = [0, 0.356],
  angle = [0.54, 0.401]
const name = (n) => (n.id === 'sea' ? 'All regions' : n.name)
const ink = (n) => n.value?.tone || '#a7afff'

export function tunnel() {
  const d = dialog(
    'Depth view',
    '<canvas id="tunnel" aria-label="Forward branch navigator"></canvas><section id="forward"><div id="position"></div><h2 id="current"></h2><div id="tip3d">Choose a branch to fly in · Drag to rotate · Scroll back to retrace</div></section>' +
      '<div id="perspective"><button id="straight">Forward</button><button id="angle">Angled</button></div>' +
      '<section class="deck"><button id="prev">' +
      icon('chevron-left') +
      'Back</button><div class="forkControl"><select id="branches" aria-label="Choose a branch"></select><button id="forwardStep">Enter ' +
      icon('arrow-up-right') +
      '</button></div><button id="land" class="blue">Open on canvas</button></section>'
  )
  d.className = 'rootView'
  const canvas = $('tunnel'),
    g = canvas.getContext('2d', { alpha: false }),
    choose = $('branches')
  const route = visualPath()
  const floor = route[1]?.kind === 'canvas' && !route[1].via ? 2 : 1
  let [yaw, pitch] = forward,
    W,
    H,
    drag,
    selected = 0,
    hits = [],
    pending = 0,
    lastWheel = 0,
    moving = false,
    disposed = false,
    raf = 0
  const lists = new Map()
  function children(n) {
    if (!lists.has(n.id))
      lists.set(
        n.id,
        content(n.id)
          .filter(portal)
          .map((k) => stepNode(app.graph, k))
      )
    return lists.get(n.id)
  }
  const offset = (n, i) => {
    const ks = children(n)
    const f = fork(i, ks.length, n.id === 'sea')
    // Inside large collections the more connected records rise slightly
    // above their siblings. No synthetic jitter or random positions.
    if (ks.length >= 11) f.y -= Math.min(0.086, 0.018 * Math.sqrt(ks[i].value?.links?.length || 0))
    return f
  }
  const at = () => route.at(-1)
  const options = () => children(at())
  const alive = () => !disposed && d.open && d.classList.contains('rootView')
  let source = app.graph,
    revision = source.rev
  function reconcile() {
    if (source === app.graph && revision === app.graph.rev) return true
    const old = lists.get(at().id)?.[selected]
    const next = []
    for (const n of route) {
      const raw = app.graph.get(via(n))
      if (!raw || raw.parent !== (next.at(-1)?.id ?? null)) break
      const changed = stepNode(app.graph, raw)
      if (changed.id !== n.id) break
      next.push(changed)
    }
    if (next.length < floor) {
      d.close()
      return false
    }
    route.splice(0, route.length, ...next)
    lists.clear()
    source = app.graph
    revision = source.rev
    selected = old
      ? Math.max(
          0,
          options().findIndex((k) => via(k) === via(old))
        )
      : 0
    return true
  }
  app.refreshDepth = () => {
    if (!alive() || moving || (source === app.graph && revision === app.graph.rev)) return
    if (reconcile()) {
      controls()
      render()
    }
  }
  function controls() {
    if (!moving && !reconcile()) return
    $('position').textContent =
      'DEPTH  ' +
      String(route.length - floor).padStart(2, '0') +
      '   /   ' +
      options().length +
      ' ' +
      (options().length === 1 ? 'BRANCH' : 'BRANCHES')
    $('current').textContent = route
      .slice(Math.max(floor - 1, route.length - 3))
      .map(name)
      .join('   ›   ')
    choose.replaceChildren()
    for (const [i, n] of options().entries()) {
      const info = portalInfo(app.graph, app.graph.get(via(n)), route)
      choose.add(new Option((info?.index >= 0 ? '↶ ' : '') + n.name, i))
    }
    if (!options().length) choose.add(new Option('End of branch', ''))
    choose.selectedIndex = selected
    $('prev').disabled = moving || route.length === floor
    $('forwardStep').disabled = choose.disabled = moving || !options().length
    $('land').disabled = moving
    for (const [name, a] of [
      ['angle', angle],
      ['straight', forward],
    ]) {
      $(name).disabled = moving
      $(name).setAttribute(
        'aria-pressed',
        String(Math.abs(yaw - a[0]) < 0.001 && Math.abs(pitch - a[1]) < 0.001)
      )
    }
  }
  function resize() {
    W = d.clientWidth
    H = d.clientHeight
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(7000000 / (W * H)))
    canvas.width = Math.round(W * ratio)
    canvas.height = Math.round(H * ratio)
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    if (!moving) render()
  }
  function render(path = route, cam = origin, active = selected, repeat = false, next = 0) {
    const base = path.at(-1),
      seen = new Set(path.map((k) => k.id))
    const dots = [],
      lines = []
    const screen = (p) => project(p, cam, yaw, pitch, W, H)
    hits = []
    g.fillStyle = '#090d18'
    g.fillRect(0, 0, W, H)
    const root = screen(origin)
    // Ground lines are generation markers in the same projection as the tree.
    for (let i = 0; i <= 4; i++) {
      const a = screen({ x: cam.x - cam.s * 2, y: cam.y, z: i, s: 1 }),
        b = screen({ x: cam.x + cam.s * 2, y: cam.y, z: i, s: 1 })
      g.beginPath()
      g.moveTo(a.x, a.y)
      g.lineTo(b.x, b.y)
      g.setLineDash([2, 9])
      g.strokeStyle = '#758bb43d'
      g.lineWidth = 1
      g.stroke()
      g.setLineDash([])
    }
    const horizon = W < 700 ? 2.94 : 3.24
    const walk = (n, p, point, index, strong, back, trail = []) => {
      const { x, y, r, z } = point
      if (
        dots.length > 3600 ||
        z > horizon ||
        r < 0.5 ||
        (p.z > 0 && (x + Math.max(74, r * 14) < 0 || x - Math.max(74, r * 14) > W || y < -120))
      )
        return
      dots.push({ n, p, point, index, strong, back, trail })
      if (r < 1.6 || back) return
      const add = !seen.has(n.id)
      if (add) seen.add(n.id)
      const ks = children(n)
      for (let i = 0; i < ks.length; i++) {
        const k = ks[i],
          pos = pose(p, offset(n, i)),
          q = screen(pos)
        const primary = p.z === 0 && active === i
        const on =
          cam.z > 0.62 && p.z <= 1
            ? p.z === 1 && index === active && i === next
            : p.z === 0
              ? primary
              : strong
        if (z < -0.8 && !primary && (q.x < -50 || q.x > W + 50)) continue
        const folded = seen.has(k.id) && !view.loops && !(repeat && primary)
        if ((q.x < -60 && x < -60) || (x > W + 60 && q.x > W + 60)) continue
        const steps = clamp(horizon - z, 0, 1)
        const end =
          steps === 1
            ? q
            : {
                x: point.x + (q.x - point.x) * steps,
                y: point.y + (q.y - point.y) * steps,
                r: q.r * steps,
                z: q.z,
              }
        if (z < 0) {
          // Retract a traversed stem into its destination as it leaves the near plane.
          const u = Math.min(1, -z)
          lines.push({
            point: { x: point.x + (end.x - point.x) * u, y: point.y + (end.y - point.y) * u },
            q: end,
            on,
            color: ink(k),
          })
        } else lines.push({ point, q: end, on, color: ink(k) })
        if (steps === 1) walk(k, pos, q, p.z === 0 ? i : index, on, folded, [...trail, i])
      }
      if (add) seen.delete(n.id)
    }
    walk(base, origin, root, -1, false, false)
    for (const { point: a, q: b, on, color } of lines) {
      const w = clamp(b.r * 0.117, 0.65, 3.9)
      const delta = b.y - a.y
      g.beginPath()
      g.moveTo(a.x, a.y)
      g.bezierCurveTo(a.x, a.y + delta * 0.49, b.x, b.y - delta * 0.36, b.x, b.y)
      if (on && w > 1 && b.z < 1.2) {
        g.lineWidth = w * 4
        g.strokeStyle = color + '14'
        g.stroke()
      }
      g.lineWidth = on ? w * 1.28 : w
      g.strokeStyle = color + (on && b.z < 2 ? 'dc' : w > 1 ? 'b0' : b.z <= 2.5 ? '83' : '60')
      g.stroke()
    }
    const boxes = []
    dots.sort((a, b) => a.point.r - b.point.r)
    for (const {
      n,
      point: { x, y, r },
      strong,
      back,
    } of dots) {
      const color = back ? '#ffbd8d' : ink(n)
      if (y - r > H || x + r < 0 || x - r > W) continue
      if (n.id === 'sea' && r >= 18) {
        disc(g, x, y, r * 0.86, '#111625', '#353c60')
        const ks = children(n)
        let t = -Math.PI / 2
        const total = ks.reduce((acc, m) => acc + (m.value?.metric || 1), 0)
        for (const m of ks) {
          const delta = (Math.PI * 2 * (m.value?.metric || 1)) / total
          g.strokeStyle = ink(m)
          g.lineWidth = 0.124 * r
          g.beginPath()
          g.arc(x, y, r * 0.855, t, t + Math.max(0.00001, delta - 0.018))
          g.stroke()
          t += delta
        }
        label(g, ks.length, x, y, r * 0.55, '#fff', 650)
      } else if (r < 9 || !n.value?.role) {
        disc(
          g,
          x,
          y,
          Math.max(0.94, r),
          r < 2.8 ? color : '#101426',
          color,
          Math.min(r * 0.31, 1.4)
        )
        if (r >= 2.8) disc(g, x, y, r * 0.37, color)
      } else {
        g.save()
        g.translate(x, y)
        g.scale(r / 800, r / 800)
        instrument(g, app.graph, n, r * 2, strong && r > 12)
        if (r > 13 && ['sphere', 'lane'].includes(n.value.role)) {
          for (const k of children(n))
            disc(g, k.x, k.y, Math.max(3, Math.min(k.w * 0.28, 200)), ink(k) + '95', ink(k), 6)
        }
        g.restore()
      }
    }
    dots.sort((a, b) => b.point.r + (b.strong ? 12 : 0) - (a.point.r + (a.strong ? 12 : 0)))
    for (const {
      n,
      point: { x, y, r, z },
      index,
      strong,
      back,
      trail,
    } of dots) {
      if (y > H + 60 || x < 0 || x > W || y < 66) continue
      if (index >= 0 && r >= 3) hits.push({ index, trail, x, y, r: Math.max(8, r + 3) })
      if (r < (strong ? 5 : W < 640 ? 6 : 8.7) || z < -0.15 || z > 2.25) continue
      const fs = clamp(10.5 + r * 0.21, 11, 18)
      const text = (back ? '↶ ' : '') + name(n)
      const max = Math.min(220, Math.max(W < 600 ? 91 : 110, r * 7.6))
      const y1 = y + r + fs * 0.62 + 5
      g.font = '650 ' + fs + 'px ' + type
      const sub = r > 13 && z > 0.25 ? caption(n) : ''
      const width = Math.min(max, Math.max(g.measureText(text).width, sub ? 76 : 0)) + 9
      const midX = clamp(x, width / 2 + 5, W - width / 2 - 5)
      const h = fs + (sub ? 21 : 5)
      if (
        y1 + h > H - (W < 660 ? 112 : 68) ||
        boxes.some(
          (b) => Math.abs(midX - b.x) < (width + b.w) / 2 && Math.abs(y1 - b.y) < (h + b.h) / 2 + 2
        )
      )
        continue
      const box = { x: midX, y: y1 + (sub ? 8 : 0), w: width, h, index, trail }
      boxes.push(box)
      if (index >= 0) hits.push(box)
      label(g, text, midX, y1, fs, strong ? '#ffffff' : '#d6dff3', 650, max, type, 5)
      if (sub) label(g, sub, midX, y1 + fs * 0.5 + 10, 11.7, ink(n), 550, max, type, 4)
    }
  }
  function request() {
    if (!raf && !moving)
      raf = requestAnimationFrame(() => {
        raf = 0
        if (alive() && !moving) render()
      })
  }
  async function move(back, repeat = false) {
    if (moving || drag) return
    if ((back && route.length <= floor) || (!back && !options()[selected])) return
    let stop = route.length - 1
    if (!back && !view.loops && !repeat) {
      const info = portalInfo(app.graph, app.graph.get(via(options()[selected])), route)
      if (info?.index >= floor - 1) {
        stop = info.index + 1
        back = true
      }
    }
    moving = true
    controls()
    do {
      const path = back ? route.slice(0, -1) : route
      const parent = path.at(-1)
      const index = back ? children(parent).findIndex((n) => via(n) === via(at())) : selected
      if (index < 0) break
      const step = offset(parent, index)
      const completed = await animateFrames(660 + Math.log(1 / step.s) * 86, alive, (t) => {
        render(path, cameraAt(step, back ? 1 - t : t), index, repeat || back, back ? selected : 0)
      })
      if (!completed) return
      if (back) {
        route.pop()
        selected = index
      } else {
        route.push(options()[selected])
        selected = 0
      }
    } while (back && route.length > stop)
    moving = false
    controls()
    render()
  }
  function pick(e) {
    return hits.find((k) =>
      k.r
        ? Math.hypot(k.x - e.offsetX, k.y - e.offsetY) <= k.r
        : Math.abs(k.x - e.offsetX) < k.w / 2 && Math.abs(k.y - e.offsetY) < k.h / 2
    )
  }
  async function traverse(trail, repeat) {
    for (const i of trail) {
      if (!alive() || moving || !options()[i]) return
      select(i)
      const level = route.length
      await move(false, repeat)
      if (route.length <= level) return
    }
  }
  function select(i) {
    if (i == null || i === selected || moving || !options()[i]) return
    choose.selectedIndex = selected = i
    request()
  }
  async function orient(a) {
    if (moving) return
    const y = yaw,
      p = pitch
    moving = true
    controls()
    await animateFrames(460, alive, (t) => {
      yaw = y + (a[0] - y) * t
      pitch = p + (a[1] - p) * t
      render()
    })
    if (alive()) {
      moving = false
      controls()
    }
  }
  $('straight').onclick = () => orient(forward)
  $('angle').onclick = () => orient(angle)
  choose.onchange = () => select(choose.selectedIndex)
  canvas.onpointerdown = (e) => {
    if (!moving && !drag) {
      canvas.setPointerCapture(e.pointerId)
      drag = { x: e.offsetX, y: e.offsetY, id: e.pointerId, yaw, pitch }
    }
  }
  canvas.onpointermove = (e) => {
    if (moving) return
    if (drag) {
      if (drag.id !== e.pointerId) return
      const x = e.offsetX - drag.x,
        y = e.offsetY - drag.y
      if (!drag.moved && Math.hypot(x, y) < 5) return
      drag.moved = true
      yaw = clamp(drag.yaw + (x / W) * 1.55, -0.69, 0.69)
      pitch = clamp(drag.pitch - (y / H) * 0.82, 0.26, 0.55)
      request()
    } else {
      const i = pick(e)?.index
      canvas.style.cursor = i == null ? 'grab' : 'pointer'
      select(i)
    }
  }
  canvas.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return
    const click = !drag.moved
    drag = null
    if (click) {
      const hit = pick(e)
      if (hit) traverse(hit.trail, e.shiftKey)
    } else controls()
  }
  canvas.onpointercancel = () => {
    drag = null
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    if (moving || drag) return
    if (e.timeStamp - lastWheel > 180) pending = 0
    lastWheel = e.timeStamp
    pending += e.deltaY * (e.deltaMode ? 18 : 1)
    if (Math.abs(pending) > 36) {
      select(pick(e)?.index)
      move(pending > 0, e.shiftKey)
      pending = 0
    }
  }
  $('prev').onclick = () => move(true)
  $('forwardStep').onclick = (e) => move(false, e.shiftKey)
  $('land').onclick = () => {
    if (moving) return
    d.close()
    fly(at().id, null, false, route.slice(1).map(via))
  }
  d.onkeydown = (e) => {
    if (e.target === choose || moving || !e.key.startsWith('Arrow')) return
    e.preventDefault()
    const count = options().length
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') move(e.key === 'ArrowDown', e.shiftKey)
    else if (count) select((selected + (e.key === 'ArrowLeft' ? -1 : 1) + count) % count)
  }
  d.addEventListener(
    'close',
    () => {
      disposed = true
      delete app.refreshDepth
      cancelAnimationFrame(raf)
      removeEventListener('resize', resize)
      d.onkeydown = null
    },
    { once: true }
  )
  addEventListener('resize', resize)
  controls()
  resize()
}
