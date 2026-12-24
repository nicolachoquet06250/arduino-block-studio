import { test, expect } from '@playwright/test'

test('E2E-DOCS-01: direct /docs/* URLs render Markdown, tables and internal navigation', async ({ page }) => {
  // Verify the HTTP response head itself: social crawlers do not run client-side Vue.
  const editorResponse = await page.request.get('editor/')
  const docsResponse = await page.request.get('docs/')
  const editorHtml = await editorResponse.text()
  const docsHtml = await docsResponse.text()
  // Nuxt : éditeur et docs sont client-only (splash SPA) ; le head serveur
  // porte les métadonnées globales, useSeoMeta pose le titre par page côté
  // client. L'OG par page docs (anciennement statique GitHub Pages) reste
  // à porter côté serveur (voir docs/specifications/73).
  expect(editorHtml).toContain('property="og:type" content="website"')
  expect(editorHtml).toContain('name="twitter:card" content="summary_large_image"')
  expect(docsHtml).toContain('property="og:image" content="/icons/icon-512.png"')
  expect(docsHtml).toContain('id="app-loading"')
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('docs/')
  const shell = page.locator('[data-theme]')
  const main = page.locator('#docs-main')
  const overview = main.locator('[data-docs-overview]')
  const heading = overview.getByRole('heading', { level: 1 })
  await expect(heading).toHaveText('Documentation ArduinoBlock Studio')
  await expect(overview.getByRole('link', { name: 'Câblage' })).toHaveAttribute('href', '/docs/specifications/64-editeur-cablage/')
  const sidebar = page.locator('#docs-navigation')
  await expect(sidebar).toBeVisible()
  const geometry = await page.evaluate(() => ({
    nav: document.querySelector('#docs-navigation')!.getBoundingClientRect().toJSON(),
    main: document.querySelector('#docs-main')!.getBoundingClientRect().toJSON(),
    mobile: window.matchMedia('(max-width:850px)').matches,
    width: window.innerWidth,
  }))
  expect(geometry.main.right).toBeLessThanOrEqual(geometry.width)
  if (geometry.mobile) expect(geometry.main.top - geometry.nav.bottom).toBeCloseTo(24, 0)
  else expect(geometry.main.left - geometry.nav.right).toBeCloseTo(24, 0)

  const darkBackground = 'rgb(10, 15, 30)'
  const darkSurface = 'rgb(20, 30, 51)'
  const darkHeading = 'rgb(232, 238, 247)'
  const expectLightOverview = async () => {
    await expect(shell).toHaveCSS('background-color', 'rgb(246, 248, 251)')
    await expect(main).toHaveCSS('background-color', 'rgb(255, 255, 255)')
    await expect(heading).toHaveCSS('color', 'rgb(15, 23, 42)')
  }
  const expectDarkOverview = async () => {
    await expect(shell).toHaveCSS('background-color', darkBackground)
    await expect(sidebar).toHaveCSS('background-color', darkSurface)
    await expect(main).toHaveCSS('background-color', darkSurface)
    await expect(heading).toHaveCSS('color', darkHeading)
    await expect(overview.locator('p').first()).toHaveCSS('color', 'rgb(159, 176, 195)')
    await expect(sidebar.locator('div:has(> #docs-search-documentation)')).toHaveCSS('background-color', 'rgb(15, 23, 42)')
    const activeTab = sidebar.getByRole('tab', { selected: true })
    await expect(activeTab).toHaveCSS('background-color', 'rgb(45, 212, 191)')
    await expect(activeTab).toHaveCSS('color', 'rgb(4, 47, 46)')
    await expect(page.getByRole('contentinfo')).toHaveCSS('background-color', darkBackground)
  }
  // Sans préférence enregistrée, le changement de thème système s'applique en direct.
  await expectLightOverview()
  await page.emulateMedia({ colorScheme: 'dark' })
  await expectDarkOverview()

  // Chaque choix mémorisé sur l'accueil du site prime sur le réglage système opposé.
  const themeKey = 'arduino-block-studio.landing-theme'
  await page.evaluate(key => localStorage.setItem(key, 'light'), themeKey)
  await page.reload()
  await expectLightOverview()
  await page.emulateMedia({ colorScheme: 'light' })
  await page.evaluate(key => localStorage.setItem(key, 'dark'), themeKey)
  await page.reload()
  await expectDarkOverview()

  await overview.getByRole('link', { name: 'Documentation', exact: true }).click()
  await expect(page.locator('#docs-main [data-docs-markdown] h1')).toContainText('Documentation')
  const firstInternal = page.locator('[data-docs-markdown] a[href^="/docs/"]').first()
  await expect(firstInternal).toBeVisible()
  const target = await firstInternal.getAttribute('href')
  await firstInternal.click()
  await expect(page).toHaveURL(new URL(target!, page.url()).href)
  const articleHeading = main.locator('[data-docs-markdown] h1').first()
  await expect(articleHeading).toBeVisible()
  await expect(main).toHaveCSS('background-color', darkSurface)
  await expect(articleHeading).toHaveCSS('color', darkHeading)
  expect(target).toContain('/docs/')
})

test('E2E-DOCS-02: nested Markdown opens directly with real PNG screenshots', async ({ page }) => {
  const htmlResponse = await page.request.get('docs/blocks/programmation-et-logique/programme/initialisation-setup/')
  const serverHtml = await htmlResponse.text()
  expect(serverHtml).toContain('property="og:type" content="website"')
  expect(serverHtml).toContain('id="app-loading"')
  await page.goto('docs/blocks/programmation-et-logique/programme/initialisation-setup/')
  const article = page.locator('[data-docs-markdown]')
  await expect(article.locator('h1')).toContainText('Initialisation')
  await expect(article).toContainText('Conteneur exécuté une fois')
  const img = article.locator('img').first()
  // Nuxt sert les captures depuis /_nuxt en développement et peut les
  // intégrer sous forme de données dans le bundle de production.
  await expect(img).toHaveAttribute('src', /^(?:\/(?:_nuxt|assets)\/[^?#]+\.png(?:\?.*)?|data:image\/png;)/)
  await img.scrollIntoViewIfNeeded()
  await expect.poll(async () => img.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth > 0)).toBe(true)
  await expect(page.getByRole('link', { name: /Voir le Markdown source/ })).toHaveAttribute('href', /github\.com/)
})

test('E2E-DOCS-03: readers can search the whole tree and return home via the brand', async ({ page }) => {
  await page.goto('docs/')
  // La page docs Nuxt est client-only : attendre le montage.
  const sidebar = page.locator('#docs-navigation')
  await expect(sidebar).toBeAttached()
  // SPEC-90 (Nicolas 2026-12-19) : titre / logo vers la home, plus
  // l'éditeur ; les 2 boutons de droite sont abandonnés, déconnecté
  // = Se connecter / Essayer gratuitement comme la home.
  const brand = page.locator('header a[aria-label="Arduino Block Studio — Accueil"]')
  await expect(brand).toHaveAttribute('href', '/')
  const logo = brand.locator('img[data-brand-logo]')
  await expect(logo).toBeVisible()
  await expect(logo).toHaveAttribute('src', '/figma-public/pictogramme.png')
  await expect(page.locator('header [data-docs-login]')).toBeVisible()
  await expect(page.locator('header [data-docs-user-chip]')).toHaveCount(0)
  await expect(page.locator('header').getByRole('link', { name: 'Éditeur', exact: true })).toHaveCount(0)
  await expect(page.locator('header').getByRole('link', { name: 'Documentation', exact: true })).toHaveCount(0)
  await expect(brand.getByText('Arduino Block', { exact: true })).toBeVisible()
  await expect(brand.getByText('Studio', { exact: true })).toBeVisible()
  await expect(brand.getByText('Documentation et référence des blocs')).toBeVisible()
  await expect(sidebar).toBeVisible()
  const docsSearch = page.getByRole('searchbox', { name: 'Rechercher dans la documentation' })
  const docsResults = page.getByRole('navigation', { name: 'Pages de documentation' })
  await docsSearch.fill('allumer une LED')
  await expect(docsResults.getByRole('link')).toHaveCount(2)
  await expect(docsResults.getByRole('link', { name: 'Écrire sur une broche digitale' }))
    .toHaveAttribute('href', '/docs/guides/allumer-une-led/ecrire/')
  await expect(docsResults.getByRole('link', { name: 'Configurer une broche (entrée / sortie)' }))
    .toHaveAttribute('href', '/docs/guides/allumer-une-led/configurer/')
  await docsSearch.fill('architecture')
  await expect(docsResults.getByRole('link').first()).toBeVisible()
  await expect(docsResults.locator('a[href*="/docs/blocks/"]')).toHaveCount(0)
  await page.getByRole('tab', { name: 'Blocs' }).click()
  const search = page.getByRole('searchbox', { name: 'Rechercher dans les blocs' })
  await search.fill('EEPROM')
  const results = page.getByRole('navigation', { name: 'Fiches des blocs' })
  await expect(results.getByRole('link').first()).toBeVisible()
  await results.getByRole('link').first().click()
  await expect(page.locator('[data-docs-markdown]')).toContainText('EEPROM')
  // Le titre / logo ramène à la home (plus l'éditeur).
  await logo.click()
  await expect(page.locator('h1')).toContainText('Vos idées prennent vie sur Arduino.')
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
  await diagram.getByRole('button', { name: 'Zoom avant' }).click({ clickCount: 9 })
  await expect(zoom).toHaveText('745%')
  await diagram.getByRole('button', { name: 'Réinitialiser la vue' }).click()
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
