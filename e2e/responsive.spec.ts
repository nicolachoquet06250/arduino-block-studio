import { test, expect } from '@playwright/test'
import { addBlock, cards, clearWorkspace, inspectorToggle, openCodeTab, openInspector, openPalette, paletteToggle, paletteBlock } from './helpers'

test.skip(({}, testInfo) => testInfo.project.name === 'desktop-chromium', 'Touch-oriented responsive layout')
test.beforeEach(async ({ page }) => { await page.goto('/') })

test('E2E-R01: viewport has no horizontal overflow and shows the original header', async ({ page }) => {
  await expect(page.getByText('ArduinoBlock', { exact:true })).toBeVisible()
  await expect(page.locator('main')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
})

test('E2E-R02: both original sidebars start collapsed', async ({ page }) => {
  await expect(paletteToggle(page)).toHaveAttribute('aria-expanded','false')
  await expect(inspectorToggle(page)).toHaveAttribute('aria-expanded','false')
  await expect(page.locator('#mobile-palette')).toBeHidden()
  await expect(page.locator('#mobile-inspector')).toBeHidden()
})

test('E2E-R03: left drawer opens and closes without changing its category UI', async ({ page }) => {
  await openPalette(page)
  await expect(page.locator('#mobile-palette')).toBeVisible()
  await expect(paletteBlock(page,'delay')).toBeVisible()
  await page.getByRole('button', { name:'Fermer les panneaux' }).click({ position: {x:page.viewportSize()!.width-2,y:200} })
  await expect(page.locator('#mobile-palette')).toBeHidden()
})

test('E2E-R04: right drawer exposes the simulator and code tabs', async ({ page }) => {
  await openInspector(page)
  await expect(page.locator('#tab-btn-sim')).toBeVisible()
  await expect(page.locator('#tab-btn-code')).toBeVisible()
  await page.locator('#tab-btn-code').click()
  await expect(page.locator('#code-output')).toContainText('void loop()')
})

test('E2E-R05: opening right drawer closes left drawer', async ({ page }) => {
  await openPalette(page)
  await inspectorToggle(page).click()
  await expect(paletteToggle(page)).toHaveAttribute('aria-expanded','false')
  await expect(page.locator('#mobile-palette')).toBeHidden()
  await expect(page.locator('#mobile-inspector')).toBeVisible()
})

test('E2E-R06: Escape collapses any open drawer', async ({ page }) => {
  await openPalette(page)
  await page.keyboard.press('Escape')
  await expect(page.locator('#mobile-palette')).toBeHidden()
})

test('E2E-R07: tapping palette block adds one block and closes drawer', async ({ page }) => {
  await addBlock(page,'delay')
  await expect(cards(page)).toHaveCount(8)
  await expect(page.locator('#mobile-palette')).toBeHidden()
})

test('E2E-R08: sidebars open and close without clearing the workspace', async ({ page }) => {
  await openPalette(page)
  await paletteToggle(page).click()
  await openInspector(page)
  await inspectorToggle(page).click()
  await expect(cards(page)).toHaveCount(7)
})

test('E2E-R09: code generation works through the right drawer', async ({ page }) => {
  await openCodeTab(page)
  await expect(page.locator('#code-output')).toContainText('pinMode(13, OUTPUT)')
})

test('E2E-R10: simulation can run with sidebars folded', async ({ page }) => {
  await page.locator('#btn-run').click()
  await openInspector(page)
  await expect(page.locator('#sim-status-text')).toHaveText('En cours')
  await inspectorToggle(page).click()
  await page.locator('#btn-run').click()
  await openInspector(page)
  await expect(page.locator('#sim-status-text')).toHaveText('Inactif')
})

test('E2E-R11: workspace remains readable after adding blocks on mobile', async ({ page }) => {
  await clearWorkspace(page)
  await addBlock(page, 'setup')
  await addBlock(page, 'loop')
  await expect(cards(page)).toHaveCount(2)
  const b=await cards(page).first().boundingBox()
  expect(b?.width).toBeGreaterThan(120)
})
