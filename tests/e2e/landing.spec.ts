import { test, expect } from '@playwright/test'

test('E2E-LAND-01: the homepage is the landing page and its calls to action open the editor', async ({ page }) => {
  // Verify the HTTP response head itself: social crawlers do not run client-side Vue.
  const landingResponse = await page.request.get('./')
  const editorResponse = await page.request.get('editor/')
  const landingHtml = await landingResponse.text()
  const editorHtml = await editorResponse.text()
  expect(landingHtml).toContain('property="og:type" content="website"')
  expect(landingHtml).toContain('property="og:title" content="ArduinoBlock Studio — Programmez un Arduino sans écrire une ligne de code"')
  // Lot 1 SaaS : l'origine publique définitive (Alwaysdata) n'est pas encore
  // figée, les URL absolues Open Graph seront branchées sur APP_ORIGIN.
  expect(landingHtml).toContain('property="og:image" content="/icons/icon-512.png"')
  expect(landingHtml).toContain('name="twitter:card" content="summary_large_image"')
  // Éditeur client-only : titre posé par useSeoMeta côté client, splash SPA côté serveur.
  expect(editorHtml).toContain('id="app-loading"')
  expect(editorHtml).toContain('property="og:type" content="website"')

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
  // Boutons câblage retirés de la home (Nicolas 2026-12-18).
  await expect(page.getByRole('link', { name: 'Voir le câblage' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Ouvrir l’éditeur de câblage/ })).toHaveCount(0)
  // En-tête déconnecté : « Essayer gratuitement » -> connexion.
  const headerCta = page.locator('header').getByRole('link', { name: /Essayer gratuitement/ })
  await expect(headerCta).toHaveAttribute('href', /\/connexion$/)
  // Bouton dans la page : démo de l'éditeur.
  const pageCta = page.getByRole('main').getByRole('link', { name: 'Essayer gratuitement' })
  await expect(pageCta).toHaveAttribute('href', /\/editor\/\?demo=1$/)
  await expect(page.locator('body')).not.toContainText(/sans compte/i)
  await pageCta.click()
  await expect(page).toHaveURL(/\/editor\/\?demo=1$/)
  await expect(page.locator('[aria-label="Arduino Block - ICARE Studio"]')).toBeVisible()
})

test('E2E-LAND-02: the landing hero never overflows horizontally', async ({ page }) => {
  // Revue Codex PR #106 : entre 1101 et 1503 px, la colonne texte (560 px)
  // et l'aperçu (832 px) non rétrécissables débordaient, y compris à 1440 px.
  for (const width of [1440, 1280, 1101, 834, 801, 701, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('./')
    await expect(page.locator('h1')).toContainText('Vos idées prennent vie sur Arduino.')
    const overflow = await page.evaluate(() => {
      const root = document.documentElement
      return { scrollWidth: root.scrollWidth, innerWidth: window.innerWidth }
    })
    expect(overflow.scrollWidth, `débordement horizontal à ${width}px`).toBeLessThanOrEqual(overflow.innerWidth)
    const group = page.getByRole('radiogroup', { name: 'Thème de la page' })
    const radios = await group.getByRole('radio').all()
    expect(radios).toHaveLength(3)
    const positions = await Promise.all(radios.map(async radio => {
      await expect(radio).toBeInViewport()
      const box = await radio.boundingBox()
      expect(box?.width).toBeGreaterThanOrEqual(24)
      expect(box?.height).toBeGreaterThanOrEqual(44)
      return box?.x ?? -1
    }))
    expect(positions).toEqual([...positions].sort((a, b) => a - b))
    const cta = page.getByRole('main').getByRole('link', { name: 'Essayer gratuitement' })
    const ctaBox = await cta.boundingBox()
    expect(ctaBox?.height).toBe(44)
    expect(ctaBox?.width).toBeLessThan(200)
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

test('E2E-LAND-04: no wiring buttons on the home, direct wiring URL still preselects wiring mode', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('link', { name: 'Voir le câblage' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Ouvrir l’éditeur de câblage/ })).toHaveCount(0)
  // Le mode câblage reste accessible dans l'éditeur (URL directe).
  await page.goto('editor/?demo=1&mode=wiring')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  // Mode câblage déjà sélectionné : commutateur coché, vue câblage visible,
  // sans aucun clic supplémentaire.
  await expect(page.locator('#editor-mode-switch')).toBeChecked()
  await expect(page.locator('#wiring-editor')).toBeVisible()
  // Entrée démo déconnectée : bandeau démo, compilation désactivée.
  await expect(page.locator('[data-editor-access="demo"]')).toBeVisible()
  await expect(page.getByText(/Compilation et téléversement désactivés/)).toBeVisible()
  await expect(page.locator('#btn-compile')).toBeDisabled()
  await expect(page.locator('#btn-usb')).toBeDisabled()
  // Non-régression : sans paramètre, l'éditeur s'ouvre en mode Blocs.
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  await expect(page.locator('#editor-mode-switch')).not.toBeChecked()
  await expect(page.locator('#wiring-editor')).toBeHidden()
})

test('E2E-LAND-05: system theme reacts live, and a manual override survives reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('./')
  const theme = page.getByRole('radiogroup', { name: 'Thème de la page' })
  const light = theme.getByRole('radio', { name: 'Clair' })
  const system = theme.getByRole('radio', { name: 'Système' })
  const dark = theme.getByRole('radio', { name: 'Sombre' })
  const surface = page.locator('[data-theme]')
  await expect(system).toBeChecked()
  await expect(surface).toHaveCSS('color-scheme', 'dark')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(surface).toHaveCSS('color-scheme', 'light')
  await system.focus()
  await page.keyboard.press('ArrowRight')
  await expect(dark).toBeFocused()
  await expect(dark).toBeChecked()
  await expect(surface).toHaveCSS('color-scheme', 'dark')
  await page.reload()
  await expect(dark).toBeChecked()
  await light.check()
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(surface).toHaveCSS('color-scheme', 'light')
  // A click/tap anywhere on the centre segment, not just on the SVG.
  await system.check()
  await expect(surface).toHaveCSS('color-scheme', 'dark')
  await page.reload()
  await expect(system).toBeChecked()
  await expect(surface).toHaveCSS('color-scheme', 'dark')
})

test('E2E-LAND-06: the theme indicator slides without delaying the theme and respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' })
  await page.goto('./')
  const theme = page.getByRole('radiogroup', { name: 'Thème de la page' })
  const indicator = theme.locator('[data-theme-indicator]')
  const surface = page.locator('[data-theme]')
  await expect(theme.getByRole('radio', { name: 'Système' })).toBeChecked()

  // The OS changes the surface, not the selected theme or the indicator position.
  const transform = await indicator.evaluate(element => getComputedStyle(element).transform)
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(surface).toHaveCSS('color-scheme', 'light')
  await expect(indicator).toHaveCSS('transform', transform)
  expect(await indicator.evaluate(element => element.getAnimations().length)).toBe(0)

  // Freeze the real CSS transition halfway through rather than rely on wall-clock timing.
  const slide = await theme.evaluate(async element => {
    const square = element.querySelector<HTMLElement>('[data-theme-indicator]')!
    const dark = element.querySelector<HTMLInputElement>('input[value="dark"]')!
    const x = () => new DOMMatrixReadOnly(getComputedStyle(square).transform).m41
    const start = x()
    dark.click()
    await Promise.resolve()
    x()
    const transition = square.getAnimations().find(animation =>
      animation instanceof CSSTransition && animation.transitionProperty === 'transform')
    if (!transition) return null
    const immediateScheme = getComputedStyle(element).colorScheme
    transition.pause()
    transition.currentTime = 90
    const middle = x()
    transition.finish()
    return { start, middle, end: x(), immediateScheme }
  })
  expect(slide).not.toBeNull()
  expect(slide!.middle).toBeGreaterThan(slide!.start)
  expect(slide!.middle).toBeLessThan(slide!.end)
  expect(slide!.immediateScheme).toBe('dark')
  await expect(theme.getByRole('radio', { name: 'Sombre' })).toBeChecked()

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(indicator).toHaveCSS('transition-duration', '0s')
  await theme.getByRole('radio', { name: 'Clair' }).check()
  expect(await indicator.evaluate(element => ({
    x: new DOMMatrixReadOnly(getComputedStyle(element).transform).m41,
    animations: element.getAnimations().length,
  }))).toEqual({ x: 0, animations: 0 })
  await expect(surface).toHaveCSS('color-scheme', 'light')
})
