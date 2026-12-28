import { math, clamp, home, convert } from './core.js'
import { app } from './connection.js'
import { view, content, portal, preload, point, pixel, size, invalidate } from './paint.js'
export let flying = false
let generation = 0,
  target,
  job
export function interrupt() {
  generation++
  flying = false
  target = null
  cancelAnimationFrame(job)
  app.stopTour?.()
}
export function frame(n) {
  if (!n?.parent) return home()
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
export function jump(id, camera = frame(app.graph.get(id))) {
  view.space = id
  view.camera = camera
  view.selected = null
  view.preview = null
  app.changed()
  invalidate()
}
const ease = (t) => t * t * (3 - 2 * t)
function animate(to, duration, code) {
  const a = view.camera
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) duration = 1
  return new Promise((resolve) => {
    const start = performance.now()
    function tick(now) {
      if (code !== generation) return resolve(false)
      const t = ease(clamp((now - start) / duration, 0, 1))
      const z = a.z * Math.pow(to.z / a.z, t)
      const r = Math.abs(to.z - a.z) < 1e-6 ? t : (1 / z - 1 / a.z) / (1 / to.z - 1 / a.z)
      view.camera = { x: a.x + (to.x - a.x) * r, y: a.y + (to.y - a.y) * r, z }
      invalidate()
      if (t === 1) resolve(true)
      else requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}
export async function fly(id, camera, tour = false) {
  if (!app.graph.get(id)) return
  if (!tour) interrupt()
  camera ??= frame(app.graph.get(id))
  const code = ++generation
  flying = true
  view.selected = null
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
  const n = app.graph.get(view.space)
  if (dir < 1 && c.z < frame(n).z * 0.7 && n?.parent) {
    const up = convert(c, n, false)
    jump(n.parent, up)
    return true
  }
  if (dir > 1) {
    for (const child of content(view.space).slice().reverse()) {
      if (!portal(child)) continue
      const v = convert(c, child, true)
      if (v.z > 0.05) preload(child)
      if (
        v.z >= frame(child).z * 0.9 &&
        Math.abs(v.x) < 800 &&
        Math.abs(v.y) < (800 * child.h) / child.w
      ) {
        jump(child.id, v)
        return true
      }
    }
  }
  return false
}
export function zoom(factor, x = size().W / 2, y = size().H / 2, instant = false) {
  if (flying) interrupt()
  app.stopTour?.()
  const c = target || view.camera,
    focus = point(x, y, c)
  const z = clamp(c.z * factor, view.space === 'sea' ? 0.07 : 0.05, 1000000),
    k = z / c.z
  target = { x: math.anchor(c.x, focus.x, k), y: math.anchor(c.y, focus.y, k), z }
  cancelAnimationFrame(job)
  function update() {
    if (!target) return
    const old = view.camera
    const f = instant || Math.abs(Math.log(target.z / old.z)) < 0.001 ? 1 : 0.32
    const z = old.z * Math.pow(target.z / old.z, f)
    const r =
      Math.abs(old.z - target.z) < 1e-10 ? f : (1 / z - 1 / old.z) / (1 / target.z - 1 / old.z)
    const c = {
      x: old.x + r * (target.x - old.x),
      y: old.y + r * (target.y - old.y),
      z,
    }
    view.camera = c
    const before = app.graph.get(view.space)
    if (cross(c, k)) target = convert(target, k > 1 ? app.graph.get(view.space) : before, k > 1)
    if (f === 1) target = null
    else job = requestAnimationFrame(update)
    invalidate()
  }
  update()
}
