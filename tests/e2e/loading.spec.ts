import { expect, test } from '@playwright/test'

test('E2E-L01: splash appears before Vue and stays while application resources load', async ({ page }) => {
  let scriptDelayed = false
  await page.route('**/_nuxt/*.js', async route => {
    scriptDelayed = true
    // Plain timer, not page.waitForTimeout: lazy chunks requested after the
    // app mounts are also delayed, and a handler still in flight at the end
    // of the test must not fail it ("Test ended" while running callback).
    await new Promise(resolve => setTimeout(resolve, 1300))
    await route.continue().catch(() => {})
  })

  // 'commit' does not wait for deferred/module scripts: the HTML splash is immediately visible.
  await page.goto('editor/', { waitUntil: 'commit' })
  const splash = page.locator('#app-loading')
  await expect(splash).toBeVisible()
  await expect(splash.locator('.app-loading__name')).toContainText('Arduino Block')
  await expect(splash.locator('.app-loading__studio')).toHaveText('Studio')
  await expect(splash.locator('img')).toHaveAttribute('src', /brand\/pictogramme\.webp$/)
  await expect(splash.getByRole('progressbar', { name: "Chargement de l'application" })).toBeVisible()

  await expect(splash).toHaveCount(0, { timeout: 20_000 })
  expect(scriptDelayed).toBe(true)
  const elapsed = await page.evaluate(() => performance.now() -
    (window as Window & { __appLoadingStartedAt?: number }).__appLoadingStartedAt!)
  expect(elapsed).toBeGreaterThanOrEqual(1000)
  await expect(page.locator('[aria-label="Arduino Block Studio"]')).toBeVisible()
  await page.unrouteAll({ behavior: 'ignoreErrors' })
})

test('E2E-L02: documentation pages also wait for the initial splash before rendering', async ({ page }) => {
  // Au montage, Nuxt déplace le splash de #__nuxt vers body. Son style
  // doit le garder hors du flux jusqu’à la fin de la transition.
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      const splash = document.querySelector('body > #app-loading')
      if (!splash || !document.querySelector('#docs-main')) return
      document.documentElement.dataset.splashPosition = getComputedStyle(splash).position
      observer.disconnect()
    })
    observer.observe(document, { childList: true, subtree: true })
  })
  await page.goto('docs/')
  await expect(page.locator('#docs-main [data-docs-overview] h1')).toHaveText('Documentation ArduinoBlock Studio')
  await expect(page.locator('html')).toHaveAttribute('data-splash-position', 'fixed')
  await expect(page.locator('#app-loading')).toHaveCount(0)
  const elapsed = await page.evaluate(() => performance.now() -
    (window as Window & { __appLoadingStartedAt?: number }).__appLoadingStartedAt!)
  expect(elapsed).toBeGreaterThanOrEqual(1000)
})
