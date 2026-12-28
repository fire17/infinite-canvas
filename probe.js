import { add, stroke } from './core.js'
import { plates } from './lab.js'

// An offline, deterministic agent recipe. Each item is a normal editable object.
// Operators can also submit the resulting plan to /api/ops as one transaction.
export function probe(parent, spot, unit, number, title) {
  const name = title || 'Voyager ' + String(number).padStart(2, '0')
  const sprite = (id, cell, x, y, w, label) => {
    const [, , sw, sh] = plates.sprites[cell]
    return add(id, 'sprite', label, { x, y, w, h: (w * sh) / sw, sheet: 'sprites', cell })
  }
  const ship = sprite(parent, 0, spot.x, spot.y, 102 * unit, name)
  ship.data.kind = 'station'
  ship.data.value = { mission: 'probe', source: 'mock' }
  const child = ship.id
  const panel = (owner, name, mode, x, y, w, base, unit, seed) =>
    add(owner, 'app', name, {
      x,
      y,
      w,
      h: 0.58 * w,
      value: { mode, source: 'mock', base, unit, seed, range: 1, step: 0 },
    })
  const laptop = sprite(child, 8, 36, 269, 406, 'Flight deck')
  const orbit = Array.from({ length: 121 }, (_, i) => {
    const a = (i / 120) * Math.PI * 2
    return [Math.cos(a) * 862, Math.sin(a) * 534, 0.5]
  })
  const trace = stroke(child, orbit, '#ffcf72', 4)
  return [
    ship,
    trace,
    sprite(child, 3, 650, -398, 283, 'Companion moon'),
    sprite(child, 2, -265, 341, 202, 'Pilot'),
    sprite(child, 5, 338, 341, 175, 'Navigator'),
    laptop,
    panel(laptop.id, name + ' · Waypoints', 'route', 11, -151, 920, 5, 'stops', number),
    panel(child, name + ' · Altitude', 'pulse', -550, 491, 413, 630, 'm', number + 1),
    panel(child, name + ' · Radio', 'wave', 557, 491, 413, 94, 'MHz', number + 2),
  ]
}
