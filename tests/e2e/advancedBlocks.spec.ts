import { test, expect } from '@playwright/test'

test('E2E-ADV01: advanced palette blocks and simulated digital serial inputs are accessible', async ({ page }, testInfo) => {
  await page.goto('/')
  if (testInfo.project.name !== 'desktop-chromium') {
    await page.getByRole('button', { name: 'Afficher la palette de blocs' }).click()
  }
  for (const key of ['analog_read','digital_read','for_loop','while_loop','op_compare',
    'op_logic','op_map','time_millis','serial_read','buzzer']) {
    await expect(page.locator(`[data-palette-key="${key}"]`)).toHaveCount(1)
  }
  await page.locator('[data-palette-key="buzzer"]').click()
  if (testInfo.project.name !== 'desktop-chromium') {
    await page.getByRole('button', { name: 'Afficher le simulateur et le code' }).click()
  }
  await expect(page.locator('#tab-sim')).toBeVisible()
  await expect(page.locator('[data-sim-io-section]')).toHaveCount(3)
  await expect(page.locator('[data-sim-io-section="buzzer"]')).toContainText('Silencieux')
  await expect(page.locator('[data-sim-io-section="serial"]')).toContainText('Port série entrant')
  await expect(page.locator('[data-sim-io-section="digital"]')).toContainText('Entrées numériques')
  await expect(page.getByRole('button', { name: 'Basculer entrée D2' })).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'Basculer entrée D2' }).click()
  await expect(page.getByRole('button', { name: 'Basculer entrée D2' })).toContainText('HIGH')
  await expect(page.getByRole('button', { name: 'Basculer entrée D2' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('textbox', { name: 'Message série entrant' }).fill('1')
  await page.getByRole('button', { name: 'Envoyer sur le port série' }).click()
  await expect(page.getByRole('textbox', { name: 'Message série entrant' })).toHaveValue('')
})
