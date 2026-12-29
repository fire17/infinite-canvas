// One bundle per unordered pair of regions. The individual strands retain
// their direction and the record that supplied the relationship.
const cache = new WeakMap()
export function topology(graph) {
  if (cache.has(graph)) return cache.get(graph)
  const regions = graph.children('sea').filter((n) => n.generated && n.value?.role === 'sphere')
  const byId = new Map(regions.map((n) => [n.id, n]))
  const owner = new Map(),
    bundles = new Map(),
    edges = []
  function group(id) {
    if (!owner.has(id)) owner.set(id, byId.get(graph.path(id)[1]?.id))
    return owner.get(id)
  }
  for (const source of graph.nodes.values()) {
    if (!source.generated || source.kind !== 'thought') continue
    for (const link of source.value?.links || []) {
      if (!link.out) continue
      const target = graph.get(link.to),
        a = group(source.id),
        b = group(link.to)
      if (!target || !a || !b) continue
      const edge = { source, target, link, from: a.id, to: b.id }
      edges.push(edge)
      if (a === b) continue
      const key = [a.id, b.id].sort().join('/')
      if (!bundles.has(key)) bundles.set(key, { a, b, key, edges: [] })
      bundles.get(key).edges.push(edge)
    }
  }
  const pairs = Array.from(bundles.values()).sort((a, b) => a.edges.length - b.edges.length)
  for (const pair of pairs) {
    const { a, b } = pair
    const dx = b.x - a.x,
      dy = b.y - a.y,
      d = Math.hypot(dx, dy) || 1
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    const sign = -dy * mid.x + dx * mid.y < 0 ? -1 : 1
    pair.normal = [-dy / d, dx / d]
    const bend = Math.min(236, d * 0.31) * sign
    const controls = (u, v) => [
      a.x + dx * 0.31 + pair.normal[0] * u,
      a.y + dy * 0.31 + pair.normal[1] * u,
      a.x + dx * 0.69 + pair.normal[0] * v,
      a.y + dy * 0.69 + pair.normal[1] * v,
    ]
    const obstacles = regions.filter((n) => n !== a && n !== b)
    pair.spacing = Math.max(0.78, 4.8 / Math.sqrt(pair.edges.length))
    const margin = 10 + pair.edges.length * pair.spacing * 0.38
    // Search the two control offsets independently. An uninterrupted line
    // across a third collection is easy to misread as two unrelated links.
    let cost = Infinity,
      best
    const bases = [bend, -bend, 0, ...[54, 105, 175, 255, 355, 468, 590].flatMap((x) => [x, -x])]
    for (const u of bases)
      for (const v of bases) {
        let score = 0.15 * (Math.abs(u - bend) + Math.abs(v - bend)) + 0.11 * Math.abs(u - v)
        if (score >= cost) continue
        pair.controls = controls(u, v)
        for (let i = 3; i < 30 && score < cost; i++) {
          const { x, y } = curve(pair, i / 32)
          score += Math.max(0, Math.abs(y) - 363) * 2 + Math.max(0, Math.abs(x) - 646) * 2
          for (const n of obstacles) {
            const dx = x - n.x,
              dy = y - n.y
            if (Math.abs(dx) > n.w * 0.62 + margin) continue
            const overlap = n.w * 0.49 + margin - Math.sqrt(dx * dx + dy * dy)
            if (overlap > 0) score += overlap * 8
            if (dy > n.w * 0.48 && dy < n.w * 0.53 + 37 && Math.abs(dx) < 79) score += 13
          }
        }
        if (score < cost) {
          cost = score
          best = pair.controls
        }
      }
    pair.controls = best
    pair.samples = Array.from({ length: 41 }, (_, i) => curve(pair, i / 40))
  }
  const result = { regions, pairs, bundles, group, edges }
  cache.set(graph, result)
  return result
}
export function curve(pair, t) {
  const { a, b, controls: c } = pair,
    u = 1 - t
  return {
    x: u ** 3 * a.x + 3 * u * u * t * c[0] + 3 * u * t * t * c[2] + t ** 3 * b.x,
    y: u ** 3 * a.y + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t ** 3 * b.y,
  }
}
export function nearestBundle(net, x, y, pad) {
  if (net.regions.some((n) => Math.hypot(n.x - x, n.y - y) < n.w * 0.51)) return
  let best,
    dist = pad
  for (const pair of net.pairs) {
    for (let i = 1; i < pair.samples.length; i++) {
      const a = pair.samples[i - 1],
        b = pair.samples[i],
        u = b.x - a.x,
        v = b.y - a.y
      const t = Math.max(0, Math.min(1, ((x - a.x) * u + (y - a.y) * v) / (u * u + v * v || 1)))
      const f = (i - 1 + t) / 40
      const width = 1.5 * f * (1 - f) * (pair.edges.length - 1) * pair.spacing
      const d = Math.hypot(x - a.x - t * u, y - a.y - t * v) - width
      if (d < dist) {
        dist = d
        best = pair
      }
    }
  }
  return best
}
export function caption(n) {
  const v = n?.value || {}
  if (v.metric != null) {
    const unit =
      v.unit ||
      (n.id === 'sphere-study'
        ? 'findings'
        : n.id === 'sphere-cloud' || n.id === 'purple-checks'
          ? 'checks'
          : v.role === 'sphere'
            ? 'projects'
            : v.tag === 'modules'
              ? 'modules'
              : 'records')
    return v.metric + ' ' + unit
  }
  return v.state || v.tag || v.source || n?.kind || ''
}
