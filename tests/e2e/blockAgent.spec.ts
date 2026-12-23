import { test, expect, type Page } from '@playwright/test'
import { openInspector } from './helpers'

async function login(page: Page) {
  await page.goto('connexion')
  await page.getByLabel('Adresse e-mail').fill('marie@exemple.fr')
  await page.getByLabel('Mot de passe').fill('Maker!' + 2026)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await page.waitForURL(/dashboard/)
}

async function openAgent(page: Page) {
  await page.locator('#app-loading').waitFor({ state: 'hidden' })
  await openInspector(page)
  await page.locator('#tab-btn-agent').click()
}

async function ask(page: Page, question: string) {
  await page.getByLabel('Message à l’agent').fill(question)
  await page.getByRole('button', { name: 'Envoyer à l’agent' }).click()
}

test('E2E-AGENT-01: dialogue local, aperçu, ajout et annulation', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'LanguageModel', { value: {
      availability: async () => 'available',
      create: async () => ({
        destroy() {},
        prompt: async (input: string) => {
          const pin = input.includes('plutôt D8') && input.includes('D9') ? 8 : 9
          return JSON.stringify({ answer: 'Broche ' + pin, sketch: `void setup(){pinMode(${pin},OUTPUT);} void loop(){digitalWrite(${pin},HIGH);}` })
        },
      }),
    } })
  })
  await page.goto('editor/?demo=1')
  await page.locator('#app-loading').waitFor({ state: 'hidden' })
  await openInspector(page)
  await expect(page.locator('#tab-btn-sim')).toBeVisible()
  await expect(page.locator('#tab-btn-agent')).toHaveCount(0)
  await expect(page.getByLabel('Message à l’agent')).toHaveCount(0)

  await login(page)
  await page.goto('editor/')
  await openAgent(page)
  const blocks = page.locator('#workspace [data-block-id]')
  const count = await blocks.count()
  await ask(page, 'Allume D9')
  await expect(page.getByRole('log', { name: 'Conversation' })).toContainText('Broche 9')
  await ask(page, 'Utilise plutôt D8')
  await expect(page.getByRole('log', { name: 'Conversation' })).toContainText('Broche 8')
  await expect(page.getByRole('region', { name: 'Aperçu des blocs' })).toBeVisible()
  await expect(blocks).toHaveCount(count)
  await page.getByRole('button', { name: 'Ajouter aux blocs' }).click()
  await expect(blocks).toHaveCount(count + 2)
  await expect(page.locator('#workspace [data-key="digital_write"] select[aria-label="pin"]').last()).toHaveValue('8')
  await page.keyboard.press('Control+z')
  await expect(blocks).toHaveCount(count)
})

test('E2E-AGENT-02: modèle en téléchargement, relais Gemini explicite et remplacement', async ({ page }) => {
  const anonymous = await page.request.post('api/ai/blocks', { data: {} })
  expect(anonymous.status()).toBe(401)
  await page.addInitScript(() => {
    Object.defineProperty(window, 'LanguageModel', { value: {
      availability: async () => 'downloading', create: () => new Promise(() => {}),
    } })
  })
  await login(page)
  let calls = 0
  await page.route('**/api/ai/blocks', route => {
    calls++
    expect(route.request().postDataJSON().sketch).toBe('')
    return route.fulfill({ json: { raw: JSON.stringify({ answer: 'Pause de 2 secondes', sketch: 'void setup(){} void loop(){delay(2000);}' }) } })
  })
  await page.goto('editor/')
  await openAgent(page)
  await ask(page, 'Attends deux secondes')
  await expect(page.getByText(/modèle local est en cours de téléchargement/)).toBeVisible()
  expect(calls).toBe(0)
  await page.getByLabel('Autoriser Gemini', { exact: false }).check()
  await ask(page, 'Attends deux secondes')
  await expect(page.getByRole('log', { name: 'Conversation' })).toContainText('Gemini')
  expect(calls).toBe(1)
  await page.getByRole('button', { name: /Remplacer le programme|Insérer les blocs/ }).click()
  await expect(page.locator('#workspace [data-key="delay"]')).toHaveCount(1)
})
