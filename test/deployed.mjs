import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome', headless: true })
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url() + ' ' + r.status())
  })
  await page.goto(process.argv[2] || 'https://akeyo.io/infinite-canvas/', {
    waitUntil: 'networkidle',
  })
  await page.locator('[data-do=apps]').waitFor()
  await page.locator('[data-key="light"]').click({ timeout: 12000 })
  await page.locator('[data-key="rail"]').waitFor({ timeout: 12000 })
  await page.waitForFunction(() => navigator.serviceWorker.controller != null, null, {
    timeout: 30000,
  })
  await page.waitForTimeout(450)
  await page.context().setOffline(true)
  await page.reload()
  await page.locator('[data-key="rail"]').waitFor({ timeout: 12000 })
  console.log('Demo opened, entered the observatory, reloaded offline.', await page.title())
  // Query parameters choose the local board. Both share one cached document.
  const url = new URL(page.url())
  url.search = '?mind=1'
  await page.goto(url.href)
  await page.waitForSelector('#lensInfo button', { timeout: 12000 })
  await page.mouse.click(640, 360)
  await page.waitForSelector('[data-do="source:sphere-mind"]', { timeout: 10000 })
  await page.click('[data-do=map]')
  await page.waitForSelector('#tunnel')
  await page.click('#forwardStep')
  await page.waitForFunction(() =>
    document.querySelector('#position').textContent.includes('DEPTH  02')
  )
  await page.click('#land')
  await page.waitForSelector('[data-do="source:lane-area0"]', { timeout: 10000 })
  await page.waitForTimeout(350)
  await page.reload()
  await page.waitForSelector('[data-do="source:lane-area0"]', { timeout: 12000 })
  console.log('Offline vector workspace, 3D branch, landing and restore passed')
  await page.click('[data-board=library]')
  await page.click('[data-board="open:canvas-readings"]')
  await page.waitForSelector('[data-do="source:canvas-readings"]')
  await page.click('[data-board=library]')
  await page.click('[data-board=compare]')
  assert.equal(await page.locator('.compareGrid canvas').count(), 2)
  console.log('Offline reading board and side-by-side previews passed')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
