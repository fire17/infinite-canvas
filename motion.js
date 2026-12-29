// Advance by frames we could actually display. Never catch up in a single
// frame after tab suspension or a slow layout pass.
export function animateFrames(duration, alive, paint) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  return new Promise((resolve) => {
    let elapsed = 0,
      last
    function tick(now) {
      if (!alive()) return resolve(false)
      elapsed += Math.min(34, Math.max(0, now - (last ?? now)))
      last = now
      const t = reduced ? 1 : Math.min(1, elapsed / duration)
      paint(t * t * (3 - 2 * t))
      if (t === 1) resolve(true)
      else requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}
// Interpolate reciprocal scale to keep the same world point under the cursor.
export function interpolate(a, b, t) {
  if (t === 1) return { ...b }
  if (!t) return { ...a }
  const z = a.z * Math.pow(b.z / a.z, t)
  const u = Math.abs(b.z / a.z - 1) < 1e-7 ? t : (1 / z - 1 / a.z) / (1 / b.z - 1 / a.z)
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z }
}
