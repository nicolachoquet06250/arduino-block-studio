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
  await page.getByLabel('Ouvrir l’agent IA').click()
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
  await expect(page.getByLabel('Ouvrir l’agent IA')).toHaveCount(0)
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
  await page.getByLabel('Fermer l’agent IA').click()
  await expect(page.locator('body')).toHaveAttribute('data-aborted', 'true')
  await page.getByLabel('Ouvrir l’agent IA').click()
  await page.evaluate(() => { document.body.dataset.refuse = 'true' })
  await mic.click()
  await expect(page.getByText(/Accès au micro refusé/)).toBeVisible()
  await expect(input).toHaveValue('Allume la LED sur D8')
  await expect(page.getByLabel('Envoyer à l’agent')).toBeEnabled()
})

test('E2E-AGENT-04: robot déplaçable et conversation flottante ou plein écran', async ({ page, hasTouch }) => {
  await login(page)
  await page.goto('editor/')
  const robot = page.getByLabel('Ouvrir l’agent IA')
  await page.locator('#app-loading').waitFor({ state: 'hidden' })
  await robot.click({ trial: true })
  await expect(robot).toBeVisible()
  const { width, height } = page.viewportSize()!
  const start = (await robot.boundingBox())!
  expect(start.x).toBeGreaterThan(width - 100)
  expect(start.y).toBeGreaterThan(height - 100)
  const x = start.x + 28
  const y = start.y + 28
  if (hasTouch) {
    const client = await page.context().newCDPSession(page)
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 4, y: 4 }] })
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await client.detach()
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(4, 4, { steps: 8 })
    await page.mouse.up()
  }
  await expect(robot).toBeVisible()
  const end = (await robot.boundingBox())!
  expect(end.x).toBeGreaterThanOrEqual(0)
  expect(end.x).toBeLessThan(30)
  expect(end.y).toBeLessThan(30)
  await robot.click()
  const chat = page.getByRole('dialog', { name: 'Agent IA' })
  await expect(chat).toBeVisible()
  const field = page.getByLabel('Message à l’agent')
  await field.fill('Allume D9')
  if (width <= 1024) {
    expect(await chat.boundingBox()).toEqual({ x: 0, y: 0, width, height })
    await page.getByLabel('Fermer l’agent IA').click()
  } else {
    await page.getByLabel('Masquer l’agent IA').click()
  }
  await expect(chat).toBeHidden()
  await robot.click()
  await expect(field).toHaveValue('Allume D9')
  await page.keyboard.press('Escape')
  await expect(robot).toBeFocused()
})

test('E2E-AGENT-05: programme actif, câblage et brouillon séparés sur plusieurs tours', async ({ page }) => {
  await login(page)
  await page.addInitScript(() => {
    Object.defineProperty(window, 'LanguageModel', { value: undefined })
  })
  const requests: { sketch: string, draft: string, wiring: unknown[] }[] = []
  await page.route('**/api/ai/blocks', route => {
    requests.push(route.request().postDataJSON())
    const delay = 100 + requests.length
    const sketch = 'void setup(){pinMode(13,OUTPUT);} void loop(){digitalWrite(13,HIGH);delay(' + delay + ');digitalWrite(13,LOW);delay(500);}'
    return route.fulfill({ json: { raw: JSON.stringify({ answer: 'Durée ' + delay, sketch }) } })
  })
  await page.goto('editor/')
  await openAgent(page)
  await page.getByLabel('Autoriser Gemini', { exact: false }).check()
  const share = page.getByLabel('Inclure mon programme', { exact: false })
  await share.check()
  await ask(page, 'Accélère le clignotement')
  await expect(page.getByText('Durée 101', { exact: true })).toBeVisible()
  expect(requests[0]?.wiring).toEqual([{ type: 'led', pins: { SIG: 'D13', GND: 'GND' } }])
  expect(requests[0]?.sketch).toContain('digitalWrite')
  expect(requests[0]?.draft).toBe('')
  await expect(share).toBeChecked()
  await expect(page.getByRole('button', { name: 'Ajouter aux blocs' })).toHaveCount(0)
  await ask(page, 'Augmente de 1 ms')
  await expect(page.getByText('Durée 102', { exact: true })).toBeVisible()
  expect(requests[1]?.sketch).toEqual(requests[0]?.sketch)
  expect(requests[1]?.draft).toContain('delay(101)')
  await page.getByRole('button', { name: 'Remplacer le programme' }).click()
  await openAgent(page)
  await ask(page, 'Encore 1 ms')
  await expect(page.getByText('Durée 103', { exact: true })).toBeVisible()
  expect(requests[2]?.sketch).toContain('102')
  expect(requests[2]?.draft).toBe('')
  await share.uncheck()
  await ask(page, 'Crée un autre programme')
  await expect(page.getByText('Durée 104', { exact: true })).toBeVisible()
  expect(requests[3]).toMatchObject({ sketch: '', draft: '' })
})
