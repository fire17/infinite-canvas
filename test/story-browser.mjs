import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { unzipSync, strFromU8 } from 'fflate'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import PPTX from 'pptxgenjs'
const dir = await mkdtemp(join(tmpdir(), 'canvas-story-'))
const env = {
  ...process.env,
  PORT: String(48600 + Math.floor(Math.random() * 1200)),
  IC_HOME: dir,
  IC_MODULES: '1',
}
delete env.IC_RESEARCH_ADAPTER
delete env.IC_PROJECTION
const server = spawn(process.execPath, ['server/start.mjs'], { env })
server.stderr.pipe(process.stderr)
let browser
try {
  await once(server.stdout, 'data')
  const cli = (...args) =>
    JSON.parse(execFileSync(process.execPath, ['ic.mjs', ...args], { env, encoding: 'utf8' }))
  browser = await chromium.launch({
    channel: process.env.CHANNEL || 'chrome',
    headless: true,
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  })
  const page = await browser.newPage({
    viewport: { width: 1390, height: 846 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 160))
  })
  page.setDefaultTimeout(13000)
  const $ = (s) => page.locator(s)
  const click = (k) => $('[data-story="' + k + '"]').click()
  const play = (k) =>
    $('[data-play="' + k + '"]')
      .first()
      .click()
  const submit = () => $('#dialog [type=submit]').click()
  const stops = (n) =>
    page.waitForFunction((n) => document.querySelectorAll('[data-stop]').length === n, n)
  const wait = (id) => page.waitForFunction((id) => board.view.space === id && !nav.flying, id)
  const ready = async () => {
    await $('#lensInfo button').first().waitFor()
    await page.evaluate(async () => {
      window.board = await import('./paint.js')
      window.nav = await import('./navigation.js')
      window.conn = await import('./connection.js')
      window.paths = await import('./paths.js')
    })
  }
  await page.goto('http://127.0.0.1:' + env.PORT)
  await ready()
  const { a, b, edge } = await page.evaluate(async () => {
    const g = conn.app.graph
    const a = [...g.nodes.values()].find((n) => n.value?.links?.length)
    const b = g.get(a.value.links[0].to)
    const route = paths.follow(g, { space: a.id }, b.id)
    await nav.fly(b.id, null, false, route.chain)
    const back = paths.follow(g, board.view, a.id)
    return { a: a.id, b: b.id, edge: back.chain.at(-2) }
  })
  const back = $('#lensInfo .returnLink')
  assert.match(await back.innerText(), /Back 2/)
  await back.click()
  await wait(a)
  assert.equal(await page.evaluate(() => nav.visualPath().length), 4)
  await page.evaluate(
    async ({ a, b }) => {
      await nav.fly(b, null, false, paths.follow(conn.app.graph, { space: a }, b).chain)
    },
    { a, b }
  )
  await $('#lensInfo [data-do^="repeat:"]').click()
  await wait(edge)
  await $('#lensInfo [data-do^="repeat:"]').click()
  await wait(a)
  assert.equal(await page.evaluate(() => nav.visualPath().length), 8)
  await page.evaluate(async () => nav.fly('sea'))
  console.log('Return sign, route truncation and deliberate recursion passed')
  await click('editor')
  await click('new')
  await $('#dialog input').fill('Roadmap')
  await submit()
  await stops(0)
  await click('capture')
  await stops(1)
  await click('area')
  await page.mouse.move(445, 224)
  await page.mouse.down()
  await page.mouse.move(920, 503, { steps: 4 })
  await page.mouse.up()
  await stops(2)
  await click('edit-1')
  await $('#dialog [name=title]').fill('Detail')
  await $('#dialog [name=notes]').fill('For speaker only')
  await $('#dialog summary').click()
  await $('#dialog [name=prompt]').fill('Which?')
  await $('#dialog [name=choices]').fill('One\nTwo')
  await $('#dialog [name=answer]').fill('2')
  await submit()
  await $('#dialog').waitFor({ state: 'hidden' })
  await click('up')
  await page.waitForFunction(() => document.querySelector('[data-stop] b').textContent === 'Detail')
  await page.reload()
  await ready()
  await click('editor')
  await stops(2)
  assert.equal(await $('[data-stop] b').first().innerText(), 'Detail')
  await click('path')
  const tag = $('[data-box="0"] .frameHandle')
  await tag.waitFor()
  const pos = await tag.boundingBox()
  const original = cli('state').nodes.find((n) => n.name === 'Roadmap').value.frames[0].camera.x
  const version = cli('health').rev
  await page.mouse.move(pos.x + 8, pos.y + 10)
  await page.mouse.down()
  await page.mouse.move(pos.x + 41, pos.y + 41, { steps: 3 })
  await page.mouse.up()
  await page.waitForFunction((v) => conn.app.graph.rev > v, version)
  assert.notEqual(
    cli('state').nodes.find((n) => n.name === 'Roadmap').value.frames[0].camera.x,
    original
  )
  await click('path')
  await click('comment')
  await $('#dialog textarea').fill('Review this framing')
  await submit()
  await $('#dialog').waitFor({ state: 'hidden' })
  await click('comment')
  assert.match(await $('#dialog').innerText(), /Review this framing/)
  await page.keyboard.press('Escape')
  await click('play')
  await $('#pageNo').waitFor()
  await play('notes')
  assert.match(await $('#speaker').innerText(), /For speaker only/)
  await play('poll')
  await play('vote-1')
  await play('reveal')
  assert.equal(await $('[data-play=vote-1] b').innerText(), '1')
  await play('hidepoll')
  await play('more')
  const audience = page.waitForEvent('popup')
  await play('mirror')
  const screen = await audience
  await screen.locator('canvas').waitFor()
  assert.doesNotMatch(await screen.locator('body').innerText(), /For speaker only/)
  await screen.getByText('Q&A').click()
  await screen.locator('input').fill('How does this work?')
  await screen.getByText('Send').click()
  assert.match(await $('#speaker').innerText(), /How does this work/)
  await play('more')
  await play('record')
  await $('#dialog input[name=mic]').check()
  await $('#dialog input[name=video]').check()
  await submit()
  await $('#stage.onAir').waitFor()
  await page.waitForTimeout(900)
  await page.keyboard.press('ArrowRight')
  await play('more')
  const movie = page.waitForEvent('download')
  await play('record')
  const output = await movie
  assert.ok((await readFile(await output.path())).length > 2000)
  console.log('Recorded canvas with a synthetic microphone and camera')
  assert.equal(await $('#pageNo').innerText(), '2 / 2')
  await page.keyboard.press('Escape')
  await $('#story').waitFor()
  console.log('Draw, save, reorder, reload, quiz, presenter notes, audience screen and keys passed')
  for (const kind of ['json', 'pdf', 'pptx', 'html']) {
    await click('export')
    const event = page.waitForEvent('download', { timeout: 20000 })
    await click('file-' + kind)
    const download = await event
    const file = join(dir, 'story.' + kind)
    await download.saveAs(file)
    const bytes = await readFile(file)
    if (kind === 'json') assert.equal(JSON.parse(bytes).frames[0].notes, 'For speaker only')
    if (kind === 'pdf') assert.equal((await PDFDocument.load(bytes)).getPageCount(), 2)
    if (kind === 'html') {
      assert.doesNotMatch(bytes.toString(), /For speaker only/)
      const local = await browser.newPage({ offline: true })
      await local.goto(pathToFileURL(file).href)
      await local.waitForFunction(() => document.images[0].naturalWidth === 1920)
      await local.keyboard.press('ArrowRight')
      assert.equal(await local.locator('span').innerText(), '2 / 2')
      await local.close()
    }
    if (kind === 'pptx') {
      const parts = unzipSync(bytes)
      assert.match(strFromU8(parts['ppt/notesSlides/notesSlide1.xml']), /For speaker only/)
    }
    console.log('Read back', kind, bytes.length)
  }
  const ppt = new PPTX(),
    slide = ppt.addSlide()
  slide.addText('Prototype', { x: 1, y: 1, w: 4, h: 1 })
  slide.addText('Features', { x: 1, y: 2, w: 4, h: 1 })
  await ppt.writeFile({ fileName: join(dir, 'topic.pptx') })
  const pdf = await PDFDocument.create()
  pdf.addPage().drawText('Discover', { font: await pdf.embedFont(StandardFonts.Helvetica) })
  const files = [
    {
      name: 'topic.pptx',
      mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      buffer: await readFile(join(dir, 'topic.pptx')),
    },
    { name: 'sample.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await pdf.save()) },
  ]
  for (const [i, file] of files.entries()) {
    const event = page.waitForEvent('filechooser')
    await click('import')
    await (await event).setFiles(file)
    await page.waitForFunction(
      (title) => document.querySelector('[data-stop] b')?.textContent === title,
      i ? 'Discover' : 'Prototype'
    )
    console.log('Editable import', file.name)
  }
  await page.waitForFunction(() => !nav.flying)
  const saved = cli('story', 'CLI route', 'sea', 'sphere-cloud')
  assert.equal(cli('stories').find((n) => n.id === saved.ids[0]).frames, 2)
  cli('frame', saved.ids[0], '2')
  await wait('sphere-cloud')
  assert.deepEqual(errors, [])
  console.log('CLI playback passed')
} finally {
  await browser?.close()
  server.kill()
  await rm(dir, { recursive: true, force: true })
}
