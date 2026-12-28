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
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
