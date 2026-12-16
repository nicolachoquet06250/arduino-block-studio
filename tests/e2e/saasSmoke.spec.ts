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

// Lot 2 SaaS : parcours auth/dashboard/admin en mode dev documenté
// (NUXT_AUTH_DEV_MODE=true posé par playwright.config.ts, comptes démo).
const devPassword = (label: string) => `${label}!${2026}`
async function login(page: any, email: string, password: string, totp = false) {
  await page.goto('connexion')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mot de passe').fill(password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  if (totp) {
    await page.getByLabel(/Code à 6 chiffres/).fill('123456')
    await page.getByRole('button', { name: 'Se connecter' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Mon espace' })).toBeVisible()
}

test('E2E-SAAS-04: inscription puis confirmation puis connexion', async ({ page }) => {
  const email = `eleve-${Date.now()}@exemple.fr`
  await page.goto('inscription')
  await page.getByLabel('Nom affiché').fill('Élève Test')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mot de passe').fill(devPassword('Eleve'))
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page.getByRole('heading', { name: 'Confirmez votre email' })).toBeVisible()
  await page.getByLabel('Code', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Confirmer mon compte' }).click()
  await login(page, email, devPassword('Eleve'))
  await expect(page.getByText('Plan Découverte')).toBeVisible()
})

test('E2E-SAAS-05: dashboard client de Marie (Maker, projets, factures)', async ({ page }) => {
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  await expect(page.getByText('Plan Maker')).toBeVisible()
  await page.getByRole('button', { name: 'Mes projets' }).click()
  await expect(page.getByText('Feu tricolore')).toBeVisible()
  await page.getByRole('button', { name: 'Factures' }).click()
  await expect(page.getByText(/9,00 €/)).toBeVisible()
})

test('E2E-SAAS-06: un client ne peut pas accéder à l’administration', async ({ page, request }) => {
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  const response = await request.get('api/admin/overview')
  expect([401, 403]).toContain(response.status())
  await page.goto('admin')
  await expect(page.getByText(/Accès administration refusé/)).toBeVisible()
})

test('E2E-SAAS-07: super admin propriétaire avec TOTP voit KPI et audit', async ({ page }) => {
  await login(page, 'nicolas@exemple.fr', devPassword('Owner'), true)
  await page.goto('admin')
  await expect(page.getByText(/SUPER ADMIN/)).toBeVisible()
  await expect(page.getByText('Inscrits')).toBeVisible()
  await page.getByRole('button', { name: 'Journal d’audit' }).click()
  await expect(page.getByText('admin.designate')).toBeVisible()
  await page.getByRole('button', { name: 'Super admins & rôles' }).click()
  await expect(page.getByText(/non révocable/)).toBeVisible()
})

test('E2E-SAAS-08: statut auth sans secret exposé', async ({ request }) => {
  const response = await request.get('api/auth/status')
  expect(response.ok()).toBeTruthy()
  const body = await response.json()
  expect(body.region).toBe('eu-west-3')
  expect(JSON.stringify(body)).not.toMatch(/secret|password/i)
})
