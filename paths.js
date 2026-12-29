// "via" is the placed aperture; id is the live destination that owns its ink.
// An address can revisit the same object repeatedly without cloning that object.
export function stepNode(g, n) {
  if (n?.kind !== 'gateway' && n?.kind !== 'reference') return n
  const target = g.get(n.value.target)
  if (!target || target.kind === 'reference') return n
  return { ...target, x: n.x, y: n.y, w: n.w, h: n.h, via: n.id }
}
export function routeOf(g, view) {
  const path = [g.get('sea')]
  if (view.chain) {
    for (const key of view.chain) {
      const n = g.get(key)
      if (!n || n.parent !== path.at(-1).id) return g.path(view.space)
      path.push(stepNode(g, n))
    }
    if (path.at(-1).id === view.space) return path
  }
  return g.path(view.space)
}
export const via = (n) => n.via || n.id
export function trace(g, source, target) {
  const start = g.get(source)
  if (!start || !g.get(target)) return []
  const parent = new Map([[source, null]]),
    queue = [source]
  for (const id of queue) {
    if (id === target) break
    for (const edge of g.get(id)?.value?.links || [])
      if (!parent.has(edge.to) && g.get(edge.to)) {
        parent.set(edge.to, id)
        queue.push(edge.to)
      }
  }
  const result = []
  if (parent.has(target)) for (let k = target; k; k = parent.get(k)) result.unshift(k)
  return result
}

export const normalize = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[_.\-·]/g, ' ')
    .trim()
export function searchMind(graph, q) {
  q = normalize(q)
  if (!q) return []
  const matches = []
  for (const n of graph.nodes.values()) {
    if (n.kind === 'gateway' || n.kind === 'bookmark' || n.kind === 'property') continue
    const target = stepNode(graph, n)
    const name = normalize(target.name),
      tag = normalize(target.value?.tag)
    const text = normalize(
      [
        n.id,
        name,
        tag,
        target.value?.detail,
        target.value?.tier,
        target.value?.state,
        target.value?.source,
      ].join(' ')
    )
    if (!q.split(/\s+/).every((w) => text.includes(w))) continue
    matches.push({
      n,
      rank:
        (name === q || tag === q || normalize(n.id) === q
          ? 0
          : name.startsWith(q)
            ? 1
            : name.includes(q)
              ? 2
              : 4) + (n.value?.role === 'relation' ? 6 : 0),
    })
  }
  return matches.sort((a, b) => a.rank - b.rank).map((e) => e.n)
}

export function follow(g, here, dest) {
  const path = routeOf(g, here)
  const chain = path.slice(1).map(via)
  const nodes = trace(g, here.space, dest)
  if (!nodes.length) return null
  for (let i = 1; i < nodes.length; i++) {
    const rel = g
      .children(nodes[i - 1])
      .find(
        (n) =>
          n.value?.role === 'relation' &&
          g.children(n.id).some((c) => c.kind === 'gateway' && c.value.target === nodes[i])
      )
    if (!rel) return null
    const gate = g.children(rel.id).find((c) => c.kind === 'gateway' && c.value.target === nodes[i])
    chain.push(rel.id, gate.id)
  }
  return { id: dest, chain }
}

// Only a gateway (or the relation which owns it) can fold a route.
// An ordinary child may share a title with an ancestor.
export function portalInfo(graph, n, path) {
  const gate =
    n?.kind === 'gateway' || n?.kind === 'reference'
      ? n
      : n?.via
        ? graph.get(n.via)
        : n?.value?.role === 'relation'
          ? graph.children(n.id).find((c) => c.kind === 'gateway')
          : null
  if (!gate) return null
  const target = graph.get(gate.value.target)
  if (!target || target.kind === 'reference') return null
  const index = path.findLastIndex(
    (a, i) =>
      a.id === target.id &&
      !(i === 0 && a.id === 'sea' && path[1]?.kind === 'canvas' && !path[1].via)
  )
  return { target, gate, index, levels: index < 0 ? 0 : path.length - 1 - index }
}
export const routeLabel = (info) =>
  info.index >= 0
    ? '↶  Back ' +
      info.levels +
      ' level' +
      (info.levels === 1 ? '' : 's') +
      ' · ' +
      info.target.name
    : '↗  Linked · ' + info.target.name
