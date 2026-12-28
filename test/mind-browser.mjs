// Exercise the local adapter against a disposable annotation store.
// All assertions use source relationships, never a captured private fixture.
import { chromium } from 'playwright-core'
import { spawn, execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { once } from 'node:events'
if (!process.env.IC_RESEARCH_ADAPTER && !process.env.IC_PROJECTION) process.env.IC_MODULES = '1'
const dir = await mkdtemp(join(tmpdir(), 'mind-check-'))
const port = 47000 + Math.floor(Math.random() * 1200),
  host = 'http://127.0.0.1:' + port
const env = { ...process.env, PORT: String(port), IC_HOME: dir }
const server = spawn(process.execPath, ['server/start.mjs'], { env })
server.stderr.pipe(process.stderr)
let browser
try {
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('Could not start test studio')
    }),
  ])
  const cli = (...args) =>
    JSON.parse(execFileSync(process.execPath, ['ic.mjs', ...args], { env, encoding: 'utf8' }))
  const health = cli('health')
  assert.ok(health.nodes > 10)
  const nodes = (await (await fetch(host + '/api/state')).json()).nodes
  const first = nodes.find(
    (n) =>
      n.value?.role === 'project' && n.value?.links?.some((l) => l.out && l.to.startsWith('work-'))
  )
  const id = first.id,
    target = first.value.links.find((l) => l.out && l.to.startsWith('work-')).to
  const result = cli('trace', id, target)
  assert.ok(result.route.chain.length >= 5)
  assert.equal(cli('find', id)[0].id, id)
  assert.ok(cli('inside', id).children.length)
  browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome', headless: true })
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  })
  const errors = [],
    images = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (/\.(png|webp|jpg)/.test(r.url())) images.push(r.url())
  })
  p.setDefaultTimeout(14000)
  await p.goto(host)
  await p.waitForSelector('#lensInfo button')
  await p.evaluate(async () => {
    window.nav = await import('./navigation.js')
    window.board = await import('./paint.js')
    window.conn = await import('./connection.js')
    window.core = await import('./core.js')
    window.paths = await import('./paths.js')
  })
  const ready = async (id) => p.waitForFunction((id) => board.view.space === id && !nav.flying, id)
  const click = (key) =>
    p
      .locator('[data-do="' + key + '"]:visible')
      .first()
      .click()
  const prompt = async (input) => {
    await p.fill('#prompt', input)
    await p.press('#prompt', 'Enter')
    await p.locator('#prompt').blur()
  }
  const chain = result.route.chain
  const inspect = async () =>
    p.evaluate(() => ({
      space: board.view.space,
      chain: board.view.chain,
      rev: conn.app.graph.rev,
    }))
  const stops = await p.evaluate((route) => {
    const { graph } = conn.app
    const changes = []
    for (let i = 0; i < route.length; i++) {
      const gate = paths.stepNode(graph, graph.get(route[i]))
      const parent = i ? paths.stepNode(graph, graph.get(route[i - 1])) : graph.get('sea')
      const frame = nav.frame(gate)
      const pixels = () => {
        board.paint()
        return board.ctx.getImageData(0, 0, board.canvas.width, board.canvas.height).data
      }
      nav.jump(parent.id, core.convert(frame, gate, false), route.slice(0, i))
      const a = pixels()
      nav.jump(gate.id, frame, route.slice(0, i + 1))
      const b = pixels()
      let different = 0
      for (let k = 0; k < a.length; k += 4)
        if (
          Math.abs(a[k] - b[k]) > 3 ||
          Math.abs(a[k + 1] - b[k + 1]) > 3 ||
          Math.abs(a[k + 2] - b[k + 2]) > 3
        )
          different++
      changes.push(different)
    }
    nav.jump('sea')
    return changes
  }, chain)
  console.log('Boundary pixel differences in 1440x900', stops)
  assert.ok(stops.every((n) => n < 32))
  for (const key of chain) {
    const { x, y, to } = await p.evaluate((key) => {
      const n = conn.app.graph.get(key)
      return { ...board.pixel(n), to: paths.stepNode(conn.app.graph, n).id }
    }, key)
    await p.mouse.click(x, y)
    await ready(to)
  }
  assert.deepEqual((await inspect()).chain, chain)
  await click('tool:draw')
  await p.mouse.move(615, 513)
  await p.mouse.down()
  await p.mouse.move(719, 559, { steps: 18 })
  await p.mouse.up()
  await p.waitForFunction(() => conn.app.graph.rev === 1)
  assert.ok(cli('inside', target).children.some((n) => n.kind === 'stroke'))
  await click('undo')
  await p.waitForFunction(() => conn.app.graph.rev === 2)
  await click('redo')
  await p.waitForFunction(() => conn.app.graph.rev === 3)
  await click('tool:hand')
  await click('bookmarks')
  await click('save')
  await p.fill('#dialog input', 'Checkpoint')
  await p.click('#dialog button[type=submit]')
  await p.waitForFunction(() => conn.app.graph.rev === 4)
  await click('go:sea')
  await ready('sea')
  await click('bookmarks')
  await p.click('[data-do^="recall:"]')
  await ready(target)
  assert.deepEqual((await inspect()).chain, chain)
  await p.keyboard.press('Escape')
  await ready(chain.at(-2))
  await p.keyboard.press('Escape')
  await ready(id)
  console.log('Ink, undo, redo, route recall and backtracking passed')
  cli('follow', id, target)
  await ready(target)
  assert.deepEqual((await inspect()).chain, chain)
  await p.reload()
  await p.waitForSelector('#lensInfo button')
  assert.deepEqual(await p.evaluate(async () => (await import('./paint.js')).view.chain), chain)
  await p.evaluate(async () => {
    window.nav = await import('./navigation.js')
    window.board = await import('./paint.js')
    window.conn = await import('./connection.js')
  })
  await click('go:sea')
  await ready('sea')
  await click('map')
  await p.waitForSelector('#tunnel')
  await p.click('#forwardStep')
  await p.waitForFunction(() =>
    document.querySelector('#position').textContent.includes('DEPTH  01')
  )
  await p.click('#prev')
  await p.waitForFunction(() =>
    document.querySelector('#position').textContent.includes('DEPTH  00')
  )
  await p.mouse.move(722, 459)
  await p.mouse.wheel(0, -90)
  await p.waitForFunction(() =>
    document.querySelector('#position').textContent.includes('DEPTH  01')
  )
  await p.click('#land')
  await ready('sphere-mind')
  await prompt('find ' + id)
  await ready(id)
  await prompt('connections')
  await p.waitForSelector('#panel article')
  await click('close')
  await prompt('write vector test')
  await p.waitForFunction(() => conn.app.graph.rev >= 5)
  assert.equal(cli('refresh').changed, false)
  assert.ok(cli('inside', target).children.some((n) => n.kind === 'stroke'))
  await p.evaluate(() => nav.jump('sea'))
  await p.mouse.move(720, 450)
  for (let i = 0; i < 3; i++) {
    await p.mouse.wheel(0, -175)
    await p.waitForTimeout(135)
  }
  await ready('sphere-mind')
  for (let i = 0; i < 3; i++) {
    await p.mouse.wheel(0, 175)
    await p.waitForTimeout(135)
  }
  await ready('sea')
  console.log('Agent control, 3D travel, search, recipe, refresh and manual wheel passed')
  // Check magnification of a plain object with no nested scene.
  const crisp = await p.evaluate(() => {
    const { drawObject, ctx, size } = board
    const { W, H } = size()
    const measurements = []
    for (const kind of ['circle', 'rect', 'stroke'])
      for (const z of [100, 10000, 1e6]) {
        ctx.fillStyle = 'black'
        ctx.fillRect(0, 0, W, H)
        drawObject(
          ctx,
          {
            x: 900,
            y: 500,
            w: 120,
            h: 120,
            color: '#ffffff',
            kind,
            filled: true,
            points: [
              [58, -60],
              [58, 60],
            ],
            size: 4,
          },
          { x: 960, y: 500, z }
        )
        const row = Array.from(ctx.getImageData(W / 2 - 90, H / 2, 180, 1).data).filter(
          (x, i) => i % 4 === 0
        )
        measurements.push([
          row.filter((v) => v > 110).length,
          row.filter((v) => v > 0 && v < 255).length,
        ])
      }
    board.paint()
    return measurements
  })
  for (const [ink, edge] of crisp) assert.ok(Math.abs(ink - 90) <= 2 && edge < 3)
  console.log('Sharp edge checks passed on ink, ellipse and rectangle up to 1,000,000x')
  assert.deepEqual(images, [])
  assert.deepEqual(errors, [])
  console.log('Verified', health.nodes, 'records, no bitmap requests')
} finally {
  if (browser) await browser.close()
  if (server.exitCode === null) {
    server.kill()
    await once(server, 'exit')
  }
  await rm(dir, { recursive: true, force: true })
}
