import { test, expect } from '@playwright/test'

test('E2E-DOCS-01: direct /docs/* URLs render Markdown, tables and internal navigation', async ({ page }) => {
  // Verify the HTTP response head itself: social crawlers do not run client-side Vue.
  const editorResponse = await page.request.get('editor/')
  const docsResponse = await page.request.get('docs/')
  const editorHtml = await editorResponse.text()
  const docsHtml = await docsResponse.text()
  expect(editorHtml).toContain('property="og:type" content="website"')
  expect(editorHtml).toContain('property="og:url" content="https://nicolachoquet06250.github.io/arduino-block-studio/editor/"')
  expect(editorHtml).toContain('name="twitter:card" content="summary"')
  expect(docsHtml).toContain('property="og:title" content="Documentation ArduinoBlock Studio"')
  expect(docsHtml).toContain('property="og:url" content="https://nicolachoquet06250.github.io/arduino-block-studio/docs/"')
  expect(docsHtml).toContain('property="og:image" content="https://nicolachoquet06250.github.io/arduino-block-studio/icons/icon-512.png"')
  expect(docsHtml).toContain('name="twitter:image:alt" content="Logo officiel Arduino Block Studio"')
  await page.goto('docs/')
  await expect(page.locator('#docs-main [data-docs-markdown] h1')).toContainText('Documentation')
  const firstInternal = page.locator('[data-docs-markdown] a[href*="/docs/"]').first()
  await expect(firstInternal).toBeVisible()
  const target = await firstInternal.getAttribute('href')
  await firstInternal.click()
  await expect(page).toHaveURL(new RegExp('/docs/'))
  await expect(page.locator('[data-docs-markdown] h1').first()).toBeVisible()
  expect(target).toContain('/docs/')
})

test('E2E-DOCS-02: nested Markdown opens directly with real PNG screenshots', async ({ page }) => {
  const htmlResponse = await page.request.get('docs/blocks/programmation-et-logique/programme/initialisation-setup/')
  const serverHtml = await htmlResponse.text()
  expect(serverHtml).toContain('property="og:type" content="article"')
  expect(serverHtml).toContain('property="og:title" content="Bloc — Initialisation (Setup) — Arduino Block Studio"')
  expect(serverHtml).toContain('property="article:section" content="blocks"')
  expect(serverHtml).toContain('rel="canonical" href="https://nicolachoquet06250.github.io/arduino-block-studio/docs/blocks/programmation-et-logique/programme/initialisation-setup/"')
  expect(serverHtml).toContain('name="twitter:card" content="summary"')
  await page.goto('docs/blocks/programmation-et-logique/programme/initialisation-setup/')
  const article = page.locator('[data-docs-markdown]')
  await expect(article.locator('h1')).toContainText('Initialisation')
  await expect(article).toContainText('Conteneur exécuté une fois')
  const img = article.locator('img').first()
  await expect(img).toHaveAttribute('src', /(?:assets|data:image)/)
  await img.scrollIntoViewIfNeeded()
  await expect.poll(async () => img.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth > 0)).toBe(true)
  await expect(page.getByRole('link', { name: /Voir le Markdown source/ })).toHaveAttribute('href', /github\.com/)
})

test('E2E-DOCS-03: readers can search the whole tree and return to the editor', async ({ page }) => {
  await page.goto('docs/')
  // DocsPage is lazy-loaded. Wait for mount before probing responsive controls.
  const sidebar = page.locator('#docs-navigation')
  await expect(sidebar).toBeAttached()
  const brand = page.locator('header a[aria-label="Arduino Block Doc — Éditeur"]')
  await expect(brand).toContainText('Arduino Block')
  await expect(brand).toContainText('Doc')
  await expect(brand).not.toContainText('Studio')
  // The text, not just its accessible label, must remain visible on 390px mobile.
  await expect(brand.getByText('Doc', { exact: true })).toBeVisible()
  await expect(brand.locator('img')).toBeVisible()
  await expect(brand.locator('img')).toHaveAttribute('src', /icons\/icon-64\.png/)
  const menu = page.getByRole('button', { name: 'Afficher le sommaire' })
  if (await menu.isVisible()) {
    await menu.click()
    await expect(sidebar).toBeVisible()
  }
  const docsSearch = page.getByRole('searchbox', { name: 'Rechercher dans la documentation' })
  await docsSearch.fill('architecture')
  const docsResults = page.getByRole('navigation', { name: 'Pages de documentation' })
  await expect(docsResults.getByRole('link').first()).toBeVisible()
  await expect(docsResults.locator('a[href*="/docs/blocks/"]')).toHaveCount(0)
  await page.getByRole('tab', { name: 'Blocs' }).click()
  const search = page.getByRole('searchbox', { name: 'Rechercher dans les blocs' })
  await search.fill('EEPROM')
  const results = page.getByRole('navigation', { name: 'Fiches des blocs' })
  await expect(results.getByRole('link').first()).toBeVisible()
  await results.getByRole('link').first().click()
  await expect(page.locator('[data-docs-markdown]')).toContainText('EEPROM')
  await page.getByRole('link', { name: /Éditeur/ }).first().click()
  await expect(page.locator('#mobile-palette')).toBeAttached()
  await expect(page.locator('[aria-label="Arduino Block - ICARE Studio"]')).toContainText('Studio')
  const mobileHeaderMenu = page.locator('#btn-mobile-menu')
  if (await mobileHeaderMenu.isVisible()) {
    await mobileHeaderMenu.click()
    await expect(page.getByRole('menuitem', { name: 'Documentation' })).toBeVisible()
  } else {
    await expect(page.getByRole('link', { name: 'Documentation' })).toBeVisible()
  }
})

test('E2E-DOCS-04: directory levels are unique and nested correctly in the navigation', async ({ page }) => {
  await page.goto('docs/')
  const toggle = page.getByRole('button', { name: 'Afficher le sommaire' })
  await expect(page.getByRole('tablist', { includeHidden: true })).toBeAttached()
  if (await toggle.isVisible()) await toggle.click()
  await page.getByRole('tab', { name: 'Blocs' }).click()

  const nav = page.getByRole('navigation', { name: 'Fiches des blocs' })
  await expect(nav).toBeVisible()
  const families = nav.locator(':scope > [role="group"] > details')
  await expect(families).toHaveCount(5)
  const programming = families.filter({
    has: page.locator('summary > span', { hasText: /^programmation et logique$/ }),
  })
  await expect(programming).toHaveCount(1)
  await programming.locator(':scope > summary').click()

  const categories = programming.locator(':scope > div > [role="group"] > details')
  await expect(categories).toHaveCount(5)
  const program = categories.filter({
    has: page.locator('summary > span', { hasText: /^programme$/ }),
  })
  await expect(program).toHaveCount(1)
  await program.locator(':scope > summary').click()
  const target = program.getByRole('link', { name: /Initialisation/ })
  await expect(target).toHaveCount(1)
  await target.click()
  await expect(page).toHaveURL(/\/docs\/blocks\/programmation-et-logique\/programme\/initialisation-setup\//)
})

test('E2E-DOCS-05: Mermaid diagrams support zoom, reset and drag-to-pan without showing source fences', async ({ page }) => {
  await page.goto('docs/technique/architecture/')
  const diagram = page.locator('[data-docs-mermaid]').first()
  await expect(diagram).toBeVisible({ timeout: 25000 })
  await expect(diagram.locator('svg')).toBeVisible()
  // Regression: in Mermaid 11, HTML labels can be removed by SVG sanitization,
  // leaving blank nodes. Assert real native SVG labels with a bright computed fill.
  const labels = await diagram.locator('svg').evaluate(svg =>
    Array.from(svg.querySelectorAll('text')).map(node => ({
      text: node.textContent?.trim() ?? '',
      fill: getComputedStyle(node).fill,
      width: node.getBBox().width,
    })))
  for (const expected of ['Interactions utilisateur', 'Composants Vue', 'Stores Pinia']) {
    const label = labels.find(item => item.text.includes(expected))
    expect(label, 'Visible Mermaid text: ' + expected).toBeDefined()
    expect(label!.width, 'Nonzero text width: ' + expected).toBeGreaterThan(20)
    expect(label!.fill, 'Text contrast: ' + expected).toBe('rgb(248, 250, 252)')
  }
  await expect(page.locator('pre > code.language-mermaid')).toHaveCount(0)
  const zoom = diagram.locator('output')
  await expect(zoom).toHaveText('100%')
  await diagram.getByRole('button', { name: 'Zoom avant' }).click()
  await expect(zoom).toHaveText('125%')
  await diagram.getByRole('button', { name: 'Zoom arrière' }).click()
  await expect(zoom).toHaveText('100%')
  const viewport = diagram.getByRole('region', { name: /Diagramme Mermaid/ })
  await viewport.scrollIntoViewIfNeeded()
  const rect = await viewport.boundingBox()
  expect(rect).not.toBeNull()
  const startX = rect!.x + rect!.width / 2
  const startY = rect!.y + rect!.height / 2
  const svg = viewport.locator('svg')
  const before = await svg.evaluate(node => (node as SVGElement).style.transform)
  await page.mouse.move(startX, startY)
  await page.mouse.down()
  await page.mouse.move(startX + 35, startY + 18, { steps: 5 })
  await page.mouse.up()
  await expect.poll(async () => svg.evaluate(node => (node as SVGElement).style.transform)).not.toBe(before)
  await diagram.getByRole('button', { name: 'Réinitialiser la vue' }).click()
  await expect(zoom).toHaveText('100%')
  await expect.poll(async () => svg.evaluate(node => (node as SVGElement).style.transform)).toBe('translate(0px, 0px) scale(1)')
})

test('E2E-DOCS-06: fenced code loads highlighting for its declared language', async ({ page }) => {
  await page.goto('docs/exigences-tests/test-u064-loads-example-blink/')
  const panel = page.locator('.docs-code-panel').first()
  await expect(panel).toBeVisible({ timeout: 20000 })
  await expect(panel.locator('.docs-code-language')).toHaveText('typescript')
  const code = panel.locator('pre code.hljs')
  await expect(code).toContainText('expect(store.blocks')
  await expect(code.locator('span[class*="hljs-"]').first()).toBeAttached()
})

test('E2E-DOCS-07: documentation footer content is vertically centered on every screen size', async ({ page }) => {
  await page.goto('docs/technique/architecture/')
  const footer = page.locator('#docs-main footer').first()
  await expect(footer).toBeVisible()
  await footer.scrollIntoViewIfNeeded()
  const geometry = await footer.evaluate(node => {
    const elements = [node.querySelector('span')!, node.querySelector('a')!]
    const footerRect = node.getBoundingClientRect()
    const bounds = elements.map(element => element.getBoundingClientRect())
    return {
      display: getComputedStyle(node).display,
      alignItems: getComputedStyle(node).alignItems,
      height: getComputedStyle(node).height,
      paddingTop: getComputedStyle(node).paddingTop,
      footerTop: footerRect.top,
      footerBottom: footerRect.bottom,
      rows: bounds.map(rect => ({
        top: rect.top,
        bottom: rect.bottom,
        verticalCenter: rect.top + rect.height / 2,
      })),
    }
  })
  expect(geometry.display).toBe('flex')
  expect(geometry.alignItems).toBe('center')
  expect(geometry.height).toBe('45px')
  expect(geometry.paddingTop).toBe('0px')
  for (const row of geometry.rows) {
    expect(row.top).toBeGreaterThanOrEqual(geometry.footerTop - 1)
    expect(row.bottom).toBeLessThanOrEqual(geometry.footerBottom + 1)
  }
  // When the two footer items fit on the same line, their centers must coincide.
  if (Math.abs(geometry.rows[0]!.top - geometry.rows[1]!.top) < 12) {
    expect(Math.abs(geometry.rows[0]!.verticalCenter - geometry.rows[1]!.verticalCenter)).toBeLessThanOrEqual(2)
  }
})
