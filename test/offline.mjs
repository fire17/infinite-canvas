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
  await page.locator('[data-key="light"]').click()
  await page.locator('[data-key="rail"]').click()
  await page.locator('[data-key="tea"]').click()
  await page.locator('[data-key="cup"]').waitFor()
  await page.locator('#prompt').fill('Write Hello')
  await page.locator('#prompt').press('Enter')
  await page.waitForTimeout(1150)
  await page.reload()
  await page.locator('[data-key="cup"]').waitFor()
  await page.locator('[data-do=layers]').click()
  await page.locator('#panel').getByText('Hello', { exact: true }).waitFor()
  await page.locator('[data-do=menu]').click()
  await page.locator('[data-do=switchWorld]').click()
  await page.waitForSelector('#lensInfo button')
  await page.locator('[data-do=map]').click()
  await page.waitForSelector('#tunnel')
  await page.locator('#forwardStep').click()
  await page.waitForFunction(() =>
    document.querySelector('#position').textContent.includes('DEPTH  01')
  )
  await page.locator('#land').click()
  await page.waitForSelector('[data-do="source:sphere-mind"]')
  await page.locator('[data-do=menu]').click()
  await page.locator('[data-do=switchWorld]').click()
  await page.locator('[data-key="cup"]').waitFor()
  assert.deepEqual(errors, [])
  console.log('PASS standalone file, offline navigation, editing and persistence')
} finally {
  await browser.close()
}
