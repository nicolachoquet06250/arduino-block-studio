import { test, expect } from '@playwright/test'
import { addBlock, cards, clearWorkspace, openPalette, paletteBlock, touchDrag } from './helpers'

test.skip(({}, testInfo) => testInfo.project.name === 'desktop-chromium', 'Native touch-screen drag-and-drop checks')
test.beforeEach(async ({ page }) => { await page.goto('/') })

test('E2E-T01: native touch-drag from palette creates block in empty canvas', async ({ page }) => {
  await clearWorkspace(page)
  await openPalette(page)
  await touchDrag(page, paletteBlock(page,'delay'), page.locator('#workspace-blocks'))
  await expect(cards(page)).toHaveCount(1)
  await expect(page.locator('#mobile-palette')).toBeHidden()
})

test('E2E-T02: native touch-drag adds instruction inside setup', async ({ page }) => {
  await clearWorkspace(page)
  await addBlock(page,'setup')
  await openPalette(page)
  await touchDrag(page, paletteBlock(page,'delay'),page.locator('[data-drop-inside]').first())
  await expect(page.locator('[data-drop-inside] > [data-block-id]')).toHaveCount(1)
})

test('E2E-T03: native touch-drag moves existing block inside loop', async ({ page }) => {
  await clearWorkspace(page)
  await addBlock(page,'loop')
  await addBlock(page,'delay')
  await expect(cards(page)).toHaveCount(2)
  const moving=cards(page).last()
  await touchDrag(page, moving.locator('div').first(), page.locator('[data-drop-inside]').first())
  await expect(page.locator('[data-drop-inside] > [data-block-id]')).toHaveCount(1)
  await expect(cards(page)).toHaveCount(2)
})

test('E2E-T04: cancelling touch-drag outside canvas preserves program', async ({ page }) => {
  await clearWorkspace(page)
  await openPalette(page)
  await touchDrag(page,paletteBlock(page,'delay'),page.locator('header').first())
  await expect(cards(page)).toHaveCount(0)
})

test('E2E-T05: a simple tap does not duplicate a block', async ({ page }) => {
  await clearWorkspace(page)
  await openPalette(page)
  await paletteBlock(page,'delay').tap()
  await expect(cards(page)).toHaveCount(1)
})
