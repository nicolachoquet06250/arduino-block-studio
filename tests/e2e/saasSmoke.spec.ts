import { test, expect } from '@playwright/test'

// Lot 1 SaaS (SPEC-73) : le squelette Nuxt 4 sert la home réelle, l'éditeur
// existant en client-only et l'endpoint de santé du serveur Nitro.

test('E2E-SAAS-01: la home Nuxt rend la landing réelle', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('h1')).toContainText('Vos idées prennent vie sur Arduino.')
  await expect(page.getByRole('link', { name: /Essayer gratuitement/ }).first()).toBeVisible()
})

test('E2E-SAAS-02: /api/health répond ok', async ({ request }) => {
  const response = await request.get('api/health')
  expect(response.ok()).toBeTruthy()
  const body = await response.json()
  expect(body.status).toBe('ok')
  expect(body.service).toBe('arduino-block-studio')
  expect(typeof body.timestamp).toBe('string')
})

test('E2E-SAAS-03: la route éditeur charge l’éditeur existant', async ({ page }) => {
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  await expect(page.locator('[aria-label="Arduino Block - ICARE Studio"]')).toBeVisible()
})
