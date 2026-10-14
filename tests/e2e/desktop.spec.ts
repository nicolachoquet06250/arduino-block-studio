import { test, expect } from '@playwright/test'
import { addBlock, cards, clearWorkspace, openCodeTab, paletteBlock } from './helpers'

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'Desktop HTML5 mouse drag tests only')
  await page.goto('/')
})

test('E2E-D01: desktop preserves three visible original panels and hides drawer controls', async ({ page }) => {
  await expect(page.locator('aside')).toHaveCount(2)
  await expect(page.locator('aside').first()).toBeVisible()
  await expect(page.locator('aside').last()).toBeVisible()
  await expect(page.getByRole('button', { name:'Afficher la palette de blocs' })).toBeHidden()
  await expect(page.locator('main')).toBeVisible()
})

test('E2E-D02: initial Blink workspace contains exactly seven blocks', async ({ page }) => {
  await expect(cards(page)).toHaveCount(7)
  await expect(page.locator('#block-count')).toHaveText('7 blocs')
})

test('E2E-D03: category filter shows only matrix blocks', async ({ page }) => {
  await page.getByRole('button', { name: /Matrice/ }).first().click()
  await expect(paletteBlock(page, 'matrix_custom')).toBeVisible()
  await expect(paletteBlock(page, 'delay')).toHaveCount(0)
  await page.getByRole('button', { name: /Tous/ }).click()
  await expect(paletteBlock(page, 'delay')).toBeVisible()
})

test('E2E-D04: clicking a palette card creates a block', async ({ page }) => {
  await addBlock(page, 'delay')
  await expect(cards(page)).toHaveCount(8)
})

test('E2E-D05: clearing removes blocks and updates the counter', async ({ page }) => {
  await clearWorkspace(page)
  await expect(page.locator('#block-count')).toHaveText('0 bloc')
  await expect(page.locator('#empty-notice')).toBeVisible()
})

test('E2E-D06: examples menu replaces the workspace with servo program', async ({ page }) => {
  await page.getByRole('button', { name: /Exemples/ }).click()
  await page.getByRole('menuitem', { name: /Servomoteur/ }).click()
  await expect(page.locator('[data-block-id][data-color="servo"]')).toHaveCount(2)
})

test('E2E-D07: simulation can be started and stopped', async ({ page }) => {
  await page.locator('#btn-run').click()
  await expect(page.locator('#sim-status-text')).toHaveText('En cours')
  await page.locator('#btn-run').click()
  await expect(page.locator('#sim-status-text')).toHaveText('Inactif')
})

test('E2E-D08: generated Arduino code contains Blink setup and loop', async ({ page }) => {
  await openCodeTab(page)
  await expect(page.locator('#code-output')).toContainText('void setup()')
  await expect(page.locator('#code-output')).toContainText('digitalWrite(13, HIGH)')
})

test('E2E-D09: sketch can be downloaded as an ino file', async ({ page }) => {
  await openCodeTab(page)
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Télécharger/ }).click()])
  expect(download.suggestedFilename()).toBe('sketch_arduino.ino')
})

test('E2E-D10: add-child modal inserts a nested statement', async ({ page }) => {
  await page.getByRole('button', { name: /Ajouter une instruction à l'intérieur/ }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: /Attendre/ }).click()
  await expect(cards(page)).toHaveCount(8)
})

test('E2E-D11: removing a block updates count', async ({ page }) => {
  await page.getByRole('button', { name: /Supprimer Attendre/ }).first().click()
  await expect(cards(page)).toHaveCount(6)
})

test('E2E-D12: HTML5 drag from palette inserts block in empty workspace', async ({ page }) => {
  await clearWorkspace(page)
  await paletteBlock(page, 'delay').dragTo(page.locator('#workspace-blocks'))
  await expect(cards(page)).toHaveCount(1)
})

test('E2E-D13: HTML5 drag can nest a statement inside setup', async ({ page }) => {
  await clearWorkspace(page)
  await addBlock(page, 'setup')
  await paletteBlock(page, 'delay').dragTo(page.locator('[data-drop-inside]').first())
  await expect(page.locator('[data-drop-inside] [data-block-id]')).toHaveCount(1)
})

test('E2E-D14: custom LED matrix pixels can be toggled and reset', async ({ page }) => {
  await clearWorkspace(page)
  await addBlock(page, 'matrix_custom')
  const pixel = page.getByRole('button', { name:'Pixel ligne 1, colonne 1' })
  await pixel.click()
  await expect(pixel).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name:'Réinitialiser' }).click()
  await expect(pixel).toHaveAttribute('aria-pressed', 'false')
})

test('E2E-D15: palette maintains semantic colors of each block family', async ({ page }) => {
  for (const [key,color] of Object.entries({ setup:'setup', loop:'loop', pin_mode:'io', digital_write:'io', analog_write:'io', delay:'delay', serial_begin:'serial', serial_print:'serial', servo_write:'servo', matrix_draw:'matrix', matrix_custom:'matrix' })) {
    await expect(paletteBlock(page,key)).toHaveAttribute('data-color',color)
  }
})
