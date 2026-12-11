import { test, expect } from '@playwright/test'

test('E2E-LAND-01: the homepage is the landing page and its calls to action open the editor', async ({ page }) => {
  // Verify the HTTP response head itself: social crawlers do not run client-side Vue.
  const landingResponse = await page.request.get('./')
  const editorResponse = await page.request.get('editor/')
  const landingHtml = await landingResponse.text()
  const editorHtml = await editorResponse.text()
  expect(landingHtml).toContain('property="og:type" content="website"')
  expect(landingHtml).toContain('property="og:title" content="ArduinoBlock Studio — Programmez un Arduino sans écrire une ligne de code"')
  expect(landingHtml).toContain('property="og:url" content="https://nicolachoquet06250.github.io/arduino-block-studio/"')
  expect(landingHtml).toContain('name="twitter:card" content="summary"')
  expect(editorHtml).toContain('property="og:title" content="Arduino Block Studio — Programmation Visuelle Arduino"')
  expect(editorHtml).toContain('property="og:url" content="https://nicolachoquet06250.github.io/arduino-block-studio/editor/"')

  await page.goto('./')
  await expect(page.locator('h1')).toContainText('sans écrire une ligne de code')
  const logo = page.locator('header img[alt="ArduinoBlock Studio"]')
  await expect(logo).toBeVisible()
  await expect(logo).toHaveAttribute('src', /brand\/logo-complet\.webp$/)
  const screenshot = page.locator('img[alt^="Capture de l\'éditeur ArduinoBlock"]')
  await expect(screenshot).toBeVisible()
  await expect(screenshot).toHaveAttribute('src', /landing\/editor-screenshot\.png$/)
  const wiringSection = page.locator('section[aria-labelledby="landing-wiring-title"]')
  await expect(wiringSection.locator('h2')).toContainText('Branchez vos composants')
  await expect(wiringSection.locator('img[alt^="Capture de l\'éditeur de câblage"]'))
    .toHaveAttribute('src', /landing\/wiring-screenshot\.png$/)
  await expect(wiringSection.getByRole('link', { name: /Essayer l'éditeur de câblage/ }))
    .toHaveAttribute('href', /\/editor\/\?mode=wiring$/)
  const editorLinks = page.getByRole('link', { name: /Essayer gratuitement|Lancer l'éditeur/ })
  await expect(editorLinks.first()).toHaveAttribute('href', /\/editor\/$/)
  await editorLinks.first().click()
  await expect(page).toHaveURL(/\/editor\/$/)
  await expect(page.locator('[aria-label="Arduino Block - ICARE Studio"]')).toBeVisible()
})

test('E2E-LAND-02: the landing hero never overflows horizontally', async ({ page }) => {
  // Revue Codex PR #106 : entre 1101 et 1503 px, la colonne texte (560 px)
  // et l'aperçu (832 px) non rétrécissables débordaient, y compris à 1440 px.
  for (const width of [1440, 1280, 1101]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('./')
    await expect(page.locator('h1')).toContainText('sans écrire une ligne de code')
    const overflow = await page.evaluate(() => {
      const root = document.documentElement
      return { scrollWidth: root.scrollWidth, innerWidth: window.innerWidth }
    })
    expect(overflow.scrollWidth, `débordement horizontal à ${width}px`).toBeLessThanOrEqual(overflow.innerWidth)
  }
})

test('E2E-LAND-03: mobile landing has proportionate buttons and a single-line ellipsis browser bar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./')
  await expect(page.locator('h1')).toContainText('sans écrire une ligne de code')
  const metrics = await page.evaluate(() => {
    const root = document.documentElement
    const buttons = Array.from(document.querySelectorAll('a')).filter(a =>
      /Essayer gratuitement|Lancer l'éditeur|Voir le simulateur/.test(a.textContent ?? ''))
    const url = Array.from(document.querySelectorAll('span')).find(el =>
      (el.textContent ?? '').includes('arduino-block-studio — Clignotement LED'))
    const urlStyle = url ? getComputedStyle(url) : null
    return {
      scrollWidth: root.scrollWidth,
      innerWidth: window.innerWidth,
      buttonHeights: buttons.map(b => b.getBoundingClientRect().height),
      buttonWidths: buttons.map(b => b.getBoundingClientRect().width),
      urlHeight: url?.getBoundingClientRect().height ?? 0,
      urlWhiteSpace: urlStyle?.whiteSpace ?? '',
      urlTextOverflow: urlStyle?.textOverflow ?? '',
      urlClientWidth: url?.clientWidth ?? 0,
      urlScrollWidth: url?.scrollWidth ?? 0,
    }
  })
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth)
  expect(metrics.buttonHeights.length).toBeGreaterThanOrEqual(3)
  for (const height of metrics.buttonHeights) expect(height).toBeLessThanOrEqual(56)
  for (const width of metrics.buttonWidths) expect(width).toBeLessThanOrEqual(390)
  // Fausse barre d'adresse : une seule ligne, texte croppé en ellipsis.
  expect(metrics.urlWhiteSpace).toBe('nowrap')
  expect(metrics.urlTextOverflow).toBe('ellipsis')
  expect(metrics.urlHeight).toBeLessThanOrEqual(40)
  expect(metrics.urlScrollWidth).toBeGreaterThan(metrics.urlClientWidth)
  await expect(page.locator('body')).toContainText('Installation du programme')
})

test('E2E-LAND-04: the wiring call to action opens the editor with wiring mode preselected', async ({ page }) => {
  await page.goto('./')
  const wiringSection = page.locator('section[aria-labelledby="landing-wiring-title"]')
  await wiringSection.getByRole('link', { name: /Essayer l'éditeur de câblage/ }).click()
  await expect(page).toHaveURL(/\/editor\/\?mode=wiring$/)
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  // Mode câblage déjà sélectionné : commutateur coché, vue câblage visible,
  // sans aucun clic supplémentaire.
  await expect(page.locator('#editor-mode-switch')).toBeChecked()
  await expect(page.locator('#wiring-editor')).toBeVisible()
  // Non-régression : sans paramètre, l'éditeur s'ouvre en mode Blocs.
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  await expect(page.locator('#editor-mode-switch')).not.toBeChecked()
  await expect(page.locator('#wiring-editor')).toBeHidden()
})
