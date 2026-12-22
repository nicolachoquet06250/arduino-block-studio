import { test, expect } from '@playwright/test'
import { addBlock, cards, clearWorkspace, inspectorToggle, openCodeTab, openInspector, openPalette, paletteToggle, showPaletteBlock } from './helpers'

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'desktop-chromium', 'Touch-oriented responsive layout')
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
})

test('E2E-R01: viewport has no horizontal overflow and shows the original header', async ({ page }) => {
  await expect(page.locator('[aria-label="Arduino Block Studio"]')).toBeVisible()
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
  await expect(await showPaletteBlock(page,'delay')).toBeVisible()
  const search = page.getByRole('region', { name: 'Recherche de blocs et bibliothèques' })
  const palette = await search.locator('#mobile-palette').boundingBox()
  const program = await search.getByRole('heading', { name: 'Programme' }).boundingBox()
  const libraries = await search.getByRole('heading', { name: 'Bibliothèques Arduino' }).boundingBox()
  expect(program!.y).toBeGreaterThan(palette!.y + palette!.height)
  expect(libraries!.y).toBeGreaterThan(program!.y)
  await search.getByRole('button', { name: 'Fermer la recherche et revenir au programme' }).click()
  await expect(page.locator('#mobile-palette')).toBeHidden()
  await openPalette(page)
  await page.getByRole('button', { name:'Fermer les panneaux' }).click({ position: {x:page.viewportSize()!.width-2,y:200} })
  await expect(page.locator('#mobile-palette')).toBeHidden()
  await openPalette(page)
  await (await showPaletteBlock(page, 'delay')).press('Enter')
  await expect(page.getByRole('button', { name: 'Afficher la palette de blocs' })).toBeFocused()
})

test('E2E-R04: right drawer exposes the simulator and code tabs', async ({ page }) => {
  await openInspector(page)
  await expect(page.locator('#tab-btn-sim')).toBeVisible()
  await expect(page.locator('#tab-btn-code')).toBeVisible()
  // Short mobile/tablet screens must scroll the simulator, not squeeze its middle card.
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 360 })
  await page.locator('#tab-btn-sim').click()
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
  await page.locator('#tab-btn-sim').click()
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

test('E2E-R13: category text and icons fit the responsive drawer without horizontal overflow', async ({ page }) => {
  await openPalette(page)
  const palette = page.locator('#mobile-palette')
  const nav = palette.getByRole('navigation', { name: 'Catégories' })
  const family = nav.getByRole('button', { name: 'Affichage & interfaces' })
  if (await family.getAttribute('aria-expanded') === 'false') await family.click()
  const geometry = await nav.evaluate(element => {
    const palette = element.closest('aside')!
    const blocks = palette.querySelector('#palette-container')!
    const navigationRect = element.getBoundingClientRect()
    const blocksRect = blocks.getBoundingClientRect()
    const buttons = Array.from(element.querySelectorAll('button')).filter(button =>
      button.querySelector(':scope > i') && button.querySelector(':scope > span'))
    return {
      viewport: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      paletteWidth: palette.getBoundingClientRect().width,
      navBottom: navigationRect.bottom,
      blocksWidth: blocksRect.width, blocksTop: blocksRect.top,
      fits: buttons.every(button => {
        const icon = button.querySelector(':scope > i')!.getBoundingClientRect()
        const label = button.querySelector(':scope > span')!.getBoundingClientRect()
        const bounds = button.getBoundingClientRect()
        return icon.right <= label.left + 1 && label.right <= bounds.right + 1 &&
          icon.top + icon.height / 2 >= label.top - 1 &&
          icon.top + icon.height / 2 <= label.bottom + 1
      }),
    }
  })
  expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewport + 1)
  expect(geometry.paletteWidth).toBeLessThanOrEqual(geometry.viewport)
  expect(geometry.fits).toBe(true)
  expect(geometry.navBottom).toBeLessThanOrEqual(geometry.blocksTop + 1)
  expect(geometry.blocksWidth).toBeGreaterThanOrEqual(geometry.paletteWidth - 40)
  await expect(await showPaletteBlock(page, 'delay')).toBeVisible()
})

test('E2E-R14: compact block cards are restricted to phone-sized screens', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chromium', 'Phone and tablet widths are checked in the same browser session')
  const card = page.locator('[data-block-kind="instruction"]').first()
  await expect(card).toBeVisible()
  const measure = () => card.evaluate(element => {
    const style = getComputedStyle(element.firstElementChild!)
    const deleteButton = element.querySelector('button[aria-label^="Supprimer"]')
    return {
      gap: style.gap,
      paddingTop: style.paddingTop,
      deleteOpacity: deleteButton ? getComputedStyle(deleteButton).opacity : null,
    }
  })

  await page.setViewportSize({ width: 390, height: 844 })
  await expect.poll(async () => (await measure()).gap).toBe('6px')
  expect(await measure()).toEqual({ gap: '6px', paddingTop: '12px', deleteOpacity: '1' })

  await page.setViewportSize({ width: 820, height: 900 })
  await expect.poll(async () => (await measure()).gap).toBe('10px')
  const tablet = await measure()
  expect(tablet.gap).toBe('10px')
  expect(tablet.paddingTop).toBe('14px')
})

test('E2E-R15: mobile header places the burger after Effacer and reserves chevrons for submenus', async ({ page }) => {
  const header = page.locator('header')
  const run = header.locator('#btn-run')
  const compile = header.locator('#btn-compile')
  const usb = header.locator('#btn-usb')
  const trash = header.locator('[data-trash-trigger]')
  const burger = header.locator('#btn-mobile-menu')
  for (const control of [run, compile, usb, trash, burger]) await expect(control).toBeVisible()
  expect(await trash.evaluate(element => element.nextElementSibling?.querySelector('#btn-mobile-menu') !== null)).toBe(true)
  await expect(header.locator('nav[aria-label="Navigation principale"]')).toBeHidden()
  await burger.click()
  const menu = header.locator('#header-mobile-menu')
  await expect(menu).toBeVisible()
  for (const name of ['Projets','Exemples','Bibliothèques','Débogage','Documentation']) {
    await expect(menu.getByText(name, { exact: true })).toBeVisible()
  }
  expect(await menu.locator('i.fa-chevron-right').count()).toBe(1)
  await menu.locator('#btn-mobile-examples').click()
  await expect(menu.getByRole('menuitem', { name: /Servomoteur/ })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(trash).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
})

test('E2E-R16: mobile history actions sit between Blocs and Simulateur and control the undo timeline', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: "Panneaux de l'éditeur" })
  const blocks = nav.getByRole('button', { name: 'Afficher la palette de blocs' })
  const inspector = nav.getByRole('button', { name: 'Afficher le simulateur et le code' })
  const undo = nav.getByRole('button', { name: 'Annuler la modification' })
  const redo = nav.getByRole('button', { name: 'Rétablir la modification' })
  const timeline = nav.getByRole('button', { name: "Afficher l'historique" })
  for (const control of [blocks, undo, redo, timeline, inspector]) await expect(control).toBeVisible()
  const boxes = await Promise.all([blocks,undo,redo,timeline,inspector].map(async control=>control.boundingBox()))
  expect(boxes.every(Boolean)).toBe(true)
  for (let i = 1; i < boxes.length; i++) {
    expect(boxes[i]!.x).toBeGreaterThan(boxes[i-1]!.x)
  }
  await expect(undo).toBeDisabled()
  await addBlock(page, 'delay')
  await expect(cards(page)).toHaveCount(8)
  await expect(undo).toBeEnabled()
  await undo.click()
  await expect(cards(page)).toHaveCount(7)
  await expect(redo).toBeEnabled()
  await redo.click()
  await expect(cards(page)).toHaveCount(8)
  await timeline.click()
  await expect(page.getByRole('complementary', { name: 'Historique des modifications' })).toBeVisible()
  await timeline.click()
  await expect(page.getByRole('complementary', { name: 'Historique des modifications' })).toBeHidden()
})
