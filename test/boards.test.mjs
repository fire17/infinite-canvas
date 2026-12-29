import test from 'node:test'
import assert from 'node:assert/strict'
import { Graph, add, home, stroke } from '../public/core.js'
import { buildMind } from '../public/neural.js'
import { modules } from '../scripts/modules.mjs'
import {
  createCanvas,
  boards,
  transfer,
  copyOps,
  inbound,
  restorable,
  surface,
  remapNode,
} from '../public/boards.js'
import { routeOf, portalInfo, stepNode } from '../public/paths.js'
import { capture, locate } from '../public/story-model.js'

const make = async () => new Graph(buildMind(await modules()))
test('branch snapshots rekey children, dynamic properties and ink, independently from live placements', async () => {
  const g = await make(),
    a = createCanvas('A'),
    b = createCanvas('B')
  const src = 'work-core',
    ink = stroke(
      src,
      [
        [1, 3],
        [3, 5],
      ],
      '#000000',
      11
    )
  g.transact([a, b, ink, add(ink.id, 'property', 'flag', { value: { deep: [true] } })])
  const link = transfer(g, [src], a.id, 'link')[0]
  g.transact([link])
  const copy = transfer(g, [link.id], b.id, 'copy')
  g.transact(copy)
  const first = g.get(copy[0].id),
    dupe = g.children(first.id).find((n) => n.kind === 'stroke')
  assert.equal(first.kind, 'imprint')
  assert(!first.locked && !first.generated)
  assert.notEqual(ink.id, dupe.id)
  assert.deepEqual(g.children(dupe.id)[0].value, { deep: [true] })
  assert.equal(inbound(g, src).filter((n) => n.parent === a.id).length, 1)
  g.transact([{ op: 'set', id: ink.id, data: { color: '#ff0000' } }])
  assert.equal(g.get(dupe.id).color, '#000000')
  assert.equal(g.get(ink.id).color, '#ff0000')
  assert.equal(boards(g).length, 5)
})
test('visual path, recorded frame, folded return, broken target and undo', async () => {
  const g = await make(),
    a = createCanvas('A'),
    b = createCanvas('B')
  g.transact([a, b])
  const ab = transfer(g, [b.id], a.id, 'link')[0],
    ba = transfer(g, [a.id], b.id, 'link')[0]
  g.transact([ab, ba])
  const view = { space: b.id, chain: [a.id, ab.id], camera: home() }
  const f = capture(g, view)
  assert(locate(g, f))
  assert(restorable(g, view, a.id))
  assert.equal(surface(g, view), a.id)
  assert.equal(portalInfo(g, g.get(ba.id), routeOf(g, view)).levels, 1)
  const undo = g.transact([{ op: 'delete', id: b.id }]).inverse
  assert(!locate(g, f))
  assert.equal(stepNode(g, g.get(ab.id)).kind, 'reference')
  g.transact(undo)
  assert(locate(g, f))
  assert.throws(() => transfer(g, [b.id], b.id, 'link'))
  const main = transfer(g, ['sea'], a.id, 'link')[0]
  g.transact([main])
  assert.equal(portalInfo(g, g.get(main.id), g.path(a.id)).index, -1)
})
test('duplicating a canvas rewrites local references and maintains external references', async () => {
  const g = await make(),
    a = createCanvas('A'),
    text = add(a.id, 'text', 'Title', { value: 'text' })
  g.transact([a, text])
  g.transact(transfer(g, [text.id, 'sphere-cloud'], a.id, 'link'))
  const ops = copyOps(g, a.id, 'sea', { x: 0, y: 0, w: 1600, h: 900 }, { duplicate: true })
  g.transact(ops)
  const children = g.children(ops[0].id)
  const copy = children.find((n) => n.kind === 'text')
  assert(children.some((n) => n.value.target === copy.id))
  assert(children.some((n) => n.value.target === 'sphere-cloud'))
  const link = children.find((n) => n.value.target === copy.id)
  assert.equal(remapNode(link, new Map([[copy.id, 'new']])).value.target, 'new')
})
test('a full graph snapshot keeps annotations, skips unrelated canvases and contains no generated records', async () => {
  const g = await make(),
    a = createCanvas('Research')
  g.transact([a])
  const ops = transfer(g, ['sea'], a.id, 'copy')
  g.transact(ops)
  assert(ops.length > 50)
  assert(
    !ops.some((o) => o.data.generated || ['gateway', 'thought', 'canvas'].includes(o.data.kind))
  )
  assert.equal(boards(g).length, 4)
})
test('copying a whole linked reading board materializes nested ink and does not point back into the live source', async () => {
  const g = await make(),
    a = createCanvas('A')
  const reading = g.get('canvas-readings'),
    slot = g.children(reading.id)[0]
  const mark = stroke(
    slot.value.target,
    [
      [1, 2],
      [5, 6],
    ],
    '#ffffff',
    2
  )
  g.transact([a, mark])
  const ops = transfer(g, [reading.id], a.id, 'copy')
  g.transact(ops)
  const root = g.get(ops[0].id)
  assert.equal(root.value.frozen, true)
  const first = g.children(root.id).find((n) => n.value.slot === 1)
  assert.equal(first.kind, 'imprint')
  assert(g.children(first.id).some((n) => n.kind === 'stroke' && n.id !== mark.id))
  const ids = new Set(ops.map((o) => o.id))
  assert(!ops.some((o) => o.data.kind === 'reference' && !ids.has(o.data.value.target)))
})
