import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { modules } from '../scripts/modules.mjs'
const dir = await mkdtemp(join(tmpdir(), 'canvas-multi-'))
const env = {
  ...process.env,
  PORT: String(50920 + Math.floor(Math.random() * 1000)),
  IC_HOME: dir,
  IC_REFRESH_MS: '1100',
  IC_PROJECTION: join(dir, 'input.json'),
}
delete env.IC_RESEARCH_ADAPTER
delete env.IC_MODULES
const data = await modules(),
  save = () => writeFile(env.IC_PROJECTION, JSON.stringify(data))
await save()
const url = 'http://127.0.0.1:' + env.PORT + '/'
const server = spawn(process.execPath, ['server/start.mjs'], { env })
server.stderr.pipe(process.stderr)
const cli = (...args) =>
  JSON.parse(execFileSync(process.execPath, ['ic.mjs', ...args], { env, encoding: 'utf8' }))
let browser, p
const errors = []
try {
  await once(server.stdout, 'data')
  browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome', headless: true })
  const create = async () => {
    const page = await browser.newPage({
      viewport: { width: 1450, height: 900 },
      reducedMotion: 'reduce',
    })
    page.on('pageerror', (e) => {
      console.error(e.message)
      errors.push(e.message)
    })
    page.setDefaultTimeout(14000)
    await page.goto(url)
    await page.waitForSelector('#lensInfo .freshLink')
    await page.evaluate(async () => {
      const { app } = await import('./connection.js'),
        { view } = await import('./paint.js')
      window.ic = { app, view }
    })
    return page
  }
  p = await create()
  const q = await create()
  const click = (cmd, page = p) =>
    page
      .locator('[data-board="' + cmd + '"]:visible')
      .first()
      .click()
  const canvases = () => cli('canvases')
  const here = async (page = p) => page.evaluate(() => window.ic.view.space)
  const waitSpace = (id, page = p) => page.waitForFunction((id) => window.ic.view.space === id, id)
  await click('library')
  await click('open:canvas-briefing')
  await p.mouse.click(1010, 340)
  await waitSpace('sphere-cloud')
  await p.click('[data-do=back]')
  await waitSpace('canvas-briefing')
  await click('library')
  await click('new')
  await p.fill('input[name=name]', 'Plan')
  await p.selectOption('[name=paper]', 'paper')
  await p.click('#dialog [type=submit]')
  await p.waitForSelector('#dialog', { state: 'hidden' })
  const plan = canvases().find((n) => n.name === 'Plan').id
  assert.equal(await here(), plan)
  console.log('PASS open, nested zoom, back and create')
  const bring = async (mode) => {
    await click('library')
    await click('bring')
    await p.selectOption('#boardFrom', 'sea')
    await p.fill('#boardSearch', 'core.js')
    await click('pick:work-core')
    await click(mode)
    await p.waitForSelector('#dialog', { state: 'hidden' })
  }
  await bring('link')
  await bring('copy')
  const link = cli('references', 'work-core').find((n) => n.canvas === plan).id
  const snapshot = await p.evaluate(
    (id) => ic.app.graph.children(id).find((n) => n.kind === 'imprint').id,
    plan
  )
  await q.waitForFunction((k) => ic.app.graph.get(k), snapshot)
  await click('library', q)
  await click('open:' + plan, q)
  await waitSpace(plan, q)
  await q.mouse.click(725, 450)
  await waitSpace('work-core', q)
  await q.click('#lensInfo [data-do="source:work-core"]')
  await q.waitForSelector('#panel [data-board="origin:work-core"]')
  await q.waitForSelector('#panel [data-board="used:' + link + '"]')
  const original = await p.evaluate((k) => ic.app.graph.get(k).value.detail, snapshot)
  data.nodes.find((n) => n.id === 'core').detail = 'A new research reading'
  await save()
  await q.waitForFunction(() =>
    document.querySelector('#panel').innerText.includes('A new research reading')
  )
  await p.waitForFunction(
    () => ic.app.graph.get('work-core').value.detail === 'A new research reading'
  )
  assert.equal(await p.evaluate((k) => ic.app.graph.get(k).value.detail, snapshot), original)
  assert.equal(await here(q), 'work-core')
  await click('library')
  await click('updates')
  await p.waitForSelector('#sourceLogList [data-board="read:work-core"]')
  await p.keyboard.press('Escape')
  console.log('PASS source push on two clients, update history and stable snapshot')
  await writeFile(env.IC_PROJECTION, '{')
  await p.waitForSelector('.freshLink.stale')
  assert.equal(
    await q.evaluate(() => ic.app.graph.get('work-core').value.detail),
    'A new research reading'
  )
  await save()
  await p.waitForSelector('.freshLink.stale', { state: 'detached' })
  await q.click('#panel [data-board="used:' + link + '"]')
  await waitSpace(plan, q)
  console.log('PASS last valid version, recovery and backlink')
  await p.keyboard.press('=')
  await p.waitForTimeout(600)
  const last = await p.evaluate(() => ic.view.camera)
  await click('library')
  await click('open:sea')
  await click('library')
  await click('open:' + plan)
  assert.deepEqual(await p.evaluate(() => ic.view.camera), last)
  await p.reload()
  await p.waitForSelector('#lensInfo button')
  assert.equal(await p.evaluate(async () => (await import('./paint.js')).view.space), plan)
  await click('library')
  await click('compare')
  await p.waitForSelector('.compareGrid canvas')
  assert.equal(await p.locator('.compareGrid canvas').count(), 2)
  await click('exchange')
  await p.waitForSelector('#boardRows')
  await p.keyboard.press('Escape')
  const other = cli('canvas', 'Notebook').ids[0]
  const obj = cli('add', other, 'text', 'Old', JSON.stringify({ value: 'Old' })).ids[0]
  const placement = cli('link', obj, plan).ids[0]
  const cp = cli('copy', obj, plan).ids[0]
  cli('set', obj, JSON.stringify({ value: 'Changed' }))
  await q.waitForFunction((id) => ic.app.graph.get(id)?.value === 'Changed', obj)
  assert.equal(await q.evaluate((id) => ic.app.graph.get(id).value, cp), 'Old')
  assert.equal(await q.evaluate((id) => ic.app.graph.get(id).value.target, placement), obj)
  console.log('PASS stored views, reload, compare and CLI transfer')
  await click('library')
  await click('bring')
  await p.selectOption('#boardFrom', 'sea')
  await p.fill('#boardSearch', 'core.js')
  await click('pick:work-core')
  await p.fill('#boardSearch', 'boards.js')
  await click('pick:work-boards')
  await click('readings')
  await p.fill('#dialog input[name=name]', 'Brief')
  await p.click('#dialog [type=submit]')
  await p.waitForSelector('#dialog', { state: 'hidden' })
  const reader = canvases().find((n) => n.name === 'Brief').id
  const joinDiff = await p.evaluate(async (reader) => {
    const { app } = await import('./connection.js'),
      { jump, frame } = await import('./navigation.js')
    const { paint, ctx, canvas } = await import('./paint.js'),
      { convert } = await import('./core.js')
    const { stepNode } = await import('./paths.js')
    const ref = app.graph.children(reader)[0],
      n = stepNode(app.graph, ref),
      f = frame(n)
    const pixels = () => {
      paint()
      return ctx.getImageData(0, 0, canvas.width, canvas.height).data
    }
    jump(reader, convert(f, n, false), [reader])
    const before = pixels()
    jump(n.id, f, [reader, ref.id])
    const after = pixels()
    let diff = 0
    for (let i = 0; i < after.length; i++) if (Math.abs(after[i] - before[i]) > 3) diff++
    return diff
  }, reader)
  assert(joinDiff < 100, 'Visible step between a linked placement and its source')
  await p.goto(url + '#canvas=canvas-readings')
  await p.waitForSelector('[data-do="source:canvas-readings"]')
  await p.mouse.click(380, 330)
  const selected = await p.evaluate(
    async () => (await import('./connection.js')).app.graph.get('reading-slot-1').value.target
  )
  await p.waitForFunction(async (id) => (await import('./paint.js')).view.space === id, selected)
  console.log('PASS reading board, deep link and nested entry, changed channels', joinDiff)
  await q.setViewportSize({ width: 390, height: 844 })
  await click('library', q)
  await click('bring', q)
  assert(
    await q.evaluate(
      () =>
        document.querySelector('#dialog').scrollWidth <=
        document.querySelector('#dialog').clientWidth + 1
    )
  )
  assert.deepEqual(errors, [])
  console.log('PASS mobile picker, no uncaught errors')
} catch (err) {
  if (p)
    console.error(
      await p.evaluate(() => [
        document.querySelector('#crumb').innerText,
        document.querySelector('#dialog[open]')?.innerText?.slice(-240),
        document.querySelector('#toast').innerText,
      ])
    )
  throw err
} finally {
  await browser?.close()
  server.kill()
  await rm(dir, { recursive: true, force: true })
}
