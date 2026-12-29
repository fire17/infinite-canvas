// Each node has its own horizontal coordinate frame. Translate and change
// scale along one curve, so an off-centre target stays inside the frustum.
export const origin = { x: 0, y: 0, z: 0, s: 1 }
export function fork(i, count, centerFirst = false) {
  const mid = Math.floor(count / 2)
  const slot = centerFirst ? (i === 0 ? mid : i <= mid ? i - 1 : i) : i
  const u = (2 * slot + 1) / count - 1
  return {
    x: u,
    y:
      count === 1
        ? 0
        : Math.abs(u) * 0.046 + (count > 4 && count < 11 ? (slot % 2 ? 0.036 : -0.036) : 0),
    z: 1,
    s: Math.min(0.59, 0.86 / count),
  }
}
export function pose(parent, child) {
  return {
    x: parent.x + child.x * parent.s,
    y: parent.y + child.y,
    z: parent.z + child.z,
    s: parent.s * child.s,
  }
}
export function cameraAt(step, t) {
  const s = step.s ** t
  return { x: step.x * (1 - s * (1 - t)), y: step.y * t, z: t, s }
}
export function project(p, cam, yaw, pitch, W, H) {
  const x = (p.x - cam.x) / cam.s,
    y = p.y - cam.y,
    z = p.z - cam.z
  const a = Math.cos(yaw),
    b = Math.sin(yaw)
  const lateral = x * a + b * z * 0.224
  const depth = z - 0.46 * b * x
  // The horizon keeps distant generations clear of navigation. Vertical
  // offsets shrink in perspective, including when flying backwards.
  const d = Math.max(0.36, 1 + 0.36 * depth)
  const height =
    (y * 1.18) / (1 + 0.4 * Math.max(0, depth)) -
    ((0.347 + 0.31 * pitch) * depth) / Math.max(0.44, 1 + 0.57 * depth)
  return {
    x: W * (0.5 + (0.626 * lateral) / d),
    y: H * (0.746 + height),
    r: Math.min(0.081 * H, (0.079 * Math.min(W, H) * (p.s / cam.s) ** 0.38) / d),
    z,
  }
}
