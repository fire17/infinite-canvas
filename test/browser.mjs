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
page.setDefaultTimeout(6200)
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
  await space('Whalehaven')
  await snap('home')
  await click('go:light')
  await space('Lantern Room')
  await snap('lantern')
  await click('bookmarks')
  await click('save')
  await page.locator('#dialog form [type=submit]').click()
  await check(async () => (await state()).nodes.some((n) => n.kind === 'bookmark'))
  await click('close')
  await click('go:rail')
  await space('Starline')
  await snap('stars')
  await click('go:tea')
  await space('Midnight')
  await snap('cafe')
  await click('go:return')
  await space('Whalehaven')
  await click('bookmarks')
  await page.locator('[data-do^="recall:"]').first().click()
  await space('Lantern Room')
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
  await space('Whalehaven')
  await click('map')
  await snap('map')
  await page.keyboard.press('Escape')
  await click('go:deep')
  await space('Coral City')
  await snap('reef')
  await click('go:crew')
  await space('Research Lab')
  await snap('building')
  await click('back')
  await space('Coral City')
  await click('back')
  await space('Whalehaven')
  await click('go:harbor')
  await space('Tide Station')
  await snap('dashboard')
  await click('go:water')
  await space('Tide height')
  await click('back')
  await space('Tide Station')
  label('3D map, nested cross-section and dashboard')
  await page.locator('#prompt').fill('Draw a constellation')
  await page.locator('#prompt').press('Enter')
  await check(async () => (await state()).nodes.filter((n) => n.parent === 'harbor').length === 10)
  await page.locator('#route').waitFor({ state: 'hidden' })
  await page.reload()
  await space('Tide Station')
  await click('back')
  await space('Whalehaven')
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
  await space('Lantern Room')
  await click('back')
  await space('Whalehaven')
  await page.setViewportSize({ width: 1360, height: 820 })
  await page.waitForTimeout(200)
  const pin = await page.locator('[data-key="light"]').boundingBox()
  await page.mouse.move(pin.x + 21, pin.y + 21)
  for (let i = 0; i < 7; i++) {
    await page.mouse.wheel(0, -243)
    await page.waitForTimeout(70)
  }
  await space('Lantern Room')
  await page.waitForTimeout(450)
  for (let i = 0; i < 3; i++) {
    await page.mouse.wheel(0, 250)
    await page.waitForTimeout(150)
  }
  await space('Whalehaven')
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
