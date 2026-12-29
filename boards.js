// Canvases share the graph and log. Only ownership is a tree. A reference
// names an object and owns its placement, never its source's children.
import { add, ensure, home, id, validCamera } from './core.js'
import { routeOf, via } from './paths.js'

export const isBoard = (n) => n?.kind === 'canvas' && n.parent === 'sea'
export const boards = (g) => [g.get('sea'), ...g.children('sea').filter(isBoard)]
export const surface = (g, v) => {
  const n = g.get(v.chain?.[0]) || g.path(v.space)[1]
  return isBoard(n) ? n.id : 'sea'
}
export const atHome = (n) => ({ space: n.id, chain: n.id === 'sea' ? [] : [n.id], camera: home() })
export function position(g, v) {
  return {
    space: v.space,
    chain: routeOf(g, v).slice(1).map(via),
    camera: { x: v.camera.x, y: v.camera.y, z: v.camera.z },
  }
}
export function restorable(g, v, board) {
  if (!v || !validCamera(v.camera) || !g.get(v.space) || !Array.isArray(v.chain)) return false
  const path = routeOf(g, v)
  return (
    surface(g, v) === board &&
    path.length === v.chain.length + 1 &&
    v.chain.every((k, i) => via(path[i + 1]) === k)
  )
}
export const createCanvas = (name, paper = 'ink') =>
  add('sea', 'canvas', name.trim().slice(0, 100) || 'Untitled', {
    w: 1600,
    h: 900,
    value: { paper },
  })
export const transferable = (n) => n && !['gateway', 'property', 'bookmark'].includes(n.kind)
export function original(g, n) {
  const seen = new Set()
  while (n?.kind === 'reference' || n?.kind === 'gateway') {
    if (seen.has(n.id)) return null
    seen.add(n.id)
    n = g.get(n.value.target)
  }
  return n
}
const ratio = (n) => (n.id === 'sea' || isBoard(n) ? 9 / 16 : n.h / n.w)
export function sizeFor(n, z = 1) {
  const r = ratio(n),
    w = Math.min(386, 278 / r) / z
  return { w, h: w * r }
}
export function placement(g, parent, n, camera = home(), taken = []) {
  const { w, h } = sizeFor(n, camera.z)
  const list = [
    ...(['reading', 'briefing'].includes(g.get(parent)?.value?.layout)
      ? [{ x: 0, y: 0, w: 1280, h: 670 }]
      : []),
    ...g.children(parent).filter((m) => transferable(m) && !isBoard(m) && !m.hidden),
    ...taken,
  ]
  const test = (x, y) =>
    !list.some(
      (m) =>
        Math.abs(m.x - x) < (m.w + w) / 2 + 22 / camera.z &&
        Math.abs(m.y - y) < (m.h + h) / 2 + 28 / camera.z
    )
  const offsets = [[0, 0]]
  for (let ring = 1; ring < 14; ring++) {
    for (let y = -ring; y <= ring; y++)
      for (let x = -ring; x <= ring; x++)
        if (Math.max(Math.abs(x), Math.abs(y)) === ring) offsets.push([x, y])
  }
  offsets.sort(([x, y], [a, b]) => x * x + y * y - a * a - b * b)
  for (const [a, b] of offsets) {
    const x = camera.x + a * (w + 54 / camera.z),
      y = camera.y + b * (h + 64 / camera.z)
    if (test(x, y)) return { x, y, w, h }
  }
  return { x: camera.x, y: camera.y, w, h }
}
export function linkOp(g, source, destination, spot) {
  const target = original(g, g.get(source))
  ensure(transferable(target) && g.get(destination), 'Select an existing object and destination')
  ensure(target.id !== destination, 'Choose a different destination')
  return add(destination, 'reference', target.name, { ...spot, value: { target: target.id } })
}

// Re-key every owned object, including dynamic properties. External references
// remain explicit links when duplicating a board. A frozen copy detaches them.
export function copyOps(g, source, destination, spot, { duplicate = false } = {}) {
  const root = duplicate ? g.get(source) : original(g, g.get(source))
  ensure(transferable(root) && g.get(destination), 'The source or destination is missing')
  const order = [root],
    mapping = new Map([[root.id, id()]])
  // Traverse ownership first. Expand each external placement at most once
  // and point repeated placements at that local copy. Ownership stays acyclic.
  function children(n) {
    if (n.kind === 'reference' || n.kind === 'gateway') return
    for (const c of g.children(n.id)) {
      if (
        isBoard(c) ||
        c.kind === 'bookmark' ||
        c.value?.format === 'infinite-canvas/story-1' ||
        c.id.startsWith('context-')
      )
        continue
      ensure(order.length < 9999, 'Choose a smaller branch to copy')
      if (mapping.has(c.id)) {
        const alias = id()
        mapping.set(alias, id())
        order.push({
          id: alias,
          kind: 'reference',
          name: c.name,
          value: { target: c.id },
          x: c.x,
          y: c.y,
          w: c.w,
          h: c.h,
          parent: n.id,
        })
      } else {
        mapping.set(c.id, id())
        order.push(c)
      }
    }
  }
  for (const n of order) children(n)
  if (!duplicate)
    for (let j = 0; j < order.length; j++) {
      const ref = order[j]
      if (ref.kind !== 'reference') continue
      const t = original(g, ref)
      if (!t || mapping.has(t.id)) continue
      mapping.set(t.id, mapping.get(ref.id))
      const { x, y, w, h, parent, order: z } = ref
      const copy = { ...t, x, y, w, h, parent, order: z || 0 }
      if (isBoard(t)) copy.wasBoard = true
      if (ref.value?.slot != null && t.value && typeof t.value === 'object')
        copy.value = { ...t.value, slot: ref.value.slot, reading: ref.value.reading }
      if (t.kind === 'stroke') {
        const k = w / t.w
        copy.points = t.points.map(([a, b, ...rest]) => [a * k, b * k, ...rest])
        copy.size = t.size * k
      }
      if (t.kind === 'text' && t.size) copy.size = (t.size * w) / t.w
      order[j] = copy
      const start = order.length
      children(copy)
      for (let i = start; i < order.length; i++) children(order[i])
    }
  const ops = []
  for (const n of order) {
    const data = structuredClone(n)
    for (const field of ['id', 'version', 'generated', 'via', 'displacedFrom']) delete data[field]
    if (n.generated) data.locked = false
    data.parent = n === root ? destination : mapping.get(n.parent)
    if (n.kind === 'thought') data.kind = 'imprint'
    if (n.id === 'sea' || isBoard(n) || n.wasBoard) {
      delete data.wasBoard
      data.kind = duplicate ? 'canvas' : 'space'
      if (n.id === 'sea' && n.theme === 'mind') data.theme = 'navy'
      if (!duplicate) data.theme = n.value?.paper === 'paper' ? 'paper' : 'navy'
      if (!duplicate && ['reading', 'briefing'].includes(n.value?.layout)) {
        data.value.head = structuredClone(g.get('sea').value)
        data.value.frozen = true
      }
    }
    if (n.kind === 'gateway' || n.kind === 'reference' || n.kind === 'monitor') {
      const target = original(g, g.get(n.value.target)),
        local = mapping.get(target?.id)
      if (n.kind === 'gateway' || (!duplicate && !local)) {
        if (!target) {
          data.kind = 'text'
          data.value = 'Source missing'
          data.color = '#ce8053'
        } else if (target.kind === 'thought' || target.kind === 'imprint') {
          data.kind = 'imprint'
          data.value = { ...structuredClone(target.value), links: [] }
          data.name = target.name
        } else if (target.id === 'sea' || isBoard(target)) {
          data.kind = 'text'
          data.value = target.name
          data.color = '#539b85'
        } else {
          const placed = { x: n.x, y: n.y, w: n.w, h: n.h, parent: data.parent }
          Object.assign(data, structuredClone(target), placed)
          delete data.generated
          delete data.id
          delete data.version
        }
      } else if (local) data.value.target = local
    }
    if (data.kind === 'imprint') {
      data.value.links = (data.value.links || [])
        .filter((e) => mapping.has(e.to))
        .map((e) => ({ ...e, to: mapping.get(e.to) }))
    }
    if (n === root) {
      const scale = spot.w / n.w
      if (n.kind === 'stroke') {
        data.points = n.points.map(([x, y, ...extra]) => [x * scale, y * scale, ...extra])
      }
      if (n.size) data.size = n.size * scale
      Object.assign(data, spot, {
        order: Date.now(),
        locked: false,
        hidden: false,
        name: (n.name + ' · Copy').slice(0, 155),
      })
      data.copiedFrom = { id: n.id, at: Date.now() }
    }
    ops.push({ op: 'add', id: mapping.get(n.id), data })
  }
  return ops
}
export function transfer(g, keys, destination, mode, camera = home()) {
  ensure(['copy', 'link'].includes(mode), 'Use copy or link')
  const ops = [],
    placed = []
  for (const key of new Set(keys)) {
    const target = original(g, g.get(key))
    ensure(target, 'Source unavailable')
    const spot = placement(g, destination, target, camera, placed)
    const batch =
      mode === 'link' ? [linkOp(g, key, destination, spot)] : copyOps(g, key, destination, spot)
    placed.push(batch[0].data)
    ops.push(...batch)
  }
  ensure(ops.length && ops.length <= 10000, 'Choose between 1 and 10,000 owned objects')
  return ops
}
export function inbound(g, key) {
  return [...g.nodes.values()].filter((n) => n.kind === 'reference' && n.value.target === key)
}
export function remapNode(n, keys) {
  const data = structuredClone(n)
  delete data.id
  delete data.version
  data.parent = keys.get(n.parent)
  if (['reference', 'monitor', 'gateway'].includes(n.kind))
    data.value.target = keys.get(n.value.target) || n.value.target
  if (n.value?.links && Array.isArray(n.value.links))
    data.value.links = n.value.links.map((e) => ({ ...e, to: keys.get(e.to) || e.to }))
  if (n.kind === 'bookmark' && n.value.chain)
    data.value.chain = n.value.chain.map((k) => keys.get(k) || k)
  if (n.value?.format === 'infinite-canvas/story-1')
    for (const f of data.value.frames) {
      f.space = keys.get(f.space) || f.space
      if (f.chain) f.chain = f.chain.map((k) => keys.get(k) || k)
    }
  return data
}

// Stable cells leave room for the source excerpt beside the nested map.
// All text comes from the same resolved object that opens on entry.
export function notePlacement(i, target) {
  return {
    x: i % 2 ? 82 : -565,
    y: -120 + Math.floor(i / 2) * 174,
    w: 96,
    h: 96,
    value: { target: target.id, slot: i + 1, reading: true },
  }
}
export function readingOps(g, name, ids) {
  const links = [...new Set(ids.map((k) => original(g, g.get(k))))]
  ensure(
    links.length &&
      links.length <= 6 &&
      links.every((n) => ['imprint', 'thought'].includes(n?.kind)),
    'Choose one to six research records'
  )
  const board = createCanvas(name, 'paper')
  board.data.value.layout = 'reading'
  return [board, ...links.map((n, i) => add(board.id, 'reference', n.name, notePlacement(i, n)))]
}

// Source history is deliberately kept in session memory. Ignore layout,
// gateway placement and user ink, which have their own revision history.
export function sourceChanges(before, after, at) {
  const out = []
  const records = (g) =>
    [...g.nodes.values()].filter(
      (n) => n.generated && n.kind === 'thought' && n.value?.role !== 'relation'
    )
  for (const n of records(after)) {
    const old = before.get(n.id)
    let change
    if (!old) change = 'Added'
    else if (old.name !== n.name) change = 'Renamed'
    else {
      const a = old.value,
        b = n.value
      for (const field of ['state', 'tier', 'metric', 'detail', 'more', 'counts', 'links']) {
        const l = a[field],
          r = b[field]
        if (l === r) continue
        if (field === 'links') {
          const stable = (xs) =>
            (xs || [])
              .map((e) => JSON.stringify(e))
              .sort()
              .join('\n')
          if (stable(l) === stable(r)) continue
        } else if (JSON.stringify(l) === JSON.stringify(r)) continue
        change =
          ['state', 'tier', 'metric'].includes(field) && l != null && r != null
            ? String(l).slice(0, 60) + ' → ' + String(r).slice(0, 60)
            : field === 'links'
              ? 'Connections changed'
              : field === 'counts'
                ? 'Totals changed'
                : 'Updated'
        break
      }
    }
    if (change) out.push({ at, id: n.id, name: n.name, change })
  }
  for (const n of records(before))
    if (!after.get(n.id)) out.push({ at, id: n.id, name: n.name, change: 'Removed' })
  return out
}
