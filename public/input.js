import { add, stroke, clamp } from './core.js'
import { app, commit } from './connection.js'
import { canvas, content, view, point, pixel, size, invalidate, portal } from './paint.js'
import { interrupt, zoom, fly, enter, settlePan } from './navigation.js'
import { $, btn, icon, askName, toast } from './ui.js'
export const tool = {
  name: 'hand',
  color: '#ed533e',
  size: 5,
  brush: 'ink',
  shape: 'rect',
  filled: false,
}
const tools = [
  ['select', 'mouse-pointer-2', 'Select (V)'],
  ['hand', 'hand', 'Pan (H)'],
  null,
  ['draw', 'pencil', 'Draw (B)'],
  ['erase', 'eraser', 'Erase object (E)'],
  ['shape', 'shapes', 'Shape (R)'],
  ['text', 'type', 'Text (T)'],
  ['image', 'image-plus', 'Add image (I)'],
  null,
  ['space', 'orbit', 'New portal (P)'],
  ['color', null, 'Color and size'],
]
export function choose(name) {
  interrupt()
  if (name === 'image') return $('importImage').click()
  if (name === 'color' && !['draw', 'text', 'shape'].includes(tool.name)) name = 'draw'
  if (name !== 'color') tool.name = name
  view.selected = null
  app.selected?.(null)
  canvas.style.cursor = { hand: 'grab', select: 'default', text: 'text' }[tool.name] || 'crosshair'
  $('tools').innerHTML = tools
    .map((t) =>
      t
        ? btn(
            'tool:' + t[0],
            t[1],
            t[2],
            t[1] ? '' : '<span id="colorDot"></span>',
            t[0] === tool.name ? 'active' : ''
          )
        : '<s></s>'
    )
    .join('')
  $('colorDot').style.background = tool.color
  const o = $('options')
  o.hidden = !['draw', 'shape', 'text'].includes(tool.name)
  if (!o.hidden) {
    const opts =
      tool.name === 'draw'
        ? [
            ['ink', 'pencil', 'Ink'],
            ['pen', 'pen-tool', 'Pressure pen'],
            ['marker', 'highlighter', 'Marker'],
          ]
        : tool.name === 'shape'
          ? [
              ['rect', 'square', 'Rectangle'],
              ['circle', 'circle', 'Ellipse'],
              ['filled', 'paint-bucket', 'Fill'],
            ]
          : []
    o.innerHTML =
      opts
        .map(([k, i, t]) =>
          btn(
            'setopt:' + k,
            i,
            t,
            '',
            tool.brush === k || tool.shape === k || (k === 'filled' && tool.filled) ? 'active' : ''
          )
        )
        .join('') +
      '<input id="color" type="color" title="Color" value="' +
      tool.color +
      '"><input id="size" aria-label="Brush width" type="range" min="1" max="64" value="' +
      tool.size +
      '"><small>' +
      tool.size +
      '</small>'
    $('color').oninput = (e) => {
      tool.color = e.target.value
      $('colorDot').style.background = tool.color
    }
    $('size').oninput = (e) => {
      tool.size = +e.target.value
      o.querySelector('small').textContent = tool.size
    }
  }
  invalidate()
}
export function setOption(k) {
  if (k === 'filled') tool.filled = !tool.filled
  else if (tool.name === 'draw') tool.brush = k
  else tool.shape = k
  choose(tool.name)
}
function hit(p) {
  if (tool.name === 'hand' && view.labels?.length && !view.focus) {
    const { x, y } = pixel(p)
    const label = view.labels.find(
      (b) =>
        Math.abs(x - b.x) <= b.w / 2 &&
        Math.abs(y - b.y) <= b.h / 2 &&
        app.graph.get(b.id)?.parent === view.space
    )
    if (label) return app.graph.get(label.id)
  }
  const pad = 7 / (size().scale * view.camera.z)
  return content(view.space)
    .slice()
    .reverse()
    .find((n) => {
      if (n.locked && (!n.generated || tool.name !== 'hand')) return false
      if (
        ['reference', 'imprint'].includes(n.kind) &&
        n.value.slot > 0 &&
        p.x >= n.x - 60 &&
        p.x <= (n.value.reading ? n.x + 553 : 646) &&
        Math.abs(p.y - n.y) < 73
      )
        return true
      if (n.generated && Math.hypot(p.x - n.x, p.y - n.y) > n.w * 0.5) return false
      const dx = p.x - n.x,
        dy = p.y - n.y
      if (Math.abs(dx) > n.w / 2 + pad || Math.abs(dy) > n.h / 2 + pad) return false
      if (n.kind !== 'stroke') return true
      return n.points.some(([x, y], i) => {
        const [a, b] = n.points[Math.max(0, i - 1)],
          u = x - a,
          v = y - b
        const f = clamp(((dx - a) * u + (dy - b) * v) / (u * u + v * v || 1), 0, 1)
        return Math.hypot(dx - a - u * f, dy - b - v * f) < pad + n.size
      })
    })
}
export async function newObject(kind, p, w, h) {
  const s = size().scale * view.camera.z
  askName(
    kind === 'text' ? 'Add text' : 'Create portal',
    kind === 'text' ? '' : 'Untitled world',
    async (name) => {
      const isText = kind === 'text',
        font = (tool.size * 2 + 22) / s
      const op = add(view.space, kind, name, {
        ...p,
        w: isText ? font * Math.max(1, name.length * 0.63) : w || 260 / s,
        h: isText ? font * 1.3 : h || 146 / s,
        ...(isText ? { color: tool.color, value: name, size: font } : {}),
      })
      if (await commit([op], 'Create ' + name)) {
        choose('hand')
        if (!isText) fly(op.id)
      }
    }
  )
}
const fingers = new Map()
let drag,
  pinch,
  space = false
function pinchData() {
  const [a, b] = [...fingers.values()]
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }
}
export function bindInput() {
  addEventListener('keydown', (e) => {
    if (e.code === 'Space' && e.target === document.body) {
      e.preventDefault()
      space = true
    }
  })
  addEventListener('keyup', (e) => {
    if (e.code === 'Space') space = false
  })
  addEventListener('blur', () => {
    space = false
    drag = null
    fingers.clear()
    view.preview = null
    invalidate()
  })
  const scroll = (e) => {
    e.preventDefault()
    zoom(
      Math.exp(-clamp(e.deltaY * (e.deltaMode ? 18 : 1) * (e.ctrlKey ? 0.009 : 0.0028), -0.7, 0.7)),
      e.clientX,
      e.clientY
    )
  }
  canvas.addEventListener('wheel', scroll, { passive: false })
  $('pins').addEventListener('wheel', scroll, { passive: false })
  canvas.onpointerdown = (e) => {
    if (!app.ready) return
    interrupt()
    canvas.setPointerCapture(e.pointerId)
    const x = e.clientX,
      y = e.clientY,
      p = point(x, y)
    fingers.set(e.pointerId, { x, y })
    if (fingers.size > 1) {
      drag = null
      pinch = pinchData()
      view.preview = null
      invalidate()
      return
    }
    const mode = space || e.button === 1 ? 'hand' : tool.name
    const obj = hit(p)
    const selected = app.graph.get(view.selected),
      s = size().scale * view.camera.z
    drag = {
      name: mode,
      shortcut: mode === 'hand' ? app.spoke?.(obj, x, y)?.row.id : null,
      x,
      y,
      p,
      obj,
      points: [[p.x, p.y, e.pressure]],
      cam: { ...view.camera },
      s,
    }
    if (mode === 'select') {
      if (
        selected &&
        !selected.locked &&
        Math.hypot(selected.x + selected.w / 2 - p.x, selected.y + selected.h / 2 - p.y) < 18 / s
      ) {
        drag.obj = selected
        drag.resize = true
      }
      app.selected(drag.obj?.id)
    } else if (mode === 'hand') canvas.style.cursor = 'grabbing'
    if (mode === 'erase') drag.ids = new Set(obj ? [obj.id] : [])
  }
  canvas.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) {
      if (app.hover && tool.name === 'hand' && !drag && e.pointerType === 'mouse') {
        const pos = point(e.clientX, e.clientY)
        const n = hit(pos)
        const line = app.hover(n, pos, e)
        canvas.style.cursor = line ? 'pointer' : n && portal(n) ? 'zoom-in' : 'grab'
      }
      return
    }
    const x = e.clientX,
      y = e.clientY
    fingers.set(e.pointerId, { x, y })
    if (fingers.size >= 2) {
      const curr = pinchData()
      view.camera.x -= (curr.x - pinch.x) / (view.camera.z * size().scale)
      view.camera.y -= (curr.y - pinch.y) / (view.camera.z * size().scale)
      zoom(curr.d / pinch.d, curr.x, curr.y, true)
      pinch = curr
      return
    }
    if (!drag) return
    const { name, p, obj, s, cam } = drag
    const dx = (x - drag.x) / s,
      dy = (y - drag.y) / s
    if (Math.hypot(dx, dy) * s > 3) drag.moved = true
    if (name === 'hand' || (name === 'select' && !obj))
      view.camera = { ...cam, x: cam.x - dx, y: cam.y - dy }
    if (name === 'select' && obj && drag.moved) {
      view.preview = { ...obj, x: obj.x + dx, y: obj.y + dy }
      if (drag.resize) {
        const f = clamp((obj.w + dx * 2) / obj.w, 0.05, 50)
        view.preview = { ...obj, w: obj.w * f, h: obj.h * f }
        if (obj.size) view.preview.size = obj.size * f
        if (obj.points) view.preview.points = obj.points.map(([x, y, v]) => [x * f, y * f, v])
      }
    }
    if (name === 'erase') {
      const o = hit(point(x, y))
      if (o) drag.ids.add(o.id)
    }
    if (name === 'draw' && drag.points.length < 20000) {
      const q = point(x, y)
      drag.points.push([q.x, q.y, e.pressure])
      view.preview = {
        ...stroke(view.space, drag.points, tool.color, tool.size / s, tool.brush).data,
      }
    }
    if (name === 'shape' || name === 'space') {
      view.preview = {
        kind: name === 'space' ? 'rect' : tool.shape,
        parent: view.space,
        x: p.x + dx / 2,
        y: p.y + dy / 2,
        w: Math.max(Math.abs(dx), 1 / s),
        h: Math.max(Math.abs(dy), 1 / s),
        color: name === 'space' ? '#2858f5' : tool.color,
        size: tool.size / s,
        filled: tool.filled,
      }
    }
    invalidate()
  }
  canvas.onpointercancel = (e) => {
    fingers.delete(e.pointerId)
    drag = null
    view.preview = null
    invalidate()
  }
  canvas.onpointerup = async (e) => {
    fingers.delete(e.pointerId)
    if (!drag) return
    const d = drag,
      { name, s, obj, p } = d,
      prev = view.preview
    drag = null
    view.preview = null
    if (name === 'hand') {
      canvas.style.cursor = 'grab'
      if (d.moved) settlePan()
      if (!d.moved) {
        const owner = app.graph.get(view.space),
          current = owner.kind === 'monitor' ? app.graph.get(owner.value?.target) : owner
        if (
          current?.kind === 'app' &&
          p.y >= 243 &&
          p.y <= 391 &&
          Math.abs(p.x) < 698 &&
          Math.abs(p.x) > 34
        )
          app.control(current, p.x > 0 ? 1 : 0)
        else if (d.shortcut) fly(d.shortcut)
        else if (obj && portal(obj)) enter(obj, e.shiftKey)
        else if (obj?.kind === 'reference' && !obj.generated) app.selected(obj.id)
        else if (!obj) app.pickBundle?.(p)
      }
    }
    if (name === 'select' && prev && obj)
      await commit(
        [{ op: 'set', id: obj.id, ifVersion: obj.version, data: prev }],
        d.resize ? 'Resize' : 'Move'
      )
    if (name === 'draw')
      await commit([stroke(view.space, d.points, tool.color, tool.size / s, tool.brush)], 'Draw')
    if (name === 'erase' && d.ids.size) app.remove([...d.ids])
    if (name === 'text') newObject('text', p)
    if (name === 'space')
      newObject(
        'space',
        d.moved ? { x: prev.x, y: prev.y } : p,
        d.moved ? prev.w : 0,
        d.moved ? prev.h : 0
      )
    if (name === 'shape')
      await commit(
        [
          add(
            view.space,
            tool.shape,
            tool.shape === 'circle' ? 'Ellipse' : 'Rectangle',
            d.moved
              ? prev
              : {
                  ...p,
                  w: 150 / s,
                  h: 100 / s,
                  size: tool.size / s,
                  color: tool.color,
                  filled: tool.filled,
                }
          ),
        ],
        'Add shape'
      )
    invalidate()
  }
  canvas.ondblclick = (e) => {
    if (tool.name === 'select') {
      const n = hit(point(e.clientX, e.clientY))
      if (n) enter(n, e.shiftKey)
    }
  }
}
