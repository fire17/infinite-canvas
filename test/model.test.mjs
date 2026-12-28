import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Graph, convert, math, add } from '../public/core.js'
import { readFile } from 'node:fs/promises'
test('Blood parity, cursor anchoring and reversible local coordinates', async () => {
  const {
    instance: { exports: e },
  } = await WebAssembly.instantiate(await readFile('public/lens.wasm'))
  e.__wasm_call_ctors()
  for (let i = 1; i < 5000; i++) {
    const x = Math.sin(i) * 1325933,
      y = Math.cos(i) * 700,
      w = 0.001 + i
    for (const name of ['local', 'outer', 'anchor'])
      assert.equal(e[name](x, y, w), math[name](x, y, w))
    assert.equal(Boolean(e.visible(x, y, w, w, 900, 550)), math.visible(x, y, w, w, 900, 550))
    const c = { x, y, z: 25 },
      n = { x: 5, y: 4, w }
    const r = convert(convert(c, n, true), n, false)
    assert.ok(Math.abs(r.x - x) < 1e-8 && Math.abs(r.y - y) < 1e-8 && Math.abs(r.z - 25) < 1e-9)
  }
})
test('atomic rejection, cyclic parents, disconnected branches, storage failure', () => {
  const g = new Graph(),
    before = g.snapshot()
  for (const parent of ['light', 'tea', 'missing']) {
    assert.throws(() => g.transact([{ op: 'set', id: 'light', data: { parent } }]))
    assert.deepEqual(g.snapshot(), before)
  }
  assert.throws(() =>
    g.transact([add('sea', 'space', 'world')], () => {
      throw Error('disk full')
    })
  )
  assert.deepEqual(g.snapshot(), before)
})
test('replay and invert an entire nested subtree', () => {
  const g = new Graph(),
    peer = new Graph()
  const r = g.transact([{ op: 'delete', id: 'light' }])
  peer.receive(r.event)
  assert.equal(peer.get('tea'), undefined)
  peer.receive(g.transact(r.inverse).event)
  assert.deepEqual(peer.snapshot(), g.snapshot())
  assert.equal(g.path('tea').length, 4)
})
test('different actors use per-node CAS while keeping arbitrary JSON', () => {
  const g = new Graph()
  g.transact([{ op: 'set', id: 'light', ifVersion: 0, data: { value: { deep: [1, true, null] } } }])
  g.transact([{ op: 'set', id: 'tea', ifVersion: 0, data: { schema: { type: 'object' } } }])
  assert.throws(
    () => g.transact([{ op: 'set', id: 'light', ifVersion: 0, data: { value: 2 } }]),
    /Conflict/
  )
  assert.throws(() => g.transact([{ op: 'set', id: 'tea', data: { value: 2 } }]))
})
test('a stack-safe path through 20,000 nested spaces', () => {
  const nodes = [new Graph().get('sea')]
  for (let i = 0; i < 20000; i++) nodes.push({ ...nodes[0], id: 'd' + i, parent: nodes.at(-1).id })
  const g = new Graph({ rev: 0, nodes })
  assert.equal(g.path('d19999').length, 20001)
  g.transact([{ op: 'delete', id: 'd0' }])
  assert.equal(g.nodes.size, 1)
})
test('default order accepts real timestamps and mixed subtree undo', () => {
  const g = new Graph()
  const parent = add('sea', 'space', 'Sketch'),
    child = add(parent.id, 'text', 'Note', { value: 'under water' })
  const { inverse } = g.transact([parent, child])
  g.transact(inverse)
  assert.equal(g.get(child.id), undefined)
})
