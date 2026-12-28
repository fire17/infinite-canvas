import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdtemp, rm, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const dir = await mkdtemp(join(tmpdir(), 'infinite-studio-')),
  port = 45120 + Math.floor(Math.random() * 1000),
  host = 'http://127.0.0.1:' + port
const out = process.env.PROOF || 'build/test'
await mkdir(out, { recursive: true })
const server = spawn(process.execPath, ['server/start.mjs'], {
  env: { ...process.env, PORT: port, IC_HOME: dir, IC_PROVIDERS: '' },
})
server.stderr.pipe(process.stderr)
await new Promise((resolve) => server.stdout.once('data', resolve))
const browser = await chromium.launch({
  channel: process.env.CHANNEL || 'chrome',
  headless: true,
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
})
const page = await browser.newPage({
  viewport: { width: 1360, height: 820 },
  reducedMotion: 'reduce',
})
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.setDefaultTimeout(14000)
const click = (key) =>
  page
    .locator('[data-do="' + key + '"]:visible')
    .first()
    .click()
const snap = async (name) => {
  await page.waitForTimeout(420)
  await page.screenshot({ path: join(out, name + '.png') })
}
const state = async () => await (await fetch(host + '/api/state')).json()
const check = async (fn) => {
  for (let i = 0; i < 80; i++) {
    if (await fn()) return
    await page.waitForTimeout(80)
  }
  throw Error('Timed out on ' + fn)
}
const space = (name) => check(async () => (await page.locator('#crumb').innerText()).includes(name))
const draw = async () => {
  await page.mouse.move(510, 320)
  await page.mouse.down()
  await page.mouse.move(650, 455, { steps: 24 })
  await page.mouse.move(780, 315, { steps: 20 })
  await page.mouse.up()
}
const label = (t) => console.log('PASS', t)
try {
  await page.goto(host)
  await space('Astral Cooperative')
  await snap('home')
  const mismatch = await page.evaluate(async () => {
    const { app } = await import('./connection.js')
    const { ctx, canvas, paint } = await import('./paint.js')
    const { jump, frame } = await import('./navigation.js')
    const { convert } = await import('./core.js')
    const { journey } = await import('./lab.js')
    const time = Date.now
    Date.now = () => 1743216765000
    const results = {}
    function sample() {
      paint()
      return ctx.getImageData(0, 0, canvas.width, canvas.height).data
    }
    for (const key of journey.slice(1)) {
      const n = app.graph.get(key)
      const local = frame(n)
      jump(n.parent, convert(local, n, false))
      const before = sample()
      jump(n.id, local)
      const after = sample()
      let changed = 0
      for (let i = 0; i < after.length; i++) if (Math.abs(after[i] - before[i]) > 1) changed++
      results[key] = changed
    }
    jump('sea')
    Date.now = time
    return results
  })
  console.log('Changed channels at each crossing', mismatch)
  assert.ok(Object.values(mismatch).every((x) => x < 100))
  label('continuous geometry across all six coordinate changes')
  await click('go:light')
  await space('Observatory')
  await snap('observatory')
  await click('bookmarks')
  await click('save')
  await page.locator('#dialog form [type=submit]').click()
  await check(async () => (await state()).nodes.some((n) => n.kind === 'bookmark'))
  await click('close')
  await click('go:rail')
  await space('Telescope')
  await snap('lens')
  await click('go:tea')
  await space('Whalehaven')
  await snap('whale')
  await click('go:cup')
  await space('Porcelain Bay')
  await click('go:artist')
  await space('The illustrator')
  await click('go:canvas-feed')
  await space('Infinite Canvas')
  await snap('mini-app')
  await click('go:sea')
  await space('Astral Cooperative')
  await click('bookmarks')
  await page.locator('[data-do^="recall:"]').first().click()
  await space('Observatory')
  label('portal loop, bookmark and flight')
  await click('tool:draw')
  await draw()
  const hasInk = async () =>
    (await state()).nodes.some((n) => n.kind === 'stroke' && n.parent === 'light')
  await check(hasInk)
  await click('undo')
  await check(async () => !(await hasInk()))
  await click('redo')
  await check(hasInk)
  await click('tool:select')
  await page.mouse.click(650, 455)
  await page.locator('#props input[name=name]').fill('Sketch')
  await page.locator('#props button').click()
  await check(async () => (await state()).nodes.some((n) => n.name === 'Sketch'))
  label('brush, undo, redo and state-bound inspector')
  await click('tool:hand')
  await click('back')
  await space('Astral Cooperative')
  await click('map')
  await snap('map')
  await page.keyboard.press('Escape')

  await click('places')
  await page.locator('#search').fill('Cooperative rooms')
  await click('go:crew')
  await space('Cooperative rooms')
  await snap('building')
  const visitChild = async (id) => {
    const p = await page.evaluate(
      async (id) =>
        (await import('./paint.js')).pixel((await import('./connection.js')).app.graph.get(id)),
      id
    )
    await page.mouse.click(p.x, p.y)
    // Resolve the module imports before polling. The next child needs
    // the settled local coordinates of the newly entered parent.
    await check(() =>
      page.evaluate(async (key) => {
        const { view } = await import('./paint.js')
        const nav = await import('./navigation.js')
        return view.space === key && !nav.flying
      }, id)
    )
  }
  await visitChild('room-0')
  await snap('workroom')
  const terminal = (await state()).nodes.find((n) => n.parent === 'room-0' && n.cell === 8)
  await visitChild(terminal.id)
  await visitChild('screen-0')
  await page.waitForTimeout(200)
  const next = await page.evaluate(async () =>
    (await import('./paint.js')).pixel({ x: 365, y: 312 })
  )
  await page.mouse.click(next.x, next.y)
  await check(async () => (await state()).nodes.find((n) => n.id === 'app-0').value.step === 1)
  await click('undo')
  await check(async () => (await state()).nodes.find((n) => n.id === 'app-0').value.step === 0)
  label('nested workroom terminal controls the original app')
  await click('go:sea')
  await space('Astral Cooperative')
  await click('apps')
  assert.equal(await page.locator('[data-reading]').count(), 24)
  await page.locator('#findApp').fill('Agent Wayz')
  await click('go:app-0')
  await space('Agent Wayz')
  await page.waitForTimeout(350)
  const press = async (right) => {
    const p = await page.evaluate(
      async (right) => (await import('./paint.js')).pixel({ x: right ? 365 : -365, y: 312 }),
      right
    )
    await page.mouse.click(p.x, p.y)
  }
  const val = async (id) => (await state()).nodes.find((n) => n.id === id).value
  await press(true)
  await check(async () => (await val('app-0')).step === 1)
  await click('undo')
  await check(async () => (await val('app-0')).step === 0)
  await click('apps')
  await click('go:app-4')
  await space('A2A')
  await page.waitForTimeout(300)
  await press(false)
  await check(async () => (await val('app-4')).range === 3)
  await press(true)
  await check(async () => !!(await val('app-4')).hold)
  await snap('dashboard')
  await click('back')
  await space('Signal Harbor')
  const startCount = (await state()).nodes.filter((n) => n.parent === 'harbor').length
  label('3D map, nested cross-section and dashboard')
  await page.locator('#prompt').fill('Draw a constellation')
  await page.locator('#prompt').press('Enter')
  await check(
    async () => (await state()).nodes.filter((n) => n.parent === 'harbor').length === startCount + 8
  )
  await page.locator('#route').waitFor({ state: 'hidden' })
  await page.reload()
  await space('Signal Harbor')
  await click('back')
  await space('Astral Cooperative')
  label('agent draws incrementally, reload keeps state')
  await page.locator('#prompt').fill('Add a paper crane')
  await page.locator('#prompt').press('Enter')
  await check(async () => (await state()).nodes.some((n) => n.kind === 'image'))
  await page.locator('#route').waitFor({ state: 'hidden' })
  await snap('crane')
  const alpha = await page.evaluate(async () => {
    const { app } = await import('./connection.js')
    const n = [...app.graph.nodes.values()].find((n) => n.kind === 'image')
    const img = await createImageBitmap(await (await fetch('./asset/' + n.src)).blob())
    const c = document.createElement('canvas').getContext('2d')
    c.drawImage(img, 0, 0)
    return c.getImageData(0, 0, 1, 1).data[3]
  })
  assert.equal(alpha, 0)
  label('opaque image to transparent canvas layer')
  await click('record')
  await page.locator('#dialog [type=submit]').click()
  await page.locator('#rec').waitFor()
  await click('tool:draw')
  await draw()
  await page.waitForTimeout(1200)
  await page.locator('#rec button').click()
  await page.locator('#dialog video').waitFor()
  await page.locator('#dialog [type=submit]').click()
  await check(async () => (await (await fetch(host + '/api/lab')).json()).length === 2)
  label('recording with synthetic mic, review and local inbox')
  await click('tool:hand')
  await page.setViewportSize({ width: 390, height: 844 })
  await snap('mobile')
  await click('go:light')
  await space('Observatory')
  await click('back')
  await space('Astral Cooperative')
  await page.setViewportSize({ width: 1360, height: 820 })
  await page.waitForTimeout(200)
  await page.mouse.move(680, 370)
  for (let i = 0; i < 2; i++) {
    await page.mouse.wheel(0, -243)
    await page.waitForTimeout(70)
  }
  await space('Observatory')
  await page.waitForTimeout(450)
  for (let i = 0; i < 2; i++) {
    await page.mouse.wheel(0, 250)
    await page.waitForTimeout(150)
  }
  await space('Astral Cooperative')
  await click('apps')
  await click('launch')
  await space('Voyager')
  await check(async () => (await state()).nodes.filter((n) => n.kind === 'app').length === 27)
  await page.locator('#route').waitFor({ state: 'hidden' })
  await snap('probe')
  label('probe deployment and three new instruments')
  await click('apps')
  await click('go:app-4')
  await space('A2A')
  const proc = spawn(process.execPath, ['ic.mjs', 'feed', 'app-4', '[122,124,128,146]'], {
    env: { ...process.env, PORT: port },
  })
  await new Promise((resolve, reject) =>
    proc.once('exit', (code) => (code ? reject(Error('feed failed')) : resolve()))
  )
  await check(
    async () =>
      await page.evaluate(
        async () =>
          (await import('./connection.js')).app.graph.get('app-4').value.source === 'external'
      )
  )
  await snap('feed')
  await click('apps')
  await page.locator('[data-reading="app-4"]').getByText('146 events / s').waitFor()
  await click('close')
  label('external feed propagated over the live event stream')
  label('phone, wheel entry and reverse')
  await check(async () => (await fetch(host + '/api/frame')).status === 200)
  assert.deepEqual(errors, [])
  label('view feed and clean browser console')
} catch (e) {
  await snap('failure')
  console.error(errors, await page.locator('body').innerText())
  throw e
} finally {
  await browser.close()
  server.kill()
  await rm(dir, { force: true, recursive: true })
}
