import { readFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('E2E-C01: browser compiles Blink for Uno and downloads actual Intel HEX firmware', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'A single real AVR WASM compilation smoke test')
  test.setTimeout(180_000)
  const downloadPromise = page.waitForEvent('download', { timeout: 170_000 })
  await page.getByRole('button', { name: 'Compiler', exact: true }).click()
  await expect(page.getByRole('dialog', { name: /Compilation Arduino Uno/ })).toBeVisible()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('arduino-uno-firmware.hex')
  const file = await download.path()
  expect(file).not.toBeNull()
  const hex = readFileSync(file!, 'utf8')
  expect(hex.startsWith(':')).toBe(true)
  expect(hex).toMatch(/:00000001FF\s*$/i)
  expect(hex.length).toBeGreaterThan(100)
  await expect(page.locator('#compilation-status')).toContainText('Compilation terminée')
  await expect(page.locator('#compilation-logs')).toContainText('Flash :')
})

test('E2E-C02: missing compiler assets display an error instead of a fake downloadable firmware', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'Asset failure checked once in desktop Chromium')
  test.setTimeout(90_000)
  await page.route('**/arduino-toolchain/assets/manifest.json', route =>
    route.fulfill({ status: 404, contentType: 'text/plain', body: 'Missing compiler assets' }))
  await page.getByRole('button', { name: 'Compiler', exact: true }).click()
  await expect(page.locator('#compilation-status')).toContainText('Échec', { timeout: 80_000 })
  await expect(page.locator('#compilation-logs')).toContainText('Erreur de compilation')
  await expect(page.getByRole('button', { name: 'Télécharger .hex' })).toHaveCount(0)
})

test('E2E-C03: mobile and tablet headers expose the Compiler action next to Simuler', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'desktop-chromium', 'Compact header only')
  const header = page.locator('header')
  const simulate = header.locator('#btn-run')
  const compile = header.locator('#btn-compile')
  await expect(simulate).toBeVisible()
  await expect(compile).toBeVisible()
  await expect(compile).toHaveAttribute('aria-label', 'Compiler')
  expect(await simulate.evaluate(element => element.nextElementSibling?.id)).toBe('btn-compile')
})
