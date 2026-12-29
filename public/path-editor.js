import { app } from './connection.js'
import { view, pixel, size } from './paint.js'
import { interrupt } from './navigation.js'
import { locate, relativeFrame } from './story-model.js'
import { clamp } from './core.js'

// The handles live outside the artwork. Their coordinates are recomputed
// from the saved routes, so pan and zoom cannot change a presentation.
export function pathEditor(select, save) {
  const layer = document.createElement('div')
  layer.id = 'storyPath'
  layer.hidden = true
  document.querySelector('#hud').before(layer)
  let data, selected, owner, drag
  let lastStamp
  function paint() {
    if (!data || drag) return
    const stamp = [
      view.space,
      view.chain,
      view.camera.x,
      view.camera.y,
      view.camera.z,
      innerWidth,
      innerHeight,
      app.graph.rev,
    ].join('|')
    if (stamp === lastStamp) return
    lastStamp = stamp
    const { W, H, scale } = size(),
      k = view.camera.z * scale
    const boxes = [],
      trail = []
    for (const [i, f] of data.frames.entries()) {
      if (!locate(app.graph, f)) continue
      const c = relativeFrame(app.graph, f, view)
      const { x, y } = pixel(c)
      const h = (870 * k) / c.z,
        w = (h * 16) / 9
      if (
        !Number.isFinite(x + y + h) ||
        w > W * 90 ||
        w < 0.2 ||
        x + w / 2 < 0 ||
        x - w / 2 > W ||
        y + h / 2 < 0 ||
        y - h / 2 > H
      )
        continue
      const active = i === selected
      trail.push([x, y])
      const box = document.createElement('div')
      box.dataset.box = i
      box.classList.toggle('chosen', active)
      box.style.cssText =
        'width:' + w + 'px;height:' + h + 'px;left:' + (x - w / 2) + 'px;top:' + (y - h / 2) + 'px'
      const tag = document.createElement('button')
      tag.textContent = i + 1
      tag.title = f.title + ' · Click to visit, drag to move'
      tag.setAttribute('aria-label', tag.title)
      tag.className = 'frameHandle'
      tag.style.left = clamp(0, 5 - x + w / 2, W - 40 - x + w / 2) + 'px'
      tag.style.top = clamp(0, 58 - y + h / 2, H - 60 - y + h / 2) + 'px'
      box.append(tag)
      if (active && w > 30) {
        const corner = document.createElement('button')
        corner.className = 'frameResize'
        corner.title = 'Drag to resize frame'
        box.append(corner)
      }
      box.onpointerdown = (e) => {
        const btn = e.target.closest('button')
        if (!btn) return
        interrupt()
        e.preventDefault()
        btn.setPointerCapture(e.pointerId)
        drag = {
          x: e.clientX,
          y: e.clientY,
          resize: btn.classList.contains('frameResize'),
          original: f.camera,
        }
      }
      box.onpointermove = (e) => {
        if (!drag || !e.target.hasPointerCapture(e.pointerId)) return
        const dx = e.clientX - drag.x,
          dy = e.clientY - drag.y
        if (Math.hypot(dx, dy) < 4 && !drag.moved) return
        drag.moved = true
        const factor = drag.resize ? clamp(1 + (dx * w + dy * h) / (w * w + h * h), 0.08, 25) : 1
        const original = drag.original
        const delta = c.z / (k * original.z)
        const X = drag.resize ? (w * (factor - 1)) / 2 : dx,
          Y = drag.resize ? (h * (factor - 1)) / 2 : dy
        f.camera = { x: original.x + X * delta, y: original.y + Y * delta, z: original.z / factor }
        box.style.width = w * factor + 'px'
        box.style.height = h * factor + 'px'
        if (!drag.resize) box.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'
      }
      box.onpointerup = () => {
        if (!drag) return
        const moved = drag.moved
        drag = null
        if (moved) save(data, owner, i)
        else select(i)
      }
      box.onpointercancel = () => {
        if (drag) f.camera = drag.original
        drag = null
        lastStamp = null
        paint()
      }
      boxes.push(box)
    }
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    const line = document.createElementNS(svg.namespaceURI, 'polyline')
    line.setAttribute('points', trail.map((p) => p.join(',')).join(' '))
    svg.append(line)
    layer.replaceChildren(svg, ...boxes)
  }
  return (value, i, node) => {
    lastStamp = null
    data = value
    selected = i
    owner = node
    layer.hidden = !data
    app.pathPaint = data ? paint : null
    if (data) paint()
    else {
      drag = null
      layer.replaceChildren()
    }
  }
}
