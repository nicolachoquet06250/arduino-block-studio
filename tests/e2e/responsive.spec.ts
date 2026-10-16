import { test, expect } from '@playwright/test'
import { addBlock, cards, clearWorkspace, inspectorToggle, openCodeTab, openInspector, openPalette, paletteToggle, paletteBlock } from './helpers'

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'desktop-chromium', 'Touch-oriented responsive layout')
  await page.goto('/')
})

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
  // Short mobile/tablet screens must scroll the simulator, not squeeze its middle card.
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 360 })
  const components = page.locator('#sim-connected-components')
  await expect(components).toBeVisible()
  const middleStyle = await components.evaluate(element => {
    const style = getComputedStyle(element)
    return { flexGrow: style.flexGrow, flexShrink: style.flexShrink, overflowY: style.overflowY }
  })
  expect(middleStyle).toEqual({ flexGrow: '0', flexShrink: '0', overflowY: 'visible' })
  const simulatorScroll = await page.locator('#tab-sim').evaluate(element => ({
    overflowY: getComputedStyle(element).overflowY,
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
  }))
  expect(simulatorScroll.overflowY).toBe('auto')
  expect(simulatorScroll.scrollHeight).toBeGreaterThan(simulatorScroll.clientHeight)
  await page.locator('#serial-output').scrollIntoViewIfNeeded()
  await expect(page.locator('#serial-output')).toBeInViewport()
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

test('E2E-R12: tapping the active function tab renames it on tablet and mobile', async ({ page }) => {
  await page.getByRole('button',{name:'Nouvelle fonction'}).click()
  const tab = page.getByRole('tab',{name:'fonction',exact:true})
  await expect(tab).toBeVisible()
  await tab.tap()
  const edit = page.locator('input[aria-label="Renommer la fonction"]')
  await expect(edit).toBeVisible()
  await edit.fill('dosage')
  await edit.press('Enter')
  await expect(page.getByRole('tab',{name:'dosage'})).toBeVisible()
  await expect(page.locator('[data-function-tab="setup"]')).toHaveCount(1)
})
