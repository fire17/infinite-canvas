import { test } from 'node:test'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { modules } from '../scripts/modules.mjs'
import { add } from '../public/core.js'

test('Refresh applies changed projection, rejects malformed input and preserves independent edits', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'research-check-'))
  const file = join(dir, 'graph.json')
  const data = await modules()
  await writeFile(file, JSON.stringify(data))
  const port = 49001 + Math.floor(Math.random() * 900)
  const server = spawn(process.execPath, ['server/start.mjs'], {
    env: { ...process.env, IC_PROJECTION: file, IC_HOME: dir, PORT: port },
  })
  const url = 'http://127.0.0.1:' + port + '/api/'
  server.stderr.pipe(process.stderr)
  try {
    await Promise.race([
      once(server.stdout, 'data'),
      once(server, 'exit').then(() => {
        throw Error('Server did not start')
      }),
    ])
    const { token } = await (await fetch(url + 'session')).json()
    const post = (p, payload = {}) =>
      fetch(url + p, {
        method: 'POST',
        headers: { 'x-canvas-token': token, 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      })
    const inside = async () => (await fetch(url + 'research?id=work-core')).json()
    const mark = add('work-core', 'text', 'Annotation', { value: 'Held' })
    assert.equal((await post('ops', { ops: [mark] })).status, 200)
    assert.equal((await post('ops', { ops: [{ op: 'delete', id: 'work-core' }] })).status, 400)
    assert.equal((await post('agent')).status, 403)
    data.nodes.find((n) => n.id === 'core').label = 'Changed'
    await writeFile(file, JSON.stringify(data))
    assert.equal((await (await post('research/refresh')).json()).changed, true)
    assert.equal((await inside()).node.name, 'Changed')
    await writeFile(file, '{')
    assert.equal((await post('research/refresh')).status, 503)
    assert.equal((await inside()).node.name, 'Changed')
    assert.ok((await inside()).children.some((n) => n.id === mark.id))
    await writeFile(file, JSON.stringify(data))
    assert.equal((await (await post('research/refresh')).json()).changed, false)
  } finally {
    if (server.exitCode === null) {
      const exited = once(server, 'exit')
      server.kill()
      await exited
    }
    await rm(dir, { recursive: true, force: true })
  }
})
