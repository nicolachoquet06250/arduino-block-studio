import { test, expect } from '@playwright/test'
import { showPaletteBlock } from './helpers'

test('E2E-B01: palette bitwise expression drops into default int variable', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'Native palette drag is checked on desktop')
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  await page.getByRole('button', { name: 'Déplier le panneau Palette' }).click()
  await page.locator('[data-trash-trigger]').click()
  await (await showPaletteBlock(page, 'variable')).click()
  const variable = page.locator('[data-block-id]').last()
  await expect(variable.locator('[data-expression-field="value"]')).toHaveCount(1)
  await (await showPaletteBlock(page, 'bitwise_logic')).dragTo(
    variable.locator('[data-expression-field="value"]'),
  )
  await expect(variable.locator('[data-builtin-expression]')).toHaveCount(1)
  await expect(variable).toContainText('Logique bit à bit')
})
