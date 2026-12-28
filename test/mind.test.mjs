import test from 'node:test'
import assert from 'node:assert/strict'
import { Graph, add, convert } from '../public/core.js'
import { pack, buildMind } from '../public/neural.js'
import { routeOf, trace, follow, searchMind } from '../public/paths.js'
import { compose } from '../server/research.mjs'
function fixture(swap = false) {
  const nodes = ['one', 'two', 'three'].map((id) => ({
    id,
    label: id,
    lane: 'mind',
    group: 'Experiments',
    state: 'active',
  }))
  if (swap) nodes.reverse()
  return buildMind({
    nodes,
    date: '2026-01-01',
    edges: [
      [0, 1, 'uses', 'pair'],
      [1, 2, 'link', 'pair'],
    ],
    cloud: { nodes: [], edges: [] },
    flow: [],
    checks: { file: 'report', total: 0, open: 0, runs: {}, map: {} },
    reports: { insights: [{ title: 'Paired', kind: 'shared', nodes: ['one', 'two'] }] },
  })
}
test('Siblings fit inside the visible disc, including dense reports', () => {
  for (let n = 1; n <= 150; n++) {
    const children = pack(n)
    assert.equal(children.length, n)
    for (const [i, [x, y, w]] of children.entries()) {
      assert.ok(Math.hypot(x, y) + w / 2 < 718, n + ' protrudes')
      for (const [a, b, other] of children.slice(i + 1))
        assert.ok(Math.hypot(x - a, y - b) > (w + other) * 0.5, n + ' overlaps')
    }
  }
})
test('Relationships share one object across revisits and the camera round-trips', () => {
  const g = new Graph(fixture()),
    a = 'work-one',
    b = 'work-three'
  assert.deepEqual(trace(g, a, b), [a, 'work-two', b])
  assert.equal(searchMind(g, 'two')[0].id, 'work-two')
  const there = follow(g, { space: a }, b),
    back = follow(g, { space: b, chain: there.chain }, a)
  assert.equal(back.chain.length, 11)
  const cycle = back.chain.slice(3)
  const chain = back.chain.slice(0, 3)
  for (let i = 0; i < 1800; i++) chain.push(...cycle)
  const route = routeOf(g, { space: a, chain })
  assert.equal(route.length, 14404)
  assert.equal(route.at(-1).id, a)
  const origin = { x: 202.543, y: -144.19, z: 0.413 }
  for (const n of route.slice(-10)) {
    const result = convert(convert(origin, n, false), n, true)
    for (const k in origin) assert.ok(Math.abs(result[k] - origin[k]) < 1e-9)
  }
})
test('Source reorder preserves ink on a connection, and missing parents recover at root', () => {
  const seed = fixture(),
    g = new Graph(seed)
  const rel = g.children('work-one').find((n) => n.name === 'two')
  const mark = add(rel.id, 'text', 'Note', { value: 'note' })
  g.transact([mark])
  const rows = [g.get(mark.id)]
  const after = compose(fixture(true), rows, 1)
  assert.equal(after.get(rel.id).name, 'two')
  assert.equal(after.children(rel.id).at(-1).value, 'note')
  const fallback = compose({ nodes: [seed.nodes[0]] }, rows, 2)
  assert.equal(fallback.get(mark.id).parent, 'sea')
  assert.equal(fallback.get(mark.id).displacedFrom, rel.id)
})
