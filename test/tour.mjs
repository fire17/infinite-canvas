import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
const browser = await chromium.launch({
  headless: true,
  channel: process.env.CHANNEL || 'chrome',
  args: ['--disable-background-timer-throttling'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', console.error)
  await page.goto('http://127.0.0.1:' + (process.env.PORT || 4178) + '/')
  const research = process.env.IC_RECORD_MIND === '1'
  await page.waitForSelector(research ? '#lensInfo button' : '[data-key="light"]')
  const saved = page.waitForEvent('download', { timeout: 65000 })
  const stats = await page.evaluate(async (research) => {
    const { canvas, preload, paint, view } = await import('./paint.js')
    const { app } = await import('./connection.js')
    const { fly } = await import('./navigation.js')
    if (!research)
      await Promise.all(['sea', 'light', 'rail', 'tea'].map((k) => preload(app.graph.get(k))))
    const steps = research
      ? (await import('./mind-ui.js')).mindTrip().slice(1)
      : ['light', 'rail', 'tea', 'cup', 'artist', 'canvas-feed', 'sea']
    const stream = canvas.captureStream(30),
      chunks = []
    const rec = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9',
      videoBitsPerSecond: 9500000,
    })
    rec.ondataavailable = (e) => chunks.push(e.data)
    const done = new Promise((resolve) => (rec.onstop = resolve))
    const samples = []
    rec.start(1000)
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    let running = true
    function sample(t) {
      samples.push(t)
      if (running) requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
    paint()
    await sleep(550)
    for (const name of steps) {
      await fly(name, undefined, true)
      paint()
      await sleep(name === 'canvas-feed' ? 2650 : 960)
    }
    running = false
    paint()
    rec.stop()
    await done
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }))
    a.download = 'Tour.webm'
    a.click()
    const ms = samples
      .slice(1)
      .map((n, i) => n - samples[i])
      .sort((a, b) => a - b)
    return {
      space: view.space,
      frames: samples.length,
      p50: ms[Math.floor(ms.length * 0.5)],
      p95: ms[Math.floor(ms.length * 0.95)],
    }
  }, research)
  await (await saved).saveAs(resolve(process.argv[2] || 'build/tour.webm'))
  console.log(stats)
} finally {
  await browser.close()
}
