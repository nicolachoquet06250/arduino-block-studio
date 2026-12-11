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
  await expect(page.locator('h1')).toContainText('Vos idées prennent vie sur Arduino.')
  const logo = page.locator('header a[aria-label="ArduinoBlock Studio — Accueil"] img')
  await expect(logo).toBeVisible()
  await expect(logo).toHaveAttribute('src', /brand\/pictogramme\.webp$/)
  const screenshot = page.locator('img[src$="/editor-screenshot.png"]')
  await expect(screenshot).toBeVisible()
  await expect(screenshot).toHaveAttribute('src', /landing\/editor-screenshot\.png$/)
  const wiringSection = page.locator('section[aria-labelledby="landing-wiring-title"]')
  await expect(wiringSection.locator('h2')).toContainText('Visualisez vos branchements')
  await expect(wiringSection.locator('img[src$="/wiring-screenshot.png"]'))
    .toHaveAttribute('src', /landing\/wiring-screenshot\.png$/)
  await expect(wiringSection.getByRole('link', { name: /Ouvrir l’éditeur de câblage/ }))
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
  for (const width of [1440, 1280, 1101, 834, 701, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('./')
    await expect(page.locator('h1')).toContainText('Vos idées prennent vie sur Arduino.')
    const overflow = await page.evaluate(() => {
      const root = document.documentElement
      return { scrollWidth: root.scrollWidth, innerWidth: window.innerWidth }
    })
    expect(overflow.scrollWidth, `débordement horizontal à ${width}px`).toBeLessThanOrEqual(overflow.innerWidth)
  }
})

test('E2E-LAND-03: mobile navigation opens and exposes the features anchor', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./')
  const toggle = page.getByRole('button', { name: 'Ouvrir le menu' })
  const features = page.getByRole('link', { name: 'Fonctionnalités' })
  await expect(features).toBeHidden()
  await toggle.click()
  await expect(features).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(toggle).toBeFocused()
  await toggle.click()
  await features.click()
  await expect(page).toHaveURL(/#fonctionnalites$/)
  await expect(page.getByRole('heading', { name: 'Des blocs au circuit' })).toBeInViewport()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
})

test('E2E-LAND-04: the wiring call to action opens the editor with wiring mode preselected', async ({ page }) => {
  await page.goto('./')
  const wiringSection = page.locator('section[aria-labelledby="landing-wiring-title"]')
  await wiringSection.getByRole('link', { name: /Ouvrir l’éditeur de câblage/ }).click()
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

test('E2E-LAND-05: system theme reacts live, and a manual override survives reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('./')
  const theme = page.getByRole('combobox', { name: 'Thème de la page' })
  const surface = page.locator('[data-theme]')
  await expect(theme).toHaveValue('system')
  await expect(surface).toHaveCSS('color-scheme', 'dark')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(surface).toHaveCSS('color-scheme', 'light')
  await theme.selectOption('dark')
  await expect(surface).toHaveCSS('color-scheme', 'dark')
  await page.reload()
  await expect(theme).toHaveValue('dark')
  await theme.selectOption('light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(surface).toHaveCSS('color-scheme', 'light')
  await theme.selectOption('system')
  await expect(surface).toHaveCSS('color-scheme', 'dark')
  await page.reload()
  await expect(theme).toHaveValue('system')
  await expect(surface).toHaveCSS('color-scheme', 'dark')
})
