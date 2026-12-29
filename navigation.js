import { animateFrames, interpolate } from './motion.js'
import { isBoard, original, surface } from './boards.js'
import { portalInfo, via, stepNode, routeOf } from './paths.js'
import { isThought, mindGraph } from './neural.js'
import { math, clamp, home, convert } from './core.js'
import { app } from './connection.js'
import { view, content, portal, preload, point, pixel, size, invalidate } from './paint.js'
export let flying = false
let generation = 0,
  target,
  job
export function interrupt() {
  generation++
  view.expanding = null
  flying = false
  target = null
  cancelAnimationFrame(job)
  job = 0
  app.stopTour?.()
}
export function frame(n) {
  if (!n?.parent || isBoard(n)) return home()
  if (n.kind === 'reference') return frame(original(app.graph, n))
  if (isThought(n)) return { x: 0, y: 0, z: size().H > size().W * 1.15 ? 0.76 : 0.413 }
  const z =
    n.kind === 'space'
      ? 0.84
      : ['app', 'monitor'].includes(n.kind)
        ? 0.66
        : n.kind === 'building'
          ? n.value?.illustrated
            ? 0.715
            : 0.85
          : n.kind === 'chart'
            ? 0.58
            : Math.min(0.68, (0.42 * n.w) / n.h)
  return {
    x: 0,
    y: 0,
    z:
      size().H > size().W * 1.15
        ? Math.min(['app', 'monitor'].includes(n.kind) ? 0.38 : 0.41, z)
        : z,
  }
}
export function jump(id, camera = frame(app.graph.get(id)), chain = null) {
  if (app.ready && surface(app.graph, view) !== surface(app.graph, { space: id, chain }))
    app.rememberBoard?.()
  app.clearHover?.()
  view.chain = chain

  view.space = id
  view.camera = camera
  view.selected = null
  view.preview = null
  app.changed()
  invalidate()
}
function animate(to, duration, code) {
  const a = view.camera
  const ms = Math.max(duration, Math.abs(Math.log(to.z / a.z)) * 143)
  return animateFrames(
    ms,
    () => code === generation,
    (t) => {
      view.camera = interpolate(a, to, t)
      invalidate()
    }
  )
}
export function visualPath() {
  return routeOf(app.graph, view)
}
const backPos = new Map()
export function back() {
  const path = visualPath()
  if (path.length > 1)
    return fly(
      path.at(-2).id,
      backPos.get(JSON.stringify(path.map(via))) || null,
      false,
      path.slice(1, -1).map(via)
    )
}
export function enter(n, repeat = false) {
  const path = visualPath(),
    info = portalInfo(app.graph, n, path)
  if (info?.index >= 0 && !view.loops && !repeat)
    return fly(info.target.id, null, false, path.slice(1, info.index + 1).map(via))
  if (n.kind === 'reference' && !original(app.graph, n)) return app.selected(n.id)
  if (
    !mindGraph(app.graph) &&
    surface(app.graph, view) === 'sea' &&
    n.kind !== 'reference' &&
    !path.some((n) => n.via)
  )
    return fly(n.id)
  const key = JSON.stringify([...path.map(via), n.id])
  if (backPos.size >= 80) backPos.delete(backPos.keys().next().value)
  backPos.set(key, { ...view.camera })
  return fly(stepNode(app.graph, n).id, null, false, [...path.slice(1).map(via), n.id])
}
async function travel(id, camera, tour, chain, code) {
  const a = visualPath()
  const b = chain
    ? routeOf(app.graph, { space: id, chain })
    : app.graph.path(id).map((n) => stepNode(app.graph, n))
  let split = 0
  while (a[split] && b[split] && via(a[split]) === via(b[split])) split++
  if (!split) {
    flying = false
    return
  }
  const board = (p) => (isBoard(p[1]) && !p[1].via ? p[1].id : 'sea')
  if (board(a) !== board(b)) {
    flying = false
    jump(b.at(-1).id, camera || frame(b.at(-1)), b.slice(1).map(via))
    return
  }
  view.expanding = new Set([...a, ...b].filter((n) => n.via).map(via))
  const finish = camera || frame(b.at(-1))
  const prefix = (path, i) => path.slice(1, i + 1).map(via)
  const duration = (n) => (tour ? Math.min(4600, 1650 + 650 * n) : Math.min(1650, 485 + 202 * n))
  // One log-space dolly per leg, even if several coordinate frames are crossed.
  let i = a.length - 1
  while (i >= split) {
    let c = view.camera,
      from = i
    while (i >= split && from - i < 5) {
      c = convert(c, a[i--], false)
    }
    jump(a[i].id, c, prefix(a, i))
    if (!(await animate(i === b.length - 1 ? finish : frame(a[i]), duration(from - i), code)))
      return
  }
  for (let j = split; j < b.length; ) {
    const end = Math.min(j + 4, b.length - 1)
    let target = end === b.length - 1 ? finish : frame(b[end]),
      outer = target
    for (let k = end; k >= j; k--) outer = convert(outer, b[k], false)
    if (!(await animate(outer, duration(end - j + 1), code))) return
    jump(b[end].id, target, prefix(b, end))
    j = end + 1
  }
  if (split === a.length && split === b.length) await animate(finish, 390, code)
  if (generation === code) {
    flying = false
    view.expanding = null
    app.changed()
  }
}
export async function fly(id, camera, tour = false, chain = null) {
  if (!app.graph.get(id)) return
  if (!tour) interrupt()
  camera ??= frame(app.graph.get(id))
  const code = ++generation
  flying = true
  view.selected = null
  if (
    mindGraph(app.graph) ||
    surface(app.graph, view) !== 'sea' ||
    surface(app.graph, { space: id, chain }) !== 'sea' ||
    app.graph.get(id).kind === 'reference' ||
    chain?.some((k) => app.graph.get(k)?.kind === 'reference') ||
    visualPath().some((n) => n.via)
  ) {
    if (!chain && id === view.space) chain = visualPath().slice(1).map(via)
    if (!chain && app.graph.get(id).parent === view.space) {
      chain = [...visualPath().slice(1).map(via), id]
      id = stepNode(app.graph, app.graph.get(id)).id
    }
    return travel(id, camera, tour, chain, code)
  }
  const a = app.graph.path(view.space),
    b = app.graph.path(id)
  let split = 0
  while (split < a.length && split < b.length && a[split].id === b[split].id) split++
  const duration = tour
    ? id === 'sea'
      ? 1080
      : 2720
    : Math.max(280, 1120 / Math.sqrt(a.length + b.length - 2 * split || 1))
  for (let i = a.length - 1; i >= split; i--) {
    const n = a[i]
    await preload(app.graph.get(n.parent))
    if (generation !== code) return
    jump(n.parent, convert(view.camera, n, false))
    if (!(await animate(frame(a[i - 1]), duration, code))) return
  }
  for (const n of b.slice(split)) {
    await preload(n)
    if (generation !== code) return
    if (!(await animate(convert(frame(n), n, false), duration, code))) return
    jump(n.id)
  }
  if (camera.x !== view.camera.x || camera.y !== view.camera.y || camera.z !== view.camera.z)
    if (!(await animate(camera, 480, code))) return
  flying = false
  app.changed()
}
app.fly = fly
function cross(c, dir) {
  const path = visualPath(),
    n = path.at(-1)
  if (dir < 1 && c.z < frame(n).z * 0.7 && (n?.via || (n?.parent && !isBoard(n)))) {
    const up = convert(c, n, false)
    jump(path.at(-2).id, up, path.slice(1, -1).map(via))
    return true
  }
  if (dir > 1) {
    for (const child of content(view.space).slice().reverse()) {
      if (
        !portal(child) ||
        (['gateway', 'reference'].includes(child.kind) &&
          !view.loops &&
          portalInfo(app.graph, child, path)?.index >= 0)
      )
        continue
      const v = convert(c, child, true)
      if (v.z > 0.05) preload(child)
      if (
        v.z >= frame(child).z * 0.9 &&
        Math.abs(v.x) < 800 &&
        Math.abs(v.y) < (800 * child.h) / child.w
      ) {
        if (isThought(stepNode(app.graph, child)) && Math.hypot(v.x, v.y) > 795) continue
        jump(stepNode(app.graph, child).id, v, [...path.slice(1).map(via), child.id])
        return true
      }
    }
  }
  return false
}
// After a sideward drag, pick the deepest frame under the center without
// moving the camera or losing the actual route through a linked project.
export function settlePan() {
  if (!mindGraph(app.graph)) return
  let c = view.camera
  const path = visualPath()
  while (path.length > 1 && isThought(path.at(-1)) && Math.hypot(c.x, c.y) > 796) {
    c = convert(c, path.pop(), false)
  }
  for (let i = 0; i < 64; i++) {
    const n = content(path.at(-1).id).find(
      (n) =>
        isThought(stepNode(app.graph, n)) &&
        !(
          ['gateway', 'reference'].includes(n.kind) &&
          !view.loops &&
          portalInfo(app.graph, n, path)?.index >= 0
        ) &&
        Math.hypot(c.x - n.x, c.y - n.y) < n.w * 0.492 &&
        (c.z * n.w) / 1600 >= frame(n).z * 0.9
    )
    if (!n) break
    c = convert(c, n, true)
    path.push(stepNode(app.graph, n))
  }
  if (c !== view.camera) jump(path.at(-1).id, c, path.slice(1).map(via))
}
export function zoom(factor, x = size().W / 2, y = size().H / 2, instant = false) {
  if (flying) interrupt()
  app.stopTour?.()
  const c = target || view.camera,
    focus = point(x, y, c)
  const z = clamp(c.z * factor, view.space === 'sea' ? 0.07 : 0.05, 1000000),
    k = z / c.z
  target = { x: math.anchor(c.x, focus.x, k), y: math.anchor(c.y, focus.y, k), z }
  if (instant) {
    cancelAnimationFrame(job)
    job = 0
    updateZoom(0, true)
  } else if (!job) {
    last = performance.now() - 8
    job = requestAnimationFrame(updateZoom)
  }
}
let last = 0
function updateZoom(now, instant = false) {
  job = 0
  if (!target) return
  const old = view.camera
  const remaining = Math.log(target.z / old.z)
  const dt = clamp(now - last, 4, 32)
  last = now
  const f =
    instant || Math.abs(remaining) < 0.001
      ? 1
      : Math.min(1 - Math.exp(-dt / 47), (dt * 0.008) / Math.abs(remaining))
  const c = interpolate(old, target, f)
  view.camera = c
  const before = visualPath().at(-1)
  const inward = remaining > 0
  if (cross(c, c.z / old.z)) target = convert(target, inward ? visualPath().at(-1) : before, inward)
  if (f === 1) {
    target = null
    if (!instant) settlePan()
  } else job = requestAnimationFrame(updateZoom)
  invalidate()
}
