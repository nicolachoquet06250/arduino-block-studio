import { test, expect } from '@playwright/test'

test('E2E-WIRING-01: édition du circuit Arduino Uno sur les formats desktop, tablette et mobile', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.addInitScript(() => localStorage.setItem('arduino-block-studio.landing-theme', 'light'))
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  await expect(page.locator('header').first()).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(page.locator('footer').last()).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(page.locator('#editor-mode-switch')).not.toBeChecked()
  const code = await page.locator('#code-output').textContent()
  expect(code).toContain('digitalWrite')
  await page.locator('label').filter({ has: page.locator('#editor-mode-switch') }).click()
  await expect(page.locator('#editor-mode-switch')).toBeChecked()
  await expect(page.locator('#wiring-editor')).toBeVisible()
  await expect(page.locator('#wiring-canvas')).toBeVisible()
  for (let i = 0; i < 2; i++) {
    await page.locator('#wiring-sync').click()
    await expect(page.locator('[data-wiring-node]')).toHaveCount(1)
    expect(await page.locator('#code-output').textContent()).toBe(code)
  }
  const background = page.locator('#wiring-canvas > rect').first()
  await expect(background).toHaveCSS('fill', 'rgb(246, 248, 251)')
  await expect(page.locator('#wiring-grid circle')).toHaveCSS('fill', 'rgb(148, 163, 184)')
  const compact = (page.viewportSize()?.width ?? 0) <= 1024
  if (compact) {
    const canvas = await page.locator('#wiring-canvas').boundingBox()
    const header = await page.locator('header').first().boundingBox()
    const footer = await page.locator('footer').last().boundingBox()
    expect(canvas!.y).toBeCloseTo(header!.y + header!.height, 0)
    expect(canvas!.y + canvas!.height).toBeCloseTo(footer!.y, 0)
    await expect(page.locator('#wiring-components')).toBeHidden()
    await page.locator('#toggle-components').click()
  }
  await expect(page.locator('#wiring-components')).toBeVisible()
  await page.locator('[data-add-wiring="led"]').click()
  await expect(page.locator('[data-wiring-node]')).toHaveCount(2)
  await expect(page.locator('[data-wiring-wire]')).toHaveCount(4)
  if (compact) {
    await expect(page.locator('#wiring-components')).toBeHidden()
    await page.locator('#toggle-inspector').click()
  }
  await page.locator('#wire-pin-SIG').selectOption('D4')
  await expect(page.locator('#wire-pin-SIG')).toHaveValue('D4')
  if (compact) {
    await page.locator('#toggle-alerts').click()
    await expect(page.locator('#wiring-inspector')).toBeHidden()
    await expect(page.locator('#wiring-alerts')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('#wiring-alerts')).toBeHidden()
  }
  await expect(page.locator('#wiring-export')).toBeDisabled()
  expect(await page.evaluate(() => localStorage.getItem('arduino-block-studio:projects:v1'))).toBeNull()
  await page.locator('label').filter({ has: page.locator('#editor-mode-switch') }).click()
  await expect(page.locator('#wiring-editor')).toBeHidden()
  await page.goto('editor/?mode=wiring&demo=1')
  await expect(page.locator('[data-wiring-node]')).toHaveCount(1)
})
