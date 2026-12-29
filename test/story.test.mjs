import test from 'node:test'
import assert from 'node:assert/strict'
import { Graph, home } from '../public/core.js'
import { buildMind } from '../public/neural.js'
import { follow, portalInfo, routeOf } from '../public/paths.js'
import {
  capture,
  cleanStory,
  fitFrame,
  format,
  locate,
  moveFrame,
  outlineOps,
  saveStory,
  stories,
} from '../public/story-model.js'
import { modules } from '../scripts/modules.mjs'

test('Returns are based on visited destinations, including the doorway and the relation', async () => {
  const g = new Graph(buildMind(await modules()))
  const a = [...g.nodes.values()].find((n) => n.value?.links?.length),
    b = g.get(a.value.links[0].to)
  const first = follow(g, { space: a.id }, b.id)
  const path = routeOf(g, { space: b.id, chain: first.chain })
  const back = follow(g, { space: b.id, chain: first.chain }, a.id)
  const gate = g.get(back.chain.at(-1)),
    relation = g.get(gate.parent)
  assert.equal(portalInfo(g, relation, path).levels, 2)
  assert.equal(portalInfo(g, gate, path.concat(relation)).levels, 3)
  assert.equal(portalInfo(g, relation, g.path(b.id)).index, -1)
  assert.equal(portalInfo(g, b, path), null)
  const f = capture(g, { space: a.id, chain: back.chain, camera: home() })
  assert.ok(locate(g, f))
  assert.equal(locate(g, { ...f, chain: ['missing'] }), false)
})
test('Story edits preserve the board, version preconditions, order and route', async () => {
  const g = new Graph(buildMind(await modules()))
  const view = { space: 'sea', camera: home() }
  const { ops, data } = outlineOps(g, view, 'Ideas', [
    { title: 'Introduction', body: 'Notes' },
    { title: 'Goal' },
  ])
  const op = saveStory(data)
  g.transact([...ops, op])
  const [story] = stories(g)
  assert.ok(story.value.frames.every((f) => locate(g, f)))
  const clone = structuredClone(story.value)
  clone.frames = moveFrame(clone.frames, 0, 1)
  const set = saveStory(clone, story)
  const before = g.get(clone.frames[0].space)
  const event = g.transact([set])
  assert.equal(stories(g)[0].value.frames[0].title, 'Goal')
  assert.deepEqual(g.get(before.id), before)
  assert.throws(() => g.transact([set]))
  g.transact(event.inverse)
  assert.equal(stories(g)[0].value.frames[0].title, 'Introduction')
  assert.deepEqual(fitFrame({ x: 0, y: 0 }, { x: 1600, y: 900 }), { x: 800, y: 450, z: 870 / 900 })
  assert.throws(() =>
    cleanStory({ format, frames: [{ space: 'sea', camera: { x: 0, y: 0, z: -1 } }] })
  )
  assert.throws(() => cleanStory({ format, frames: Array(401).fill({}) }))
})
