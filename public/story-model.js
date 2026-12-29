import { convert, add, ensure, id, validCamera, home } from './core.js'
import { routeOf, via } from './paths.js'
import { mindGraph } from './neural.js'
export const format = 'infinite-canvas/story-1'
export const stories = (g) =>
  g
    .children('sea')
    .filter(
      (n) => n.kind === 'property' && n.value?.format === format && Array.isArray(n.value.frames)
    )
export function capture(graph, view, overrides = {}) {
  const { space, camera } = view
  return {
    key: id(),
    title: graph.get(space).name,
    space,
    camera: { x: camera.x, y: camera.y, z: camera.z },
    chain:
      mindGraph(graph) || view.chain?.length || graph.path(view.space)[1]?.kind === 'canvas'
        ? routeOf(graph, view).slice(1).map(via)
        : null,
    notes: '',
    seconds: 6,
    ...overrides,
  }
}
export function locate(graph, f) {
  if (!f || !validCamera(f.camera) || !graph.get(f.space)) return false
  if (f.chain != null) {
    if (!Array.isArray(f.chain) || f.chain.length >= 10000) return false
    const path = routeOf(graph, f)
    if (path.length !== f.chain.length + 1 || f.chain.some((key, i) => via(path[i + 1]) !== key))
      return false
  }
  return true
}
export function cleanStory(data, graph) {
  ensure(
    data?.format === format && Array.isArray(data.frames) && data.frames.length <= 400,
    'Use a canvas story with up to 400 frames'
  )
  const keys = new Set()
  const frames = data.frames.map((f) => {
    ensure(
      validCamera(f?.camera) && typeof f.space === 'string' && (!graph || locate(graph, f)),
      'Missing or invalid frame destination'
    )
    const key =
      typeof f.key === 'string' && /^[\w-]{1,90}$/.test(f.key) && !keys.has(f.key) ? f.key : id()
    keys.add(key)
    const { x, y, z } = f.camera
    return {
      key,
      title: String(f.title || 'Frame').slice(0, 160),
      space: f.space,
      chain: Array.isArray(f.chain) ? f.chain : null,
      camera: { x, y, z },
      notes: String(f.notes || '').slice(0, 8000),
      seconds: Math.max(1, Math.min(3600, Math.round(Number(f.seconds) || 6))),
      overview: !!f.overview,
      prompt: String(f.prompt || '').slice(0, 300),
      choices: Array.isArray(f.choices)
        ? f.choices.slice(0, 8).map((x) => String(x).slice(0, 80))
        : [],
      answer: Number.isInteger(f.answer) ? f.answer : -1,
    }
  })
  return {
    format,
    title: String(data.title || 'Untitled story').slice(0, 100),
    frames,
    loop: !!data.loop,
    accent: /^#[a-f\d]{6}$/i.test(data.accent) ? data.accent : '#edc786',
    brand: String(data.brand || '').slice(0, 50),
    captions: data.captions !== false,
  }
}
export function saveStory(data, existing) {
  const value = cleanStory(data)
  return existing
    ? {
        op: 'set',
        id: existing.id,
        ifVersion: existing.version,
        data: { value, name: value.title },
      }
    : add('sea', 'property', value.title, { value })
}
export function moveFrame(frames, from, to) {
  ensure(frames[from] && frames[to], 'Unknown frame')
  const copy = frames.slice()
  copy.splice(to, 0, ...copy.splice(from, 1))
  return copy
}
export function fitFrame(a, b) {
  const w = Math.abs(b.x - a.x),
    h = Math.abs(b.y - a.y)
  const camera = {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: Math.min((870 * 16) / 9 / w, 870 / h),
  }
  ensure(validCamera(camera), 'Draw a larger frame')
  return camera
}
export function outlineOps(graph, view, title, rows) {
  ensure(rows.length && rows.length <= 200, 'Provide 1–200 topics')
  const ops = [],
    frames = [],
    z = view.camera.z
  const block = add(view.space, 'space', title.slice(0, 120), {
    x: view.camera.x,
    y: view.camera.y,
    w: 360 / z,
    h: 202.5 / z,
    theme: 'navy',
  })
  ops.push(block)
  const cols = Math.ceil(Math.sqrt(rows.length)),
    height = Math.ceil(rows.length / cols)
  const cell = Math.min(1440 / cols, ((765 / height) * 16) / 9)
  const path =
    mindGraph(graph) || view.chain?.length || graph.path(view.space)[1]?.kind === 'canvas'
      ? routeOf(graph, view).slice(1).map(via).concat(block.id)
      : null
  for (const [i, row] of rows.entries()) {
    const name = String(row.title || 'Topic ' + (i + 1)).slice(0, 140)
    const topic = add(block.id, 'space', name, {
      x: ((i % cols) - (cols - 1) / 2) * cell,
      y: ((Math.floor(i / cols) - (height - 1) / 2) * cell * 9) / 16,
      w: cell * 0.93,
      h: (cell * 0.93 * 9) / 16,
    })
    ops.push(topic)
    const lines = []
    for (const word of String(row.body || '')
      .trim()
      .split(/\s+/)) {
      if (lines.length && lines.at(-1).length + word.length < 54)
        lines[lines.length - 1] += ' ' + word
      else if (word) lines.push(word)
    }
    const text = (str, y, size, color, heading = false) =>
      add(topic.id, 'text', str.slice(0, 90), {
        value: str,
        format: 'topic',
        heading,
        y,
        w: 1320,
        h: size * 1.27 * str.split('\n').length,
        size,
        color,
      })
    ops.push(text(name, lines.length ? -280 : 0, 83, '#173e3a', true))
    if (lines.length)
      ops.push(text(lines.slice(0, 10).join('\n').slice(0, 6000), 71, 43, '#27413e'))
    frames.push({
      key: id(),
      space: topic.id,
      chain: path?.concat(topic.id),
      camera: home(),
      title: name,
      notes: String(row.notes || '') + (lines.length > 10 ? '\n' + row.body : ''),
    })
  }
  return { ops, data: { format, title, frames } }
}

// Express a camera in a sibling's coordinates through the lowest shared
// aperture. The path comparison uses placements even for a repeated object.
export function relativeFrame(graph, from, to) {
  const a = routeOf(graph, from),
    b = routeOf(graph, to)
  let i = 1
  while (a[i] && b[i] && via(a[i]) === via(b[i])) i++
  let c = from.camera
  for (let j = a.length - 1; j >= i; j--) c = convert(c, a[j], false)
  for (let j = i; j < b.length; j++) c = convert(c, b[j], true)
  return c
}
