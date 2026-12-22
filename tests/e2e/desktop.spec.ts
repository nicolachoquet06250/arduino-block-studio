import { test, expect } from '@playwright/test'
import { addBlock, cards, clearWorkspace, openCodeTab, paletteBlock, showPaletteBlock } from './helpers'

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'Desktop HTML5 mouse drag tests only')
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  // Other desktop scenarios need the palette open as they exercise its block cards.
  // D01 and D32 verify the initial collapsed state explicitly.
  if (!testInfo.title.startsWith('E2E-D01:') && !testInfo.title.startsWith('E2E-D32:')) {
    await page.getByRole('button', { name: 'Déplier le panneau Palette' }).click()
    await expect(page.locator('#mobile-palette')).toBeVisible()
  }
})

test('E2E-D01: desktop starts with the palette collapsed and hides mobile drawer controls', async ({ page }) => {
  await expect(page.locator('aside')).toHaveCount(3)
  await expect(page.locator('#mobile-palette')).toBeHidden()
  await expect(page.locator('#mobile-inspector')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Déplier le panneau Palette' })).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('button', { name: 'Afficher la palette de blocs' })).toBeHidden()
  await expect(page.locator('main')).toBeVisible()
  await expect.poll(async () => (await page.locator('main').boundingBox())!.x).toBeLessThan(1)
})

test('E2E-D02: initial Blink workspace contains exactly seven blocks', async ({ page }) => {
  await expect(cards(page)).toHaveCount(7)
  await expect(page.locator('#block-count')).toHaveText('7 blocs')
})

test('E2E-D03: category filter shows only matrix blocks', async ({ page }) => {
  await page.getByRole('button', { name: 'Affichage & interfaces' }).click()
  await page.getByRole('button', { name: 'LED & matrices' }).click()
  await expect(paletteBlock(page, 'matrix_custom')).toBeVisible()
  await expect(paletteBlock(page, 'delay')).toHaveCount(0)
  await expect(await showPaletteBlock(page, 'delay')).toBeVisible()
  const search = page.getByRole('region', { name: 'Recherche de blocs et bibliothèques' })
  await expect(search.getByRole('heading', { name: 'Programme' })).toBeVisible()
  await expect(search.getByText('Bibliothèques Arduino')).toBeVisible()
  const palette = await search.locator('#mobile-palette').boundingBox()
  expect(palette?.x).toBe(32)
  expect(palette?.width).toBe(340)
  expect(palette?.height).toBe(487)
  const input = search.getByRole('searchbox', { name: 'Rechercher un bloc' })
  await input.fill('function_return')
  await paletteBlock(page, 'function_return').press('Enter')
  await expect(search.getByRole('alert')).toContainText('Ouvrez une fonction')
  await search.getByRole('button', { name: 'Effacer la recherche' }).click()
  await expect(page.getByRole('searchbox', { name: 'Rechercher un bloc' })).toBeFocused()
  await showPaletteBlock(page, 'delay')
  await search.getByRole('searchbox', { name: 'Rechercher une bibliothèque' }).fill('servo')
  await expect(search.locator('[data-library-id]')).toHaveCount(1)
  await expect(search.locator('[data-library-id="servo"]')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(search).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Déplier le panneau Palette' })).toBeFocused()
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
  const project = page.locator('#btn-project-menu')
  await project.click()
  const trigger = page.locator('#btn-examples')
  const example = page.getByRole('menuitem', { name: /Servomoteur/ })
  await trigger.hover()
  await expect(example).toBeHidden()
  await trigger.click()
  await expect(example).toBeVisible()
  await page.locator('#btn-run').hover()
  await expect(example).toBeVisible()
  await trigger.click()
  await expect(example).toBeHidden()
  await trigger.click()
  await expect(example).toBeVisible()
  await page.locator('header').first().click({ position: { x: 1, y: 1 } })
  await expect(example).toBeHidden()
  await expect(project).toHaveAttribute('aria-expanded', 'false')
  await project.click()
  await page.locator('#btn-examples').click()
  await example.click()
  await expect(example).toBeHidden()
  await expect(page.locator('[data-block-id][data-color="servo"]')).toHaveCount(2)
})

test('E2E-D07: simulation can be started and stopped', async ({ page }) => {
  await page.locator('#tab-btn-sim').click()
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
  await (await showPaletteBlock(page, 'delay')).dragTo(page.locator('#workspace-blocks'))
  await expect(cards(page)).toHaveCount(1)
})

test('E2E-D13: HTML5 drag can nest a statement inside setup', async ({ page }) => {
  await clearWorkspace(page)
  await addBlock(page, 'setup')
  await (await showPaletteBlock(page, 'delay')).dragTo(page.locator('[data-drop-inside]').first())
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
    await expect(await showPaletteBlock(page,key)).toHaveAttribute('data-color',color)
  }
})


test('E2E-D16: an existing block exposes temporary trash zone and drops to delete', async ({ page }) => {
  const original = await cards(page).count()
  const block = cards(page).last()
  await block.scrollIntoViewIfNeeded()
  const source = await block.boundingBox()
  const button = await page.locator('[data-trash-trigger]').boundingBox()
  if (!source || !button) throw Error('Missing block or trash trigger')
  await page.mouse.move(source.x + source.width / 2, source.y + 16)
  await page.mouse.down()
  await page.mouse.move(button.x + button.width / 2, button.y + button.height / 2, { steps: 12 })
  await expect(page.locator('#trash-drop-zone')).toBeVisible()
  const target = await page.locator('#trash-drop-zone').boundingBox()
  if (!target) throw Error('Trash drop zone not visible')
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 8 })
  await page.mouse.up()
  await expect(cards(page)).toHaveCount(original - 1)
  await expect(page.locator('#trash-drop-zone')).toBeHidden()
})

test('E2E-D17: dragging a new block from palette never offers trash deletion', async ({ page }) => {
  const source = await (await showPaletteBlock(page, 'delay')).boundingBox()
  const button = await page.locator('[data-trash-trigger]').boundingBox()
  if (!source || !button) throw Error('Missing palette or trash trigger')
  await page.mouse.move(source.x + 24, source.y + 20)
  await page.mouse.down()
  await page.mouse.move(button.x + button.width / 2, button.y + button.height / 2, { steps: 12 })
  await expect(page.locator('#trash-drop-zone')).toHaveCount(0)
  await page.mouse.up()
})


test('E2E-D18: moving away from trash hides it without removing a block', async ({ page }) => {
  const original=await cards(page).count()
  const moving=cards(page).last()
  await moving.scrollIntoViewIfNeeded()
  const source=await moving.boundingBox()
  const button=await page.locator('[data-trash-trigger]').boundingBox()
  if (!source || !button) throw Error('Missing block or trash trigger')
  // Reuse the same native HTML5 drag gesture as the successful deletion scenario.
  await page.mouse.move(source.x+source.width/2,source.y+16)
  await page.mouse.down()
  await page.mouse.move(button.x+button.width/2,button.y+button.height/2,{steps:24})
  await expect(page.locator('#trash-drop-zone')).toBeVisible()
  await page.mouse.move(120,280,{steps:10})
  await expect(page.locator('#trash-drop-zone')).toBeHidden()
  await page.mouse.up()
  await expect(cards(page)).toHaveCount(original)
})


test('E2E-D19: assignment variable offers only declared variables from the interface', async ({ page }) => {
  await clearWorkspace(page)
  await addBlock(page, 'variable')
  await cards(page).last().locator('input[aria-label="name"]').fill('distance')
  await addBlock(page, 'constant')
  await cards(page).last().locator('input[aria-label="name"]').fill('MAX')
  await addBlock(page, 'variable')
  const assign = cards(page).last()
  await assign.locator('select[aria-label="mode"]').selectOption('assign')
  const names = assign.locator('select[aria-label="name"]')
  await expect(names).toBeVisible()
  await expect(assign.locator('input[aria-label="name"]')).toHaveCount(0)
  await expect(names.locator('option')).toHaveCount(2)
  await expect(names.locator('option[value="distance"]')).toHaveCount(1)
  await expect(names.locator('option[value="MAX"]')).toHaveCount(0)
  await expect(names).toHaveValue('distance')
  await openCodeTab(page)
  await expect(page.locator('#code-output')).toContainText('ab_var_distance = 0;')
})

test('E2E-D20: palette arithmetic block can be dropped into a value field and edited', async ({ page }) => {
  await clearWorkspace(page)
  await addBlock(page, 'delay')
  const field=page.locator('[data-expression-field="ms"]').first()
  await (await showPaletteBlock(page,'op_add')).dragTo(field)
  await expect(page.locator('[data-arithmetic-expression]')).toHaveCount(1)
  const editor=page.locator('[data-arithmetic-expression]').first()
  await editor.locator('input[type="number"]').nth(0).fill('8')
  await editor.locator('input[type="number"]').nth(1).fill('3')
  await openCodeTab(page)
  await expect(page.locator('#code-output')).toContainText('((8) + (3))')
})

test('E2E-D21: setup tab remains while custom function tabs can be renamed and removed', async ({ page }) => {
  await expect(page.locator('[data-function-tab="setup"]')).toHaveCount(1)
  await expect(page.locator('[data-function-tab="setup"]')).toHaveAttribute('aria-selected','true')
  await page.getByRole('button',{name:'Nouvelle fonction'}).click()
  await expect(page.getByRole('tab',{name:'fonction',exact:true})).toBeVisible()
  await page.getByRole('tab',{name:'fonction',exact:true}).dblclick()
  await page.locator('input[aria-label="Renommer la fonction"]').fill('calculer')
  await page.locator('input[aria-label="Renommer la fonction"]').press('Enter')
  await expect(page.getByRole('tab',{name:'calculer'})).toBeVisible()
  await page.getByRole('button',{name:'Supprimer la fonction calculer'}).click()
  await expect(page.locator('[data-function-tab="setup"]')).toHaveCount(1)
})

test('E2E-D22: function parameter declarations synchronize call arguments and generated C++', async ({ page }) => {
  await page.getByRole('button',{name:'Nouvelle fonction'}).click()
  await addBlock(page,'param')
  const input=cards(page).last().locator('input[aria-label="name"]')
  await input.fill('distance')
  await page.locator('[data-function-tab="setup"]').click()
  await addBlock(page,'function_call')
  const call=cards(page).last()
  await expect(call.locator('select[aria-label="Fonction à appeler"]')).toBeVisible()
  await expect(call.locator('input[aria-label="Argument distance"]')).toBeVisible()
  await call.locator('input[aria-label="Argument distance"]').fill('81')
  await openCodeTab(page)
  await expect(page.locator('#code-output')).toContainText('ab_fn_fonction(81)')
})

test('E2E-D23: return and parameter value references are shown inside function tabs', async ({ page }) => {
  await page.getByRole('button',{name:'Nouvelle fonction'}).click()
  // The parameter is int; a Return must explicitly declare int, not the legacy float default.
  await page.locator('select[aria-label="returnType"]').first().selectOption('int')
  await addBlock(page,'param')
  await addBlock(page,'function_return')
  const fnCards=cards(page)
  const source=fnCards.filter({has:page.locator('span').getByText('Param',{exact:true})}).last()
  const target=page.locator('[data-expression-field="value"]').last()
  // Drag from the grip rather than the editable parameter name input.
  await source.locator('.fa-grip-vertical').dragTo(target)
  await expect(page.locator('[data-parameter-reference="true"]')).toHaveCount(1)
  await openCodeTab(page)
  await expect(page.locator('#code-output')).toContainText('return parametre;')
})

test('E2E-D24: parameter type selector drives Arduino signature and does not duplicate explicit return', async ({ page }) => {
  await page.getByRole('button',{name:'Nouvelle fonction'}).click()
  await addBlock(page,'param')
  const param=cards(page).last()
  await param.locator('select[aria-label="dataType"]').selectOption('unsigned long')
  await addBlock(page,'function_return')
  await openCodeTab(page)
  const text=await page.locator('#code-output').innerText()
  expect(text).toContain('unsigned long parametre')
  expect((text.match(/return 0;/g) ?? [])).toHaveLength(1)
})

test('E2E-D25: palette parameter dropped onto return value becomes a scoped usage selector', async ({ page }) => {
  await page.getByRole('button',{name:'Nouvelle fonction'}).click()
  // The parameter is int; a Return must explicitly declare int, not the legacy float default.
  await page.locator('select[aria-label="returnType"]').first().selectOption('int')
  await addBlock(page,'param')
  await addBlock(page,'function_return')
  const target=page.locator('[data-expression-field="value"]').last()
  await (await showPaletteBlock(page,'param')).dragTo(target)
  await expect(page.locator('[data-parameter-reference="true"]')).toHaveCount(1)
  await expect(page.locator('select[aria-label="Paramètre value"]')).toBeVisible()
  await openCodeTab(page)
  await expect(page.locator('#code-output')).toContainText('return parametre;')
})

test('E2E-D26: renaming a blueprint parameter updates generated C++ signature and return expression', async ({ page }) => {
  await page.getByRole('button',{name:'Nouvelle fonction'}).click()
  await addBlock(page,'param')
  const param = cards(page).last()
  await param.locator('input[aria-label="name"]').fill('distance')
  await param.locator('select[aria-label="dataType"]').selectOption('float')
  await addBlock(page,'function_return')
  const returned = cards(page).last()
  await (await showPaletteBlock(page,'param')).dragTo(returned.locator('[data-expression-field="value"]'))
  await expect(returned.locator('select[aria-label="Paramètre value"]')).toBeVisible()
  await openCodeTab(page)
  const code=page.locator('#code-output')
  await expect(code).toContainText('float ab_fn_fonction(float distance)')
  await expect(code).toContainText('return distance;')
  await expect(code).not.toContainText('ab_param_')
})

test('E2E-D27: function block dropped on a value field exposes editable parameters and C++ result', async ({ page }) => {
  await page.getByRole('button',{name:'Nouvelle fonction'}).click()
  await addBlock(page,'param')
  await cards(page).last().locator('input[aria-label="name"]').fill('distance')
  await addBlock(page,'function_return')
  await cards(page).last().locator('input[aria-label="value"]').fill('5')
  await page.locator('[data-function-tab="setup"]').click()
  await addBlock(page,'delay')
  const target=page.locator('[data-expression-field="ms"]').last()
  await (await showPaletteBlock(page,'function_call')).dragTo(target)
  const expression=page.locator('[data-function-expression]')
  await expect(expression).toHaveCount(1)
  await expression.locator('input[type="number"]').fill('8')
  await openCodeTab(page)
  await expect(page.locator('#code-output')).toContainText('delay(constrain(ab_fn_fonction(8), 0, 60000))')
})

test('E2E-D28: function return type selector changes the generated C++ signature', async ({ page }) => {
  await page.getByRole('button',{name:/Nouvelle fonction/}).click()
  const selector=page.locator('[data-block-id] select[aria-label="returnType"]').first()
  await expect(selector).toBeVisible()
  await selector.selectOption('unsigned long')
  await page.locator('#tab-btn-code').click()
  await expect(page.locator('#code-output')).toContainText('unsigned long ab_fn_fonction(')
})

test('E2E-D29: bool variables and constants use checkbox switches with preserved values', async ({ page }) => {
  await clearWorkspace(page)
  await addBlock(page,'variable')
  const variable=cards(page).last()
  await variable.locator('select[aria-label="dataType"]').selectOption('bool')
  const variableSwitch=variable.locator('input[type="checkbox"][role="switch"][aria-label="value"]')
  await expect(variableSwitch).toBeVisible()
  await variableSwitch.check()
  await expect(variableSwitch).toBeChecked()
  await addBlock(page,'constant')
  const constant=cards(page).last()
  await constant.locator('select[aria-label="dataType"]').selectOption('bool')
  const constantSwitch=constant.locator('input[type="checkbox"][role="switch"][aria-label="value"]')
  await expect(constantSwitch).toBeVisible()
  await constantSwitch.check()
  await openCodeTab(page)
  await expect(page.locator('#code-output')).toContainText('bool ab_var_compteur = 0;')
  await expect(page.locator('#code-output')).toContainText('ab_var_compteur = 1;')
  await expect(page.locator('#code-output')).toContainText('const bool ab_const_limite = 1;')
})

test('E2E-D30: typed comparison follows a boolean reference and toggles the literal', async ({ page }) => {
  await clearWorkspace(page)
  await addBlock(page,'variable')
  // Keep a stable source locator: .last() would point to the new If card after insertion.
  const variable=cards(page).first()
  await variable.locator('select[aria-label="dataType"]').selectOption('bool')
  await addBlock(page,'if')
  const comparison=cards(page).last()
  await variable.locator('.fa-grip-vertical').dragTo(comparison.locator('[data-expression-field="left"]'))
  const toggle=comparison.locator('input[type="checkbox"][role="switch"][aria-label="right"]')
  await expect(toggle).toBeVisible()
  await expect(toggle).toBeChecked()
  await toggle.uncheck()
  await expect(toggle).not.toBeChecked()
  await openCodeTab(page)
  await expect(page.locator('#code-output')).toContainText('ab_var_compteur == 0')
})

test('E2E-D31: category icons stay beside wrapped labels inside widened left column', async ({ page }) => {
  const palette = page.locator('#mobile-palette')
  const navigation = palette.getByRole('navigation', { name: 'Catégories' })
  for (const label of [
    'Programmation & logique', 'Données & opérations', 'Matériel & contrôle',
    'Affichage & interfaces', 'Communications',
  ]) {
    const family = navigation.getByRole('button', { name: label })
    if (await family.getAttribute('aria-expanded') === 'false') await family.click()
  }
  const geometry = await navigation.evaluate(nav => {
    const palette = nav.closest('aside')!
    const blocks = palette.querySelector('#palette-container')!
    const navRect = nav.getBoundingClientRect()
    const blockRect = blocks.getBoundingClientRect()
    const labels = Array.from(nav.querySelectorAll('button')).flatMap(button => {
      const icon = button.querySelector(':scope > i')
      const label = button.querySelector(':scope > span')
      if (!icon || !label) return []
      const iconRect = icon.getBoundingClientRect()
      const labelRect = label.getBoundingClientRect()
      const buttonRect = button.getBoundingClientRect()
      return [{
        name: label.textContent?.trim(),
        iconBeforeLabel: iconRect.right <= labelRect.left + 1,
        iconCenteredAlongsideLabel:
          iconRect.top + iconRect.height / 2 >= labelRect.top - 1 &&
          iconRect.top + iconRect.height / 2 <= labelRect.bottom + 1,
        labelWithinButton: labelRect.right <= buttonRect.right + 1,
        labelHeight: labelRect.height,
      }]
    })
    return {
      paletteWidth: palette.getBoundingClientRect().width,
      navWidth: navRect.width, navBottom: navRect.bottom, blockTop: blockRect.top, blockWidth: blockRect.width,
      scrollWidth: nav.scrollWidth, clientWidth: nav.clientWidth, labels,
    }
  })
  expect(geometry.paletteWidth).toBe(340)
  expect(geometry.navWidth).toBeCloseTo(geometry.blockWidth, 0)
  expect(geometry.navWidth).toBeGreaterThanOrEqual(300)
  expect(geometry.navBottom).toBeLessThanOrEqual(geometry.blockTop)
  expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.clientWidth + 1)
  expect(geometry.labels.length).toBeGreaterThanOrEqual(20)
  for (const label of geometry.labels) {
    expect(label.iconBeforeLabel, label.name).toBe(true)
    expect(label.iconCenteredAlongsideLabel, label.name).toBe(true)
    expect(label.labelWithinButton, label.name).toBe(true)
    expect(label.labelHeight, label.name).toBeLessThan(36) // No more than two text lines.
  }
  await expect(await showPaletteBlock(page, 'delay')).toBeVisible()
})

test('E2E-D32: desktop palette slides away and the editor fills the vacated space', async ({ page }) => {
  const palette = page.locator('#mobile-palette')
  const editor = page.locator('main')
  const expand = page.getByRole('button', { name: 'Déplier le panneau Palette' })
  await expect(palette).toBeHidden()
  await expect(expand).toHaveAttribute('aria-expanded', 'false')
  await expect.poll(async () => (await editor.boundingBox())!.x).toBeLessThan(1)
  const expandedEditor = await editor.boundingBox()
  expect(expandedEditor).not.toBeNull()

  await expand.click()
  await expect(palette).toBeVisible()
  await expect.poll(async () => Math.round((await editor.boundingBox())!.x)).toBe(340)
  await expect(page.getByRole('button', { name: 'Replier le panneau Palette' })).toHaveAttribute('aria-expanded', 'true')
  const openedEditor = await editor.boundingBox()
  expect(openedEditor!.width).toBeCloseTo(expandedEditor!.width - 340, 0)
  await expect(await showPaletteBlock(page, 'delay')).toBeVisible()

  await page.getByRole('button', { name: 'Fermer la recherche et revenir au programme' }).click()
  await expect(palette).toBeHidden()
  await expect.poll(async () => (await editor.boundingBox())!.x).toBeLessThan(1)
  expect((await editor.boundingBox())!.width).toBeCloseTo(expandedEditor!.width, 0)
  const offscreenTransform = await palette.evaluate(element => getComputedStyle(element).transform)
  expect(offscreenTransform).not.toBe('none')
  await expect(page.getByRole('tab', { name: 'Setup' })).toBeVisible()
  await page.getByRole('tab', { name: 'Setup' }).click()

  await page.getByRole('button', { name: 'Déplier le panneau Palette' }).click()
  await expect(palette).toBeVisible()
  await expect.poll(async () => Math.round((await editor.boundingBox())!.x)).toBe(340)
  expect((await editor.boundingBox())!.width).toBeCloseTo(openedEditor!.width, -1)
})
