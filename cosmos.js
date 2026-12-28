let sky
function chart() {
  const c = document.createElement('canvas')
  c.width = 3200
  c.height = 2800
  const g = c.getContext('2d')
  g.translate(1600, 1400)
  g.scale(2, 2)
  let state = 13
  const random = () => ((state = Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  function mist(x, y, r, color) {
    const m = g.createRadialGradient(x, y, 0, x, y, r)
    m.addColorStop(0, color)
    m.addColorStop(1, color.slice(0, 7) + '00')
    g.fillStyle = m
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }

  // Domain-warped, seeded dust lanes. Sample once, in world coordinates.
  const gas = document.createElement('canvas')
  gas.width = 1280
  gas.height = 1120
  const gc = gas.getContext('2d'),
    pixels = gc.createImageData(gas.width, gas.height)
  const field = Float32Array.from({ length: 65536 }, () => random())
  function noise(x, y) {
    const l = Math.floor(x),
      h = Math.floor(y),
      j = (h * 256 + l) & 65535
    let a = x - l,
      b = y - h
    a = a * a * (3 - 2 * a)
    b = b * b * (3 - 2 * b)
    return (
      (field[j] * (1 - a) + field[(j + 1) & 65535] * a) * (1 - b) +
      (field[(j + 256) & 65535] * (1 - a) + field[(j + 257) & 65535] * a) * b
    )
  }
  for (let j = 0, idx = 0; j < gas.height; j++) {
    for (let i = 0; i < gas.width; i++) {
      const x = i - 640,
        y = j - 560,
        bend = noise(i / 132, j / 117)
      let u = i / 96 + bend,
        v = j / 115 - noise(i / 111 + 5, j / 99),
        a = 0.55,
        dust = 0
      for (let k = 0; k < 7; k++) {
        dust += a * noise(u, v)
        a *= 0.55
        u *= 2.08
        v *= 2.05
      }
      const dist = (y + 0.47 * x + 127 * Math.sin(x / 210) + 85 * bend - 38) / 95
      const band = 1 / (1 + dist * dist)
      const edge = Math.min(1, (640 - Math.abs(x)) / 98, (560 - Math.abs(y)) / 91)
      const power = edge * (0.18 + band) * (dust * dust * 1.74 + 0.16) * (1 + random() * 0.12)
      const warm = noise(u / 380 + 5, v / 380 + 9)
      pixels.data[idx++] = 8 + power * (3 + 65 * warm)
      pixels.data[idx++] = 15 + power * (81 - 51 * warm)
      pixels.data[idx++] = 38 + power * (91 + 26 * bend)
      pixels.data[idx++] = 255
    }
  }
  gc.putImageData(pixels, 0, 0)
  g.drawImage(gas, -800, -700, 1600, 1400)
  g.globalCompositeOperation = 'lighter'
  mist(-55, -18, 428, '#0b667d7d')
  mist(550, 198, 322, '#16587b52')
  mist(-516, -180, 324, '#4439746c')
  for (let i = 0; i < 8300; i++) {
    const x = random() * 1598 - 799,
      y = random() * 1398 - 699
    const size = random() ** 8 * 1.15 + 0.15
    g.fillStyle = ['#afe4ffc9', '#fffadecf', '#fda47ca3', '#8be6fb96'][i % 4]
    g.beginPath()
    g.arc(x, y, size, 0, 7)
    g.fill()
    if (i % 47 === 0) {
      mist(x, y, 8, '#6ff3ff59')
      g.beginPath()
      for (let a = 0; a < 8; a++) {
        const r = a % 2 ? 0.8 : random() * 4 + 2
        g.lineTo(x + Math.sin((a * Math.PI) / 4) * r, y + Math.cos((a * Math.PI) / 4) * r)
      }
      g.closePath()
      g.fillStyle = i % 2 ? '#fff8d9' : '#a4d7ff'
      g.fill()
    }
  }
  for (let i = 0; i < 19; i++) {
    let x = random() * 1450 - 725,
      y = random() * 860 - 430
    g.beginPath()
    g.moveTo(x, y)
    g.fillStyle = '#c4dbff'
    for (let a = 0; a < 6; a++) {
      x += random() * 91 - 35
      y += random() * 75 - 37
      g.lineTo(x, y)
      g.fillRect(x - 1, y - 1, 2, 2)
    }
    g.strokeStyle = '#7aa3e94a'
    g.lineWidth = 0.62
    g.stroke()
  }
  for (const [rx, ry, r, d] of [
    [315, 193, 0.03, 1],
    [322, 198, 0.03, 0],
    [578, 286, 0, 1],
    [590, 291, 0, 0],
    [737, 320, -0.38, 0],
    [717, 351, 0.3, 0],
    [693, 318, 0.29, 1],
  ]) {
    g.setLineDash(d ? [2, 5] : [])
    g.beginPath()
    g.ellipse(0, 0, rx, ry, r, 0, Math.PI * 2)
    g.strokeStyle = d ? '#ffd590ae' : '#ffd3844d'
    g.lineWidth = d ? 1.2 : 0.6
    g.stroke()
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6,
        x = Math.cos(a) * rx,
        y = Math.sin(a) * ry
      g.save()
      g.rotate(r)
      g.translate(x, y)
      g.rotate(0.785)
      g.fillStyle = '#ffe9ad'
      g.fillRect(-1.7, -1.7, 3.4, 3.4)
      g.restore()
    }
  }
  return c
}
export function skyChart(g, x, y, s) {
  g.fillStyle = '#080f26'
  g.fillRect(0, 0, g.canvas.width, g.canvas.height)
  sky ??= chart()
  // Sample only the visible portion, keeping texture coordinates well-conditioned.
  const w = 1600 * s,
    h = 1400 * s
  const l = Math.max(0, x - w / 2),
    t = Math.max(0, y - h / 2)
  const r = Math.min(g.canvas.width, x + w / 2),
    b = Math.min(g.canvas.height, y + h / 2)
  if (r > l && b > t)
    g.drawImage(
      sky,
      1600 + ((l - x) * 2) / s,
      1400 + ((t - y) * 2) / s,
      ((r - l) * 2) / s,
      ((b - t) * 2) / s,
      l,
      t,
      r - l,
      b - t
    )
}
export function lens(g) {
  g.beginPath()
  g.arc(0, 0, 248, 0, 7)
  const m = g.createRadialGradient(-80, -80, 40, 0, 0, 250)
  m.addColorStop(0, '#325b89')
  m.addColorStop(0.78, '#132348')
  m.addColorStop(1, '#08798c')
  g.fillStyle = m
  g.fill()
  g.strokeStyle = '#ffc95e'
  g.lineWidth = 4
  g.stroke()
  for (const r of [239, 217, 206, 153]) {
    g.beginPath()
    g.arc(0, 0, r, 0, 7)
    g.strokeStyle = '#88f7e8a4'
    g.lineWidth = 0.7
    g.stroke()
  }
  for (let i = 0; i < 360; i++) {
    g.rotate(Math.PI / 180)
    g.fillStyle = '#f6dea5'
    g.fillRect(0, 222, i % 10 ? 0.65 : 2, i % 10 ? 4 : 12)
    const y = (i * 77) % 205,
      r = i % 7 === 0 ? 1.5 : 0.55
    g.fillRect(0, y, r, r)
  }
}

export function room(g, hue) {
  // Brass frame, night window, architectural trim, floorboards and desk lights.
  function slab(x, y, w, h, r, fill, stroke) {
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fillStyle = fill
    g.fill()
    if (stroke) {
      g.lineWidth = 2
      g.strokeStyle = stroke
      g.stroke()
    }
  }
  const swatches = ['#226362', '#4f3d65', '#275480', '#833c35']
  const wall = g.createLinearGradient(0, -174, 0, 161)
  wall.addColorStop(0, swatches[hue % 4] || swatches[0])
  wall.addColorStop(0.9, '#14213a')
  slab(-249, -201, 498, 402, 24, '#4e3024', '#ffd78a')
  slab(-240, -192, 480, 384, 19, wall, '#ca8442')
  slab(-222, -171, 444, 327, 12, '#01081822', '#f2b875')
  slab(-94, -168, 188, 228, 85, '#94562f', '#f5d698')
  slab(-85, -159, 170, 218, 84, '#101936', '#e1ba75')
  for (let i = 0; i < 31; i++) {
    const x = 69 * Math.sin(i * 781 + hue),
      y = -58 + 77 * Math.sin(i * 3)
    g.fillStyle = i % 3 ? '#ffe49b' : '#94e3ff'
    g.fillRect(x, y, i % 4 ? 2 : 4, i % 4 ? 2 : 4)
  }
  slab(-4, -156, 8, 182, 2, '#d29c53')
  slab(-84, -74, 168, 7, 2, '#d29c53')
  slab(-222, 53, 444, 117, 9, '#774633', '#bb7746')
  for (let i = 0; i < 7; i++) slab(-221, 60 + 16 * i, 443, 10, 1, i % 2 ? '#a96b41' : '#965f3d')
  for (const x of [-198, 198]) {
    slab(x - 3, -175, 6, 68, 3, '#fac063')
    const light = g.createRadialGradient(x, -84, 4, x, -84, 74)
    light.addColorStop(0, '#ffe089bf')
    light.addColorStop(1, '#ffa33400')
    g.fillStyle = light
    g.fillRect(x - 74, -158, 148, 148)
    slab(x - 16, -109, 32, 47, 15, '#fff1ae', '#ffc369')
    slab(x - 21, -111, 42, 8, 4, '#ad602d', '#ffc369')
    slab(x - 21, -69, 42, 8, 4, '#ad602d', '#ffc369')
  }
  slab(-225, 153, 450, 21, 8, '#cf8a42', '#ffe59f')
}
