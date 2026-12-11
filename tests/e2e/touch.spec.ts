import { test, expect } from '@playwright/test'
import { addBlock, cards, clearWorkspace, openPalette, showPaletteBlock, touchDrag } from './helpers'

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'desktop-chromium', 'Native touch-screen drag-and-drop checks')
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
})

test('E2E-T01: native touch-drag from palette creates block in empty canvas', async ({ page }) => {
  await clearWorkspace(page)
  await openPalette(page)
  await touchDrag(page, await showPaletteBlock(page,'delay'), page.locator('#workspace-blocks'))
  await expect(cards(page)).toHaveCount(1)
  await expect(page.locator('#mobile-palette')).toBeHidden()
})

test('E2E-T02: native touch-drag adds instruction inside setup', async ({ page }) => {
  await clearWorkspace(page)
  await addBlock(page,'setup')
  await openPalette(page)
  await touchDrag(page, await showPaletteBlock(page,'delay'),page.locator('[data-drop-inside]').first())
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
  await touchDrag(page,await showPaletteBlock(page,'delay'),page.locator('header').first())
  await expect(cards(page)).toHaveCount(0)
})

test('E2E-T05: a simple tap does not duplicate a block', async ({ page }) => {
  await clearWorkspace(page)
  await openPalette(page)
  await (await showPaletteBlock(page,'delay')).tap()
  await expect(cards(page)).toHaveCount(1)
})


test('E2E-T06: swiping block palette immediately scrolls instead of starting drag', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chromium', 'Small mobile viewport required to test scrolling')
  await page.setViewportSize({width:390,height:590})
  await openPalette(page)
  const panel=page.locator('#palette-container')
  await expect(panel).toBeVisible()
  // Utiliser une recherche large pour conserver une palette suffisamment longue à faire défiler.
  await page.getByRole('searchbox', { name: 'Rechercher un bloc' }).fill('a')
  const source=page.locator('[data-palette-key="delay"]')
  await expect(source).toBeVisible()
  await source.scrollIntoViewIfNeeded()
  expect(await panel.evaluate(el => el.scrollHeight)).toBeGreaterThan(await panel.evaluate(el => el.clientHeight))
  const initial=await panel.evaluate(el=>el.scrollTop)
  const bounds=await source.boundingBox()
  if (!bounds) throw Error('Palette card not visible')
  const client=await page.context().newCDPSession(page)
  try {
    const x=bounds.x+bounds.width/2, y=bounds.y+bounds.height/2
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
    for(let i=1;i<=8;i++) {
      await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*22}]})
      await page.waitForTimeout(14)
    }
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  } finally { await client.detach() }
  await expect.poll(()=>panel.evaluate(el=>el.scrollTop)).toBeGreaterThan(initial)
  await expect(cards(page)).toHaveCount(7)
  await expect(page.locator('#mobile-palette')).toBeVisible()
})

test('E2E-T07: native long-press drag of existing block deletes only on trash release', async ({ page }) => {
  await clearWorkspace(page)
  await addBlock(page,'loop')
  await addBlock(page,'delay')
  const moving=cards(page).last().locator('div').first()
  await moving.scrollIntoViewIfNeeded()
  const s=await moving.boundingBox()
  const trigger=await page.locator('[data-trash-trigger]').boundingBox()
  if (!s || !trigger) throw Error('Missing dragged block or trash trigger')
  const startX=s.x+Math.min(s.width/2,24), startY=s.y+Math.min(s.height/2,20)
  const buttonX=trigger.x+trigger.width/2, buttonY=trigger.y+trigger.height/2
  const client=await page.context().newCDPSession(page)
  async function move(x:number,y:number) {
    await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y}]})
    await page.waitForTimeout(30)
  }
  try {
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:startX,y:startY}]})
    await page.waitForTimeout(1100)
    await move(startX+12,startY+12)
    for(let i=1;i<=8;i++) await move(startX+(buttonX-startX)*i/8,startY+(buttonY-startY)*i/8)
    await expect(page.locator('#trash-drop-zone')).toBeVisible()
    const zone=await page.locator('#trash-drop-zone').boundingBox()
    if (!zone) throw Error('Trash zone missing after long press')
    await move(zone.x+zone.width/2,zone.y+zone.height/2)
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  } finally { await client.detach() }
  await expect(cards(page)).toHaveCount(1)
  await expect(page.locator('#trash-drop-zone')).toBeHidden()
})


test('E2E-T08: tapping a breakpoint twice on touchscreens adds then removes it', async ({ page }) => {
  await clearWorkspace(page)
  await addBlock(page, 'delay')
  const block = cards(page).first()
  const add = block.getByRole('button', { name: 'Ajouter point d’arrêt' })
  await expect(add).toHaveAttribute('aria-pressed', 'false')
  const buttonBounds = await add.boundingBox()
  const blockBounds = await block.boundingBox()
  expect(buttonBounds).not.toBeNull()
  expect(blockBounds).not.toBeNull()
  expect(buttonBounds!.x + buttonBounds!.width).toBeLessThanOrEqual(blockBounds!.x)
  await add.tap()
  const remove = block.getByRole('button', { name: 'Retirer point d’arrêt' })
  await expect(remove).toHaveAttribute('aria-pressed', 'true')
  await remove.tap()
  await expect(block.getByRole('button', { name: 'Ajouter point d’arrêt' })).toHaveAttribute('aria-pressed', 'false')
  await expect(cards(page)).toHaveCount(1)
  await expect(page.locator('#trash-drop-zone')).toBeHidden()
})

test('E2E-T09: code navigation opens the inspector and highlights structure delimiters', async ({ page }) => {
  await clearWorkspace(page)
  await addBlock(page, 'if')
  const block = cards(page).first()
  await expect(block.getByRole('button', { name: /point d’arrêt/ })).toHaveCount(0)
  await block.getByRole('button', { name: /Voir le C\+\+/ }).tap()
  await expect(page.getByRole('button', { name: 'Afficher le simulateur et le code' })).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('#tab-code')).toBeVisible()
  await expect(page.locator('#tab-btn-code')).toBeVisible()
  await expect.poll(async () => page.locator('#code-output [data-code-line]').evaluateAll(els =>
    els.filter(el => [...el.classList].some(c => c.includes('highlightedLine'))).length
  )).toBe(2)
  await expect(block.getByRole('button', { name: /point d’arrêt/ })).toHaveCount(0)
})
