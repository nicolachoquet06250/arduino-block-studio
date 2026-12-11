import { test, expect } from '@playwright/test'

test('E2E-WIRING-01: édition du circuit Arduino Uno sur les formats desktop, tablette et mobile', async ({ page }) => {
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  await expect(page.locator('#editor-mode-switch')).not.toBeChecked()
  await page.locator('label').filter({ has: page.locator('#editor-mode-switch') }).click()
  await expect(page.locator('#editor-mode-switch')).toBeChecked()
  await expect(page.locator('#wiring-editor')).toBeVisible()
  await expect(page.locator('#wiring-canvas')).toBeVisible()
  await page.locator('[data-add-wiring="led"]').click()
  await expect(page.locator('[data-wiring-node]')).toHaveCount(2)
  await expect(page.locator('[data-wiring-wire]')).toHaveCount(4)
  await page.locator('#wire-pin-SIG').selectOption('D4')
  await expect(page.locator('#wire-pin-SIG')).toHaveValue('D4')
  await expect(page.locator('#wiring-export')).toBeVisible()
  await page.locator('label').filter({ has: page.locator('#editor-mode-switch') }).click()
  await expect(page.locator('#wiring-editor')).toBeHidden()
})
