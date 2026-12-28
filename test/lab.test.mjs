import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Graph } from '../public/core.js'
import { probe } from '../public/probe.js'
import { control, readings } from '../public/instruments.js'
import { journey } from '../public/lab.js'
test('the tour traverses one graph with hundreds of fixed cutouts', () => {
  const g = new Graph(),
    list = [...g.nodes.values()]
  assert.deepEqual(
    g.path('canvas-feed').map((n) => n.id),
    journey
  )
  assert.ok(list.filter((n) => n.sheet).length >= 300)
  assert.equal(list.filter((n) => n.kind === 'app').length, 24)
  assert.ok(!list.some((n) => n.art || n.link))
})
test('hold, resume, external samples and invalid readings', () => {
  const g = new Graph(),
    node = g.get('app-4'),
    v = node.value
  const first = readings(v, 3000)
  const paused = control(v, 1, 3000)
  assert.deepEqual(readings(paused, 137000), first)
  assert.notDeepEqual(readings(control(paused, 1), 137000), first)
  assert.equal(readings(control(v, 0), 3000).at(-1), first.at(-1))
  const set = (data) =>
    g.transact([{ op: 'set', id: node.id, data: { value: { ...v, source: 'external', data } } }])
  for (const data of [[], [5, '6'], [Infinity]]) assert.throws(() => set(data))
  set([23, 34, 47])
  assert.deepEqual(readings(g.get(node.id).value, 100), [23, 34, 47])
})
test('a generated station can be edited, persisted, reloaded and undone', () => {
  const g = new Graph()
  const ops = probe('light', { x: 43, y: 18 }, 0.02, 1, 'North')
  const r = g.transact(ops)
  const copy = new Graph(JSON.parse(JSON.stringify(g.snapshot())))
  assert.equal(copy.path(ops[6].id).length, 5)
  assert.equal(copy.get(ops[6].id).value.mode, 'route')
  copy.transact(r.inverse)
  assert.equal(copy.get(ops[0].id), undefined)
})
