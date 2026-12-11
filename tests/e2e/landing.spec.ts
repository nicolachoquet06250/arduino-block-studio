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
  const screenshot = page.locator('img[alt^="Capture de l\'éditeur"]')
  await expect(screenshot).toBeVisible()
  await expect(screenshot).toHaveAttribute('src', /landing\/editor-screenshot\.png$/)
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
