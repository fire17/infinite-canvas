// Scene and nonvisual properties share one graph. Maps are intentionally flat:
// a 30,000-level route must never recurse through the JavaScript stack.
export const id = () => crypto.randomUUID()
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const home = () => ({ x: 0, y: 0, z: 1 })
export const math = {
  local: (p, o, w) => ((p - o) * 1600) / w,
  outer: (p, o, w) => o + (p * w) / 1600,
  anchor: (c, f, s) => f + (c - f) / s,
  visible: (x, y, w, h, W, H) => x + w >= 0 && y + h >= 0 && x - w <= W && y - h <= H,
}
export function convert(c, n, enter) {
  const f = enter ? math.local : math.outer
  return { x: f(c.x, n.x, n.w), y: f(c.y, n.y, n.w), z: c.z * (enter ? n.w / 1600 : 1600 / n.w) }
}
export function seed() {
  const scene = (id, parent, name, x, y, w, art, extra = {}) => ({
    id,
    parent,
    name,
    kind: 'space',
    x,
    y,
    w,
    h: (w * 9) / 16,
    art,
    value: {},
    ...extra,
  })
  return {
    rev: 0,
    nodes: [
      scene('sea', null, 'Whalehaven', 0, 0, 1600, 'whale'),
      scene('light', 'sea', 'Lantern Room', 2, -212, 35, 'lantern'),
      scene('rail', 'light', 'Starline Express', -3, -67, 264, 'stars'),
      scene('tea', 'rail', 'Midnight Café', 86, -64, 110, 'cafe'),
      scene('return', 'tea', 'Whalehaven', 195, -8, 545, null, { link: 'sea' }),
      scene('deep', 'sea', 'Coral City', -224, 84, 28, 'reef'),
      scene('biologists', 'crew', 'Marine Biology', -105, -2, 196, 'lab', {
        value: { team: ['Botany', 'Telemetry', 'Coral ecology'] },
      }),
      scene('specimen', 'biologists', 'Field notes', 79, 320, 190, null, { theme: 'navy' }),
      {
        id: 'samples',
        parent: 'specimen',
        kind: 'chart',
        name: 'Coral observations',
        x: 0,
        y: 0,
        w: 630,
        h: 370,
        value: { unit: 'samples', data: [5, 12, 24, 16, 29, 31] },
      },
      scene('harbor', 'sea', 'Tide Station', 385, 208, 95, null, { theme: 'navy' }),
      {
        id: 'water',
        parent: 'harbor',
        name: 'Tide height · sample',
        kind: 'chart',
        x: -235,
        y: 0,
        w: 440,
        h: 280,
        value: {
          unit: 'm',
          data: [3, 4, 6, 5, 4, 3, 3.6, 4.1, 5, 6.2, 6, 5.7, 4.3, 3.4, 2.8],
          simulate: true,
        },
      },
      {
        id: 'wind',
        parent: 'harbor',
        name: 'Wind speed · sample',
        kind: 'chart',
        x: 235,
        y: 0,
        w: 440,
        h: 280,
        value: {
          unit: 'kn',
          data: [5, 2, 6, 8, 6, 7, 10, 12, 13, 8, 9, 10, 7, 11],
          simulate: true,
        },
      },
      {
        id: 'buoy',
        parent: 'water',
        name: 'Buoy 01',
        kind: 'text',
        x: 0,
        y: -295,
        w: 560,
        h: 90,
        color: '#212e4d',
        value: 'Buoy 01 · North Channel',
      },
      {
        id: 'crew',
        parent: 'deep',
        name: 'Research Lab',
        kind: 'building',
        x: 15,
        y: -113,
        w: 95,
        h: 95,
        value: { floors: 3, rooms: 4 },
      },
    ].map((n, i) => ({ ...n, order: i, version: 0 })),
  }
}
export function ensure(ok, msg) {
  if (!ok) throw new Error(msg)
}
export function validCamera(c) {
  return (
    c &&
    [c.x, c.y, c.z].every(Number.isFinite) &&
    Math.max(Math.abs(c.x), Math.abs(c.y)) < 1e12 &&
    c.z > 1e-10 &&
    c.z < 1e9
  )
}
export function validAsset(s) {
  return (
    typeof s === 'string' &&
    (/^[a-f0-9]{64}$/.test(s) || /^data:image\/(?:webp|png|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(s))
  )
}
export function check(n) {
  ensure(n && typeof n.id === 'string' && /^[\w-]{1,90}$/.test(n.id), 'Invalid node ID')
  ensure(
    n.id === 'sea' ? n.parent === null && n.kind === 'space' : typeof n.parent === 'string',
    'Keep one root'
  )
  ensure(
    typeof n.name === 'string' &&
      n.name.length <= 180 &&
      typeof n.kind === 'string' &&
      /^[\w-]{1,64}$/.test(n.kind),
    'Invalid node name or kind'
  )
  for (const k of ['x', 'y', 'w', 'h', 'order', 'angle', 'opacity', 'size'])
    if (k in n)
      ensure(
        Number.isFinite(n[k]) && Math.abs(n[k]) <= (k === 'order' ? Number.MAX_SAFE_INTEGER : 1e10),
        'Invalid ' + k
      )
  ensure(n.w > 0 && n.h > 0 && Number.isFinite(n.x) && Number.isFinite(n.y), 'Missing bounds')
  if (n.art)
    ensure(
      ['whale', 'lantern', 'stars', 'cafe', 'reef', 'lab'].includes(n.art) || validAsset(n.art),
      'Invalid art'
    )
  if (n.kind === 'image') ensure(validAsset(n.src), 'Invalid image')
  if (n.kind === 'stroke')
    ensure(
      Array.isArray(n.points) &&
        n.points.length > 0 &&
        n.points.length < 100001 &&
        n.points.every((p) => Array.isArray(p) && p.length >= 2 && p.every(Number.isFinite)),
      'Invalid stroke'
    )
  if (n.kind === 'chart')
    ensure(
      Array.isArray(n.value?.data) &&
        n.value.data.length > 0 &&
        n.value.data.length <= 8192 &&
        n.value.data.every(Number.isFinite),
      'Chart needs 1–8192 numbers'
    )
  if (n.kind === 'bookmark') ensure(validCamera(n.value), 'Invalid bookmark')
  if (n.kind === 'text')
    ensure(typeof n.value === 'string' && n.value.length < 10000, 'Invalid text')
  if (n.color !== undefined) ensure(/^#[a-f0-9]{6}$/i.test(n.color), 'Use a six-digit hex color')
  if (n.link)
    ensure(n.link === 'sea' && n.id !== 'sea', 'Only a return portal can link to the root')
  if (n.schema?.type)
    ensure(
      (Array.isArray(n.value) ? 'array' : typeof n.value) === n.schema.type,
      'Value violates assigned type'
    )
}
export class Graph {
  constructor(snapshot = seed()) {
    this.nodes = new Map()
    this.byParent = new Map()
    this.sorted = new Map()
    this.rev = snapshot.rev
    for (const n of snapshot.nodes) {
      check(n)
      ensure(!this.nodes.has(n.id), 'Duplicate ID')
      this.write(n.id, n)
    }
    ensure(this.nodes.has('sea'), 'Missing root')
    this.validate(this.nodes.keys())
  }
  get(key) {
    return this.nodes.get(key)
  }
  children(parent) {
    if (!this.byParent.has(parent)) return []
    if (!this.sorted.has(parent)) {
      const list = Array.from(this.byParent.get(parent), (key) => this.get(key))
      this.sorted.set(
        parent,
        list.sort((a, b) => (a.order || 0) - (b.order || 0) || a.id.localeCompare(b.id))
      )
    }
    return this.sorted.get(parent)
  }
  path(key) {
    let out = []
    while (key) {
      const n = this.get(key)
      if (!n) break
      out.push(n)
      key = n.parent
    }
    return out.reverse()
  }
  snapshot() {
    return { rev: this.rev, nodes: [...this.nodes.values()] }
  }
  write(key, n) {
    const prev = this.get(key)
    if (prev) this.sorted.delete(prev.parent)
    if (n) this.sorted.delete(n.parent)
    if (prev && prev.parent !== n?.parent) {
      const set = this.byParent.get(prev.parent)
      set.delete(key)
      if (!set.size) this.byParent.delete(prev.parent)
    }
    if (n) {
      this.nodes.set(key, n)
      if (!this.byParent.has(n.parent)) this.byParent.set(n.parent, new Set())
      this.byParent.get(n.parent).add(key)
    } else this.nodes.delete(key)
  }
  validate(keys) {
    const done = new Set()
    for (let key of keys) {
      if (!this.get(key)) continue
      const seen = new Set()
      while (key !== null && !done.has(key)) {
        ensure(!seen.has(key), 'Cycle in hierarchy')
        const n = this.get(key)
        ensure(n, 'Parent missing')
        seen.add(key)
        key = n.parent
      }
      for (const k of seen) done.add(k)
    }
  }
  // write-through staging with rollback. Persistence runs before observers see a revision.
  transact(ops, commit = () => {}) {
    ensure(
      Array.isArray(ops) && ops.length > 0 && ops.length <= 10000,
      'Expected 1–10000 operations'
    )
    const orig = new Map(),
      rev = this.rev + 1
    const remember = (k) => {
      if (!orig.has(k)) orig.set(k, this.get(k) || null)
    }
    try {
      for (const op of ops) {
        const { id: key } = op,
          old = this.get(key)
        ensure(typeof key === 'string', 'Provide an id')
        if ('ifVersion' in op) ensure((old?.version ?? null) === op.ifVersion, 'Conflict on ' + key)
        remember(key)
        if (op.op === 'delete') {
          ensure(old && key !== 'sea', 'Cannot remove this node')
          const todo = [key]
          while (todo.length) {
            const k = todo.pop()
            for (const c of this.byParent.get(k) || []) todo.push(c)
            remember(k)
            this.write(k, null)
          }
        } else {
          ensure(['add', 'set', 'replace'].includes(op.op), 'Unknown operation')
          ensure(op.op === 'add' ? !old : old, op.op === 'add' ? 'Duplicate ID' : 'Missing node')
          const data = op.data
          ensure(data && typeof data === 'object' && !Array.isArray(data), 'Missing data')
          const n = {
            ...(op.op === 'set'
              ? old
              : {
                  x: 0,
                  y: 0,
                  w: 200,
                  h: 112.5,
                  value: null,
                  name: 'Untitled',
                  kind: 'space',
                  order: Date.now(),
                }),
            ...data,
            id: key,
            version: rev,
          }
          check(n)
          this.write(key, n)
        }
      }
      this.validate(orig.keys())
      const changes = Array.from(orig.keys(), (id) => ({ id, node: this.get(id) || null }))
      const inverse = []
      for (const [id, n] of orig) {
        const curr = this.get(id)
        if (n || curr)
          inverse.push({
            op: n ? (curr ? 'replace' : 'add') : 'delete',
            id,
            ifVersion: curr?.version ?? null,
            data: n,
          })
      }
      // If a transaction created a subtree, undo from the leaves up.
      const depths = new Map()
      const depth = (id) => {
        const stack = []
        while (id && !depths.has(id)) {
          stack.push(id)
          id = this.get(id)?.parent
        }
        let d = depths.get(id) || 0
        while (stack.length) depths.set(stack.pop(), ++d)
        return d
      }
      inverse.sort((a, b) =>
        a.op === 'delete'
          ? b.op === 'delete'
            ? depth(b.id) - depth(a.id)
            : 1
          : b.op === 'delete'
            ? -1
            : 0
      )
      const event = { rev, changes }
      commit(event)
      this.rev = rev
      return { event, inverse }
    } catch (error) {
      for (const [id, n] of orig) this.write(id, n)
      throw error
    }
  }
  receive({ rev, changes }) {
    if (rev <= this.rev) return
    ensure(rev === this.rev + 1, 'Revision gap')
    for (const { id, node } of changes) this.write(id, node)
    this.rev = rev
  }
}
export function add(parent, kind, name, fields = {}) {
  return { op: 'add', id: id(), data: { parent, kind, name, ...fields } }
}
export function stroke(parent, points, color, size, brush = 'ink') {
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  const minX = Math.min(...xs),
    minY = Math.min(...ys)
  const x = (minX + Math.max(...xs)) / 2,
    y = (minY + Math.max(...ys)) / 2
  return add(parent, 'stroke', brush === 'marker' ? 'Marker' : 'Brush stroke', {
    x,
    y,
    w: 2 * (x - minX) + size,
    h: 2 * (y - minY) + size,
    points: points.map(([px, py, p]) => [px - x, py - y, p || 0.5]),
    size,
    color,
    brush,
    opacity: brush === 'marker' ? 0.48 : 1,
  })
}
