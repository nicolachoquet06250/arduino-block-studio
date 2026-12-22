import { test, expect, type BrowserContext, type Page } from '@playwright/test'

// SPEC-82 (demandes Nicolas 2026-12-18) : canal vocal de classe en
// fenêtre séparée, carrés initiales/couleurs des blocs, contour blanc
// gras quand on parle. Strictement optionnel : rejoindre la session
// ne demande jamais le micro, aucun getUserMedia sans clic explicite,
// quitter le vocal ne quitte pas la session. Médias simulés : un
// oscillateur WebAudio tient lieu de micro (enseignant « parle »,
// élève silencieux), comptage des appels getUserMedia.
const devPassword = (label: string) => `${label}!${2026}`

async function fakeMicrophone(context: BrowserContext, gain: number) {
  await context.addInitScript((level: number) => {
    ;(window as any).__gumCalls = 0
    navigator.mediaDevices.getUserMedia = async () => {
      ;(window as any).__gumCalls++
      const ctx = new AudioContext()
      await ctx.resume().catch(() => {})
      const oscillator = ctx.createOscillator()
      oscillator.frequency.value = 220
      const gainNode = ctx.createGain()
      gainNode.gain.value = level
      const destination = ctx.createMediaStreamDestination()
      oscillator.connect(gainNode).connect(destination)
      oscillator.start()
      return destination.stream
    }
  }, gain)
}
const gumCalls = (page: Page) => page.evaluate(() => (window as any).__gumCalls ?? 0)

async function login(page: Page, email: string, password: string, totp = false) {
  await page.goto('connexion')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mot de passe').fill(password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  if (totp) {
    await page.getByLabel(/Code à 6 chiffres/).fill('123456')
    await page.getByRole('button', { name: 'Se connecter' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Mon espace client' })).toBeVisible()
}

test('E2E-SAAS-30: canal vocal optionnel en fenêtre séparée, carrés initiales, parole entourée, refus hors session, fermeture à la désactivation', async ({ page, browser }, testInfo) => {
  // Trois contextes et deux fenêtres synchronisent plusieurs changements de présence.
  test.setTimeout(120_000)
  const suffix = Date.now()
  const className = `Classe Vocal ${suffix}`
  await fakeMicrophone(page.context(), 0.5) // enseignant : « parle »
  await login(page, 'nicolas@exemple.fr', devPassword('Owner'), true)
  const sections = page.getByRole('navigation', {
    name: (page.viewportSize()?.width ?? 1440) <= 760 ? 'Sections principales' : 'Sections de mon espace',
  })
  const classLink = sections.getByRole('link', { name: 'Ma classe', exact: true })
  await expect(classLink).toHaveAttribute('href', '/dashboard/classe')
  await classLink.click()
  await expect(page).toHaveURL(/\/dashboard\/classe$/)
  await expect(classLink).toHaveAttribute('aria-current', 'page')
  await page.getByPlaceholder('Nom de la classe').fill(className)
  await page.getByRole('button', { name: 'Créer la classe' }).click()
  await expect(page.getByRole('heading', { name: className })).toBeVisible()
  const classCard = page.locator('article').filter({ hasText: className })
  await classCard.getByRole('button', { name: 'Générer un code de session' }).click()
  await expect(classCard.getByText(/Code à fournir à vos élèves/)).toBeVisible()
  const code = (await classCard.locator('strong').filter({ hasText: /[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}/ }).first().innerText()).trim()
  const classes = await (await page.request.get('api/me/classes')).json()
  const sessionId = classes.classes.find((cl: any) => cl.name === className).session.id

  // Non-participant : refus serveur, même avec l'identifiant de session.
  const outsiderContext = await browser.newContext()
  const outsider = await outsiderContext.newPage()
  await outsider.goto('./')
  await outsider.request.post('api/auth/login', { data: { email: 'marie@exemple.fr', password: devPassword('Maker') } })
  const refused = await outsider.request.post('api/me/class-session/voice/join', { data: { sessionId } })
  expect(refused.status()).toBe(403)
  expect((await refused.json()).data?.code).toBe('VOICE_NOT_PARTICIPANT')
  await outsiderContext.close()

  // Élève : inscription, connexion, jonction de session SANS micro.
  const studentContext = await browser.newContext()
  await fakeMicrophone(studentContext, 0) // élève silencieux
  const student = await studentContext.newPage()
  const email = `eleve-vocal-${suffix}@exemple.fr`
  await student.goto('inscription')
  await student.getByLabel('Nom affiché').fill('Élève Vocal')
  await student.getByLabel('Email').fill(email)
  await student.getByLabel('Mot de passe').fill(devPassword('Eleve'))
  await student.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(student.getByRole('heading', { name: 'Confirmez votre email' })).toBeVisible()
  await student.getByLabel('Code', { exact: true }).fill('123456')
  await student.getByRole('button', { name: 'Confirmer mon compte' }).click()
  await login(student, email, devPassword('Eleve'))
  // Hors session : le vocal est refusé côté serveur.
  const noSession = await student.request.post('api/me/class-session/voice/join', { data: {} })
  expect(noSession.status()).toBe(403)
  expect((await noSession.json()).data?.code).toBe('VOICE_NO_SESSION')
  await student.getByRole('button', { name: 'Rejoindre une session à plusieurs' }).click()
  await student.getByLabel(/Code fourni par l'enseignant/).fill(code)
  await student.getByRole('button', { name: 'Rejoindre la session' }).click()
  await expect(student.getByText(new RegExp(`Session active : ${className}`))).toBeVisible()
  expect(await gumCalls(student)).toBe(0) // session rejointe, micro jamais demandé

  // Ouverture de la fenêtre séparée : toujours aucun micro avant le clic.
  const [studentVoice] = await Promise.all([
    student.waitForEvent('popup'),
    student.getByRole('button', { name: 'Ouvrir le canal vocal (optionnel)' }).click(),
  ])
  await studentVoice.waitForLoadState()
  await expect(studentVoice.getByRole('heading', { name: /Canal vocal/ })).toBeVisible()
  await expect(studentVoice.getByText(/strictement optionnel/)).toBeVisible()
  await expect(studentVoice.getByText(/aucun enregistrement audio/)).toBeVisible()
  expect(await gumCalls(studentVoice)).toBe(0)
  await studentVoice.getByRole('button', { name: 'Rejoindre le canal vocal' }).click()
  await expect(studentVoice.getByText('Connecté au canal vocal.')).toBeVisible()
  expect(await gumCalls(studentVoice)).toBe(1) // uniquement après le clic explicite
  await expect(studentVoice.locator('[data-voice-peer]')).toHaveCount(1)
  await expect(studentVoice.locator('[data-voice-peer]').first()).toContainText('ÉV')
  await expect(studentVoice.locator('[data-voice-peer]').first()).toContainText('Élève Vocal (vous)')

  // Enseignant : même fenêtre séparée depuis Ma classe.
  const [teacherVoice] = await Promise.all([
    page.waitForEvent('popup'),
    classCard.getByRole('button', { name: 'Ouvrir le canal vocal (optionnel)' }).click(),
  ])
  await teacherVoice.waitForLoadState()
  expect(await gumCalls(teacherVoice)).toBe(0)
  await teacherVoice.getByRole('button', { name: 'Rejoindre le canal vocal' }).click()
  await expect(teacherVoice.getByText('Connecté au canal vocal.')).toBeVisible()
  // Présence synchronisée des deux côtés, carrés + initiales + rôle.
  await expect(studentVoice.locator('[data-voice-peer]')).toHaveCount(2)
  await expect(teacherVoice.locator('[data-voice-peer]')).toHaveCount(2)
  await expect(studentVoice.getByText('Enseignant')).toBeVisible()
  await expect(teacherVoice.getByText('Élève Vocal')).toBeVisible()
  // Parole détectée localement chez l'enseignant, contour sur l'écran élève.
  const teacherTileOnStudent = studentVoice.locator('[data-voice-peer]').filter({ hasText: 'Enseignant' })
  await expect(teacherTileOnStudent).toHaveAttribute('data-speaking', 'true', { timeout: 15_000 })
  const studentTile = studentVoice.locator('[data-voice-peer]').filter({ hasText: 'Élève Vocal' })
  await expect(studentTile).toHaveAttribute('data-speaking', 'false')
  await studentVoice.screenshot({ path: testInfo.outputPath('canal-vocal-classe.png') })
  // Couper le micro : plus de parole, badge visible chez l'élève.
  await teacherVoice.getByRole('button', { name: 'Couper mon micro' }).click()
  await expect(teacherTileOnStudent).toHaveAttribute('data-speaking', 'false', { timeout: 10_000 })
  await expect(teacherTileOnStudent.getByText('Micro coupé')).toBeVisible()
  await teacherVoice.getByRole('button', { name: 'Rétablir mon micro' }).click()
  await expect(teacherTileOnStudent).toHaveAttribute('data-speaking', 'true', { timeout: 15_000 })

  // Quitter le vocal ne quitte pas la session : projet de classe toujours possible.
  await studentVoice.getByRole('button', { name: 'Quitter le canal vocal' }).click()
  await expect(teacherVoice.locator('[data-voice-peer]')).toHaveCount(1)
  await student.reload()
  await expect(student.getByText(new RegExp(`Session active : ${className}`))).toBeVisible()
  const project = await student.request.post('api/me/projects', { data: { name: `Projet vocal ${suffix}` } })
  expect(project.ok()).toBeTruthy()
  expect((await project.json()).scope).toBe('classe')

  // Réouverture puis désactivation enseignant : canal fermé pour l'élève.
  const [studentVoice2] = await Promise.all([
    student.waitForEvent('popup'),
    student.getByRole('button', { name: 'Ouvrir le canal vocal (optionnel)' }).click(),
  ])
  await studentVoice2.waitForLoadState()
  await studentVoice2.getByRole('button', { name: 'Rejoindre le canal vocal' }).click()
  await expect(studentVoice2.getByText('Connecté au canal vocal.')).toBeVisible()
  await page.bringToFront()
  await page.reload()
  await expect(page).toHaveURL(/\/dashboard\/classe$/)
  await expect(classLink).toHaveAttribute('aria-current', 'page')
  const teacherCard = page.locator('article').filter({ hasText: className })
  await teacherCard.getByRole('button', { name: 'Désactiver la session' }).click()
  await expect(teacherCard.getByText(/Session désactivée/)).toBeVisible()
  await expect(studentVoice2.getByText(/Canal vocal fermé/)).toBeVisible({ timeout: 15_000 })
  const afterClose = await student.request.post('api/me/class-session/voice/join', { data: { sessionId } })
  expect(afterClose.status()).toBe(409)
  expect((await afterClose.json()).data?.code).toBe('VOICE_SESSION_INACTIVE')
  await studentContext.close()
})
