import { expect, test, type Locator, type Page } from '@playwright/test'
import { addBlock, cards, clearWorkspace, showPaletteBlock, touchDrag } from './helpers'

async function openEmptyEditor(page: Page) {
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  await clearWorkspace(page)
}

async function startDrag(page: Page, source: Locator) {
  await source.hover()
  await page.mouse.down()
}

async function approach(page: Page, x: number, y: number) {
  await page.mouse.move(x, y, { steps: 12 })
  // Chromium fires dragover after entering a new element.
  await page.mouse.move(x, y)
}

async function fieldTarget(page: Page, offset: number) {
  const variable = page.locator('[data-block-id][data-key="variable"]')
  const source = variable.getByText('Variable', { exact: true })
  const field = page.locator('[data-expression-field="ms"]').first()
  const bounds = await field.boundingBox()
  if (!bounds) throw Error('Champ de durée invisible')
  const x = bounds.x + bounds.width + offset
  const y = bounds.y + bounds.height / 2
  const beforeRelease = async () => {
    await expect(page.locator('[data-drop-magnet]')).toHaveCount(1)
    await expect(field).toHaveAttribute('data-drop-magnet', 'field')
    await expect(field).toHaveCSS('outline-style', 'solid')
    await expect(field.locator('[data-usage-locked]')).toHaveCount(0)
  }
  const afterRelease = async () => {
    await expect(page.locator('[data-drop-magnet]')).toHaveCount(0)
    await expect(field.locator('[data-usage-locked] select')).toHaveValue('compteur')
    await expect(cards(page).first()).toHaveAttribute('data-key', 'variable')
  }
  return { source, field, x, y, beforeRelease, afterRelease }
}

test('E2E-DND-MAGNET-01: aimantation à proximité d’un champ à la souris', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Souris')
  await openEmptyEditor(page)
  await addBlock(page, 'variable')
  await addBlock(page, 'while_loop')
  await addBlock(page, 'delay')
  const target = await fieldTarget(page, 8)
  const incompatible = page.locator('[data-expression-field="condition"]').first()
  const bounds = await incompatible.boundingBox()
  if (!bounds) throw Error('Condition de boucle invisible')
  await startDrag(page, target.source)
  await approach(page, bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
  await expect(page.locator('[data-drop-magnet]')).toHaveCount(0)
  await expect(incompatible).toHaveAttribute('data-drop-error', /compteur.*int.*bool/)
  await approach(page, target.x, target.y)
  await expect(page.locator('[data-drop-error]')).toHaveCount(0)
  await target.beforeRelease()
  await page.mouse.up()
  await target.afterRelease()
  await expect(cards(page)).toHaveCount(3)
})

test('E2E-DND-MAGNET-02: insertion magnétique depuis la palette et annulation', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Souris')
  await openEmptyEditor(page)
  await addBlock(page, 'setup')
  const source = await showPaletteBlock(page, 'delay')
  const card = cards(page).first()
  const zone = card.locator('[data-drop-inside]')
  const header = await card.boundingBox()
  const bounds = await zone.boundingBox()
  if (!header || !bounds) throw Error('Conteneur Setup invisible')
  const x = bounds.x + bounds.width / 2
  await startDrag(page, source)
  await approach(page, x, header.y + 2)
  await expect(card).toHaveAttribute('data-drop-magnet', 'above')
  await expect.poll(() => card.evaluate(el => getComputedStyle(el, '::after').height)).toBe('5px')
  await approach(page, x, bounds.y - 8)
  await expect(page.locator('[data-drop-magnet]')).toHaveCount(1)
  await expect(zone).toHaveAttribute('data-drop-magnet', 'inside')
  await expect(cards(page)).toHaveCount(1)
  await page.mouse.up()
  await expect(page.locator('[data-drop-magnet]')).toHaveCount(0)
  await expect(zone.locator('[data-block-id]')).toHaveAttribute('data-key', 'delay')
  await page.getByRole('button', { name: 'Annuler la modification' }).click()
  await expect(cards(page)).toHaveCount(1)
  await expect(card).toHaveAttribute('data-key', 'setup')
})

test('E2E-DND-MAGNET-03: aimantation tactile à proximité d’un champ', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'Écran tactile')
  await openEmptyEditor(page)
  await addBlock(page, 'variable')
  await addBlock(page, 'delay')
  const target = await fieldTarget(page, 22)
  await touchDrag(page, target.source, target.field, {
    toX: target.x, toY: target.y, beforeRelease: target.beforeRelease,
  })
  await target.afterRelease()
  await expect(cards(page)).toHaveCount(2)
})

test('E2E-PIECES-01: une pièce expression s’emboîte et reste utilisable comme valeur', async ({ page, hasTouch }) => {
  await openEmptyEditor(page)
  await addBlock(page, 'analog_read')
  await addBlock(page, 'delay')
  const expression = cards(page).first()
  await expect(expression).toHaveAttribute('data-piece', 'expression')
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    const pieces = await cards(page).evaluateAll(blocks => blocks.map(block => {
      const header = block.firstElementChild!
      const shape = getComputedStyle(header, '::before')
      return {
        padding: getComputedStyle(header).paddingLeft,
        tenon: shape.bottom,
        slices: shape.borderImageSlice,
      }
    }))
    expect(pieces[0]).toEqual(pieces[1])
    expect(pieces[0]?.tenon).toBe('-11px')
    await expect(page.locator('#workspace-blocks')).toHaveCSS('row-gap', '2px')
  }
  const title = expression.getByText('Lire entrée analogique', { exact: true })
  const field = page.locator('[data-expression-field="ms"]').first()
  if (hasTouch) await touchDrag(page, title, field)
  else await title.dragTo(field)
  await expect(field.locator('[data-builtin-expression]')).toContainText('Lire entrée analogique')
  await expect(field.locator('select')).toHaveValue('A0')
  await expect(cards(page)).toHaveCount(2)
})
