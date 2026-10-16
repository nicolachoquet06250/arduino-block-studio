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
  const buzzerCaption = page.locator('[data-input-caption="frequency"]').first()
  await expect(buzzerCaption).toHaveText('Fréquence')
  await expect(buzzerCaption).toHaveCSS('font-size', '10px')
  await expect(buzzerCaption.locator('..')).toHaveCSS('flex-direction', 'column')
  const frequencyUnit = page.locator('[data-field-unit="frequency"]').first()
  await expect(frequencyUnit).toHaveText('Hz')
  await expect(frequencyUnit).toHaveCSS('font-size', '10px')
  await expect(frequencyUnit.locator('..')).toHaveCSS('flex-direction', 'row')
  await expect(frequencyUnit.locator('..').locator('input[type="number"]')).toHaveCount(1)
  await expect(page.locator('[data-field-unit="duration"]').first()).toHaveText('ms')
  if (testInfo.project.name !== 'desktop-chromium') {
    await page.getByRole('button', { name: 'Afficher le simulateur et le code' }).click()
  }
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


test('E2E-ADV02: new blocks are visible and their conditional modes and units are editable', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'The reference palette is inspected on desktop')
  await page.goto('/')
  for (const key of [
    'random_number', 'math_function', 'constrain_value', 'array', 'time_micros',
    'pulse_in', 'serial_available', 'button_debounce', 'eeprom', 'i2c',
  ]) await expect(page.locator(`[data-palette-key="${key}"]`)).toHaveCount(1)

  await page.getByRole('button', { name: 'Effacer' }).click()
  await page.locator('[data-palette-key="random_number"]').click()
  let card = page.locator('[data-block-id]').last()
  await expect(card.locator('[aria-label="min"]')).toHaveCount(0)
  await card.locator('select[aria-label="mode"]').selectOption('interval')
  await expect(card.locator('[aria-label="min"]')).toHaveCount(1)

  await page.locator('[data-palette-key="time_micros"]').click()
  card = page.locator('[data-block-id]').last()
  await expect(card.locator('[data-field-unit="from"]')).toHaveCount(0)
  await card.locator('select[aria-label="mode"]').selectOption('elapsed')
  await expect(card.locator('[data-field-unit="from"]')).toHaveText('µs')

  await page.locator('[data-palette-key="eeprom"]').click()
  card = page.locator('[data-block-id]').last()
  await expect(card.locator('[aria-label="value"]')).toHaveCount(0)
  await card.locator('select[aria-label="mode"]').selectOption('write')
  await expect(card.locator('[aria-label="value"]')).toHaveCount(1)
  await card.locator('select[aria-label="mode"]').selectOption('update')
  await expect(card.locator('[aria-label="value"]')).toHaveCount(1)

  await page.locator('[data-palette-key="i2c"]').click()
  card = page.locator('[data-block-id]').last()
  await card.locator('select[aria-label="mode"]').selectOption('request')
  await expect(card.locator('[aria-label="quantity"]')).toHaveCount(1)
  await card.locator('select[aria-label="mode"]').selectOption('read')
  await expect(card.locator('[aria-label="quantity"]')).toHaveCount(0)
})
