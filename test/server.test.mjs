import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Graph } from '../public/core.js'

test('privileged commands, simultaneous writers, event replay and durable restart', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'canvas-api-')),
    port = 47000 + Math.floor(Math.random() * 1000),
    base = 'http://127.0.0.1:' + port + '/api/'
  const get = async (name) => (await fetch(base + name)).json()
  let child
  const start = async () => {
    child = spawn(process.execPath, ['server/start.mjs'], {
      // Always exercise the editable fixture, even from a research shell.
      env: {
        ...process.env,
        PORT: port,
        IC_HOME: dir,
        IC_PROVIDERS: '',
        IC_WAYZ_MAP: '',
        IC_MODULES: '',
        IC_PROJECTION: '',
        IC_RESEARCH_ADAPTER: '',
      },
    })
    child.stderr.pipe(process.stderr)
    await Promise.race([
      once(child.stdout, 'data'),
      once(child, 'exit').then(() => {
        throw Error('Server stopped before listening')
      }),
    ])
  }
  const stop = async () => {
    if (child.exitCode === null && !child.signalCode) {
      const exited = once(child, 'exit')
      child.kill()
      await exited
    }
  }
  try {
    await start()
    const peer = new Graph(await get('state'))
    const { token } = await get('session')
    const post = (k, body, t = token) =>
      fetch(base + k, {
        method: 'POST',
        headers: { 'x-canvas-token': t, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
    assert.equal((await post('ops', {}, 'wrong')).status, 403)
    assert.equal(
      (await fetch(base + 'state', { headers: { origin: 'https://out.example' } })).status,
      403
    )
    const r = await Promise.all(
      ['north', 'south'].map((actor) =>
        post('ops', {
          actor,
          ops: [{ op: 'set', id: 'light', ifVersion: 0, data: { value: actor } }],
        })
      )
    )
    assert.deepEqual(r.map((q) => q.status).sort(), [200, 409])
    const push = await Promise.all(
      Array.from({ length: 16 }, (_, i) =>
        post('ops', {
          actor: 'a' + i,
          ops: [
            {
              op: 'add',
              id: 'item' + i,
              data: { parent: 'tea', kind: 'property', name: 'note', value: i },
            },
          ],
        })
      )
    )
    for (const x of push) assert.equal(x.status, 200)
    assert.equal(
      (await post('route', { title: 'Inspect', steps: ['Read', 'Save'], index: 0, actor: 'guide' }))
        .status,
      200
    )
    for (const event of (await get('changes?since=0')).events) peer.receive(event)
    assert.deepEqual(peer.snapshot(), await get('state'))
    await stop()
    await start()
    assert.deepEqual(peer.snapshot(), await get('state'))
    assert.equal((await get('route'))[0].actor, 'guide')
  } finally {
    await stop()
    await rm(dir, { recursive: true, force: true })
  }
})
