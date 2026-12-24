import { test, expect } from '@playwright/test'

const lightBackground = 'rgb(246, 248, 251)'
const darkBackground = 'rgb(10, 15, 30)'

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
  await expect(logo).toHaveAttribute('src', /figma-public\/pictogramme\.png$/)
  await expect(page.locator('img[src$="/figma-public/uno-hero.png"]')).toBeVisible()
  const screenshot = page.locator('img[src$="/editor-screenshot.png"]')
  await expect(screenshot).toBeVisible()
  await expect(screenshot).toHaveAttribute('src', /landing\/editor-screenshot\.png$/)
  const wiringSection = page.locator('section[aria-labelledby="landing-wiring-title"]')
  await expect(wiringSection.locator('h2')).toContainText('Visualisez vos branchements')
  await expect(wiringSection.locator('img[src$="/wiring-screenshot.png"]'))
    .toHaveAttribute('src', /landing\/wiring-screenshot\.png$/)
  await expect(wiringSection.getByRole('link', { name: /Ouvrir l’éditeur de câblage/ }))
    .toHaveAttribute('href', /\/editor\/\?demo=1&mode=wiring$/)
  // En-tête déconnecté : « Essayer gratuitement » -> connexion
  // (masqué en mobile/tablette ≤ 1100 px : le menu burger porte
  // « Se connecter », demande Nicolas 2026-12-20).
  const headerCta = page.locator('header a[href="/connexion"]', { hasText: 'Essayer gratuitement' })
  await expect(headerCta).toHaveCount(1)
  if ((page.viewportSize()?.width ?? 0) > 1100) await expect(headerCta).toBeVisible()
  // Bouton dans la page : démo de l'éditeur.
  const pageCta = page.getByRole('main').getByRole('link', { name: 'Essayer gratuitement' })
  await expect(pageCta).toHaveAttribute('href', /\/editor\/\?demo=1$/)
  await pageCta.click()
  await expect(page).toHaveURL(/\/editor\/\?demo=1$/)
  await expect(page.locator('[aria-label="Arduino Block Studio"]')).toBeVisible()
})

test('E2E-LAND-02: the landing hero never overflows horizontally', async ({ page }) => {
  // Revue Codex PR #106 : entre 1101 et 1503 px, la colonne texte (560 px)
  // et l'aperçu (832 px) non rétrécissables débordaient, y compris à 1440 px.
  for (const width of [1440, 1280, 1101, 834, 801, 800, 701, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('./')
    await expect(page.locator('h1')).toContainText('Vos idées prennent vie sur Arduino.')
    const overflow = await page.evaluate(async () => {
      await document.fonts.ready
      const root = document.documentElement
      return { scrollWidth: root.scrollWidth, innerWidth: window.innerWidth }
    })
    expect(overflow.scrollWidth, `débordement horizontal à ${width}px`).toBeLessThanOrEqual(overflow.innerWidth)
    const note = page.getByText('Sans compte · Sans installation', { exact: true })
    const cta = page.getByRole('main').getByRole('link', { name: 'Essayer gratuitement' })
    await expect(cta).toBeVisible()
    await expect(cta).toHaveCSS('height', width <= 800 ? '42px' : '52px')
    if (width <= 800) await expect(note).toBeVisible()
    else await expect(note).toBeHidden()
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect(note).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `débordement en sombre à ${width}px`)
      .toBeLessThanOrEqual(width)
    // Dimensions des deux maquettes, avant ouverture du menu.
    if (width === 390 || width === 1440) {
      await expect(page.locator('header')).toHaveCSS('height', width === 390 ? '140px' : '88px')
      await expect(page.locator('h1')).toHaveCSS('font-size', width === 390 ? '34px' : '56px')
      const ctaBox = await cta.boundingBox()
      expect(Math.abs(ctaBox!.width - (width === 390 ? 342 : 241))).toBeLessThan(2)
      const editor = await page.locator('img[src$="/editor-screenshot.png"]').boundingBox()
      const uno = await page.locator('img[src$="/uno-hero.png"]').boundingBox()
      // Dimensions englobantes après rotation et superposition de la carte.
      expect([editor!.width, editor!.height, uno!.width, uno!.height].map(Math.round))
        .toEqual(width === 390 ? [350, 227, 219, 146] : [990, 648, 614, 410])
      expect(uno!.x).toBeGreaterThan(editor!.x)
      expect(uno!.y).toBeLessThan(editor!.y + editor!.height)
    }
    // Mobile (≤ 800 px, demande Nicolas 2026-12-20) : le toggle de thème
    // n'est plus dans l'en-tête, il est dans le menu burger.
    if (width <= 800) {
      await expect(page.locator('[data-theme-toggle="desktop"]')).toBeHidden()
      await expect(page.locator('[data-theme-toggle="mobile"]')).toBeHidden()
      await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
      await expect(page.locator('[data-theme-toggle="mobile"]')).toBeVisible()
    } else {
      await expect(page.locator('[data-theme-toggle="desktop"]')).toBeVisible()
      await expect(page.locator('[data-theme-toggle="mobile"]')).toBeHidden()
    }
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
  await page.getByRole('link', { name: 'Voir le câblage' }).click()
  await expect(page).toHaveURL(/\/#cablage$/)
  const wiringSection = page.locator('#cablage')
  await expect(wiringSection.getByRole('heading', { name: 'Visualisez vos branchements' })).toBeInViewport()
  await wiringSection.getByRole('link', { name: /Ouvrir l’éditeur de câblage/ }).locator('img').click()
  await expect(page).toHaveURL(/\/editor\/\?demo=1&mode=wiring$/)
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  // Mode câblage déjà sélectionné : commutateur coché, vue câblage visible,
  // sans aucun clic supplémentaire.
  await expect(page.locator('#editor-mode-switch')).toBeChecked()
  await expect(page.locator('#wiring-editor')).toBeVisible()
  // Entrée démo déconnectée : bandeau démo, compilation désactivée.
  await expect(page.locator('[data-editor-access="demo"]')).toBeVisible()
  if (await page.locator('#toggle-alerts').isVisible()) await page.locator('#toggle-alerts').click()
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
  const mobile = (page.viewportSize()?.width ?? 0) <= 800
  const openBurgerIfMobile = async () => {
    if (mobile) await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
  }
  await openBurgerIfMobile()
  const theme = page.getByRole('radiogroup', { name: 'Thème de la page' })
  const light = theme.getByRole('radio', { name: 'Clair' })
  const system = theme.getByRole('radio', { name: 'Système' })
  const dark = theme.getByRole('radio', { name: 'Sombre' })
  const surface = page.locator('[data-theme]')
  const hero = page.locator('section[aria-labelledby="landing-title"]')
  const cta = hero.getByRole('link', { name: 'Essayer gratuitement' })
  const divider = page.locator('#cablage + [aria-hidden="true"]')
  await expect(page.getByText('Éditeur gratuit', { exact: true })).toHaveCount(0)
  const wiringLabel = page.locator('#cablage a').getByText(/Ouvrir l’éditeur de câblage/)
  const footerIcon = page.locator('footer img[src$="/linkedin.svg"]')
  const expectDarkLanding = async () => {
    const white = 'rgb(255, 255, 255)'
    const band = 'rgb(11, 18, 32)'
    for (const section of [surface, page.locator('header'), hero, page.locator('#tarifs')])
      await expect(section).toHaveCSS('background-color', darkBackground)
    await expect(page.locator('#fonctionnalites')).toHaveCSS('background-color', band)
    await expect(page.locator('#fonctionnalites li > span:visible')).toHaveText(['01', '02', '03'])
    await expect(footerIcon).toHaveJSProperty('currentSrc', new URL('/figma-public/dark/linkedin.svg', page.url()).href)
    await expect(page.getByRole('button', { name: 'Mensuel', pressed: true })).toHaveCSS('background-color', band)
    await expect(hero.locator('h1')).toHaveCSS('color', white)
    await expect(hero.getByText('prennent vie', { exact: true })).toHaveCSS('color', mobile ? white : 'rgb(20, 184, 166)')
    await expect(cta).toHaveCSS('background-color', 'rgb(0, 151, 157)')
    await expect(cta).toHaveCSS('color', white)
    await expect(divider).toBeVisible()
    await expect(wiringLabel).toBeVisible({ visible: mobile })
  }
  const expectLightLanding = async () => {
    await expect(surface).toHaveCSS('background-color', lightBackground)
    await expect(hero).toHaveCSS('background-color', 'rgb(238, 247, 245)')
    await expect(hero.locator('h1')).toHaveCSS('color', 'rgb(15, 23, 42)')
    await expect(page.locator('#fonctionnalites li > span:visible')).toHaveCount(0)
    await expect(footerIcon).toHaveJSProperty('currentSrc', new URL('/figma-public/linkedin.svg', page.url()).href)
    await expect(divider).toBeVisible()
    await expect(wiringLabel).toBeHidden()
  }
  await expect(system).toBeChecked()
  await expectDarkLanding()
  await expect(page.locator('#cablage a')).toHaveAttribute('href', /\/editor\/\?demo=1&mode=wiring$/)
  await page.emulateMedia({ colorScheme: 'light' })
  await expectLightLanding()
  await system.focus()
  await page.keyboard.press('ArrowRight')
  await expect(dark).toBeFocused()
  await expect(dark).toBeChecked()
  await expect(surface).toHaveCSS('color-scheme', 'dark')
  await expect(surface).toHaveCSS('background-color', darkBackground)
  await page.reload()
  await openBurgerIfMobile()
  await expect(dark).toBeChecked()
  await expectDarkLanding()
  await light.check()
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(surface).toHaveCSS('color-scheme', 'light')
  await expectLightLanding()
  // A click/tap anywhere on the centre segment, not just on the SVG.
  await system.check()
  await expect(surface).toHaveCSS('background-color', darkBackground)
  await page.reload()
  await openBurgerIfMobile()
  await expect(system).toBeChecked()
  await expect(surface).toHaveCSS('background-color', darkBackground)
})

test('E2E-LAND-06: the theme indicator slides without delaying the theme and respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' })
  await page.goto('./')
  if ((page.viewportSize()?.width ?? 0) <= 800)
    await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
  const theme = page.getByRole('radiogroup', { name: 'Thème de la page' })
  const indicator = theme.locator('[data-theme-indicator]')
  const surface = page.locator('[data-theme]')
  await expect(theme.getByRole('radio', { name: 'Système' })).toBeChecked()

  // The OS changes the surface, not the selected theme or the indicator position.
  const transform = await indicator.evaluate(element => getComputedStyle(element).transform)
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(surface).toHaveCSS('background-color', lightBackground)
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
    const immediateBackground = getComputedStyle(element.closest('[data-theme]')!).backgroundColor
    transition.pause()
    transition.currentTime = 90
    const middle = x()
    transition.finish()
    return { start, middle, end: x(), immediateScheme, immediateBackground }
  })
  expect(slide).not.toBeNull()
  expect(slide!.middle).toBeGreaterThan(slide!.start)
  expect(slide!.middle).toBeLessThan(slide!.end)
  expect(slide!.immediateScheme).toBe('dark')
  expect(slide!.immediateBackground).toBe(darkBackground)
  await expect(theme.getByRole('radio', { name: 'Sombre' })).toBeChecked()

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(indicator).toHaveCSS('transition-duration', '0s')
  await theme.getByRole('radio', { name: 'Clair' }).check()
  expect(await indicator.evaluate(element => ({
    x: new DOMMatrixReadOnly(getComputedStyle(element).transform).m41,
    animations: element.getAnimations().length,
  }))).toEqual({ x: 0, animations: 0 })
  await expect(surface).toHaveCSS('color-scheme', 'light')
  await expect(surface).toHaveCSS('background-color', lightBackground)
})

test('E2E-LAND-07: mobile theme toggle in the burger menu and long pseudo ellipsised inside the chip', async ({ page }) => {
  // Demande Nicolas 2026-12-20 : en mobile, toggle de thème couleur dans
  // le menu burger ; vignette profil à largeur adaptative, rien ne
  // dépasse horizontalement, pseudo en ellipsis à l'intérieur,
  // déconnexion toujours accessible.
  const longName = 'PseudoVraimentTresLongQuiDepasseLargementLaVignetteMobile'
  const titleSuffix = 'EcoleSuperieureElectroniqueEtInformatique'.slice(0, 40)
  await page.route('**/api/auth/session', route => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({ user: { displayName: longName, titleSuffix }, plan: { code: 'classe_pro' } }),
  }))
  await page.route('**/api/auth/logout', route => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({ loggedOut: true }),
  }))

  for (const width of [1101, 960, 801, 390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('./')
    const chip = page.locator('header [data-user-chip]')
    await expect(chip).toBeVisible()
    await expect(page.locator('header [data-brand-title]')).toContainText(titleSuffix)
    await expect(chip.getByRole('link', { name: longName })).toHaveAttribute('href', /\/dashboard\/profil$/)

    // Aucun dépassement horizontal, vignette entièrement dans l'écran.
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      innerWidth: window.innerWidth,
    }))
    expect(overflow.scrollWidth, `débordement horizontal à ${width}px`).toBeLessThanOrEqual(overflow.innerWidth)
    expect(overflow.bodyScrollWidth, `débordement body à ${width}px`).toBeLessThanOrEqual(overflow.innerWidth)
    const chipBox = await chip.boundingBox()
    expect(chipBox).not.toBeNull()
    expect(chipBox!.x).toBeGreaterThanOrEqual(0)
    expect(chipBox!.x + chipBox!.width).toBeLessThanOrEqual(width)
    expect(chipBox!.width).toBeLessThanOrEqual(280)

    // Pseudo réellement tronqué en ellipsis à l'intérieur de la vignette.
    const pseudo = chip.locator('a[href="/dashboard/profil"] span')
    const pseudoMetrics = await pseudo.evaluate(element => {
      const style = getComputedStyle(element)
      return {
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
        textOverflow: style.textOverflow,
        whiteSpace: style.whiteSpace,
        overflow: style.overflow,
      }
    })
    expect(pseudoMetrics.textOverflow).toBe('ellipsis')
    expect(pseudoMetrics.whiteSpace).toBe('nowrap')
    expect(pseudoMetrics.overflow).toBe('hidden')
    expect(pseudoMetrics.scrollWidth).toBeGreaterThan(pseudoMetrics.clientWidth)

    // Déconnexion visible, dans l'écran, zone tactile ≥ 44 px de large.
    const logout = chip.getByRole('button', { name: 'Se déconnecter' })
    await expect(logout).toBeVisible()
    const logoutBox = await logout.boundingBox()
    expect(logoutBox).not.toBeNull()
    expect(logoutBox!.width).toBeGreaterThanOrEqual(44)
    expect(logoutBox!.x + logoutBox!.width).toBeLessThanOrEqual(chipBox!.x + chipBox!.width)
    expect(logoutBox!.x + logoutBox!.width).toBeLessThanOrEqual(width)

    if (width <= 800) {
      // Toggle absent de l'en-tête, présent et fonctionnel dans le burger.
      await expect(page.locator('[data-theme-toggle="desktop"]')).toBeHidden()
      await expect(page.locator('[data-theme-toggle="mobile"]')).toBeHidden()
      await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
      const mobileToggle = page.locator('nav#landing-navigation [data-theme-toggle="mobile"]')
      await expect(mobileToggle).toBeVisible()
      const surface = page.locator('[data-theme]').first()
      await mobileToggle.getByRole('radio', { name: 'Sombre' }).check()
      await expect(surface).toHaveAttribute('data-theme', 'dark')
      await expect(surface).toHaveCSS('color-scheme', 'dark')
      await mobileToggle.getByRole('radio', { name: 'Clair' }).check()
      await expect(surface).toHaveAttribute('data-theme', 'light')
      await expect(surface).toHaveCSS('color-scheme', 'light')
      await mobileToggle.getByRole('radio', { name: 'Système' }).check()
      await expect(surface).toHaveAttribute('data-theme', 'system')
      // Le menu reste ouvert et sans débordement après les changements.
      const menuOverflow = await page.evaluate(() => document.documentElement.scrollWidth)
      expect(menuOverflow).toBeLessThanOrEqual(width)
      await page.getByRole('button', { name: 'Fermer le menu' }).click()
    }
  }

  // Desktop inchangé : toggle dans l'en-tête, pas dans la navigation.
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('./')
  await expect(page.locator('[data-theme-toggle="desktop"]')).toBeVisible()
  await expect(page.locator('[data-theme-toggle="mobile"]')).toBeHidden()
  await expect(page.locator('header [data-user-chip]')).toBeVisible()

  // Déconnexion cliquable en mobile malgré le pseudo long.
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('./')
  const logout = page.locator('header [data-user-chip]').getByRole('button', { name: 'Se déconnecter' })
  await expect(logout).toBeVisible()
  await logout.click()
  await expect(page).toHaveURL(/\/connexion\?deconnecte=1$/)
})
