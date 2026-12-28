import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const dir = await mkdtemp(join(tmpdir(), 'canvas-load-')),
  port = 48000 + Math.floor(Math.random() * 1000)
const srv = spawn(process.execPath, ['server/start.mjs'], {
  env: { ...process.env, PORT: port, IC_HOME: dir },
})
try {
  await once(srv.stdout, 'data')
  const base = 'http://127.0.0.1:' + port + '/api/'
  const { token } = await (await fetch(base + 'session')).json()
  const times = []
  for (let i = 0; i < 105; i++) {
    const ops = Array.from({ length: 50 }, (_, j) => ({
      op: 'add',
      id: 'point-' + i + '-' + j,
      data: { kind: 'rect', parent: 'sea', x: i * 12, y: j * 12, w: 10, h: 10 },
    }))
    const start = performance.now()
    const res = await fetch(base + 'ops', {
      method: 'POST',
      headers: { 'x-canvas-token': token },
      body: JSON.stringify({ ops, actor: 'load' }),
    })
    if (!(await res.json()).event) throw Error('Missing event')
    if (i >= 5) times.push(performance.now() - start)
  }
  times.sort((a, b) => a - b)
  console.log({
    scope: 'local HTTP + SQLite + JSON reply, no browser',
    batches: 100,
    per: 50,
    p50ms: times[49],
    p95ms: times[94],
    opsPerSecond: Math.round(5000000 / times.reduce((a, b) => a + b)),
  })
} finally {
  const done = once(srv, 'exit')
  srv.kill()
  await done
  await rm(dir, { recursive: true, force: true })
}
