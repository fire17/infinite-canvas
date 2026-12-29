import { stepNode } from './paths.js'

const title = '"DM Sans", Arial, sans-serif',
  font = '"DM Sans", Arial, sans-serif'
function text(g, s, x, y, px, ink, max = 470, face = font, weight = 520, align = 'left') {
  if (s == null) return
  g.font = weight + ' ' + px + 'px ' + face
  g.textAlign = align
  g.textBaseline = 'middle'
  g.direction = /[\u0590-\u05ff]/.test(s) ? 'rtl' : 'ltr'
  g.fillStyle = ink
  g.fillText(String(s), x, y, max)
}
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s)
function bar(g, x, y, w, h, ink) {
  g.fillStyle = ink
  g.fillRect(x, y, w, h)
}
function briefing(g, graph, n) {
  const root = n.value?.head || graph.get('sea').value
  const ink = '#17233a',
    muted = '#495775',
    line = '#b0bcd1',
    hot = '#5646be'
  const slots = graph.children(n.id).filter((a) => a.value?.slot != null)
  const cover = stepNode(
    graph,
    slots.find((a) => a.value.slot === 0)
  )
  const publicSource = root.unit === 'modules'
  text(
    g,
    publicSource ? 'INFINITE CANVAS     /     SOURCE NOTES' : 'THE LAB     /     RESEARCH NOTES',
    -622,
    -309,
    15,
    hot,
    585,
    font,
    720
  )
  text(g, n.name, -625, -253, 64, ink, 640, title, 680)
  text(g, root.date, 645, -307, 17, muted, 250, font, 580, 'right')
  const items = [
    [root.projects, root.unit],
    [root.edges, 'links'],
    [root.groups, 'fields'],
  ]
  for (const [i, [value, unit]] of items.entries()) {
    const x = 135 + i * 185
    text(g, value, x, -250, 41, ink, 89, title, 680)
    text(g, unit, x + 83, -245, 17, muted, 89)
  }
  bar(g, -622, -198, 1267, 1.7, ink)
  bar(g, -70, -174, 1, 457, line)
  if (cover) {
    text(
      g,
      cover.name + '    /    ' + (cover.value?.metric || 0) + ' ' + root.unit,
      -360,
      307,
      16,
      ink,
      440,
      font,
      600,
      'center'
    )
  }
  for (const raw of slots) {
    const i = raw.value.slot
    if (!i) continue
    const t = stepNode(graph, raw),
      v = t.value || {},
      y = raw.y
    if (i > 1) bar(g, -38, y - 82, 681, 1, line)
    text(
      g,
      '0' + (i + 1) + '    /    ' + (v.source || 'Source unavailable'),
      133,
      y - 48,
      14.5,
      muted,
      430,
      font,
      620
    )
    text(g, cut(t.name, 45), 133, y - 12, 29, ink, 462, title, 665)
    text(g, '↗', 641, y - 13, 27, hot, 37, font, 600, 'right')
    if (v.counts?.arrived != null && v.counts?.waiting != null) {
      const a = v.counts.arrived,
        b = v.counts.waiting,
        total = a + b
      bar(g, 133, y + 22, 489, 8, '#ff986c')
      bar(g, 133, y + 22, (489 * a) / Math.max(1, total), 8, '#35776f')
      text(g, a + ' reached     ·     ' + b + ' waiting', 133, y + 50, 17, ink)
      text(
        g,
        Math.round((1000 * a) / Math.max(1, total)) / 10 + '%',
        622,
        y + 50,
        17,
        ink,
        98,
        font,
        640,
        'right'
      )
    } else {
      const links = graph
        .children(t.id)
        .filter((k) => (k.generated || k.kind === 'imprint') && k.kind !== 'gateway')
      const body =
        v.detail ||
        [
          (v.metric ?? links.length) + ' ' + (v.unit || root.unit),
          ...links.slice(0, 3).map((l) => l.name),
        ].join('   ·   ')
      for (const [j, row] of wrap(g, body, 490, 2, 18).entries())
        text(g, row, 133, y + 24 + j * 22, 18, muted, 495)
    }
  }
  bar(g, -622, 318, 1267, 1, line)
}
export function sheet(g, n, c, { scale, W, H }, graph) {
  const light = n.value?.paper === 'paper',
    s = scale * c.z,
    x = W / 2 - c.x * s,
    y = H / 2 - c.y * s
  g.fillStyle = light ? '#f6f8fd' : '#090d18'
  g.fillRect(0, 0, W, H)
  g.save()
  const step = 80 * Math.pow(4, Math.ceil(Math.log(0.48 / s) / Math.log(4))) * s
  if (step > 0 && Number.isFinite(x + y + step)) {
    g.fillStyle = light ? '#7c87a432' : '#a6acdf44'
    for (let i = x % step; i < W; i += step)
      for (let j = y % step; j < H; j += step) g.fillRect(i, j, 1.6, 1.6)
  }
  if (['briefing', 'reading'].includes(n.value?.layout) && s > 0.018) {
    g.translate(x, y)
    g.scale(s, s)
    if (n.value.layout === 'briefing') briefing(g, graph, n)
    else reading(g, graph, n)
  }
  g.restore()
}
export function marker(g, raw, n, x, y, w, selected, compact) {
  const missing = n.kind === 'reference'
  const h = (w * raw.h) / raw.w
  if (!Number.isFinite(x + y + w + h) || w < 16) return
  g.save()
  if (missing) {
    bar(g, x - w / 2, y - h / 2, w, h, '#302625')
    text(g, 'Missing source', x, y - 8, 15, '#ffc896', w * 0.9, font, 680, 'center')
    text(g, raw.name, x, y + 14, 13, '#ffeedd', w * 0.92, font, 520, 'center')
  }
  if (selected) {
    g.strokeStyle = '#398ce9'
    g.lineWidth = 2
    g.setLineDash([6, 4])
    g.strokeRect(x - w / 2, y - h / 2, w, h)
    g.setLineDash([])
    bar(g, x + w / 2 - 4, y + h / 2 - 4, 10, 10, '#398ce9')
  }
  if (!compact && w >= 70 && w < 2100) {
    const msg = missing
      ? '!   Relink'
      : (raw.kind === 'reference' ? '↗   ' : '▣   ') + cut(n.name, 30)
    g.font = '600 12px ' + font
    const pad = Math.min(w + 32, g.measureText(msg).width + 22)
    g.fillStyle = '#212943'
    g.beginPath()
    g.roundRect(x - pad / 2, y + h / 2 + 5, pad, 24, 6)
    g.fill()
    text(
      g,
      msg,
      x,
      y + h / 2 + 17,
      12,
      missing ? '#ffbe87' : '#e8ead8',
      pad - 13,
      font,
      610,
      'center'
    )
  }
  g.restore()
}

function wrap(g, value, width, max, px) {
  g.font = '480 ' + px + 'px ' + font
  const lines = []
  for (const word of String(value).trim().split(/\s+/)) {
    const next = lines.length ? lines.at(-1) + ' ' + word : word
    if (lines.length && g.measureText(next).width <= width) lines[lines.length - 1] = next
    else if (lines.length === max) {
      lines[max - 1] = lines[max - 1].replace(/[.,:!?]$/, '') + '…'
      break
    } else lines.push(word)
  }
  return lines
}
function reading(g, graph, n) {
  const v = n.value?.head || graph.get('sea').value
  const ink = '#17233a',
    muted = '#495775',
    hot = '#5646be'
  const slots = graph.children(n.id).filter((a) => a.value?.reading && !a.hidden)
  text(
    g,
    n.generated ? 'RESEARCH     /     SELECTED SOURCES' : 'RESEARCH     /     MY SELECTION',
    -623,
    -312,
    15,
    hot,
    510,
    font,
    700
  )
  text(g, n.name, -625, -259, 58, ink, 903, title, 680)
  text(g, v?.date || '', 637, -302, 17, muted, 238, font, 550, 'right')
  text(
    g,
    slots.length +
      (n.value.frozen ? ' saved ' : ' linked ') +
      (slots.length === 1 ? 'record' : 'records'),
    637,
    -252,
    25,
    ink,
    308,
    title,
    520,
    'right'
  )
  bar(g, -622, -207, 1260, 1.6, ink)
  for (const raw of slots) {
    const t = stepNode(graph, raw),
      a = t.value || {},
      x = raw.x + 78,
      y = raw.y
    const missing = t.kind === 'reference'
    const k = raw.value.slot
    bar(g, raw.x - 53, y + 85, 603, 1, '#b0bcd1')
    const meta = [a.source || 'Unavailable', a.state || a.tier].filter(Boolean).join('   ·   ')
    text(g, '0' + k + '    /    ' + cut(meta, 56), x, y - 56, 14, hot, 442, font, 650)
    const rtl = /[\u0590-\u05ff]/.test(t.name)
    text(
      g,
      cut(t.name, 48),
      rtl ? x + 444 : x,
      y - 23,
      25,
      ink,
      444,
      rtl ? font : title,
      610,
      rtl ? 'right' : 'left'
    )
    text(g, '↗', x + 462, y - 23, 21, hot, 24, font, 600)
    const m = a.metric == null ? '' : a.metric + ' ' + (a.unit || a.tag || 'entries')
    const extra = graph
      .children(t.id)
      .filter((e) => e.generated && !e.id.startsWith('context-'))
      .slice(0, 4)
      .map((e) => e.name)
      .join(' · ')
    const body = missing
      ? 'Select this link and change the source.'
      : a.detail || [m, extra].filter(Boolean).join('   ·   ') || a.tag || ''
    const dir = /[\u0590-\u05ff]/.test(body)
    for (const [j, line] of wrap(g, body, 455, 3, 17).entries())
      text(
        g,
        line,
        dir ? x + 465 : x,
        y + 11 + 22 * j,
        17,
        muted,
        465,
        font,
        480,
        dir ? 'right' : 'left'
      )
  }
}
