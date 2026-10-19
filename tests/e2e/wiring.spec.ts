import { test, expect } from '@playwright/test'

test('E2E-WIRING-01: édition du circuit Arduino Uno sur les formats desktop, tablette et mobile', async ({ page }) => {
  await page.goto('/')
  if ((page.viewportSize()?.width ?? 0) <= 1199) {
    await page.locator('#btn-mobile-menu').click()
    await page.locator('#header-mobile-menu').getByRole('menuitem', { name: 'Câblage' }).click()
  } else {
    await page.locator('#btn-tools-menu').click()
    await page.locator('#btn-wiring').click()
  }
  await expect(page.locator('#wiring-modal')).toBeVisible()
  await expect(page.locator('#wiring-canvas')).toBeVisible()
  await page.locator('[data-add-wiring="led"]').click()
  await expect(page.locator('[data-wiring-node]')).toHaveCount(1)
  await expect(page.locator('[data-wiring-wire]')).toHaveCount(2)
  await page.locator('#wire-pin-SIG').selectOption('D4')
  await expect(page.locator('#wire-pin-SIG')).toHaveValue('D4')
  await expect(page.locator('#wiring-export')).toBeVisible()
  await page.locator('button[aria-label="Fermer le câblage"]').click()
  await expect(page.locator('#wiring-modal')).toBeHidden()
})
