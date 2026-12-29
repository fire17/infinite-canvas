// A record owns one spoke. A collection owns a sector, and its local x/y
// position is the origin of the filaments joining that sector to its records.
import { topology, curve, caption } from './network.js'
import { clamp } from './core.js'
const tau = Math.PI * 2
export const type = '"DM Sans",system-ui,sans-serif'
export const statusInk = (k) =>
  ({
    בשימוש: '#6be9c6',
    'יצא לדרך': '#7faeff',
    arrived: '#60edbf',
    waiting: '#ffa467',
    הושלם: '#67eecc',
    'פתוח להמשך': '#ffc087',
    ישן: '#ad99fa',
    ננטש: '#ee87ac',
    הוחלף: '#f6c366',
  })[k] || '#95a2c4'
export function disc(g, x, y, r, fill, stroke, line = 1) {
  g.beginPath()
  g.arc(x, y, r, 0, tau)
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = line
    g.stroke()
  }
}
function arc(g, r, start, end, col, w) {
  g.strokeStyle = col
  g.lineWidth = w
  g.beginPath()
  g.arc(0, 0, r, start, end)
  g.stroke()
}
export function label(
  g,
  t,
  x,
  y,
  size,
  col,
  weight = 540,
  max = 1400,
  face = type,
  outline = 0,
  bg = '#090d18'
) {
  if (t == null || t === '') return
  g.font = weight + ' ' + size + 'px ' + face
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.direction = /[\u0590-\u05ff]/.test(t) ? 'rtl' : 'ltr'
  if (outline) {
    g.lineWidth = outline
    g.lineJoin = 'round'
    g.strokeStyle = bg
    g.strokeText(t, x, y, max)
  }
  g.fillStyle = col
  g.fillText(t, x, y, max)
}
function lines(g, str, width, size, limit) {
  g.font = '500 ' + size + 'px ' + type
  const rows = []
  for (const w of String(str || '').split(/\s+/)) {
    const prev = rows.at(-1)
    if (prev && g.measureText(prev + ' ' + w).width < width) rows[rows.length - 1] += ' ' + w
    else if (rows.length === limit) {
      rows[limit - 1] += '…'
      break
    } else rows.push(w)
  }
  return rows
}
const fans = new WeakMap()
function dataFan(graph, n) {
  const owner = graph.get(n.id)
  if (!owner) return null
  const existing = fans.get(owner)
  if (existing) return existing
  const children = graph.children(n.id).filter((m) => m.kind === 'thought' || m.kind === 'imprint')
  if (!children.length) return
  const units = children
    .map((k) => {
      let rows = graph.children(k.id).filter((m) => m.kind === 'thought' || m.kind === 'imprint')
      if (n.value.role !== 'sphere') rows = [k]
      else if (n.id === 'sphere-cloud' && k.id === 'purple-checks') rows = []
      return { k, rows, size: Math.max(1, rows.length), angle: Math.atan2(k.y, k.x) }
    })
    .sort((a, b) => a.angle - b.angle)
  const total = units.reduce((a, u) => a + u.size, 0)
  const pins = []
  const wired = new Path2D(),
    teeth = new Path2D(),
    caps = new Path2D(),
    rings = new Path2D(),
    ribs = new Path2D()
  let angle = units[0].angle - (Math.PI * units[0].size) / total
  for (const { k, rows, size } of units) {
    const start = angle
    const slots = size
    const span = (tau * slots) / total
    angle += span
    const gap = Math.min(0.024, span * 0.07)
    rings.moveTo(Math.cos(start + gap) * 643, Math.sin(start + gap) * 643)
    rings.arc(0, 0, 643, start + gap, angle - gap)
    for (let i = 0; i < slots; i++) {
      const row = rows[i] || k
      const u = start + gap + ((i + 0.5) * (span - gap * 2)) / slots,
        x = Math.cos(u),
        y = Math.sin(u)
      const degree = row.value?.links?.length || 0
      const h = 678 + Math.min(115, degree * 13)
      pins.push({ angle: u, x, y, h, row })
      const spin = u + 0.34
      wired.moveTo(k.x, k.y)
      wired.bezierCurveTo(
        k.x * 1.34,
        k.y * 1.34,
        Math.cos(spin) * 485,
        Math.sin(spin) * 485,
        x * 633,
        y * 633
      )
      teeth.moveTo(x * 657, y * 657)
      teeth.lineTo(x * h, y * h)
      const radius = degree > 0 ? 6 : 3.9
      caps.moveTo(x * h + radius, y * h)
      caps.arc(x * h, y * h, radius, 0, tau)
      if (row.value?.state === 'בשימוש' || degree > 3) {
        ribs.moveTo(x * 583, y * 583)
        ribs.lineTo(x * 628, y * 628)
      }
    }
  }
  const result = { wired, teeth, caps, rings, ribs, total, pins }
  fans.set(owner, result)
  return result
}
// Each end of a spoke is a shortcut to its underlying record. Keep these
// in local coordinates so picking uses the same transform as rendering.
export function pickSpoke(graph, view, x, y) {
  if (view.focus || view.preview) return
  for (const dial of view.dials || []) {
    const u = ((x - dial.x) * 1600) / dial.w,
      v = ((y - dial.y) * 1600) / dial.w
    const r = Math.hypot(u, v)
    if (r < 643 || r > 814) continue
    const theta = Math.atan2(v, u)
    const pins = dataFan(graph, dial.n)?.pins || []
    let best,
      distance = Infinity
    for (const pin of pins) {
      const delta = Math.abs(Math.atan2(Math.sin(pin.angle - theta), Math.cos(pin.angle - theta)))
      if (delta < distance) {
        distance = delta
        best = pin
      }
    }
    if (
      best &&
      r < best.h + Math.max(26, 8700 / dial.w) &&
      distance < Math.max(0.026, Math.min(0.12, Math.PI / pins.length))
    )
      return { ...best, group: dial.n.id }
  }
}
function accentPin(g, graph, n, w, hot) {
  const pin = dataFan(graph, n)?.pins.find((p) => p.row.id === hot)
  if (!pin) return
  const k = 1600 / w
  g.beginPath()
  g.moveTo(pin.x * 605, pin.y * 605)
  g.lineTo(pin.x * pin.h, pin.y * pin.h)
  g.lineWidth = 2.6 * k
  g.strokeStyle = '#fff'
  g.stroke()
  disc(g, pin.x * pin.h, pin.y * pin.h, 4.6 * k, 'white', '#151a2b', 1.5 * k)
}
// Draw from vector paths at the current projection. The depth viewer shares
// the exact same glyph, including the segment lengths and group colors.
export function smallRecord(g, n, x, y, w) {
  const v = n.value
  const tone = v?.state ? statusInk(v.state) : v?.tone || '#9b9aff'
  disc(g, x, y, Math.min(w * 0.415625, w * 0.2 + 0.65), tone + (w > 4 ? 'b2' : 'ac'))
  if (w > 8) disc(g, x, y, w * 0.15, '#f2f6ff')
}
export function instrument(g, graph, n, w, selected = false) {
  const t = n.value?.tone || '#9b9aff',
    v = n.value || {},
    main = v.role === 'sphere',
    collection = main || v.role === 'lane',
    q = 1600 / Math.max(w, 0.01)
  const tone = v.state ? statusInk(v.state) : t
  if (w < 17) {
    disc(g, 0, 0, Math.min(665, 320 + q * 0.65), tone + (w > 4 ? 'b2' : 'ac'))
    if (w > 8) disc(g, 0, 0, 240, '#f2f6ff')
    return
  }
  const base = main ? 634 : collection ? 650 : 758
  disc(g, 0, 0, base, '#0a0f1c')
  if (w >= 46) {
    const wash = g.createRadialGradient(0, 0, 0, 0, 0, base)
    wash.addColorStop(0, t + (main ? '23' : '12'))
    wash.addColorStop(0.75, t + '0a')
    wash.addColorStop(1, t + '27')
    disc(g, 0, 0, base, wash)
  } else disc(g, 0, 0, base, t + '1f')
  if (collection) {
    const fan = w >= 33 ? dataFan(graph, n) : null
    if (fan) {
      g.strokeStyle = t + (main ? '58' : '48')
      g.lineWidth = clamp(0.64 * q, 0.7, 16)
      g.stroke(fan.wired)
      g.strokeStyle = t + '96'
      g.lineWidth = Math.min(22, Math.max(3, q * 1.0))
      g.stroke(fan.rings)
      g.strokeStyle = t
      g.lineWidth = Math.min(23, Math.max(4, q * 1.45))
      g.stroke(fan.teeth)
      g.fillStyle = t
      g.fill(fan.caps)
      g.lineWidth = Math.min(18, Math.max(3, q * 0.9))
      g.strokeStyle = '#ffffffb5'
      g.stroke(fan.ribs)
    } else disc(g, 0, 0, base, null, t + 'a0', q)
    if (w >= 48) {
      disc(g, 0, 0, 579, null, t + '42', Math.min(5, q * 0.85))
      disc(g, 0, 0, 795, null, t + '38', Math.min(4, q * 0.75))
      const counts = Object.entries(v.counts || {}),
        sum = counts.reduce((s, [, count]) => s + count, 0)
      let angle = -Math.PI / 2
      if (sum)
        for (const [state, count] of counts) {
          const end = angle + (tau * count) / sum
          if (end > angle + 0.012)
            arc(
              g,
              604,
              angle + 0.006,
              end - 0.006,
              statusInk(state),
              Math.min(19, Math.max(8, 1.8 * q))
            )
          angle = end
        }
    }
  } else {
    disc(g, 0, 0, base, null, tone + 'c5', Math.min(50, Math.max(2, q * 1.2)))
    if (w >= 44) disc(g, 0, 0, 704, null, tone + '53', Math.min(9, q * 0.8))
    if (w < 44) {
      disc(g, 0, 0, 198, tone)
      return
    }
    if (v.state) arc(g, 730, -Math.PI * 0.63, -Math.PI * 0.37, tone, Math.min(36, q * 2.4))
  }
  if (selected) {
    for (let j = 0; j < 4; j++)
      arc(g, 839, (j * tau) / 4 - 0.18, (j * tau) / 4 + 0.18, '#f6f9ff', q * 1.8)
  }
}
export function region(g, n, nodes, w, info, graph, hot, hoverId) {
  const v = n.value,
    group = ['sphere', 'lane'].includes(v.role),
    tone = v.tone || '#8cbcf1'
  instrument(g, graph, n, w, hot)
  if (w < 104) return
  if (group) {
    if (hoverId) accentPin(g, graph, n, w, hoverId)
    if (n.id === 'purple-checks' && v.counts) {
      const { arrived, waiting } = v.counts
      label(
        g,
        arrived + ' reached    /    ' + waiting + ' waiting',
        0,
        -366,
        64,
        '#c8eae3',
        620,
        774
      )
    }
    if (v.detail && w > 310) label(g, v.detail, 0, -398, 52, '#eef2fe', 550, 740)
    return
  }
  if (w < 180) return
  const titleSize = Math.max(69, 16800 / w)
  const heading = lines(g, n.name, 1060, titleSize, 2)
  heading.forEach((title, i) =>
    label(
      g,
      title,
      0,
      -470 + (i - (heading.length - 1) / 2) * titleSize * 1.05,
      titleSize,
      '#f8faff',
      650,
      1050
    )
  )
  if (w < 240) return
  const detail =
    info?.index >= 0
      ? '↶  BACK ' + info.levels + ' LEVELS'
      : [v.direction, v.tag, v.tier || v.state, v.date].filter(Boolean).join('   ·   ')
  label(g, detail, 0, -324, 42, info?.index >= 0 ? '#ffcd75' : tone, 610, 982)
  const links = nodes.filter((k) => ['gateway', 'thought', 'imprint'].includes(k.kind))
  const rows = lines(g, v.detail || '', 1075, 48, links.length > 1 ? 2 : links.length ? 3 : 11)
  rows.forEach((row, i) => label(g, row, 0, -224 + i * 54, 48, '#f3f6ff', 470, 1060))
  if (!links.length) label(g, v.source, 0, 428, 38, tone, 540, 950)
  else if (links.length === 1)
    label(
      g,
      info?.index >= 0
        ? '↶  Return to ' + info.target.name
        : (v.role === 'relation' ? '↗  Linked · ' : 'Inside · ') + links[0].name,
      0,
      532,
      45,
      tone,
      620,
      800
    )
}
export function root(g, c, scale, W, H, nodes, graph, view) {
  const s = scale * c.z,
    x = W * 0.5 - c.x * s,
    y = H * 0.5 - c.y * s
  const net = topology(graph)
  const hot = view.focus ? null : view.hotGroup,
    active = view.focus ? null : view.bundle
  g.fillStyle = '#090d18'
  g.fillRect(0, 0, W, H)
  const pitch = 84 * Math.pow(4, Math.ceil(Math.log(0.47 / s) / Math.log(4))) * s
  if (Number.isFinite(x + y + pitch) && pitch > 0) {
    g.fillStyle = '#869abe53'
    for (let a = x % pitch; a < W; a += pitch)
      for (let b = y % pitch; b < H; b += pitch) g.fillRect(a - 0.74, b - 0.74, 1.48, 1.48)
  }
  if (s > 55) return
  g.save()
  g.translate(x, y)
  g.scale(s, s)
  for (const pair of net.pairs) {
    const { a, b, controls: p, normal, edges } = pair
    const strong = active === pair.key || (!active && hot && (hot === a.id || hot === b.id))
    const weak = !!(hot || active) && !strong
    const ink = g.createLinearGradient(a.x, a.y, b.x, b.y)
    ink.addColorStop(0, a.value.tone)
    ink.addColorStop(1, b.value.tone)
    g.strokeStyle = ink
    const count = edges.length
    g.beginPath()
    for (let k = 0; k < count; k++) {
      const spread = (k - (count - 1) / 2) * pair.spacing
      g.moveTo(a.x, a.y)
      g.bezierCurveTo(
        p[0] + normal[0] * spread,
        p[1] + normal[1] * spread,
        p[2] + normal[0] * spread,
        p[3] + normal[1] * spread,
        b.x,
        b.y
      )
    }
    g.globalAlpha = weak ? 0.075 : strong ? 0.88 : count > 1 ? 0.34 : 0.24
    g.lineWidth = clamp((strong ? 1.25 : 0.83) / s, 0.3, 5)
    g.stroke()
    if ((strong || (!weak && count >= 5)) && s > 0.33) {
      const m = curve(pair, 0.5)
      g.globalAlpha = 1
      if ((strong || count >= 18) && s > 0.68) {
        disc(g, m.x, m.y, 12 / s, '#141c2e', strong ? '#fafbff' : '#8596b3', 1 / s)
        label(g, count, m.x, m.y + 0.8 / s, 11.5 / s, '#f5f8ff', 700, 20 / s)
      } else disc(g, m.x, m.y, 2.6 / s, '#e0edff', '#10162c', 1 / s)
    }
  }
  g.restore()
}
export function captions(g, items, W, H, view, graph) {
  const used = [],
    boxes = []
  for (const item of items.sort((a, b) => b.w - a.w)) {
    const { n, x, y, w, info, ref } = item
    const main = n.value.role === 'sphere',
      group = main || n.value.role === 'lane'
    const anchor = ref?.value?.slot != null
    if (anchor && w < 540) continue
    if (!main && group && w < 111) continue
    if (!group && (w < 34 || w >= 180)) continue
    const fs = main
      ? clamp(w * 0.094, W < 580 ? 11.5 : 15, 24)
      : group
        ? clamp(w * 0.09, 12, 21)
        : 10.5
    const max = main
      ? Math.max(w * 0.94, Math.min(184, W * 0.215))
      : Math.max(w * (group ? 1.08 : 0.71), 53)
    const title = (info?.index >= 0 ? '↶ ' : info && w < 180 ? '↗ ' : '') + n.name
    g.font = '650 ' + fs + 'px ' + type
    let shown = title
    if (!main && g.measureText(shown).width > max && shown.length > 9)
      shown =
        shown.slice(
          0,
          Math.max(7, Math.floor((shown.length * max) / g.measureText(shown).width) - 1)
        ) + '…'
    const width = Math.min(max, g.measureText(shown).width)
    const sub = group && w > 107 ? caption(n) : ''
    const Y = group ? y + w * 0.47 + fs * 0.55 + (main ? 4 : 2) : y - (w * 470) / 1600,
      height = fs + (sub ? 18 : 2)
    if (x + width / 2 < 0 || x - width / 2 > W || Y < 0 || Y > H) continue
    if (
      used.some(
        ([a, b, r, h]) =>
          Math.abs(x - a) < (width + r) / 2 + 4 && Math.abs(Y - b) < (height + h) / 2 + 3
      )
    )
      continue
    used.push([x, Y, width, height])
    const hot = !view.focus && (view.hotGroup === n.id || view.hotObject === n.id)
    label(g, shown, x, Y, fs, hot ? n.value.tone : '#f4f6ff', 650, max, type, 4.8)
    if (sub)
      label(
        g,
        sub,
        x,
        Y + fs * 0.5 + 10,
        Math.min(14, Math.max(11, fs * 0.69)),
        n.value.tone,
        550,
        Math.max(108, max),
        type,
        3.75
      )
    if (!view.focus)
      boxes.push({ id: ref?.id || n.id, x, y: Y + (sub ? 7 : 0), w: width + 8, h: height + 6 })
  }
  if (!view.focus) view.labels = boxes
}
