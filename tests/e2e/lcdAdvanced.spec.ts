import { expect, test } from '@playwright/test'
import { loginDev, showPaletteBlock } from './helpers'

test('E2E-L11: browser compiles ten LCD blocks with the native Uno WebAssembly toolchain', async ({page}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'Compilation AVR réelle unique')
  test.setTimeout(240_000)
  await loginDev(page)
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  await page.getByRole('button', { name: 'Déplier le panneau Palette' }).click()
  await page.locator('[data-trash-trigger]').click()
  for(const key of [
    'lcd_i2c','lcd_value','lcd_format','lcd_glyph','lcd_progress',
    'lcd_menu','lcd_page','lcd_scroll','lcd_cursor','lcd_region','lcd_indicator',
  ]) await (await showPaletteBlock(page, key)).click()
  // Le Code C++ est l'onglet par défaut depuis ICARE ; ouvrir le simulateur pour vérifier l'aperçu LCD.
  await page.locator('#tab-btn-sim').click()
  await expect(page.locator('[data-testid="lcd-preview"]')).toBeVisible()
  await page.getByRole('button',{name:'Compiler',exact:true}).click()
  const status=page.locator('#compilation-status')
  await expect(status).toContainText(/Compilation terminée|Échec/,{timeout:225_000})
  if (!(await status.innerText()).includes('Compilation terminée')) {
    throw new Error('Diagnostics AVR LCD: '+await page.locator('#compilation-logs').innerText())
  }
  await expect(page.getByRole('button',{name:'Télécharger .hex'})).toBeVisible()
})
