import { readFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'
import { loginDev, showPaletteBlock } from './helpers'

// Real AVR WASM compilations consume significant worker memory; never run concurrently.
test.describe.configure({ mode: 'serial' })

test.beforeEach(async ({ page }, testInfo) => {
  // Connecté Maker : déconnecté, l'éditeur est en mode démo sans compilation.
  await loginDev(page)
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  if (testInfo.project.name === 'desktop-chromium') {
    await page.getByRole('button', { name: 'Déplier le panneau Palette' }).click()
  }
})

test('E2E-C01: browser compiles Blink for Uno and downloads Intel HEX only on request', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'A single real AVR WASM compilation smoke test')
  test.setTimeout(180_000)
  let automaticDownloads = 0
  page.on('download', () => { automaticDownloads++ })
  await page.getByRole('button', { name: 'Compiler', exact: true }).click()
  await expect(page.getByRole('dialog', { name: /Compilation Arduino Uno/ })).toBeVisible()
  await expect(page.locator('#compilation-status')).toContainText('Compilation terminée', { timeout: 170_000 })
  expect(automaticDownloads).toBe(0)
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Télécharger .hex' }).click()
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
  await expect(page.locator('#compilation-logs')).toContainText('Failed to fetch manifest: 404')
  await expect(page.locator('#compilation-logs')).toContainText('Étape signalée par le Worker : avr-toolchain')
  await expect(page.locator('#compilation-logs')).toContainText('Ressource demandée :')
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

test('E2E-C04: a blocked Worker script reports a browser-level failure without inventing GCC output', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'Worker startup error tested once')
  test.setTimeout(90_000)
  let intercepted = false
  await page.route(/\/(?:assets|_nuxt)\/worker-[^/]+\.js(?:\?.*)?$/, route => {
    intercepted = true
    return route.fulfill({ status: 503, contentType: 'text/plain', body: 'Worker script temporarily unavailable' })
  })
  await page.getByRole('button', { name: 'Compiler', exact: true }).click()
  await expect(page.locator('#compilation-status')).toContainText('Échec', { timeout: 80_000 })
  expect(intercepted).toBe(true)
  await expect(page.locator('#compilation-logs')).toContainText('Étape signalée par le Worker : worker-start')
  await expect(page.locator('#compilation-logs')).not.toContainText('cc1plus failed')
  await expect(page.getByRole('button', { name: 'Télécharger .hex' })).toHaveCount(0)
})

test('E2E-C08: browser compiles new EEPROM I2C array and math blocks for Uno', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'A single real AVR WASM advanced sketch compilation')
  test.setTimeout(180_000)
  await page.locator('[data-trash-trigger]').click()
  await (await showPaletteBlock(page, 'array_data')).click()
  await (await showPaletteBlock(page, 'array_data')).click()
  await page.locator('[data-block-id]').last().locator('select[aria-label="mode"]').selectOption('set')
  await (await showPaletteBlock(page, 'eeprom_memory')).click()
  await page.locator('[data-block-id]').last().locator('select[aria-label="mode"]').selectOption('update')
  await (await showPaletteBlock(page, 'i2c_bus')).click()
  await page.locator('[data-block-id]').last().locator('select[aria-label="mode"]').selectOption('write')
  await (await showPaletteBlock(page, 'button_debounce')).click()
  await (await showPaletteBlock(page, 'serial_print')).click()
  await (await showPaletteBlock(page, 'math_function')).dragTo(
    page.locator('[data-block-id]').last().locator('[data-expression-field="msg"]'),
  )
  await expect(page.locator('[data-builtin-expression]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Compiler', exact: true }).click()
  const status = page.locator('#compilation-status')
  await expect(status).toContainText(/Compilation terminée|Échec/, { timeout: 170_000 })
  if (!(await status.innerText()).includes('Compilation terminée')) {
    throw new Error('AVR compiler diagnostics: ' + await page.locator('#compilation-logs').innerText())
  }
  await expect(page.getByRole('button', { name: 'Télécharger .hex' })).toBeVisible()
})


test('E2E-C09: browser compiles eleven advanced blocks into a real Uno firmware', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'Real AVR compile of the eleven advanced features runs once')
  test.setTimeout(240_000)
  await page.locator('[data-trash-trigger]').click()
  for (const key of [
    'switch_control', 'loop_control', 'nonblocking_timer', 'external_interrupt',
    'ultrasonic_distance', 'bit_manipulation', 'spi_bus', 'lcd_i2c', 'dc_motor', 'shift_register',
  ]) {
    await (await showPaletteBlock(page, key)).click()
  }
  await (await showPaletteBlock(page, 'serial_print')).click()
  await (await showPaletteBlock(page, 'bitwise_logic')).dragTo(
    page.locator('[data-block-id]').last().locator('[data-expression-field="msg"]'),
  )
  await expect(page.locator('[data-builtin-expression]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Compiler', exact: true }).click()
  const status = page.locator('#compilation-status')
  await expect(status).toContainText(/Compilation terminée|Échec/, { timeout: 225_000 })
  if (!(await status.innerText()).includes('Compilation terminée')) {
    throw new Error('AVR compilation advanced blocks diagnostics: ' + await page.locator('#compilation-logs').innerText())
  }
  await expect(page.getByRole('button', { name: 'Télécharger .hex' })).toBeVisible()
})


test('E2E-C10: Uno WASM compiles joystick encoder stepper NeoPixel converter and state machine', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'Compile this hardware sketch once')
  test.setTimeout(240_000)
  await page.locator('[data-trash-trigger]').click()
  for (const key of ['analog_joystick','rotary_encoder','stepper_motor','neopixel_strip','state_machine','type_converter']) {
    await (await showPaletteBlock(page, key)).click()
  }
  await (await showPaletteBlock(page, 'state_branch')).dragTo(
    page.locator('[data-block-id]').filter({has:page.locator('[data-drop-inside]')}).last().locator('[data-drop-inside]'),
  )
  await (await showPaletteBlock(page, 'serial_print')).click()
  await (await showPaletteBlock(page, 'type_converter')).dragTo(
    page.locator('[data-block-id]').last().locator('[data-expression-field="msg"]'),
  )
  await expect(page.locator('[data-builtin-expression]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Compiler', exact: true }).click()
  const status=page.locator('#compilation-status')
  await expect(status).toContainText(/Compilation terminée|Échec/, { timeout: 225_000 })
  if (!(await status.innerText()).includes('Compilation terminée')) {
    throw new Error('AVR diagnostics: ' + await page.locator('#compilation-logs').innerText())
  }
  await expect(page.getByRole('button', { name:'Télécharger .hex' })).toBeVisible()
})


test('E2E-C12: LCD Hello World compiles after a transient 503 on avr/io.h', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'Single real AVR WASM compilation with HTTP 503 injection')
  test.setTimeout(240_000)
  let headerRequests = 0
  await page.route('**/arduino-toolchain/assets/fs/sysroot/avr/include/avr/io.h', async route => {
    headerRequests++
    if (headerRequests === 1) {
      await route.fulfill({ status: 503, contentType: 'text/plain', body: 'Temporary CDN failure' })
    } else {
      await route.continue()
    }
  })
  await page.locator('#btn-project-menu').click()
  await page.locator('#btn-examples').click()
  await page.getByRole('menuitem', { name: 'Hello World (Écran LCD)' }).click()
  await page.getByRole('button', { name: 'Compiler', exact: true }).click()
  const status = page.locator('#compilation-status')
  await expect(status).toContainText(/Compilation terminée|Échec/, { timeout: 225_000 })
  if (!(await status.innerText()).includes('Compilation terminée')) {
    throw new Error('LCD AVR compilation failed: ' + await page.locator('#compilation-logs').innerText())
  }
  expect(headerRequests).toBeGreaterThanOrEqual(2)
  await expect(page.locator('#compilation-logs')).toContainText('nouvel essai 1/5')
  await expect(page.getByRole('button', { name: 'Télécharger .hex' })).toBeVisible()
})

test('E2E-C13: retry button recompiles after a persistent AVR manifest 503', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'Actual AVR WASM compilation with network retry on desktop')
  test.setTimeout(240_000)
  const pattern = '**/arduino-toolchain/assets/manifest.json'
  let attempts = 0
  await page.route(pattern, route => {
    attempts++
    return route.fulfill({ status: 503, contentType: 'text/plain', body: 'CDN temporarily unavailable' })
  })
  await page.locator('#btn-project-menu').click()
  await page.locator('#btn-examples').click()
  await page.getByRole('menuitem', { name: 'Hello World (Écran LCD)' }).click()
  await page.getByRole('button', { name: 'Compiler', exact: true }).click()
  await expect(page.locator('#compilation-status')).toContainText('Échec', { timeout: 90_000 })
  expect(attempts).toBeGreaterThan(0)
  const retry = page.locator('#btn-compile-retry')
  await expect(retry).toBeVisible()
  await expect(retry.locator('i.fa-rotate-right')).toHaveCount(1)
  await page.unroute(pattern)
  await retry.click()
  await expect(retry).toHaveCount(0)
  const status = page.locator('#compilation-status')
  await expect(status).toContainText(/Compilation terminée|Échec/, { timeout: 180_000 })
  if (!(await status.innerText()).includes('Compilation terminée')) {
    throw new Error('Retry failed: ' + await page.locator('#compilation-logs').innerText())
  }
  await expect(page.getByRole('button', { name: 'Télécharger .hex' })).toBeVisible()
})
