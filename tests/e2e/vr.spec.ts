import { test, expect } from '@playwright/test'

test.describe('Atelier immersif', () => {
  test('ouvre la bibliothèque des projets et partage le modèle Arduino', async ({ page }) => {
    await page.goto('./vr/')
    await expect(page.getByRole('heading', { name: 'Choisissez votre projet' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Créer un projet/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Éditeur 2D complet/ })).toBeVisible()
  })

  test('crée un projet dans la bibliothèque VR', async ({ page }) => {
    await page.goto('./vr/')
    await page.getByRole('button', { name: /Créer un projet/ }).click()
    await expect(page.getByRole('heading', { name: 'Palette de blocs' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Code C++' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Ajouter un bloc' })).toBeVisible()
  })
})
