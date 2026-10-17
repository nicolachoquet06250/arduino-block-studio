import { test, expect } from '@playwright/test'

test('E2E-DOCS-01: direct /docs/* URLs render Markdown, tables and internal navigation', async ({ page }) => {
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
  const menu = page.getByRole('button', { name: 'Afficher le sommaire' })
  if (await menu.isVisible()) {
    await menu.click()
    await expect(sidebar).toBeVisible()
  }
  const search = page.getByRole('searchbox', { name: 'Rechercher dans la documentation' })
  await search.fill('EEPROM')
  const results = page.getByRole('navigation', { name: 'Pages de documentation' })
  await expect(results.getByRole('link').first()).toBeVisible()
  await results.getByRole('link').first().click()
  await expect(page.locator('[data-docs-markdown]')).toContainText('EEPROM')
  await page.getByRole('link', { name: /Éditeur/ }).first().click()
  await expect(page.locator('#mobile-palette')).toBeAttached()
  await expect(page.getByRole('link', { name: 'Documentation' })).toBeVisible()
})
