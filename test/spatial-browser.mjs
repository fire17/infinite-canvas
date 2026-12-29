import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const dir = await mkdtemp(join(tmpdir(), 'ic-depth-'))
const env = { ...process.env, IC_HOME: dir, PORT: String(51800 + Math.floor(Math.random() * 950)) }
if (!env.IC_RESEARCH_ADAPTER && !env.IC_PROJECTION) env.IC_MODULES = '1'
const server = spawn(process.execPath, ['server/start.mjs'], { env })
server.stderr.pipe(process.stderr)
let browser
try {
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('server exited')
    }),
  ])
  browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome', headless: true })
  const p = await browser.newPage({
    viewport: { width: 1350, height: 850 },
    reducedMotion: 'no-preference',
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto('http://127.0.0.1:' + env.PORT + '/')
  await p.waitForSelector('#lensInfo button')
  await p.evaluate(async () => {
    window.nav = await import('./navigation.js')
    window.board = await import('./paint.js')
    window.conn = await import('./connection.js')
    window.net = await import('./network.js')
  })
  const pick = await p.evaluate(() => {
    const t = net.topology(conn.app.graph)
    for (const pair of t.pairs.slice().reverse()) {
      const pt = net.curve(pair, 0.5)
      if (net.nearestBundle(t, pt.x, pt.y, 8) !== pair) continue
      const q = board.pixel(pt)
      if (
        board.view.labels.some(
          (b) => Math.abs(q.x - b.x) < b.w / 2 && Math.abs(q.y - b.y) < b.h / 2
        )
      )
        continue
      return { ...q, key: pair.key, count: pair.edges.length }
    }
  })
  assert.ok(pick)
  await p.mouse.move(pick.x, pick.y)
  await p.waitForSelector('#routeTip:visible')
  await p.mouse.click(pick.x, pick.y)
  await p.waitForSelector('#matches article')
  assert.equal(await p.locator('#pairList').getAttribute('data-focus'), pick.key)
  assert.equal(await p.locator('#matches article').count(), pick.count)
  await p.fill('#filterLinks', '__missing_record_z')
  assert.equal(await p.locator('#matches article').count(), 0)
  await p.fill('#filterLinks', '')
  await p.locator('#matches [data-do^="flight:"]').first().click()
  await p.waitForFunction(() => !nav.flying && board.view.chain?.length >= 5)
  console.log('Picked a visible strand, filtered its evidence and traversed the linked record')
  await p.evaluate(() => nav.jump('sea'))
  await p.waitForFunction(() => board.view.dials.some((d) => d.n.id === 'sphere-mind'))
  const pin = await p.evaluate(() => {
    const d = board.view.dials.find((d) => d.n.id === 'sphere-mind')
    for (let a = 0; a < 6.28; a += 0.008) {
      const x = d.x + Math.cos(a) * d.w * 0.42,
        y = d.y + Math.sin(a) * d.w * 0.42
      const pin = conn.app.spoke(d.n, x, y)
      if (pin) return { x, y, id: pin.row.id }
    }
  })
  assert.ok(pin)
  await p.mouse.move(pin.x, pin.y)
  await p.mouse.click(pin.x, pin.y)
  await p.waitForFunction((id) => !nav.flying && board.view.space === id, pin.id)
  console.log('A record spoke opens its direct destination')
  await p.evaluate(() => nav.jump('sea'))
  await p.click('[data-do=map]')
  await p.click('#angle')
  await p.waitForSelector('#angle[aria-pressed="true"]:enabled')
  await p.mouse.click(120, 600)
  assert.ok((await p.textContent('#position')).includes('DEPTH  00'))
  await p.selectOption('#branches', '1')
  // Read small copies of the actual drawn frames. A missed parent in the
  // traversal used to erase every descendant on the way to an outer node.
  const run = async (button) =>
    p.evaluate(async (button) => {
      const c = document.querySelector('#tunnel')
      const s = document.createElement('canvas')
      s.width = 180
      s.height = 108
      const g = s.getContext('2d', { willReadFrequently: true })
      const totals = []
      const trigger = document.querySelector(button)
      trigger.click()
      do {
        await new Promise((r) => requestAnimationFrame(r))
        g.drawImage(c, 0, 0, s.width, s.height)
        const data = g.getImageData(0, 0, s.width, s.height).data
        let ink = 0
        for (let i = 0; i < data.length; i += 4)
          if (data[i] + data[i + 1] + data[i + 2] > 175) ink++
        totals.push(ink)
      } while (document.querySelector('#land').disabled)
      return {
        frames: totals.length,
        min: Math.min(...totals),
        end: totals.at(-1),
        angle: document.querySelector('#angle').ariaPressed,
      }
    }, button)
  for (const button of ['#forwardStep', '#prev']) {
    const result = await run(button)
    console.log(button, result)
    assert.ok(result.frames > 12 && result.min > 5)
    assert.equal(result.angle, 'true')
  }
  assert.equal(await p.inputValue('#branches'), '1')
  await p.click('#forwardStep')
  await p.waitForSelector('#land:enabled')
  const dest = await p.evaluate(() => board.content('sea').filter(board.portal)[1].id)
  await p.click('#land')
  await p.waitForFunction((id) => !nav.flying && board.view.space === id, dest)
  await p.setViewportSize({ width: 390, height: 844 })
  await p.click('[data-do=map]')
  for (const sel of [
    '#angle',
    '#straight',
    '#prev',
    '#land',
    '#forwardStep',
    '#branches',
    '[data-do=dismiss]',
  ]) {
    assert.ok(
      await p
        .locator('#dialog ' + sel)
        .first()
        .evaluate((el) => {
          const { x, y, width, height } = el.getBoundingClientRect()
          return el.contains(document.elementFromPoint(x + width / 2, y + height / 2))
        }),
      sel
    )
  }
  await p.keyboard.press('Escape')
  assert.deepEqual(errors, [])
  console.log('Blank clicks, forward, reverse, tilt, board landing and phone controls passed')
} finally {
  if (browser) await browser.close()
  if (server.exitCode == null) {
    server.kill()
    await once(server, 'exit')
  }
  await rm(dir, { recursive: true, force: true })
}
