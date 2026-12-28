import { Graph, add } from '../public/core.js'
const graph = new Graph()
const batches = 100,
  per = 100
const timings = []
for (let i = 0; i < batches; i++) {
  const ops = Array.from({ length: per }, (_, k) =>
    add('sea', 'rect', 'Box', { x: k * 200, y: i * 200, w: 40, h: 40 })
  )
  const before = performance.now()
  graph.transact(ops)
  timings.push(performance.now() - before)
}
const elapsed = timings.reduce((a, b) => a + b)
timings.sort((a, b) => a - b)
console.log(
  JSON.stringify(
    {
      engine: process.version,
      platform: process.platform,
      scope: 'In-memory validation and commit, no disk, socket or render',
      batches,
      per,
      ms: elapsed,
      p50ms: timings[49],
      p95ms: timings[94],
      opsPerSecond: Math.round((batches * per * 1000) / elapsed),
    },
    null,
    2
  )
)
