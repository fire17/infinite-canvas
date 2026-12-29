import { notePlacement } from './boards.js'
// All node geometry is expressed in the parent's 1600-unit frame. Linked
// destinations are references, not copies or cyclic containment relationships.
export const isThought = (n) =>
  n?.kind === 'imprint' || n?.kind === 'thought' || n?.kind === 'gateway'
export const mindGraph = (g) => g.get('sea')?.theme === 'mind'
const palettes = [
  '#83c4aa',
  '#ebaf7b',
  '#d6be83',
  '#c5add5',
  '#7dbbd0',
  '#d9907b',
  '#9abcbd',
  '#b9c989',
  '#9eb0d4',
]
const sectors = [
  ['mind', 'Galactic Mind', 0, 0, 342, ['mind', 'autonomy', 'memory']],
  ['genie', 'Genie', -351, -209, 206, ['messaging', 'voice', 'phones']],
  ['sources', 'Research', 0, -290, 146, ['research', 'doctrine']],
  ['cloud', 'Purple Cloud', 349, -209, 210, []],
  ['study', 'Deep Self Research', 548, 10, 190, []],
  ['studio', 'Creative Lab', 340, 222, 177, ['vision', 'video', 'music']],
  ['interfaces', 'Interfaces', 0, 277, 140, ['canvas', 'seeing']],
  ['agents', 'Agent Systems', -352, 212, 193, ['harness', 'terminal', 'cost']],
  ['network', 'Infrastructure', -550, 15, 177, ['business', 'open', 'others']],
]
const labels = {
  quiet: 'מה נדם',
  tiers: 'שכבות בשלות',
  insights: 'תובנות',
  battles: 'ניסיונות חוזרים',
  fixes: 'תיקונים',
}
const palette = (i) => palettes[i % palettes.length]
const key = (s) =>
  String(s)
    .replace(/[^\w-]/g, '-')
    .slice(0, 65)
// Stable across a source reorder. buildMind rejects conflicting identifiers.
function stable(...parts) {
  const input = JSON.stringify(parts)
  let a = 2166136261,
    b = 5381
  for (const char of input) {
    a = Math.imul(a ^ char.codePointAt(0), 16777619)
    b = Math.imul(b, 33) ^ char.codePointAt(0)
  }
  return (a >>> 0).toString(36) + '-' + (b >>> 0).toString(36)
}
const helix = new Map()
export function pack(count) {
  if (helix.has(count)) return helix.get(count)
  const spots = []
  if (count === 1) spots.push([0, 127, 526])
  else if (count === 2) spots.push([-270, 98, 437], [270, 98, 437])
  else if (count < 7) {
    for (let i = 0; i < count; i++) {
      const a = (2 * Math.PI * i) / count - Math.PI / 2 + 0.18
      spots.push([Math.cos(a) * 349, Math.sin(a) * 349 + 97, Math.min(398, 1720 / count)])
    }
  } else {
    // A sunflower lattice keeps every disc inside the rim.
    const maxR = Math.sqrt(count - 0.55)
    let minDistance = Infinity
    for (let i = 0; i < count; i++) {
      const a = i * 2.3999632297,
        r = Math.sqrt(i + 0.45)
      const x = r * Math.cos(a),
        y = r * Math.sin(a)
      for (const [u, v] of spots) minDistance = Math.min(minDistance, Math.hypot(x - u, y - v))
      spots.push([x, y])
    }
    const diameter = minDistance * 0.851
    const unit = 555 / (maxR + diameter / 2)
    for (const pt of spots) {
      pt[0] *= unit
      pt[1] = pt[1] * unit + 50
      pt.push(diameter * unit)
    }
  }
  helix.set(count, spots)
  return spots
}
export function buildMind(data) {
  const nodes = [],
    index = new Map(),
    kids = new Map()
  function add(parent, id, name, info = {}, kind = 'thought') {
    if (index.has(id)) throw Error('Duplicate projection id ' + id)
    const n = {
      parent,
      id,
      name: String(name || id).slice(0, 150),
      kind,
      x: 0,
      y: 0,
      w: 1600,
      h: 1600,
      version: 0,
      order: nodes.length,
      locked: true,
      generated: true,
      value: { tone: index.get(parent)?.value.tone || palette(0), ...info },
    }
    nodes.push(n)
    index.set(id, n)
    if (!kids.has(parent)) kids.set(parent, [])
    kids.get(parent).push(n)
    return n
  }
  const { nodes: items, edges, cloud, flow, checks, reports } = data
  const codeMap = !!data.names
  const root = add(
    null,
    'sea',
    codeMap ? 'Canvas source' : 'Galactic Mind',
    {
      source: codeMap ? 'Infinite Canvas · module imports' : 'The Lab × Purple Cloud',
      unit: codeMap ? 'modules' : 'projects',
      date: data.date,
      projects: items.length,
      edges: edges.length,
      checks: checks?.total,
      open: checks?.open,
      groups: new Set(items.map((n) => n.lane)).size,
    },
    'space'
  )
  root.theme = 'mind'
  const src = codeMap ? 'Infinite Canvas' : 'The Lab · Deep Self Research'
  const dest = (parent, id, name, target, info = {}) =>
    add(parent, id, name, { ...info, target }, 'gateway')
  for (const [i, [code, title, x, y, w, areas]] of sectors.entries()) {
    const source = !codeMap && code === 'cloud' ? 'Purple Cloud' : src,
      id = 'sphere-' + code
    const sphere = add('sea', id, codeMap ? data.names[i] : title, {
      role: 'sphere',
      unit: codeMap ? 'modules' : null,
      tone: palette(i),
      source,
      date: data.date,
    })
    Object.assign(sphere, { x, y, w, h: w })
    let sum = 0
    for (const lane of codeMap ? ['area' + i] : areas) {
      const set = items.filter((n) => n.lane === lane)
      if (!set.length) continue
      sum += set.length
      const section = add(id, 'lane-' + lane, set[0].group, {
        role: 'lane',
        source,
        tag: codeMap ? 'modules' : lane,
        date: data.date,
        metric: set.length,
      })
      for (const row of set) {
        add(section.id, 'work-' + key(row.id), row.label, {
          source: row.source || source,
          date: row.date,
          role: 'project',
          tag: row.id,
          detail: row.detail,
          state: row.state,
          tier: row.tier,
          links: [],
        })
      }
    }
    if (sum) sphere.value.metric = sum
  }
  function connect(a, b, type, why) {
    const n = index.get(a),
      m = index.get(b)
    if (n && m && n !== m) {
      n.value.links.push({ to: b, type, why, out: true })
      m.value.links.push({ to: a, type, why, out: false })
    }
  }
  for (const [a, b, t, why] of edges)
    connect('work-' + key(items[a].id), 'work-' + key(items[b].id), t, why)
  const p = 'sphere-cloud',
    q = 'sphere-study'
  if (!codeMap) {
    const group = (base, id, title, metric, extra = {}) =>
      add(base, id, title, {
        source: index.get(base).value.source,
        date: data.date,
        role: 'lane',
        metric,
        ...extra,
      })
    group(p, 'purple-history', 'התפתחות המוצר', cloud.nodes.length, {
      date: cloud.at,
      source: 'Purple Brain · Reverse map',
    })
    for (const row of cloud.nodes)
      add('purple-history', 'cloud-' + key(row.id), row.label, {
        role: 'project',
        tag: row.tag,
        detail: row.detail,
        more: row.missing,
        date: row.event,
        links: [],
        source: 'Purple Brain · Reverse map',
      })
    for (const e of cloud.edges)
      connect('cloud-' + key(e.src), 'cloud-' + key(e.dst), e.type, e.reason)
    group(p, 'purple-flow', 'דרישות המערכת', flow.length, { source: 'Purple Brain · Agent Wayz' })
    for (const row of flow) {
      const n = add('purple-flow', 'flow-' + key(row.id), row.title, {
        tag: row.id,
        role: 'project',
        source: 'Purple Brain · Agent Wayz',
        state: row.open.length ? 'פתוח להמשך' : 'הושלם',
        detail: row.arrivals.length + ' reached  ·  ' + row.open.length + ' open',
      })
      for (const k of [...new Set([...row.arrivals, ...row.open])]) {
        const station = data.stations[k]
        add(n.id, n.id + '-' + key(k), k, {
          source: 'Purple Brain · Agent Wayz',
          state: row.open.includes(k) ? 'Open' : 'Reached',
          detail: station?.events?.length ? 'Events · ' + station.events.join(' / ') : '',
        })
      }
    }
    const verification = 'Purple Cloud · ' + checks.file
    const checkGroup = group(p, 'purple-checks', 'Release ' + checks.version, checks.total, {
      detail: checks.total - checks.open + ' reached  ·  ' + checks.open + ' waiting',
      source: verification,
      state: checks.ready ? 'Ready' : 'In review',
    })
    const runGroup = group(p, 'purple-runs', 'בדיקות הרצה', Object.keys(checks.runs).length, {
      detail: checks.nodeChecks?.passed + ' / ' + checks.nodeChecks?.total + ' passed',
      source: verification,
    })
    for (const [k, v] of Object.entries(checks.runs))
      add(runGroup.id, 'run-' + key(k), k, {
        state: v === 0 ? 'Passed' : 'Check',
        detail: 'Exit code ' + v,
        source: verification,
      })
    for (const state of new Set(Object.values(checks.map).map((n) => n.state))) {
      const list = Object.entries(checks.map).filter(([, n]) => n.state === state)
      const lid = 'check-' + key(state)
      group(checkGroup.id, lid, state, list.length, { source: verification })
      for (let i = 0; i < list.length; i += 16) {
        const part = list.slice(i, i + 16),
          batch = group(lid, lid + '-' + i, part[0][0] + ' – ' + part.at(-1)[0], part.length, {
            source: verification,
          })
        for (const [k, item] of part)
          add(batch.id, 'test-' + key(k), k, {
            state,
            source: verification,
            detail: (item.after || []).length
              ? 'After · ' + item.after.join(', ')
              : 'No prerequisites',
            links: (item.after || []).map((name) => ({
              to: 'test-' + key(name),
              type: 'Prerequisite',
              why: k + ' ← ' + name,
            })),
          })
      }
    }
    index.get(p).value.metric = checks.total
    index.get(p).value.detail = checks.open + ' open · ' + checks.version
    for (const [mode, rows] of Object.entries(reports)) {
      const field = group(q, 'report-' + mode, labels[mode] || mode, rows.length, {
        source: src,
        tag: mode,
      })
      const times = new Map()
      rows.forEach((r) => {
        const links = r.nodes
          .map((k) => 'work-' + key(k))
          .filter((k) => index.has(k))
          .map((to) => ({ to, type: r.kind, why: r.detail, out: true }))
        const entry = stable(r.kind, r.title, [...r.nodes].sort())
        const serial = times.get(entry) || 0
        times.set(entry, serial + 1)
        const n = add(field.id, 'finding-' + mode + '-' + entry + '-' + serial, r.title, {
          role: 'report',
          source: src + ' · ' + mode,
          detail: r.detail,
          date: data.date,
          tag: r.kind,
          links,
        })
        for (const l of links)
          index.get(l.to).value.links.push({ to: n.id, type: r.kind, why: r.detail })
      })
    }
    index.get(q).value.metric = Object.values(reports).reduce((a, r) => a + r.length, 0)
  }
  // Each connection occupies its own coordinate frame. The annotated endpoint
  // contains a working, scaled copy of the linked destination and its children.
  for (const n of nodes.slice()) {
    if (!n.parent) continue
    const v = n.value
    if (v.links) {
      const seen = new Set()
      for (const l of v.links) {
        if (seen.has(l.to) || !index.has(l.to)) continue
        seen.add(l.to)
        const other = index.get(l.to),
          id = 'edge-' + stable(n.id, other.id)
        const ref = add(n.id, id, other.name, {
          role: 'relation',
          tone: other.value.tone,
          source: v.source,
          tag: l.type,
          detail: l.why,
          direction: l.out ? '→' : '←',
        })
        dest(id, id + '-to', other.name, l.to, { tone: other.value.tone })
      }
    }
    if (!kids.has(n.id)) {
      const back = index.get(n.parent)
      dest(n.id, 'context-' + stable(n.id), back.name, back.id, { tone: back.value.tone })
    }
  }
  for (const [id, children] of kids) {
    if (!id || id === 'sea') continue
    const points = pack(children.length)
    children.forEach((n, i) => {
      const [x, y, w] = points[i]
      const single = children.length === 1
      const body = !['sphere', 'lane'].includes(index.get(id).value.role)
      const factor = body && !single ? 0.78 : 1
      Object.assign(n, {
        x: x * factor,
        y: y * factor + (body && !single ? 178 : 0),
        w: w * factor,
        h: w * factor,
      })
      if (body && single) n.y = 204
      if (n.kind === 'gateway' && index.get(id).value.role !== 'relation')
        Object.assign(n, { x: 0, y: 290, w: 334, h: 334 })
    })
  }
  // Summaries are computed from the observed project states in this branch.
  function counts(node) {
    const v = node.value
    if (node.id === 'purple-checks' || node.id === 'sphere-cloud')
      return { arrived: checks.total - checks.open, waiting: checks.open }
    if (!['sphere', 'lane'].includes(v.role)) return v.state ? { [v.state]: 1 } : {}
    const totals = {}
    for (const child of kids.get(node.id) || [])
      if (child.kind !== 'gateway') {
        for (const [key, count] of Object.entries(counts(child)))
          totals[key] = (totals[key] || 0) + count
      }
    if (Object.keys(totals).length) v.counts = totals
    return totals
  }
  // The briefing is regenerated from the same projection. Its own ID and
  // placement IDs remain stable so user marks survive a source refresh.
  const desk = add(
    'sea',
    'canvas-briefing',
    codeMap ? 'Source desk' : 'Lab briefing',
    { paper: 'paper', layout: 'briefing', source: root.value.source, date: data.date },
    'canvas'
  )
  desk.h = 900
  const latest = nodes
    .filter((n) => n.value.role === 'report' && n.value.detail)
    .sort(
      (a, b) =>
        (b.value.date || '').localeCompare(a.value.date || '') ||
        b.value.links.length - a.value.links.length
    )[0]
  const slots = [
    'sphere-mind',
    codeMap ? 'sphere-cloud' : 'purple-checks',
    codeMap ? 'sphere-studio' : 'sphere-genie',
    latest?.id || 'sphere-study',
  ]
  for (const [i, key] of slots.entries()) {
    const t = index.get(key)
    if (!t) continue
    const link = add(desk.id, 'briefing-slot-' + i, t.name, { target: t.id, slot: i }, 'reference')
    const w = i ? 106 : 370
    Object.assign(link, { x: i ? 35 : -360, y: i ? -114 + (i - 1) * 163 : 34, w, h: w })
  }
  const candidates = nodes.filter(
    (n) => n.value.role === (codeMap ? 'project' : 'report') && n.value.detail
  )
  const ranked = candidates.sort(
    (a, b) => b.value.links.length - a.value.links.length || a.id.localeCompare(b.id)
  )
  const perSection = new Map()
  for (const record of ranked)
    if (!perSection.has(record.parent)) perSection.set(record.parent, record)
  const featured = [...new Set([...perSection.values(), ...ranked])].slice(0, 6)
  if (featured.length) {
    const readings = add(
      'sea',
      'canvas-readings',
      codeMap ? 'Module notes' : 'Field notes',
      { paper: 'paper', layout: 'reading', source: src, date: data.date },
      'canvas'
    )
    readings.h = 900
    for (const [i, t] of featured.entries()) {
      const cell = notePlacement(i, t)
      const row = add(readings.id, 'reading-slot-' + i, t.name, cell.value, 'reference')
      Object.assign(row, { x: cell.x, y: cell.y, w: cell.w, h: cell.h })
    }
  }
  if (codeMap) return { rev: 0, nodes }
  for (const sphere of kids.get('sea')) counts(sphere)
  index.get(p).value.counts = counts(index.get(p))
  index.get('purple-checks').value.counts = counts(index.get('purple-checks'))
  for (const section of kids.get(p)) if (section.id !== 'purple-checks') counts(section)
  return { rev: 0, nodes }
}
