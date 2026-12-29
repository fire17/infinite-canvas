import test from 'node:test'
import assert from 'node:assert/strict'
import { Graph } from '../public/core.js'
import { buildMind } from '../public/neural.js'
import { modules } from '../scripts/modules.mjs'
import { follow } from '../public/paths.js'
import { cameraAt, fork, origin, pose, project } from '../public/depth.js'
import { topology, curve, nearestBundle } from '../public/network.js'
import { interpolate } from '../public/motion.js'

test('Off-centre landings preserve every projected descendant through a coordinate change', () => {
  for (const count of [1, 2, 9, 23, 410]) {
    for (const i of [0, Math.floor(count / 2), count - 1]) {
      const step = fork(i, count, count === 9)
      const end = cameraAt(step, 1)
      for (const yaw of [-0.65, 0, 0.54]) {
        for (const [w, h] of [
          [390, 840],
          [1440, 900],
        ]) {
          for (const local of [origin, fork(1, 7), pose(fork(8, 9), fork(19, 20))]) {
            const a = project(pose(step, local), end, yaw, 0.4, w, h)
            const b = project(local, origin, yaw, 0.4, w, h)
            for (const k of ['x', 'y', 'z', 'r']) assert.ok(Math.abs(a[k] - b[k]) < 1e-8)
          }
          for (let j = 0; j <= 100; j++) {
            const p = project(step, cameraAt(step, j / 100), yaw, 0.4, w, h)
            assert.ok(p.x > 0 && p.x < w && p.y > 0 && p.y < h)
          }
        }
      }
    }
  }
})
test('A pointer anchor stays fixed even during a long log-space zoom', () => {
  const start = { x: 3, y: -12, z: 0.29 },
    end = { x: 0, y: 0, z: 1e6 }
  const focus = [85, -23]
  for (const [index, k] of ['x', 'y'].entries())
    end[k] = focus[index] - ((focus[index] - start[k]) * start.z) / end.z
  for (let i = 0; i <= 100; i++) {
    const c = interpolate(start, end, i / 100)
    for (const [idx, k] of ['x', 'y'].entries())
      assert.ok(Math.abs((focus[idx] - c[k]) * c.z - (focus[idx] - start[k]) * start.z) < 1e-6)
  }
})
test('Each bundle retains the source, direction and usable portal for its evidence', async () => {
  const data = await modules()
  const g = new Graph(buildMind(data))
  const t = topology(g)
  assert.equal(t.edges.length, data.edges.length)
  assert.ok(t.pairs.length > 1)
  const unique = new Set()
  let pickable = 0
  for (const b of t.pairs) {
    for (const e of b.edges) {
      assert.ok(e.link.out)
      assert.equal(e.target.id, e.link.to)
      assert.ok(follow(g, { space: e.source.id }, e.target.id))
      assert.notEqual(e.to, e.from)
      assert.ok(!unique.has(e.link))
      unique.add(e.link)
    }
    const m = curve(b, 0.5)
    if (nearestBundle(t, m.x, m.y, 6) === b) pickable++
  }
  assert.ok(pickable >= t.pairs.length * 0.75)
  assert.equal(nearestBundle(t, 0, 0, 10), undefined)
})
