import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome', headless: true })
try {
  const page = await browser.newPage({
    viewport: { width: 430, height: 900 },
    offline: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 200))
  })
  page.setDefaultTimeout(6500)
  await page.goto(pathToFileURL(resolve('build/assets/index.html')).href)
  await page.locator('[data-key="deep"]').click()
  await page.getByText('Coral City', { exact: true }).first().waitFor()
  await page.locator('[data-key="crew"]').click()
  await page.locator('[data-key="biologists"]').click()
  await page.locator('[data-key="specimen"]').waitFor()
  await page.locator('#prompt').fill('Write Hello')
  await page.locator('#prompt').press('Enter')
  await page.waitForTimeout(1150)
  await page.reload()
  await page.locator('[data-key="specimen"]').waitFor()
  await page.locator('[data-do=layers]').click()
  await page.locator('#panel').getByText('Hello', { exact: true }).waitFor()
  assert.deepEqual(errors, [])
  console.log('PASS standalone file, offline navigation, editing and persistence')
} finally {
  await browser.close()
}
