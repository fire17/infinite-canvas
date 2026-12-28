// One clock sampled by the canvas and app directory. Live feeds supply their
// own complete samples through normal graph transactions, never through a timer.
export function readings(v, now = Date.now()) {
  const count = 48,
    t = Math.floor((v.hold ?? now) / 1000)
  if (v.source === 'external')
    return v.data.slice(-count * v.range).filter((x, i, a) => (a.length - 1 - i) % v.range === 0)
  return Array.from({ length: count }, (_, i) => {
    const x = t - (count - i - 1) * v.range + v.seed * 19
    return Math.max(
      1,
      Math.round(
        v.base *
          (1 +
            0.13 * Math.sin(x * 0.26) +
            0.063 * Math.cos(x * 1.8) +
            0.06 * Math.sin(0.65 * x) +
            0.04 * Math.sin(x * 8.99))
      )
    )
  })
}
export const stages = ['Discover', 'Plan', 'Build', 'Review', 'Ship']
export function metric(n, now) {
  const v = n.value
  return v.mode === 'route' ? stages[v.step % 5] : readings(v, now).at(-1) + ' ' + v.unit
}
export function actions(v) {
  if (v.mode === 'route') return ['Reset route', v.step >= 4 ? 'Start again' : 'Next step']
  return [
    v.source === 'external'
      ? 'Stride ×' + v.range
      : v.range === 1
        ? 'Last 48 s'
        : v.range === 3
          ? 'Last 144 s'
          : 'Last 8 min',
    v.hold ? 'Resume' : 'Pause',
  ]
}
export function control(v, i, now = Date.now()) {
  if (v.mode === 'route') return { ...v, step: i ? (v.step + 1) % 5 : 0 }
  if (i === 0) return { ...v, range: v.range === 10 ? 1 : v.range === 3 ? 10 : 3 }
  return { ...v, hold: v.hold ? null : now }
}
const colors = ['#64edda', '#f7a5cd', '#ffc986', '#9bc4ff']
export function instrument(g, n) {
  const v = n.value,
    line = colors[Math.abs(v.seed | 0) % 4],
    route = v.mode === 'route'
  const vals = readings(v),
    max = Math.max(...vals),
    min = Math.min(...vals)
  const box = (x, y, w, h, r, fill, edge) => {
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fillStyle = fill
    g.fill()
    if (edge) {
      g.lineWidth = 1.35
      g.strokeStyle = edge
      g.stroke()
    }
  }
  function text(s, x, y, sz, color = '#f5f2df', weight = 550, width = 392) {
    g.fillStyle = color
    g.font = weight + ' ' + sz + 'px system-ui'
    g.fillText(s, x, y, width)
  }
  const panel = g.createLinearGradient(-200, -130, 250, 145)
  panel.addColorStop(0, '#132d46')
  panel.addColorStop(0.7, '#0b1931')
  panel.addColorStop(1, '#233454')
  box(-250, -145, 500, 290, 21, '#714631', '#ffdc8a')
  box(-246, -141, 492, 282, 18, panel, '#f5b663')
  for (const x of [-236, 236]) for (const y of [-131, 131]) box(x - 2, y - 2, 4, 4, 2, '#ffd185')
  const live = v.source === 'external'
  text(n.name, -218, -95, 25, '#fcf5dd', 660, 316)
  g.textAlign = 'right'
  text(
    live ? 'FEED' : v.hold ? 'PAUSED' : 'SIMULATED',
    217,
    -97,
    12,
    v.hold ? '#e6be98' : line,
    700,
    106
  )
  g.textAlign = 'left'
  text(
    route ? '0' + (v.step + 1) + '  /  ' + stages[v.step] : String(vals.at(-1)),
    -218,
    -40,
    36,
    line,
    650,
    278
  )
  g.textAlign = 'right'
  text(String(v.unit), 218, -43, 17, '#d1dce9', 500, 160)
  if (route) {
    for (let i = 0; i < 5; i++) {
      const x = -184 + i * 92,
        done = i <= v.step
      if (i < 4) box(x, 10, 92, 3, 0, i < v.step ? line : '#384f68')
      box(x - 11, 0, 22, 22, 11, done ? line : '#132336', line)
      if (i === v.step) box(x - 5, 6, 10, 10, 6, '#102039')
      g.textAlign = 'center'
      text(stages[i], x, 52, 14, done ? '#f4ebd8' : '#acbad3')
    }
  } else {
    const w = 436 / Math.max(1, vals.length - 1)
    for (let j = 0; j < 4; j++) box(-218, -14 + 24 * j, 436, 1, 0, '#ffffff17')
    if (v.mode === 'pulse') g.beginPath()
    vals.forEach((v0, i) => {
      const x = -218 + i * w,
        y = 50 - (58 * (v0 - min)) / Math.max(1, max - min)
      if (v.mode === 'pulse') g.lineTo(x, y)
      if (v.mode === 'bars') box(x, -10 + y, Math.min(w * 0.63, 18), 67 - y, 2, line)
      if (v.mode === 'wave')
        box(x, y * 0.52 - 14, Math.min(w * 0.58, 13), 71 - y, 4, i % 4 ? line : '#e6eaff')
    })
    if (v.mode === 'pulse') {
      g.strokeStyle = line
      g.lineWidth = 3
      g.stroke()
      g.lineTo(vals.length > 1 ? 218 : -218, 58)
      g.lineTo(-218, 58)
      g.closePath()
      g.fillStyle = line + '1e'
      g.fill()
    }
  }
  g.textAlign = 'center'
  actions(v).forEach((label, i) => {
    if (live && !route && i) {
      text('External samples', 115, 106, 15, line)
      return
    }
    box(-218 + i * 229, 76, 207, 46, 12, i ? line : '#283e58')
    text(label, -114 + i * 229, 105, 17, i ? '#102239' : '#e9edf8', 640)
  })
}
