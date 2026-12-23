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

test('E2E-AGENT-03: dictée facultative, modification et fermeture du micro', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'SpeechRecognition', { value: class {
      lang = ''
      onstart!: () => void
      onresult!: (event: unknown) => void
      onend!: () => void
      onerror!: (event: unknown) => void
      start() {
        if (this.lang !== 'fr-FR') throw new Error('Langue incorrecte')
        if (document.body.dataset.refuse) return this.onerror({ error: 'not-allowed' })
        this.onstart()
        this.onresult({ results: [[{ transcript: 'sur D9' }]] })
      }
      stop() { this.onend() }
      abort() {
        document.body.dataset.aborted = 'true'
        this.onend()
      }
    } })
  })
  await login(page)
  await page.goto('editor/')
  await openAgent(page)
  const input = page.getByLabel('Message à l’agent')
  const mic = page.getByLabel('Dicter un message')
  await input.fill('Allume la LED')
  page.once('dialog', dialog => dialog.dismiss())
  await mic.click()
  await expect(mic).toBeVisible()
  page.once('dialog', dialog => dialog.accept())
  await mic.click()
  await expect(page.getByText('Dictée en cours… sur D9')).toBeVisible()
  await expect(page.getByLabel('Envoyer à l’agent')).toBeDisabled()
  await page.getByLabel('Arrêter la dictée').click()
  await expect(input).toHaveValue('Allume la LED sur D9')
  await input.fill('Allume la LED sur D8')
  await mic.click()
  await page.locator('#tab-btn-code').click()
  await expect(page.locator('body')).toHaveAttribute('data-aborted', 'true')
  await page.locator('#tab-btn-agent').click()
  await page.evaluate(() => { document.body.dataset.refuse = 'true' })
  await mic.click()
  await expect(page.getByText(/Accès au micro refusé/)).toBeVisible()
  await expect(input).toHaveValue('Allume la LED sur D8')
  await expect(page.getByLabel('Envoyer à l’agent')).toBeEnabled()
})
