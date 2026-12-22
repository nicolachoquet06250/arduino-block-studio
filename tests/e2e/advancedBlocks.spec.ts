import { test, expect } from '@playwright/test'
import { showPaletteBlock } from './helpers'

test('E2E-ADV01: advanced palette blocks and simulated digital serial inputs are accessible', async ({ page }, testInfo) => {
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  if (testInfo.project.name === 'desktop-chromium') {
    await page.getByRole('button', { name: 'Déplier le panneau Palette' }).click()
  } else {
    await page.getByRole('button', { name: 'Afficher la palette de blocs' }).click()
  }
  for (const key of ['analog_read','digital_read','for_loop','while_loop','op_compare',
    'op_logic','op_map','time_millis','serial_read','buzzer']) {
    await expect(await showPaletteBlock(page, key)).toHaveCount(1)
  }
  await (await showPaletteBlock(page, 'buzzer')).click()
  const buzzerCaption = page.locator('[data-input-caption="frequency"]').first()
  await expect(buzzerCaption).toHaveText('Fréquence')
  const captionSize = '11px'
  await expect(buzzerCaption).toHaveCSS('font-size', captionSize)
  await expect(buzzerCaption.locator('..')).toHaveCSS('flex-direction', 'row')
  await expect(buzzerCaption.locator('..')).toHaveCSS('border-top-style', 'dashed')
  const frequencyUnit = page.locator('[data-field-unit="frequency"]').first()
  await expect(frequencyUnit).toHaveText('Hz')
  await expect(frequencyUnit).toHaveCSS('font-size', captionSize)
  await expect(frequencyUnit.locator('..')).toHaveCSS('flex-direction', 'row')
  await expect(frequencyUnit.locator('..').locator('input[type="number"]')).toHaveCount(1)
  await expect(page.locator('[data-field-unit="duration"]').first()).toHaveText('ms')
  if (testInfo.project.name !== 'desktop-chromium') {
    await page.getByRole('button', { name: 'Afficher le simulateur et le code' }).click()
  }
  await page.locator('#tab-btn-sim').click()
  await expect(page.locator('#tab-sim')).toBeVisible()
  const rootCards = page.locator('#tab-sim > div')
  await expect(rootCards).toHaveCount(3)
  await expect(page.locator('#tab-sim')).toHaveCSS('row-gap', '12px')
  const rootSpacing = await rootCards.evaluateAll(cards =>
    cards.slice(1).map((card, index) =>
      Math.round(card.getBoundingClientRect().top - cards[index]!.getBoundingClientRect().bottom)))
  expect(rootSpacing).toEqual([12, 12])
  await expect(page.locator('[data-sim-io-section]')).toHaveCount(3)
  for (const [section, icon] of [
    ['digital', 'fa-toggle-on'], ['serial', 'fa-terminal'], ['buzzer', 'fa-volume-high'],
  ] as const) {
    const pictogram = page.locator(`[data-sim-io-section="${section}"] h3 > i.fa-solid.${icon}`)
    await expect(pictogram).toHaveCount(1)
    await expect(pictogram).toHaveAttribute('aria-hidden', 'true')
    await expect(pictogram.locator('..')).toHaveCSS('border-top-width', '0px')
    await expect(pictogram.locator('..')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  }
  const cards = page.locator('[data-sim-io-section]')
  for (const card of await cards.all()) {
    await expect(card).toHaveCSS('border-top-width', '1px')
    await expect(card).toHaveCSS('border-radius', /[1-9]/)
  }
  const cardsLayout = await cards.evaluateAll(elements => ({
    gap: getComputedStyle(elements[0]!.parentElement!).rowGap,
    backgrounds: elements.map(element => getComputedStyle(element).backgroundColor),
    parentBackground: getComputedStyle(elements[0]!.parentElement!).backgroundColor,
  }))
  expect(cardsLayout.gap).toBe('12px')
  expect(cardsLayout.backgrounds.every(bg => bg !== cardsLayout.parentBackground)).toBe(true)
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
