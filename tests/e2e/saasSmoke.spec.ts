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
  await expect(page.locator('[aria-label="Arduino Block Studio"]')).toBeVisible()
})

// Lot 2 SaaS : parcours auth/dashboard/admin en mode dev documenté
// (NUXT_AUTH_DEV_MODE=true posé par playwright.config.ts, comptes démo).
const devPassword = (label: string) => `${label}!${2026}`
// Remplissage robuste à l'hydratation Nuxt : un champ rempli avant la fin
// de l'hydratation est réinitialisé par Vue ; on réessaie jusqu'à stabilité.
async function fillStable(page: any, label: string, value: string) {
  await expect(async () => {
    await page.getByLabel(label).fill(value)
    await expect(page.getByLabel(label)).toHaveValue(value, { timeout: 1000 })
  }).toPass({ timeout: 15_000 })
}

// Soumission robuste à l'hydratation : cliquer avant l'attache du handler
// Vue déclenche le submit natif (rechargement, champs perdus) — constat CI
// 2026-12-17, run 50073493128 : E2E-SAAS-20 bloqué sur la connexion.
// On resoumet jusqu'à l'écran attendu.
async function submitUntil(page: any, buttonName: string, headingName: string, refill?: () => Promise<void>) {
  await expect(async () => {
    if (refill) await refill()
    await page.getByRole('button', { name: buttonName }).click()
    await expect(page.getByRole('heading', { name: headingName })).toBeVisible({ timeout: 4000 })
  }).toPass({ timeout: 30_000 })
}
async function login(page: any, email: string, password: string, totp = false) {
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
  // Limite finie (Découverte, 3 projets) : la barre de progression est
  // conservée ; import .ino/.hex refusé en Découverte dans la modale.
  await expect(page.getByRole('progressbar', { name: 'Projets cloud utilisés' })).toBeVisible()
  await page.getByRole('button', { name: 'Importer .ino / .hex', exact: true }).click()
  const modal = page.getByRole('dialog', { name: 'Importer .ino / .hex' })
  await expect(modal).toBeVisible()
  await expect(modal.getByText(/réservé aux plans Maker et Classe & Pro/)).toBeVisible()
  await expect(modal.locator('input[accept=".ino,.hex"]')).toBeDisabled()
  await modal.getByRole('button', { name: 'Annuler' }).click()
  await expect(modal).toHaveCount(0)
})

// Les mêmes destinations existent dans la colonne de navigation et dans
// le menu replié. Ouvrir ce dernier avant de vérifier les droits et les liens.
async function openDashboardMenu(page: import('@playwright/test').Page, admin = false) {
  const menu = page.getByRole('navigation', { name: admin ? 'Sections administration' : 'Sections de mon espace' })
  if ((page.viewportSize()?.width ?? 1440) <= 760 && !await menu.isVisible()) {
    await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
  }
  await expect(menu).toBeVisible()
  return menu
}

test('E2E-SAAS-05: dashboard client de Marie (Maker, projets, factures)', async ({ page }) => {
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  await expect(page.getByText('Plan Maker')).toBeVisible()
  // La vue d’ensemble conserve l’import et la création. L’accès direct
  // à l’éditeur se trouve dans l’en-tête du tableau de bord.
  await expect(page.getByRole('link', { name: 'Éditeur de câblage', exact: true })).toHaveCount(0)
  await expect(page.locator('main').getByRole('link', { name: 'Ouvrir l’éditeur →', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Importer .ino / .hex', exact: true })).toBeVisible()
  await expect(page.locator('header').getByRole('link', { name: 'Ouvrir l’éditeur', exact: true })).toBeVisible()
  // Documentation déjà dans le footer : pas de doublon dans la navigation
  // du dashboard (demande Nicolas 2026-12-18).
  await expect(page.locator('header').getByRole('link', { name: 'Documentation', exact: true })).toHaveCount(0)
  const footer = page.locator('footer')
  await expect(footer).toContainText('By Nicolas Choquet')
  await expect(footer.getByRole('link', { name: 'Mentions légales' })).toBeVisible()
  await expect(footer.getByRole('link', { name: 'CGV / CGU' })).toBeVisible()
  await expect(footer.getByRole('link', { name: 'Confidentialité' })).toBeVisible()
  await expect(footer.getByRole('link', { name: /Documentation/ })).toBeVisible()
  // Pied de page commun aux maquettes, avec le groupe légal sous les réseaux sur téléphone.
  const mentionsBox = await footer.getByRole('link', { name: 'Mentions légales' }).boundingBox()
  const docBox = await footer.getByRole('link', { name: /Documentation/ }).boundingBox()
  const githubBox = await footer.getByRole('link', { name: 'Dépôt GitHub du projet' }).boundingBox()
  expect(mentionsBox).not.toBeNull(); expect(docBox).not.toBeNull(); expect(githubBox).not.toBeNull()
  const width = page.viewportSize()!.width
  if (width >= 1000) {
    expect(mentionsBox!.x).toBeGreaterThan(githubBox!.x + 200)
    expect(Math.abs(mentionsBox!.y - docBox!.y)).toBeLessThan(4)
  } else if (width <= 800) {
    expect(mentionsBox!.y).toBeGreaterThan(githubBox!.y)
    expect(mentionsBox!.x).toBeCloseTo(24, 0)
    expect(docBox!.x + docBox!.width).toBeLessThanOrEqual(width - 24)
  }
  if (width >= 1000) {
    const manage = page.getByRole('button', { name: 'Gérer mon abonnement', exact: true })
    const allProjects = page.getByRole('button', { name: /Voir tous mes projets/ })
    await expect(manage).toHaveCSS('background-color', 'rgb(0, 131, 136)')
    await expect(manage).toHaveCSS('color', 'rgb(255, 255, 255)')
    await expect(allProjects).toHaveCSS('border-top-width', '1px')
    const recent = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Projets récents' }) })
    const links = recent.getByRole('link', { name: 'Ouvrir', exact: true })
    const [first, second] = await Promise.all([links.nth(0).boundingBox(), links.nth(1).boundingBox()])
    expect(second!.y - first!.y).toBeCloseTo(101, 0)
  }
  // Maker illimité : aucune barre de progression (projets et historique).
  await expect(page.getByRole('progressbar')).toHaveCount(0)
  await expect(page.locator('p').filter({ hasText: 'Historique de versions' })).toContainText('illimité')
  await expect(page.getByRole('heading', { name: 'Bonjour Marie 👋' })).toBeVisible()
  if (width >= 390 && width <= 430) {
    await expect(page.locator('[data-settings-search-input]')).toHaveCSS('height', '68px')
  }
  await page.getByRole('button', { name: '+ Nouveau projet' }).click()
  const nameInput = page.getByPlaceholder('Nom du nouveau projet')
  await expect(nameInput).toBeFocused()
  await nameInput.press('Escape')
  await expect(nameInput).toBeHidden()
  const newButton = page.getByRole('button', { name: '+ Nouveau projet' })
  await expect(newButton).toBeFocused()
  if (width === 1440) {
    const search = await page.getByRole('searchbox', { name: 'Rechercher dans mes projets' }).boundingBox()
    expect(search!.width).toBeCloseTo(758, 0)
    expect((await page.locator('article').first().boundingBox())!.width).toBeCloseTo(532, 0)
  }
  // Le lien de l’accueil ouvre le formulaire même si le compte a déjà des projets.
  await page.goto('./')
  await page.getByRole('main').getByRole('link', { name: 'Créer un projet' }).click()
  await expect(page).toHaveURL(/\/dashboard\/projets$/)
  await expect(nameInput).toBeFocused()
  await nameInput.press('Escape')
  await expect(newButton).toBeFocused()
  await page.reload()
  await expect(nameInput).toBeHidden()
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Vue d’ensemble' }).click()
  await expect(page.getByRole('heading', { name: 'Bonjour Marie 👋' })).toBeVisible()
  // Modale d'import : champ unique .ino/.hex, erreur de décompilation
  // claire sans projet créé, puis import .ino valide.
  await page.getByRole('button', { name: 'Importer .ino / .hex', exact: true }).click()
  const importModal = page.getByRole('dialog', { name: 'Importer .ino / .hex' })
  await expect(importModal).toBeVisible()
  await expect(importModal.locator('input[accept=".ino,.hex"]')).toHaveCount(1)
  await importModal.locator('input[accept=".ino,.hex"]').setInputFiles({
    name: 'firmware-sans-modele.hex', mimeType: 'text/plain',
    buffer: Buffer.from(':040000000C94340028\n:00000001FF\n'),
  })
  await importModal.getByRole('button', { name: 'Importer le fichier' }).click()
  await expect(importModal.getByRole('alert')).toContainText('Décompilation impossible')
  await expect(importModal.getByRole('alert')).toContainText('Aucun projet n\'a été créé')
  const importedName = `clignotant-import-${Date.now()}`
  await importModal.locator('input[accept=".ino,.hex"]').setInputFiles({
    name: `${importedName}.ino`, mimeType: 'text/plain',
    buffer: Buffer.from('void setup() { pinMode(13, OUTPUT); }\nvoid loop() { digitalWrite(13, HIGH); delay(500); }\n'),
  })
  await importModal.getByRole('button', { name: 'Importer le fichier' }).click()
  await expect(importModal).toHaveCount(0)
  await expect(page.getByText(new RegExp(`Projet « ${importedName} » importé`))).toBeVisible()
  await expect(page.getByText(importedName, { exact: true })).toBeVisible()
  // Maker : pas d'onglet « Ma classe » (réservé Classe & Pro).
  await expect((await openDashboardMenu(page)).getByRole('link', { name: 'Ma classe', exact: true })).toHaveCount(0)
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Mes projets', exact: true }).click()
  await expect(page.getByText('Feu tricolore')).toBeVisible()
  await page.getByRole('searchbox', { name: 'Rechercher dans mes projets' }).fill(importedName)
  const project = page.locator('article').filter({ hasText: importedName })
  await expect(page.getByText('Feu tricolore')).toHaveCount(0)
  await expect(project.getByRole('link', { name: 'Ouvrir' })).toHaveAttribute('href', /^\/editor\/\?projet=\d+$/)
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Factures', exact: true }).click()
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
  await expect(page.getByText(/Super admin/).first()).toBeVisible()
  // Le retrait du lien « Éditeur » ne vise que le dashboard client :
  // l'administration le conserve.
  await expect(page.locator('header').getByRole('link', { name: /éditeur/i }).first()).toBeVisible()
  await expect(page.getByText('Inscrits')).toBeVisible()
  await (await openDashboardMenu(page, true)).getByRole('button', { name: 'Journal d’audit' }).click()
  await expect(page.locator('[data-admin-tab=audit]').getByText('admin.designate', { exact: true }).first()).toBeVisible()
  await (await openDashboardMenu(page, true)).getByRole('button', { name: 'Super admins & rôles' }).click()
  await expect(page.getByText(/non révocable/).first()).toBeVisible()
})

test('E2E-SAAS-08: statut auth sans secret exposé', async ({ request }) => {
  const response = await request.get('api/auth/status')
  expect(response.ok()).toBeTruthy()
  const body = await response.json()
  expect(body.region).toBe('eu-west-3')
  expect(JSON.stringify(body)).not.toMatch(/secret|password/i)
})

// Lot 3 SaaS (SPEC-77) : Stripe/Abby en doubles dev local uniquement.
test('E2E-SAAS-09: upgrade Maker simulé puis facture Abby visible', async ({ page }) => {
  const email = `upgrade-${Date.now()}@exemple.fr`
  await page.goto('inscription')
  await page.getByLabel('Nom affiché').fill('Upgrade Test')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mot de passe').fill(devPassword('Eleve'))
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page.getByRole('heading', { name: 'Confirmez votre email' })).toBeVisible()
  await page.getByLabel('Code', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Confirmer mon compte' }).click()
  await login(page, email, devPassword('Eleve'))
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Mon abonnement', exact: true }).click()
  await expect(page.getByText(/paiement simulé/)).toBeVisible()
  // Case CGV + renonciation rétractation obligatoire avant le paiement.
  await expect(page.getByRole('button', { name: 'Passer à Maker' })).toBeDisabled()
  await page.getByLabel(/J'accepte les conditions générales/).check()
  await page.getByRole('button', { name: 'Passer à Maker' }).click()
  await expect(page.getByRole('heading', { name: 'Paiement confirmé' })).toBeVisible()
  await page.goto('dashboard')
  await expect(page.getByText('Plan Maker')).toBeVisible()
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Factures', exact: true }).click()
  await expect(page.getByText(/9,00 €/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'PDF' })).toBeVisible()
})

test('E2E-SAAS-10: webhook Stripe non signé rejeté', async ({ request }) => {
  const response = await request.post('api/stripe/webhook', {
    data: { type: 'invoice.paid', data: { object: { id: 'in_faux' } } },
  })
  expect([400, 503]).toContain(response.status())
})

test('E2E-SAAS-11: super admin voit paiements et revenus', async ({ page }) => {
  await login(page, 'nicolas@exemple.fr', devPassword('Owner'), true)
  // Propriétaire interne : Classe & Pro, onglet « Ma classe » présent.
  await expect(page.getByText(/Plan Classe & Pro · propriétaire/)).toBeVisible()
  await expect((await openDashboardMenu(page)).getByRole('link', { name: 'Ma classe', exact: true })).toBeVisible()
  // Mon abonnement garde l'apparence du visuel de référence en état
  // propriétaire : toggle, trois cartes d'offres, note et lien — sans
  // bouton payer ni portail Stripe.
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Mon abonnement', exact: true }).click()
  await expect(page.getByText(/propriétaire, abonnement interne gratuit, sans limites/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Mensuel' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Annuel/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Découverte' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Maker' })).toBeVisible()
  await expect(page.locator('section').filter({ has: page.getByRole('button', { name: 'Plan actuel — propriétaire' }) }).getByRole('heading', { name: 'Classe & Pro', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Plan actuel — propriétaire' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Passer à/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Gérer mon abonnement/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Gérer ma classe' })).toBeVisible()
  // Mon profil : sections Identité / Facturation / Adresse, champ
  // « Nom facturé » persisté après enregistrement et rechargement.
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Mon profil', exact: true }).click()
  await expect(page.getByText('Identité', { exact: true })).toBeVisible()
  await expect(page.getByText('Facturation', { exact: true })).toBeVisible()
  await expect(page.getByText('Adresse', { exact: true })).toBeVisible()
  await page.getByLabel(/Nom facturé/).fill('Studio Facturé Test')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Profil enregistré.')).toBeVisible()
  await page.reload()
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Mon profil', exact: true }).click()
  await expect(page.getByLabel(/Nom facturé/)).toHaveValue('Studio Facturé Test')
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Vue d’ensemble', exact: true }).click()
  await page.goto('admin')
  await expect(page.getByText('Revenus encaissés')).toBeVisible()
  await (await openDashboardMenu(page, true)).getByRole('button', { name: /Abonnements & paiements/ }).click()
  await expect(page.getByRole('heading', { name: 'Factures et avoirs', exact: true })).toBeVisible()
})

test('E2E-SAAS-12: home tarifs et page abonnements, plan présélectionné', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: /Commencez gratuitement/ })).toBeVisible()
  await expect(page.getByText('Le plus choisi', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /Annuel/ }).click()
  await expect(page.getByText('7,20 €').first()).toBeVisible()
  const menu = page.getByRole('button', { name: 'Ouvrir le menu' })
  if (await menu.isVisible()) await menu.click()
  await page.getByRole('link', { name: 'Tarifs' }).click()
  await expect(page).toHaveURL(/\/abonnements$/)
  await expect(page.getByRole('heading', { level: 1, name: /Commencez gratuitement/ })).toBeVisible()
  await page.getByRole('link', { name: 'Essayer 14 jours gratuitement' }).first().click()
  await expect(page).toHaveURL(/inscription\?plan=maker/)
})

test('E2E-SAAS-13: FAQ prix, un seul bloc ouvert, marker aligné, hauteurs indépendantes', async ({ page }) => {
  await page.goto('abonnements')
  await page.getByRole('heading', { name: 'Questions sur les prix' }).scrollIntoViewIfNeeded()
  const items = page.locator('details[name="faq-prix"]')
  await expect(items).toHaveCount(4)
  const summaries = items.locator('summary')
  // Marker à droite, centré verticalement sur la question.
  const summaryBox = await summaries.first().boundingBox()
  const markerBox = await summaries.first().locator('span[aria-hidden="true"]').boundingBox()
  expect(summaryBox).not.toBeNull(); expect(markerBox).not.toBeNull()
  expect(markerBox!.x).toBeGreaterThan(summaryBox!.x + summaryBox!.width / 2)
  expect(Math.abs((markerBox!.y + markerBox!.height / 2) - (summaryBox!.y + summaryBox!.height / 2))).toBeLessThan(2)
  // Ouverture du premier bloc : le voisin garde sa hauteur naturelle.
  const closedHeight = (await items.first().boundingBox())!.height
  const neighbourBefore = (await items.nth(1).boundingBox())!.height
  await summaries.first().click()
  const openedHeight = (await items.first().boundingBox())!.height
  const neighbourAfter = (await items.nth(1).boundingBox())!.height
  await expect(items.first().locator('p')).toContainText('le même abonnement au prorata')
  expect(openedHeight).toBeGreaterThan(closedHeight)
  expect(neighbourAfter).toBeCloseTo(neighbourBefore, 0)
  await summaries.nth(1).click()
  await expect(items.nth(1)).toHaveJSProperty('open', true)
  await expect(items.first()).toHaveJSProperty('open', false)
})

test('E2E-SAAS-14: dashboard et admin sans carte racine, contenu à la racine de la page', async ({ page }) => {
  await login(page, 'nicolas@exemple.fr', devPassword('Owner'), true)
  // Dashboard puis admin partagent le shell : ni header ni main ne doivent
  // former une carte englobante (bordure, radius, marges, largeur réduite).
  const viewport = page.viewportSize()!
  for (const route of ['dashboard', 'admin']) {
    await page.setViewportSize(viewport)
    await page.goto(route)
    const geometry = await page.evaluate(() => {
      const header = document.querySelector('header')!
      const main = document.querySelector('main')!
      const style = (el: Element) => {
        const cs = getComputedStyle(el)
        const box = el.getBoundingClientRect()
        return {
          x: box.x, width: box.width,
          borderTop: cs.borderTopWidth, borderLeft: cs.borderLeftWidth,
          borderRight: cs.borderRightWidth, borderBottom: cs.borderBottomWidth,
          radius: cs.borderTopLeftRadius,
          marginTop: cs.marginTop, marginBottom: cs.marginBottom,
          marginLeft: cs.marginLeft, marginRight: cs.marginRight,
        }
      }
      return { viewport: window.innerWidth, header: style(header), main: style(main) }
    })
    for (const part of [geometry.header, geometry.main]) {
      expect(part.x).toBe(0)
      expect(part.width).toBe(geometry.viewport)
      expect(part.radius).toBe('0px')
      expect(part.marginTop).toBe('0px')
      expect(part.marginBottom).toBe('0px')
      expect(part.marginLeft).toBe('0px')
      expect(part.marginRight).toBe('0px')
      expect(part.borderTop).toBe('0px')
      expect(part.borderLeft).toBe('0px')
      expect(part.borderRight).toBe('0px')
    }
    // Le main n'a aucune bordure ; seul le header garde son filet bas.
    expect(geometry.main.borderBottom).toBe('0px')
    expect(geometry.header.borderBottom).toBe('1px')
    // Un choix de thème explicite prévaut même sur un système sombre.
    await page.emulateMedia({ colorScheme: 'dark' })
    const shell = page.locator('[data-theme]').first()
    await shell.evaluate(node => node.setAttribute('data-theme', 'light'))
    await expect(page.locator('main')).toHaveCSS('background-color',
      'rgb(246, 248, 251)')
    await shell.evaluate(node => node.setAttribute('data-theme', 'system'))
    await expect(page.locator('main')).toHaveCSS('background-color',
      'rgb(10, 15, 30)')
    // Le lien de fin de page reste cliquable au-dessus de la barre fixe.
    await page.setViewportSize({ width: 390, height: 720 })
    const docs = page.locator('footer').getByRole('link', { name: /Documentation/ })
    await docs.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect(docs).toBeInViewport({ ratio: 1 })
    await docs.click({ trial: true })
  }
})

test('E2E-SAAS-15: lien Administration réservé au propriétaire uniquement', async ({ page }) => {
  const desktop = { width: 1440, height: 900 }
  const mobile = { width: 390, height: 640 }
  await page.setViewportSize(desktop)
  const menu = page.getByRole('navigation', { name: 'Sections de mon espace' })
  const openMenu = page.getByRole('button', { name: 'Ouvrir le menu' })
  const shortcuts = page.getByRole('navigation', { name: 'Sections principales' })
  const destinations = () => menu.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href')))
  // Propriétaire : lien visible dans la sidebar du dashboard, mène à /admin ;
  // retour par la vignette pseudo (plus de lien « Mon espace », 2026-12-18).
  await login(page, 'nicolas@exemple.fr', devPassword('Owner'), true)
  const adminLink = page.getByRole('link', { name: 'Administration', exact: true })
  await expect(adminLink).toBeVisible()
  await expect(adminLink).toHaveAttribute('href', '/admin')
  const ownerLinks = await destinations()
  await page.setViewportSize(mobile)
  await expect(shortcuts.getByRole('link', { name: 'Ma classe' })).toBeVisible()
  await openMenu.click()
  expect(await destinations()).toEqual(ownerLinks)
  // Le dernier lien reste accessible dans le panneau défilant.
  await adminLink.click()
  await expect(page).toHaveURL(/\/admin(?:[/?#]|$)/)
  await page.setViewportSize(desktop)
  await expect(page.getByText(/Super admin/).first()).toBeVisible()
  await expect(page.locator('header').getByRole('link', { name: 'Mon espace' })).toHaveCount(0)
  await page.locator('header').getByRole('link', { name: 'Nicolas Choquet' }).click()
  await expect(page.getByRole('heading', { name: 'Mon espace client' })).toBeVisible()
  await page.getByRole('button', { name: 'Se déconnecter' }).click()
  await expect(page.getByRole('heading', { name: /Connexion|Se connecter/ })).toBeVisible()
  // Cliente Maker : aucun lien Administration.
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  await expect(page.getByRole('link', { name: 'Administration', exact: true })).toHaveCount(0)
  const makerLinks = await destinations()
  await page.setViewportSize(mobile)
  await expect(page.locator('[data-dashboard-content]')).toHaveCSS('width', '358px')
  await openMenu.click()
  expect(await destinations()).toEqual(makerLinks)
  await expect(page.getByRole('link', { name: /Administration|Ma classe|Projets par classe/ })).toHaveCount(0)
  await menu.getByRole('link', { name: 'Factures' }).click()
  await expect(page).toHaveURL(/\/dashboard\/factures$/)
  await expect(menu).toBeHidden()
  await shortcuts.getByRole('link', { name: 'Mon abonnement' }).click()
  await expect(page).toHaveURL(/\/dashboard\/abonnement$/)
  await page.setViewportSize(desktop)
  await page.getByRole('button', { name: 'Se déconnecter' }).click()
  // Rôles support et finance : aucun lien Administration non plus.
  for (const [email, label] of [['support@exemple.fr', 'Support'], ['finance@exemple.fr', 'Finance']] as const) {
    await login(page, email, devPassword(label), true)
    await expect(page.getByRole('link', { name: 'Administration', exact: true })).toHaveCount(0)
    await page.getByRole('button', { name: 'Se déconnecter' }).click()
  }
})

test('E2E-SAAS-16: vignette display name vers le profil, déconnexion en icône', async ({ page }) => {
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  // Le lien de profil garde le nom complet accessible sur écran compact.
  const chip = page.getByRole('link', { name: 'Marie Dupont' })
  await expect(chip).toBeVisible()
  await expect(chip).toHaveAttribute('href', '/dashboard/profil')
  await expect(chip).toContainText('MD')
  await expect(page.locator('header')).toContainText('marie@exemple.fr')
  const logoutIcon = page.getByRole('button', { name: 'Se déconnecter' })
  await expect(logoutIcon).toBeVisible()
  await expect(logoutIcon).toHaveText('')
  await expect(logoutIcon.locator('svg')).toBeVisible()
  // Clic sur la vignette : redirection vers Mon profil.
  await chip.click()
  await expect(page.getByRole('heading', { name: 'Mon profil' })).toBeVisible()
  // Clic sur l'icône : déconnexion, sans passer par le profil.
  await page.getByRole('button', { name: 'Se déconnecter' }).click()
  await expect(page.getByRole('heading', { name: /Connexion|Se connecter/ })).toBeVisible()
})

// Phase vendable (SPEC-79/80) : éditeur cloud, import local, légal, parcours complet.
test('E2E-SAAS-17: éditeur connecté, projets cloud retrouvés et ouverts, indicateur synchro', async ({ page }) => {
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  // Indicateur cloud dans la barre de mode, état enregistré (compte Maker).
  await expect(page.locator('[data-cloud-state="enregistre"]')).toBeVisible()
  await page.locator('[data-cloud-state]').click()
  await expect(page.getByRole('dialog', { name: /Mes projets/ })).toBeVisible()
  // Les projets cloud du compte sont listés dans l'éditeur.
  await expect(page.getByLabel('Projets cloud du compte').getByText('Feu tricolore')).toBeVisible()
  await expect(page.getByLabel('Projets cloud du compte').getByText('Distributeur croquettes')).toBeVisible()
  // Ouverture d'un projet cloud : il devient actif et synchronisé.
  await page.getByLabel('Projets cloud du compte').getByRole('button', { name: 'Ouvrir' }).first().click()
  await expect(page.getByText('Projet cloud ouvert.')).toBeVisible()
  await expect(page.locator('[data-cloud-state="enregistre"]')).toBeVisible()
})

test('E2E-SAAS-18: première connexion, import des projets locaux proposé sans perte', async ({ page }) => {
  // Déconnecté = démo : un projet local existe dans ce navigateur.
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  await expect(page.locator('[data-cloud-state="demo"]')).toBeVisible()
  // Inscription + connexion (plan Découverte, limite 3).
  const email = `import-${Date.now()}@exemple.fr`
  await page.goto('inscription')
  await fillStable(page, 'Nom affiché', 'Import Test')
  await fillStable(page, 'Email', email)
  await fillStable(page, 'Mot de passe', devPassword('Eleve'))
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page.getByRole('heading', { name: 'Confirmez votre email' })).toBeVisible()
  await page.getByLabel('Code', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Confirmer mon compte' }).click()
  await login(page, email, devPassword('Eleve'))
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  await page.locator('[data-cloud-state]').click()
  await expect(page.getByLabel('Importer vos projets locaux')).toBeVisible()
  await page.locator('#cloud-import-confirm').click()
  await expect(page.getByText(/projet\(s\) importé\(s\) dans le cloud/)).toBeVisible()
  // Le projet local est toujours là, désormais marqué Cloud.
  await expect(page.getByLabel('Projets enregistrés').getByText('Mon projet')).toBeVisible()
  await expect(page.getByLabel('Projets cloud du compte').getByText('Mon projet')).toBeVisible()
})

test('E2E-SAAS-19: pages légales brouillon et liens footer', async ({ page }) => {
  await page.goto('./')
  for (const [link, heading] of [['Mentions légales', 'Mentions légales'], ['CGV / CGU', /Conditions générales/], ['Confidentialité', 'Politique de confidentialité']] as const) {
    await page.getByRole('link', { name: link }).first().click()
    await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible()
    await expect(page.getByText(/Brouillon à relire/)).toBeVisible()
    await expect(page.getByText(/À COMPLÉTER/).first()).toBeVisible()
    await page.goto('./')
  }
  await page.goto('cgv')
  await expect(page.getByText(/L221-28/)).toBeVisible()
  await expect(page.getByText(/renoncez expressément/)).toBeVisible()
})

test('E2E-SAAS-20: parcours vente complet en doubles dev, inscription plan présélectionné vers facture', async ({ page }) => {
  const email = `vente-${Date.now()}@exemple.fr`
  await page.goto('abonnements')
  await page.getByRole('link', { name: 'Essayer 14 jours gratuitement' }).first().click()
  await expect(page).toHaveURL(/inscription\?plan=maker/)
  // Attendre l'hydratation : remplir avant réinitialise les champs Vue.
  await page.waitForLoadState('networkidle')
  await fillStable(page, 'Nom affiché', 'Vente Test')
  await fillStable(page, 'Email', email)
  await fillStable(page, 'Mot de passe', devPassword('Eleve'))
  await submitUntil(page, 'Créer mon compte', 'Confirmez votre email', async () => {
    await fillStable(page, 'Nom affiché', 'Vente Test')
    await fillStable(page, 'Email', email)
    await fillStable(page, 'Mot de passe', devPassword('Eleve'))
  })
  await page.getByLabel('Code', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Confirmer mon compte' }).click()
  // Avec un plan présélectionné, la connexion ouvre le récapitulatif de commande.
  await page.waitForLoadState('networkidle')
  await submitUntil(page, 'Se connecter', 'Choisir / changer d’offre', async () => {
    await fillStable(page, 'Email', email)
    await fillStable(page, 'Mot de passe', devPassword('Eleve'))
  })
  await expect(page.getByRole('heading', { name: 'Résumé de la commande' })).toBeVisible()
  await expect(page.getByRole('radio', { name: /^Maker/ })).toBeChecked()
  await expect(page.getByText(/paiement simulé/)).toBeVisible()
  await page.getByLabel(/J'accepte les conditions générales/).check()
  await page.getByRole('button', { name: 'Passer à Maker' }).click()
  await expect(page.getByRole('heading', { name: 'Paiement confirmé' })).toBeVisible()
  await page.goto('dashboard')
  await expect(page.getByText('Plan Maker')).toBeVisible()
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Factures', exact: true }).click()
  await expect(page.getByText(/9,00 €/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'PDF' })).toBeVisible()
  // Le plan synchronisé débloque le cloud illimité dans l'éditeur.
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  await expect(page.locator('[data-cloud-state="enregistre"]')).toBeVisible()
})

// ADR-0033 : prix Stripe sélectionnés en dropdown par le propriétaire seul
// (double Stripe dev), reflétés home/abonnements/dashboard/Checkout, audit.
test('E2E-SAAS-21: propriétaire sélectionne les prix Stripe en dropdown et règle l’essai, non-propriétaires refusés', async ({ page, browser }) => {
  await login(page, 'nicolas@exemple.fr', devPassword('Owner'), true)
  const req = page.request
  const initial = await (await req.get('api/pricing')).json()
  const maker = initial.plans.find((p: any) => p.code === 'maker')
  expect(initial.pricesIncludeTax).toBe(true)
  try {
    // Désigner finance + support pour prouver le refus serveur par rôle.
    const users = (await (await req.get('api/admin/users')).json()).users
    for (const [email, role] of [['finance@exemple.fr', 'finance'], ['support@exemple.fr', 'support']] as const) {
      const u = users.find((x: any) => x.email === email)
      await req.post('api/admin/admins', { data: { userId: u.id, role } })
    }
    const plansRes = await (await req.get('api/admin/plans')).json()
    const makerRow = plansRes.plans.find((p: any) => p.code === 'maker')
    // Catalogue Stripe (double dev) listé pour les dropdowns + lien dashboard.
    expect(plansRes.stripe.dashboardUrl).toBe('https://dashboard.stripe.com/test/products')
    expect(plansRes.stripe.prices.some((pr: any) => pr.id === 'price_dev_maker_monthly_1200')).toBe(true)
    // UI administration : dropdowns par plan/période + lien Stripe nouvel onglet.
    await page.goto('admin')
    await (await openDashboardMenu(page, true)).getByRole('button', { name: 'Plans & prix' }).click()
    await expect(page.getByLabel('Prix Stripe mensuel Maker')).toBeVisible()
    await expect(page.getByLabel('Prix Stripe annuel Classe & Pro')).toBeVisible()
    const stripeLink = page.locator('[data-stripe-products-link]')
    await expect(stripeLink).toHaveAttribute('href', 'https://dashboard.stripe.com/test/products')
    await expect(stripeLink).toHaveAttribute('target', '_blank')
    await page.getByLabel('Prix Stripe mensuel Maker').selectOption('price_dev_maker_monthly_1200')
    await page.getByLabel('Prix Stripe annuel Maker').selectOption('price_dev_maker_yearly_11520')
    await page.locator('form', { hasText: 'Maker' }).first().getByRole('button', { name: 'Enregistrer les modifications' }).click()
    await expect(page.getByText(/prix Stripe sélectionnés reflétés partout/)).toBeVisible()
    // Saisie libre supprimée, prix archivé/inconnu et mauvaise période refusés.
    const free = await req.patch(`api/admin/plans/${makerRow.id}`, { data: { priceMonthlyCents: 100 } })
    expect(free.status()).toBe(400)
    const archived = await req.patch(`api/admin/plans/${makerRow.id}`, { data: { stripePriceMonthlyId: 'price_archive_inconnu' } })
    expect(archived.status()).toBe(400)
    const wrongPeriod = await req.patch(`api/admin/plans/${makerRow.id}`, { data: { stripePriceMonthlyId: 'price_dev_maker_yearly' } })
    expect(wrongPeriod.status()).toBe(400)
    const put = await req.put('api/admin/settings', { data: { trialDays: 21 } })
    expect(put.ok()).toBeTruthy()
    expect((await put.json()).pricing).toMatchObject({ trialDays: 21, trialSource: 'base' })

    // Reflets publics : API, home, page abonnements.
    const pricing = await (await req.get('api/pricing')).json()
    expect(pricing.trialDays).toBe(21)
    expect(pricing.plans.find((p: any) => p.code === 'maker').priceMonthlyCents).toBe(1200)
    await page.goto('./#tarifs')
    await expect(page.getByText('12 €').first()).toBeVisible()
    await expect(page.getByText(/21 jours/).first()).toBeVisible()
    await page.goto('abonnements')
    await expect(page.getByText('12 €').first()).toBeVisible()

    // Audit : les deux changements sont journalisés.
    const audit = (await (await req.get('api/admin/audit')).json()).entries
    expect(audit.some((e: any) => e.action === 'plan.price.update')).toBe(true)
    expect(audit.some((e: any) => e.action === 'settings.update')).toBe(true)

    // Refus serveur : finance, support, cliente.
    for (const [email, password, totp] of [
      ['finance@exemple.fr', devPassword('Finance'), true],
      ['support@exemple.fr', devPassword('Support'), true],
      ['marie@exemple.fr', devPassword('Maker'), false],
    ] as const) {
      const ctx = await browser.newContext()
      const p2 = await ctx.newPage()
      await login(p2, email, password, totp)
      const r1 = await p2.request.patch(`api/admin/plans/${makerRow.id}`, { data: { stripePriceMonthlyId: 'price_dev_maker_monthly' } })
      expect(r1.status(), email).toBe(403)
      const r2 = await p2.request.put('api/admin/settings', { data: { trialDays: 3 } })
      expect(r2.status(), email).toBe(403)
      if (email === 'marie@exemple.fr') {
        // Dashboard reflète prix et essai paramétrés ; Marie est déjà
        // Maker : un second Checkout du même plan est refusé (409).
        const sub = await (await p2.request.get('api/me/subscription')).json()
        expect(sub.trialDays).toBe(21)
        expect(sub.plans.find((p: any) => p.code === 'maker').priceMonthlyCents).toBe(1200)
        const samePlan = await p2.request.post('api/me/billing/checkout', { data: { acceptCgv: true, planCode: 'maker', period: 'mensuel' } })
        expect(samePlan.status()).toBe(409)
        // Checkout dev d'un compte frais : prix sélectionné + essai accordé.
        const fresh = await browser.newContext()
        const p3 = await fresh.newPage()
        const freshEmail = `prix-essai-${Date.now()}@exemple.fr`
        await p3.goto('inscription')
        await fillStable(p3, 'Nom affiché', 'Prix Essai')
        await fillStable(p3, 'Email', freshEmail)
        await fillStable(p3, 'Mot de passe', devPassword('Eleve'))
        await p3.getByRole('button', { name: 'Créer mon compte' }).click()
        await expect(p3.getByRole('heading', { name: 'Confirmez votre email' })).toBeVisible()
        await p3.getByLabel('Code', { exact: true }).fill('123456')
        await p3.getByRole('button', { name: 'Confirmer mon compte' }).click()
        await login(p3, freshEmail, devPassword('Eleve'))
        const checkout = await p3.request.post('api/me/billing/checkout', { data: { acceptCgv: true, planCode: 'maker', period: 'mensuel' } })
        expect(checkout.ok()).toBeTruthy()
        const after = await (await p3.request.get('api/me/subscription')).json()
        expect(after.subscription.status).toBe('essai')
        const invoices = (await (await p3.request.get('api/me/invoices')).json()).invoices
        expect(invoices.some((i: any) => i.amountCents === 1200)).toBe(true)
        await fresh.close()
      }
      await ctx.close()
    }
  } finally {
    // Restaurer prix et essai initiaux pour les autres parcours.
    const plans = (await (await req.get('api/admin/plans')).json()).plans
    const makerRow = plans.find((p: any) => p.code === 'maker')
    await req.patch(`api/admin/plans/${makerRow.id}`, { data: { stripePriceMonthlyId: 'price_dev_maker_monthly', stripePriceYearlyId: 'price_dev_maker_yearly' } })
    await req.put('api/admin/settings', { data: { trialDays: initial.trialDays } })
  }
})

// Démo/droits par plan (demande Nicolas 2026-12-17) : déconnecté = démo
// systématique, connecté = droits du plan réel.
test('E2E-SAAS-22: home déconnectée sans mention sans compte, CTA en-tête connexion, CTA page et câblage vers la démo', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('body')).not.toContainText(/sans compte/i)
  const menu = page.getByRole('button', { name: 'Ouvrir le menu' })
  if (await menu.isVisible()) await menu.click()
  await expect(page.locator('header').getByRole('link', { name: 'Se connecter' }))
    .toHaveAttribute('href', /\/connexion$/)
  await expect(page.locator('header a[href="/connexion"]', { hasText: 'Essayer gratuitement' }))
    .toHaveAttribute('href', /\/connexion$/)
  await expect(page.getByRole('main').getByRole('link', { name: 'Essayer gratuitement' }))
    .toHaveAttribute('href', /\/editor\/\?demo=1$/)
  await expect(page.getByRole('link', { name: 'Voir le câblage' }))
    .toHaveAttribute('href', /\/editor\/\?demo=1&mode=wiring$/)
  await expect(page.getByRole('link', { name: /Ouvrir l’éditeur de câblage/ }))
    .toHaveAttribute('href', /\/editor\/\?demo=1&mode=wiring$/)
  // Accès direct éditeur déconnecté : démo aussi, sans passer par la home.
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  await expect(page.locator('[data-editor-access="demo"]')).toBeVisible()
  await expect(page.getByText(/Compilation et téléversement désactivés/)).toBeVisible()
  await expect(page.locator('#btn-compile')).toBeDisabled()
  await expect(page.locator('#btn-usb')).toBeDisabled()
  await expect(page.locator('[data-cloud-state="demo"]')).toBeVisible()
})

test('E2E-SAAS-23: home connectée vignette profil, Découverte compile mais import et partage refusés', async ({ page }) => {
  const email = `demo-plan-${Date.now()}@exemple.fr`
  await page.goto('inscription')
  await fillStable(page, 'Nom affiché', 'Plan Test')
  await fillStable(page, 'Email', email)
  await fillStable(page, 'Mot de passe', devPassword('Eleve'))
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page.getByRole('heading', { name: 'Confirmez votre email' })).toBeVisible()
  await page.getByLabel('Code', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Confirmer mon compte' }).click()
  await login(page, email, devPassword('Eleve'))
  // Session serveur : droits Découverte explicites.
  const session = await (await page.request.get('api/auth/session')).json()
  expect(session.plan.code).toBe('decouverte')
  expect(session.editor).toMatchObject({ kind: 'decouverte', compile: true, upload: true, cloud: true, importSketch: false, sharing: false, classes: false })
  // Home connectée : vignette profil/déconnexion, plus de CTA en-tête.
  await page.goto('./')
  const chip = page.locator('header').getByRole('link', { name: 'Plan Test' })
  await expect(chip).toBeVisible()
  await expect(chip).toHaveAttribute('href', /\/dashboard\/profil$/)
  await expect(page.locator('header').getByRole('button', { name: 'Se déconnecter' })).toBeVisible()
  await expect(page.locator('header').getByRole('link', { name: /Essayer gratuitement/ })).toHaveCount(0)
  // Home connectée (demande Nicolas 2026-12-18) : bouton hero « Créer un
  // projet » vers le formulaire de création du dashboard, « Voir le
  // câblage » absent, section branchements conservée.
  await expect(page.getByRole('main').getByRole('link', { name: 'Essayer gratuitement' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Voir le câblage' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Ouvrir l’éditeur de câblage/ }))
    .toHaveAttribute('href', /\/editor\/\?demo=1&mode=wiring$/)
  const createProject = page.getByRole('main').getByRole('link', { name: 'Créer un projet' })
  await expect(createProject).toHaveAttribute('href', /\/dashboard\/projets\?nouveau=1$/)
  await createProject.click()
  await expect(page).toHaveURL(/\/dashboard\/projets$/)
  await expect(page.getByPlaceholder('Nom du nouveau projet')).toBeFocused()
  // Éditeur connecté Découverte : compilation/téléversement actifs, pas de bandeau démo.
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
  await expect(page.locator('[data-editor-access="decouverte"]')).toBeVisible()
  await expect(page.locator('#btn-compile')).toBeEnabled()
  await expect(page.locator('#btn-usb')).toBeEnabled()
  // Partage refusé côté serveur en Découverte.
  const created = await (await page.request.post('api/me/projects', { data: { name: 'Partage test' } })).json()
  const share = await page.request.patch(`api/me/projects/${created.project.id}`, { data: { visibility: 'partage_lecture' } })
  expect(share.status()).toBe(403)
})


// Redirection post-connexion (demande Nicolas 2026-12-17) : la destination
// finale voyage dans l'URL et est utilisée après reconnexion.
test('E2E-SAAS-24: page protégée déconnecté, destination préservée après connexion et inscription', async ({ page }) => {
  // Ancienne URL ?onglet=profil : migrée vers la page canonique
  // /dashboard/profil, destination préservée dans le redirect (SPEC-89).
  await page.goto('dashboard?onglet=profil')
  // Redirection serveur (SPEC-91) : le Location est encodé %2F, le
  // routeur client normalise ensuite l'URL affichée ; la destination
  // préservée est la même dans les deux formes.
  await expect(page).toHaveURL(/\/connexion\?redirect=(%2F|\/)dashboard(%2F|\/)profil$/)
  await fillStable(page, 'Email', 'marie@exemple.fr')
  await fillStable(page, 'Mot de passe', devPassword('Maker'))
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/dashboard\/profil$/)
  await expect(page.getByRole('heading', { name: 'Mon espace client' })).toBeVisible()
  // Destination externe rejetée : repli dashboard, jamais hors du site.
  await page.context().clearCookies()
  await page.goto('connexion?redirect=https%3A%2F%2Fevil.example%2Fphishing')
  await fillStable(page, 'Email', 'marie@exemple.fr')
  await fillStable(page, 'Mot de passe', devPassword('Maker'))
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/dashboard\/vue-ensemble$/)
})

// Home/tarifs + essai unique (demande Nicolas 2026-12-18).
test('E2E-SAAS-25: nav sans Mon espace, plan actuel désactivé, essai non redonné au changement de plan', async ({ page }) => {
  const email = `essai-unique-${Date.now()}@exemple.fr`
  await page.goto('inscription')
  await fillStable(page, 'Nom affiché', 'Essai Unique')
  await fillStable(page, 'Email', email)
  await fillStable(page, 'Mot de passe', devPassword('Eleve'))
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page.getByRole('heading', { name: 'Confirmez votre email' })).toBeVisible()
  await page.getByLabel('Code', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Confirmer mon compte' }).click()
  await login(page, email, devPassword('Eleve'))
  // Premier Checkout payant (double dev) : essai accordé et consommé.
  const pricing = await (await page.request.get('api/pricing')).json()
  expect(pricing.trialDays).toBeGreaterThan(0)
  expect(pricing.plans[0]).toMatchObject({ code: 'decouverte', maxCloudProjects: 3 })
  const checkout = await page.request.post('api/me/billing/checkout', { data: { acceptCgv: true, planCode: 'maker', period: 'mensuel' } })
  expect(checkout.ok()).toBeTruthy()
  let sub = await (await page.request.get('api/me/subscription')).json()
  expect(sub.plan.code).toBe('maker')
  expect(sub.subscription.status).toBe('essai')
  expect(sub.trial).toMatchObject({ eligible: false, consumed: true, planCode: 'maker' })
  expect(sub.trialEligible).toBe(false)
  // Même plan : Checkout refusé serveur.
  const same = await page.request.post('api/me/billing/checkout', { data: { acceptCgv: true, planCode: 'maker', period: 'mensuel' } })
  expect(same.status()).toBe(409)
  // Home connectée : pas de « Mon espace », Maker « Plan actuel » désactivé,
  // aucun essai promis, comparatif fusionné (pas de tableau séparé).
  await page.goto('./')
  await expect(page.locator('header').getByRole('link', { name: 'Essai Unique' })).toBeVisible()
  await expect(page.locator('header').getByRole('link', { name: 'Mon espace' })).toHaveCount(0)
  const tarifs = page.locator('#tarifs')
  await expect(tarifs.getByRole('button', { name: 'Plan actuel', exact: true })).toBeDisabled()
  await expect(tarifs.getByText(/Essayer \d+ jours gratuitement/)).toHaveCount(0)
  await expect(tarifs.getByText('Comparatif détaillé')).toHaveCount(1)
  await expect(tarifs.getByText('3 projets cloud synchronisés')).toBeVisible()
  await expect(tarifs.getByText(/Changement immédiat avec prorata Stripe · sans nouvel essai/).first()).toBeVisible()
  await expect(tarifs.getByRole('link', { name: 'Changer pour Classe & Pro' })).toBeVisible()
  // /abonnements : même section, même état.
  await page.goto('abonnements')
  await expect(page.locator('#tarifs').getByRole('button', { name: 'Plan actuel', exact: true })).toBeDisabled()
  // Changement de plan payant pendant l'essai (ADR-0036) : même
  // abonnement mis à jour, aucun second Checkout, aucun nouvel essai,
  // fin d'essai en cours inchangée.
  const trialEndsAt = sub.subscription.trialEndsAt
  const stripeSubscriptionId = sub.subscription.stripeSubscriptionId
  const change = await page.request.post('api/me/billing/checkout', { data: { acceptCgv: true, planCode: 'classe_pro', period: 'mensuel' } })
  expect(change.ok()).toBeTruthy()
  const changeBody = await change.json()
  expect(changeBody).toMatchObject({ changed: true, planCode: 'classe_pro', trialing: true })
  expect(changeBody.url).toBeUndefined()
  sub = await (await page.request.get('api/me/subscription')).json()
  expect(sub.plan.code).toBe('classe_pro')
  expect(sub.subscription.status).toBe('essai')
  expect(sub.subscription.trialEndsAt).toBe(trialEndsAt)
  expect(sub.subscription.stripeSubscriptionId).toBe(stripeSubscriptionId)
  expect(sub.trialEligible).toBe(false)
  // Même plan + même période : refusé ; autre période : autorisé.
  const sameExact = await page.request.post('api/me/billing/checkout', { data: { acceptCgv: true, planCode: 'classe_pro', period: 'mensuel' } })
  expect(sameExact.status()).toBe(409)
  const yearly = await page.request.post('api/me/billing/checkout', { data: { acceptCgv: true, planCode: 'classe_pro', period: 'annuel' } })
  expect(yearly.ok()).toBeTruthy()
  sub = await (await page.request.get('api/me/subscription')).json()
  expect(sub.subscription).toMatchObject({ status: 'essai', billingPeriod: 'annuel', stripeSubscriptionId })
  expect(sub.subscription.trialEndsAt).toBe(trialEndsAt)
})

// ADR-0036 : Marie (Maker actif) change de plan/période sur le même
// abonnement, prorata annoncé en confirmation, upgrade facturé,
// downgrade crédité sans facture négative, état restauré en fin de test.
test('E2E-SAAS-26: changement de plan immédiat avec prorata, jamais de second abonnement', async ({ page }) => {
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  const req = page.request
  let sub = await (await req.get('api/me/subscription')).json()
  expect(sub.plan.code).toBe('maker')
  expect(sub.subscription.status).toBe('actif')
  const invoicesBefore = (await (await req.get('api/me/invoices')).json()).invoices
  // Aperçu : estimation positive honnête pour l'upgrade même intervalle.
  const preview = await (await req.post('api/me/billing/plan-change/preview', { data: { acceptCgv: true, planCode: 'classe_pro', period: 'mensuel' } })).json()
  expect(preview).toMatchObject({ mode: 'change', trialing: false })
  expect(preview.estimateCents).toBeGreaterThan(0)
  expect(preview.estimateCents).toBeLessThanOrEqual(1000)
  // UI dashboard : confirmation avec prorata avant tout changement.
  await page.goto('dashboard?onglet=abonnement')
  await expect(page).toHaveURL(/\/dashboard\/abonnement$/)
  await page.getByLabel(/J'accepte les conditions générales/).check()
  await page.getByRole('button', { name: 'Changer pour Classe & Pro' }).click()
  await expect(page.getByText(/Changement immédiat pour Classe & Pro.*prorata seront facturés tout de suite/)).toBeVisible()
  await page.getByRole('button', { name: 'Confirmer le changement' }).click()
  await expect(page.getByText(/Plan changé immédiatement pour Classe & Pro : prorata de .* facturé tout de suite/)).toBeVisible()
  sub = await (await req.get('api/me/subscription')).json()
  expect(sub.plan.code).toBe('classe_pro')
  expect(sub.subscription.status).toBe('actif')
  const stripeSubscriptionId = sub.subscription.stripeSubscriptionId
  expect(stripeSubscriptionId).toBeTruthy()
  let invoices = (await (await req.get('api/me/invoices')).json()).invoices
  expect(invoices.length).toBe(invoicesBefore.length + 1)
  expect(invoices.some((i: any) => i.amountCents > 0 && i.amountCents <= 1000 && i.abbyInvoiceId)).toBe(true)
  // Downgrade : même abonnement, prorata crédité, aucune facture négative.
  const down = await (await req.post('api/me/billing/checkout', { data: { acceptCgv: true, planCode: 'maker', period: 'mensuel' } })).json()
  expect(down).toMatchObject({ changed: true, planCode: 'maker' })
  expect(down.prorationCents).toBeLessThan(0)
  sub = await (await req.get('api/me/subscription')).json()
  expect(sub.plan.code).toBe('maker')
  expect(sub.subscription.stripeSubscriptionId).toBe(stripeSubscriptionId)
  invoices = (await (await req.get('api/me/invoices')).json()).invoices
  expect(invoices.every((i: any) => i.amountCents > 0)).toBe(true)
  // Mensuel -> annuel puis retour : même abonnement, pas de chiffre
  // inventé à l'aperçu (changement d'intervalle).
  const previewYearly = await (await req.post('api/me/billing/plan-change/preview', { data: { acceptCgv: true, planCode: 'maker', period: 'annuel' } })).json()
  expect(previewYearly).toMatchObject({ mode: 'change', estimateCents: null })
  const yearly = await (await req.post('api/me/billing/checkout', { data: { acceptCgv: true, planCode: 'maker', period: 'annuel' } })).json()
  expect(yearly).toMatchObject({ changed: true, period: 'annuel' })
  sub = await (await req.get('api/me/subscription')).json()
  expect(sub.subscription).toMatchObject({ billingPeriod: 'annuel', stripeSubscriptionId })
  const back = await (await req.post('api/me/billing/checkout', { data: { acceptCgv: true, planCode: 'maker', period: 'mensuel' } })).json()
  expect(back).toMatchObject({ changed: true, period: 'mensuel' })
  sub = await (await req.get('api/me/subscription')).json()
  expect(sub.plan.code).toBe('maker')
  expect(sub.subscription).toMatchObject({ status: 'actif', billingPeriod: 'mensuel', stripeSubscriptionId })
  // Même plan + même période : refus propre, aperçu inclus.
  const same = await req.post('api/me/billing/checkout', { data: { acceptCgv: true, planCode: 'maker', period: 'mensuel' } })
  expect(same.status()).toBe(409)
})

// SPEC-81 (demande Nicolas 2026-12-18) : session à plusieurs de bout
// en bout, enseignant propriétaire -> élève Découverte -> projet de
// classe au-delà du quota personnel -> désactivation.
test('E2E-SAAS-27: session de classe, code enseignant, projet élève dans Projets par classe, désactivation', async ({ page, browser }) => {
  test.setTimeout(120_000)
  const suffix = Date.now()
  const className = `Classe E2E ${suffix}`
  const projectName = `Projet session ${suffix}`
  await login(page, 'nicolas@exemple.fr', devPassword('Owner'), true)
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Ma classe', exact: true }).click()
  await page.getByPlaceholder('Nom de la classe').fill(className)
  await page.getByRole('button', { name: 'Créer la classe' }).click()
  await expect(page.getByRole('heading', { name: className })).toBeVisible()
  const classCard = page.locator('article').filter({ hasText: className })
  await classCard.getByRole('button', { name: 'Générer un code de session' }).click()
  await expect(classCard.getByText(/Code à fournir à vos élèves/)).toBeVisible()
  const code = (await classCard.locator('strong').filter({ hasText: /[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}/ }).first().innerText()).trim()
  expect(code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/)
  await expect((await openDashboardMenu(page)).getByRole('link', { name: 'Projets par classe', exact: true })).toBeVisible()

  const studentContext = await browser.newContext()
  const student = await studentContext.newPage()
  const email = `eleve-session-${suffix}@exemple.fr`
  await student.goto('inscription')
  await student.getByLabel('Nom affiché').fill('Élève Session')
  await student.getByLabel('Email').fill(email)
  await student.getByLabel('Mot de passe').fill(devPassword('Eleve'))
  await student.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(student.getByRole('heading', { name: 'Confirmez votre email' })).toBeVisible()
  await student.getByLabel('Code', { exact: true }).fill('123456')
  await student.getByRole('button', { name: 'Confirmer mon compte' }).click()
  await login(student, email, devPassword('Eleve'))
  await expect(student.getByText('Plan Découverte')).toBeVisible()
  await expect((await openDashboardMenu(student)).getByRole('link', { name: 'Ma classe', exact: true })).toHaveCount(0)
  await expect((await openDashboardMenu(student)).getByRole('link', { name: 'Projets par classe', exact: true })).toHaveCount(0)
  // Quota personnel Découverte déjà plein (3) avant la session.
  for (let i = 1; i <= 3; i++) {
    const res = await student.request.post('api/me/projects', { data: { name: `Personnel ${suffix}-${i}` } })
    expect(res.ok()).toBeTruthy()
  }
  const refused = await student.request.post('api/me/projects', { data: { name: 'Personnel de trop' } })
  expect(refused.status()).toBe(403)
  await student.reload()
  await student.getByRole('button', { name: 'Rejoindre une session à plusieurs' }).click()
  await fillStable(student, /Code fourni par l'enseignant/, 'ZZZZ-ZZZZ-ZZZZ')
  await student.getByRole('button', { name: 'Rejoindre la session' }).click()
  await expect(student.getByText(/Code invalide/)).toBeVisible()
  await fillStable(student, /Code fourni par l'enseignant/, code.toLowerCase())
  await student.getByRole('button', { name: 'Rejoindre la session' }).click()
  await expect(student.getByText(new RegExp(`Session active : ${className}`))).toBeVisible()
  await (await openDashboardMenu(student)).getByRole('link', { name: 'Mes projets', exact: true }).click()
  await expect(student.getByText(/Session à plusieurs active/)).toBeVisible()
  const creation = student.getByRole('button', { name: '+ Nouveau projet' })
  if (await creation.getAttribute('aria-expanded') === 'false') await creation.click()
  await student.getByPlaceholder('Nom du nouveau projet').fill(projectName)
  await student.getByRole('button', { name: 'Créer', exact: true }).click()
  await expect(student.getByText(/Projet créé dans la classe/)).toBeVisible()
  await expect(student.getByText(projectName, { exact: true })).toBeVisible()
  await expect(student.getByText(`Classe : ${className}`)).toBeVisible()
  // Cloisonnement : l'élève ne voit ni les classes ni les projets de classe.
  expect((await student.request.get('api/me/classes')).status()).toBe(403)
  expect((await student.request.get('api/me/class-projects')).status()).toBe(403)

  await page.reload()
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Projets par classe', exact: true }).click()
  await expect(page.getByRole('heading', { name: new RegExp(className) })).toBeVisible()
  const classProjects = page.getByRole('region', { name: 'Projets de ' + className, exact: true })
  await expect(classProjects.getByText(projectName, { exact: true })).toBeVisible()
  await expect(classProjects.getByText('par Élève Session')).toBeVisible()
  await classProjects.getByRole('button', { name: 'Consulter' }).click()
  await expect(page.getByText(/Consultation en lecture seule/)).toBeVisible()
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Ma classe', exact: true }).click()
  const teacherCard = page.locator('article').filter({ hasText: className })
  await expect(teacherCard.getByText('Élève Session')).toBeVisible()
  await teacherCard.getByRole('button', { name: 'Désactiver la session' }).click()
  await expect(teacherCard.getByText(/Session désactivée/)).toBeVisible()

  await student.reload()
  // Refresh sur la page Mes projets (SPEC-89) : on y reste, puis la
  // Vue d’ensemble montre la session désactivée.
  await expect(student).toHaveURL(/\/dashboard\/projets$/)
  await (await openDashboardMenu(student)).getByRole('link', { name: 'Vue d’ensemble', exact: true }).click()
  await expect(student.getByText(/est désactivée/)).toBeVisible()
  await expect(student.getByText(/Vos projets existants sont conservés/)).toBeVisible()
  await (await openDashboardMenu(student)).getByRole('link', { name: 'Mes projets', exact: true }).click()
  await expect(student.getByText(projectName, { exact: true })).toBeVisible()
  const after = await student.request.post('api/me/projects', { data: { name: 'Après session' } })
  expect(after.status()).toBe(403) // quota personnel de nouveau appliqué
  await studentContext.close()
})

// Préférences en cartes de thème (maquette Nicolas 2026-12-18, sans
// carte imbriquée) + Aide / Support redesignée et aérée.
test('E2E-SAAS-28: préférences thèmes appliqués et persistés, aide aérée sans carte imbriquée', async ({ page }) => {
  const email = `theme-${Date.now()}@exemple.fr`
  await page.goto('inscription')
  await page.getByLabel('Nom affiché').fill('Thème Test')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mot de passe').fill(devPassword('Eleve'))
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page.getByRole('heading', { name: 'Confirmez votre email' })).toBeVisible()
  await page.getByLabel('Code', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Confirmer mon compte' }).click()
  await login(page, email, devPassword('Eleve'))
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Préférences', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Préférences' })).toBeVisible()
  await expect(page.getByText('Apparence', { exact: true })).toBeVisible()
  await expect(page.getByText('Système suit automatiquement le thème de votre appareil.')).toBeVisible()
  await page.locator('label[data-theme-option="clair"]').click()
  await expect(page.getByRole('radio', { name: /Clair/ })).toBeChecked()
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText(/thème appliqué/)).toBeVisible()
  await expect(page.locator('[data-theme="light"]')).toBeVisible()
  await page.reload()
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Préférences', exact: true }).click()
  await expect(page.getByRole('radio', { name: /Clair/ })).toBeChecked()
  await page.locator('label[data-theme-option="sombre"]').click()
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.locator('[data-theme="dark"]')).toBeVisible()

  await (await openDashboardMenu(page)).getByRole('link', { name: 'Aide / Support', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Comment pouvons-nous vous aider ?' })).toBeVisible()
  await expect(page.getByText('Démarrage rapide')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Questions fréquentes' })).toBeVisible()
  await page.getByText('Mes élèves doivent-ils payer ?').click()
  await expect(page.getByText(/sans carte bancaire/)).toBeVisible()
  await expect(page.getByText(/Vous ne trouvez pas votre réponse/)).toBeVisible()
})

// Codes promo globaux/assignés, péremption, annulation synchronisée
// Stripe (double dev) et feature flags supprimables (Nicolas 2026-12-18).
test('E2E-SAAS-29: codes promo assignés et synchronisation Stripe, feature flags toggle et suppression', async ({ page, browser }) => {
  const suffix = String(Date.now()).slice(-8)
  const globalCode = `GLOBAL${suffix}`
  const persoCode = `PERSO${suffix}`
  await login(page, 'nicolas@exemple.fr', devPassword('Owner'), true)
  await page.goto('admin')
  await (await openDashboardMenu(page, true)).getByRole('button', { name: 'Codes promo' }).click()
  await page.getByRole('button', { name: /Nouveau code promo/ }).click()
  await page.getByLabel('Code', { exact: true }).fill(globalCode)
  await page.getByRole('button', { name: 'Créer le code promo' }).click()
  await expect(page.getByText(globalCode)).toBeVisible()
  await expect(page.locator('li').filter({ hasText: globalCode })).toContainText('Stripe : actif')
  const users = (await (await page.request.get('api/admin/users')).json()).users
  const marie = users.find((u: any) => u.email === 'marie@exemple.fr')
  const assigned = await page.request.post('api/admin/promo-codes', { data: {
    code: persoCode, percentOff: 30, assignedUserId: marie.id,
    expiresAt: new Date(Date.now() + 7 * 864e5).toISOString(),
  } })
  expect(assigned.ok()).toBeTruthy()
  const expired = await page.request.post('api/admin/promo-codes', { data: {
    code: `EXPIRE${suffix}`, percentOff: 10, expiresAt: new Date(Date.now() - 864e5).toISOString(),
  } })
  expect(expired.status()).toBe(400)
  await page.reload()
  await (await openDashboardMenu(page, true)).getByRole('button', { name: 'Codes promo' }).click()
  await expect(page.getByText(persoCode)).toBeVisible()
  await expect(page.locator('li').filter({ hasText: persoCode })).toContainText('assigné à Marie Dupont')

  const marieContext = await browser.newContext()
  const mariePage = await marieContext.newPage()
  await login(mariePage, 'marie@exemple.fr', devPassword('Maker'))
  const marieValidate = await mariePage.request.post('api/me/billing/promo/validate', { data: { code: persoCode } })
  expect(marieValidate.ok()).toBeTruthy()
  await marieContext.close()

  const buyerContext = await browser.newContext()
  const buyer = await buyerContext.newPage()
  const email = `promo-${suffix}@exemple.fr`
  await buyer.goto('inscription')
  await buyer.getByLabel('Nom affiché').fill('Promo Test')
  await buyer.getByLabel('Email').fill(email)
  await buyer.getByLabel('Mot de passe').fill(devPassword('Eleve'))
  await buyer.getByRole('button', { name: 'Créer mon compte' }).click()
  await buyer.getByLabel('Code', { exact: true }).fill('123456')
  await buyer.getByRole('button', { name: 'Confirmer mon compte' }).click()
  await login(buyer, email, devPassword('Eleve'))
  const refused = await buyer.request.post('api/me/billing/promo/validate', { data: { code: persoCode } })
  expect(refused.status()).toBe(403)
  await (await openDashboardMenu(buyer)).getByRole('link', { name: 'Mon abonnement', exact: true }).click()
  await buyer.getByLabel('Code promo').fill(globalCode)
  await buyer.getByRole('button', { name: 'Vérifier le code' }).click()
  await expect(buyer.getByText(new RegExp(`Code ${globalCode} valide`))).toBeVisible()
  await buyer.getByLabel(/J'accepte les conditions générales/).check()
  await buyer.getByRole('button', { name: 'Passer à Maker' }).click()
  await expect(buyer.getByRole('heading', { name: 'Paiement confirmé' })).toBeVisible()
  await buyer.goto('dashboard')
  await (await openDashboardMenu(buyer)).getByRole('link', { name: 'Factures', exact: true }).click()
  await expect(buyer.getByText(/7,20 €/)).toBeVisible()
  await buyerContext.close()

  // Désactivation répercutée Stripe (double) : statut et stripeActive.
  const promos = (await (await page.request.get('api/admin/promo-codes')).json()).promoCodes
  const globalPromo = promos.find((p: any) => p.code === globalCode)
  const persoPromo = promos.find((p: any) => p.code === persoCode)
  expect(globalPromo.timesRedeemed).toBe(1)
  const deactivated = await (await page.request.patch(`api/admin/promo-codes/${globalPromo.id}`, { data: { isActive: false } })).json()
  expect(deactivated.promo.status).toBe('inactif')
  expect(deactivated.promo.stripeActive).toBe(false)
  const cancelled = await (await page.request.post(`api/admin/promo-codes/${persoPromo.id}/cancel`)).json()
  expect(cancelled.promo.status).toBe('annule')
  expect(cancelled.promo.stripeActive).toBe(false)
  const reactivateCancelled = await page.request.patch(`api/admin/promo-codes/${persoPromo.id}`, { data: { isActive: true } })
  expect(reactivateCancelled.status()).toBe(409)

  // Feature flags : création, activation, désactivation, suppression.
  const flagKey = `flag_e2e_${suffix}`
  await page.reload()
  await (await openDashboardMenu(page, true)).getByRole('button', { name: 'Feature flags' }).click()
  await expect(page.getByText(/Bloque Ma classe/)).toBeVisible()
  await page.getByRole('button', { name: /Créer ou modifier un flag/ }).click()
  await page.getByLabel('Clé').fill(flagKey)
  await page.getByLabel('Description').fill('Flag de test e2e')
  await page.getByRole('button', { name: 'Enregistrer le flag' }).click()
  await expect(page.getByText(flagKey)).toBeVisible()
  await expect(page.getByText(/Sans effet branché/)).toBeVisible()
  const flagRow = page.locator('li').filter({ hasText: flagKey })
  await flagRow.getByRole('button', { name: 'Activer' }).click()
  await expect(page.locator('li').filter({ hasText: flagKey }).getByText('activé', { exact: true })).toBeVisible()
  await page.locator('li').filter({ hasText: flagKey }).getByRole('button', { name: 'Désactiver' }).click()
  await expect(page.locator('li').filter({ hasText: flagKey }).getByText('désactivé', { exact: true })).toBeVisible()
  await flagRow.getByRole('button', { name: 'Supprimer' }).click()
  const confirmation = page.getByRole('dialog', { name: 'Confirmation d’action super admin' })
  await expect(confirmation).toContainText(flagKey)
  await confirmation.getByRole('button', { name: 'Annuler' }).click()
  await expect(flagRow).toBeVisible()
  await flagRow.getByRole('button', { name: 'Supprimer' }).click()
  await confirmation.getByRole('button', { name: 'Confirmer' }).click()
  await expect(page.getByText(flagKey)).toHaveCount(0)
  const deleteAgain = await page.request.delete(`api/admin/feature-flags/${flagKey}`)
  expect(deleteAgain.status()).toBe(404)
})

// Jonction par code ouverte à tous les plans (décision Nicolas
// 2026-12-18 : « je dois pouvoir rejoindre une session via un code
// peu importe le plan que j'ai ») : bouton visible et droits serveur
// pour Découverte, Maker, Classe & Pro et propriétaire ; refus
// propre classe et session inactive conservés ; projets créés en
// session dans le cloud de la classe, plafond de session inchangé.
test('E2E-SAAS-31: rejoindre une session par code quel que soit le plan, refus propre classe et session inactive', async ({ page, browser }) => {
  const suffix = Date.now()
  const className = `Classe tous plans ${suffix}`
  const register = async (name: string, email: string) => {
    const context = await browser.newContext()
    const p = await context.newPage()
    await p.goto('inscription')
    await p.getByLabel('Nom affiché').fill(name)
    await p.getByLabel('Email').fill(email)
    await p.getByLabel('Mot de passe').fill(devPassword('Eleve'))
    await p.getByRole('button', { name: 'Créer mon compte' }).click()
    await expect(p.getByRole('heading', { name: 'Confirmez votre email' })).toBeVisible()
    await p.getByLabel('Code', { exact: true }).fill('123456')
    await p.getByRole('button', { name: 'Confirmer mon compte' }).click()
    await login(p, email, devPassword('Eleve'))
    return { context, page: p }
  }
  const joinViaUi = async (p: any, code: string, expectedClass: string) => {
    await expect(p.getByRole('button', { name: 'Rejoindre une session à plusieurs' })).toBeVisible()
    await p.getByRole('button', { name: 'Rejoindre une session à plusieurs' }).click()
    await fillStable(p, /Code fourni par l'enseignant/, code)
    await p.getByRole('button', { name: 'Rejoindre la session' }).click()
    await expect(p.getByText(new RegExp(`Session active : ${expectedClass}`))).toBeVisible()
  }

  // Enseignant propriétaire : classe + code, mais refus de sa propre
  // classe (règle conservée, bouton quand même visible chez lui).
  await login(page, 'nicolas@exemple.fr', devPassword('Owner'), true)
  await expect(page.getByRole('button', { name: 'Rejoindre une session à plusieurs' })).toBeVisible()
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Ma classe', exact: true }).click()
  await page.getByPlaceholder('Nom de la classe').fill(className)
  await page.getByRole('button', { name: 'Créer la classe' }).click()
  await expect(page.getByRole('heading', { name: className })).toBeVisible()
  const classCard = page.locator('article').filter({ hasText: className })
  await classCard.getByRole('button', { name: 'Générer un code de session' }).click()
  const code = (await classCard.locator('strong').filter({ hasText: /[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}/ }).first().innerText()).trim()
  const ownRefusal = await page.request.post('api/me/class-session/join', { data: { code } })
  expect(ownRefusal.status()).toBe(409)
  expect((await ownRefusal.json()).data?.code).toBe('CLASS_OWN_SESSION')

  // Maker (Marie) : bouton visible, jonction UI, projet dans la classe.
  const marieContext = await browser.newContext()
  const marie = await marieContext.newPage()
  await login(marie, 'marie@exemple.fr', devPassword('Maker'))
  await expect(marie.getByText('Plan Maker')).toBeVisible()
  await joinViaUi(marie, code, className)
  const marieProject = await (await marie.request.post('api/me/projects', { data: { name: `Maker en session ${suffix}` } })).json()
  expect(marieProject.scope).toBe('classe')
  expect(marieProject.project.classId).toBeTruthy()

  // Classe & Pro (compte frais passé en Classe & Pro, double dev) :
  // bouton visible malgré classesEnabled, jonction UI, projet de
  // classe, puis sa propre classe dont il ne peut pas rejoindre la
  // session — mais le propriétaire, lui, peut la rejoindre.
  const pro = await register('Pro Session', `pro-session-${suffix}@exemple.fr`)
  const checkout = await pro.page.request.post('api/me/billing/checkout', { data: { acceptCgv: true, planCode: 'classe_pro', period: 'mensuel' } })
  expect(checkout.ok()).toBeTruthy()
  await pro.page.reload()
  await expect(pro.page.getByText('Plan Classe & Pro')).toBeVisible()
  await expect((await openDashboardMenu(pro.page)).getByRole('link', { name: 'Ma classe', exact: true })).toBeVisible()
  const closeMenu = pro.page.getByRole('button', { name: 'Fermer le menu' })
  if (await closeMenu.isVisible()) await closeMenu.click()
  await joinViaUi(pro.page, code, className)
  const proProject = await (await pro.page.request.post('api/me/projects', { data: { name: `Pro en session ${suffix}` } })).json()
  expect(proProject.scope).toBe('classe')
  const proClassName = `Classe du pro ${suffix}`
  const proClass = (await (await pro.page.request.post('api/me/classes', { data: { name: proClassName } })).json()).class
  const proSession = await (await pro.page.request.post(`api/me/classes/${proClass.id}/session`, { data: { durationHours: 2 } })).json()
  const proOwnRefusal = await pro.page.request.post('api/me/class-session/join', { data: { code: proSession.code } })
  expect(proOwnRefusal.status()).toBe(409)
  expect((await proOwnRefusal.json()).data?.code).toBe('CLASS_OWN_SESSION')

  // Propriétaire : rejoint la session d'un autre enseignant via UI.
  await page.goto('dashboard')
  await joinViaUi(page, proSession.code, proClassName)
  const ownerProject = await (await page.request.post('api/me/projects', { data: { name: `Propriétaire en session ${suffix}` } })).json()
  expect(ownerProject.scope).toBe('classe')
  expect((await page.request.delete('api/me/class-session')).ok()).toBeTruthy()

  // Découverte (compte frais) : jonction serveur toujours ouverte.
  const eleve = await register('Élève Tous Plans', `eleve-tous-plans-${suffix}@exemple.fr`)
  await expect(eleve.page.getByText('Plan Découverte')).toBeVisible()
  await expect(eleve.page.getByRole('button', { name: 'Rejoindre une session à plusieurs' })).toBeVisible()
  const eleveJoin = await eleve.page.request.post('api/me/class-session/join', { data: { code } })
  expect(eleveJoin.ok()).toBeTruthy()
  const eleveProject = await (await eleve.page.request.post('api/me/projects', { data: { name: `Découverte en session ${suffix}` } })).json()
  expect(eleveProject.scope).toBe('classe')
  await eleve.page.request.delete('api/me/class-session')
  await eleve.context.close()

  // Session désactivée : jonction refusée quel que soit le plan.
  const teacherClasses = (await (await page.request.get('api/me/classes')).json()).classes
  const teacherClass = teacherClasses.find((cl: any) => cl.name === className)
  const deactivated = await page.request.post(
    `api/me/classes/${teacherClass.id}/session/${teacherClass.session.id}/deactivate`, { data: {} })
  expect(deactivated.ok()).toBeTruthy()
  await marie.request.delete('api/me/class-session')
  const inactiveRefusal = await marie.request.post('api/me/class-session/join', { data: { code } })
  expect(inactiveRefusal.status()).toBe(409)
  expect((await inactiveRefusal.json()).data?.code).toBe('CLASS_SESSION_INACTIVE')
  await marieContext.close()
  await pro.context.close()
})

// SPEC-74 (2026-12-18) : profil base créé à la volée à la première
// connexion vérifiée, idempotent même en connexions simultanées.
test('E2E-SAAS-32: première connexion crée le profil Découverte, reconnexions sans doublon, propriétaire reconnu', async ({ browser }) => {
  const email = `provision-e2e-${Date.now()}@exemple.fr`
  const password = devPassword('Eleve')
  const registrar = await browser.newContext()
  expect((await registrar.request.post('api/auth/register', { data: { email, password, name: 'Provision E2E' } })).ok()).toBeTruthy()
  expect((await registrar.request.post('api/auth/confirm', { data: { email, code: '123456' } })).ok()).toBeTruthy()
  await registrar.close()

  // Cinq connexions simultanées du même compte frais : une seule création.
  const contexts = await Promise.all(Array.from({ length: 5 }, () => browser.newContext()))
  const logins = await Promise.all(contexts.map(async (context) => {
    const response = await context.request.post('api/auth/login', { data: { email, password } })
    expect(response.ok()).toBeTruthy()
    return response.json()
  }))
  expect(logins.filter((r: any) => r.userCreated)).toHaveLength(1)
  const sessions = await Promise.all(contexts.map(async (context) => {
    const response = await context.request.get('api/auth/session')
    expect(response.ok()).toBeTruthy()
    return response.json()
  }))
  expect(new Set(sessions.map((s: any) => s.user.id)).size).toBe(1)
  expect(sessions[0].user.email).toBe(email)
  expect(sessions[0].user.displayName).toBe('Provision E2E')
  expect(sessions[0].plan.code).toBe('decouverte')
  expect(sessions[0].isOwner).toBe(false)
  const userId = sessions[0].user.id
  await Promise.all(contexts.map(context => context.close()))

  // Reconnexion : même profil, pas de recréation.
  const again = await browser.newContext()
  const relogin = await (await again.request.post('api/auth/login', { data: { email, password } })).json()
  expect(relogin).toMatchObject({ authenticated: true, userCreated: false })
  const session = await (await again.request.get('api/auth/session')).json()
  expect(session.user.id).toBe(userId)
  expect(session.plan.code).toBe('decouverte')
  await again.close()

  // Mauvais mot de passe : refus, aucune session ouverte.
  const refused = await browser.newContext()
  const bad = await refused.request.post('api/auth/login', { data: { email, password: devPassword('Mauvais') } })
  expect(bad.status()).toBe(400)
  expect((await refused.request.get('api/auth/session')).status()).toBe(401)
  await refused.close()

  // Propriétaire (compte démo + TOTP) : reconnu, plan Classe & Pro interne.
  const owner = await browser.newContext()
  const challenge = await (await owner.request.post('api/auth/login', {
    data: { email: 'nicolas@exemple.fr', password: devPassword('Owner') },
  })).json()
  expect(challenge.challenge).toBe('mfa')
  const ownerLogin = await (await owner.request.post('api/auth/mfa', {
    data: { email: 'nicolas@exemple.fr', session: challenge.session, code: '123456' },
  })).json()
  expect(ownerLogin).toMatchObject({ authenticated: true, isOwner: true })
  const ownerSession = await (await owner.request.get('api/auth/session')).json()
  expect(ownerSession.isOwner).toBe(true)
  expect(ownerSession.plan.code).toBe('classe_pro')
  await owner.close()
})

test('E2E-SAAS-33: footer mobile, liens légaux et Documentation restent à droite après retour à la ligne', async ({ page }) => {
  // Demande Nicolas 2026-12-19 (capture) : en mobile, Mentions légales
  // et CGV / CGU sont à droite, mais Confidentialité et Documentation
  // retournés à la ligne passaient à gauche. Chaque ligne du groupe
  // doit rester collée au bord droit du footer, à toute largeur mobile.
  await page.goto('abonnements')
  const footer = page.locator('footer')
  const box = async (name: string | RegExp) => {
    const b = await footer.getByRole('link', { name }).boundingBox()
    expect(b).not.toBeNull()
    return b!
  }
  for (const width of [360, 412, 430]) {
    await page.setViewportSize({ width, height: 915 })
    await footer.scrollIntoViewIfNeeded()
    const footerBox = await footer.boundingBox()
    expect(footerBox).not.toBeNull()
    const innerRight = footerBox!.x + footerBox!.width - 12
    const group = [
      await box('Mentions légales'), await box('CGV / CGU'),
      await box('Confidentialité'), await box(/Documentation/),
    ]
    // Invariant : pour chaque ligne du groupe (même y), le lien le plus
    // à droite touche le bord intérieur droit — aucun retour à gauche.
    const lines = new Map<number, number>()
    for (const b of group) {
      const y = Math.round(b.y)
      lines.set(y, Math.max(lines.get(y) ?? 0, b.x + b.width))
    }
    expect(lines.size).toBeGreaterThan(1)
    for (const right of lines.values()) expect(Math.abs(right - innerRight)).toBeLessThan(2)
    // Confidentialité a bien retourné à la ligne, dans la moitié droite.
    expect(group[2]!.y).toBeGreaterThan(group[0]!.y)
    expect(group[2]!.x).toBeGreaterThan(footerBox!.x + footerBox!.width / 2)
    // Mentions légales reste sur la ligne des liens sociaux ; la
    // composition exacte des lignes wrappées dépend des métriques de
    // police (CI vs local), seul l'alignement à droite est invariant.
    const social = await box('Profil GitHub de nicolachoquet06250')
    expect(Math.abs(group[0]!.y - social.y)).toBeLessThan(4)
  }
  // Desktop inchangé : une seule ligne, groupe à droite.
  await page.setViewportSize({ width: 1440, height: 900 })
  await footer.scrollIntoViewIfNeeded()
  const desktopFooter = await footer.boundingBox()
  const desktopMentions = await box('Mentions légales')
  const desktopDoc = await box(/Documentation/)
  expect(Math.abs(desktopMentions.y - desktopDoc.y)).toBeLessThan(4)
  expect(Math.abs((desktopDoc.x + desktopDoc.width) - (desktopFooter!.x + desktopFooter!.width - 12))).toBeLessThan(2)
})

test('E2E-SAAS-34: profil, TVA et champs nullable vides si null, jamais « null »', async ({ page, browser }) => {
  // Demande Nicolas 2026-12-19 : « garde le vide si la valeur est
  // null » — TVA intracommunautaire optionnelle, même défaut vérifié
  // sur nom facturé et adresse de facturation.
  const email = `profil-null-${Date.now()}@exemple.fr`
  const password = devPassword('Eleve')
  const registrar = await browser.newContext()
  expect((await registrar.request.post('api/auth/register', { data: { email, password, name: 'Profil Null' } })).ok()).toBeTruthy()
  expect((await registrar.request.post('api/auth/confirm', { data: { email, code: '123456' } })).ok()).toBeTruthy()
  await registrar.close()
  await login(page, email, password)
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Mon profil', exact: true }).click()
  await expect(page.getByLabel(/Nom facturé/)).toHaveValue('')
  await expect(page.getByLabel(/TVA intracommunautaire/)).toHaveValue('')
  await expect(page.getByLabel(/Adresse de facturation/)).toHaveValue('')
  // Enregistrer vide : reste null côté serveur, champ toujours vide
  // après rechargement (jamais la chaîne « null »).
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Profil enregistré.')).toBeVisible()
  const afterEmpty = await (await page.request.get('api/me/profile')).json()
  expect(afterEmpty.user.billingName).toBeNull()
  expect(afterEmpty.user.billingAddress).toBeNull()
  expect(afterEmpty.user.billingVatNumber).toBeNull()
  await page.reload()
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Mon profil', exact: true }).click()
  await expect(page.getByLabel(/TVA intracommunautaire/)).toHaveValue('')
  // TVA renseignée puis effacée : retour à null, pas à « null ».
  await page.getByLabel(/TVA intracommunautaire/).fill('FR12345678901')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Profil enregistré.')).toBeVisible()
  expect((await (await page.request.get('api/me/profile')).json()).user.billingVatNumber).toBe('FR12345678901')
  await page.getByLabel(/TVA intracommunautaire/).fill('')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Profil enregistré.')).toBeVisible()
  expect((await (await page.request.get('api/me/profile')).json()).user.billingVatNumber).toBeNull()
  await page.reload()
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Mon profil', exact: true }).click()
  await expect(page.getByLabel(/TVA intracommunautaire/)).toHaveValue('')
})

// Recherche par IA locale (SPEC-83, Nicolas 2026-12-19) : API Chrome
// LanguageModel simulée (aucun vrai modèle dans l'environnement de
// test), états téléchargeable -> téléchargement avec progression ->
// modèle prêt -> toggle, puis recherche documentation branchée.
test('E2E-SAAS-35: IA locale téléchargeable, progression, toggle, recherche documentation branchée', async ({ page }) => {
  await page.addInitScript(() => {
    // Modèle persistant entre rechargements, comme dans le vrai Chrome.
    let availability = localStorage.getItem('mock-modele-telecharge') ? 'available' : 'downloadable'
    ;(window as any).LanguageModel = {
      availability: async () => availability,
      create: async (options: any) => {
        options?.monitor?.({
          addEventListener: (_type: string, listener: any) => {
            listener({ loaded: 0.42 })
            setTimeout(() => listener({ loaded: 1 }), 50)
          },
        })
        await new Promise(resolve => setTimeout(resolve, 120))
        availability = 'available'
        localStorage.setItem('mock-modele-telecharge', '1')
        return {
          prompt: async () => '{"answer":"Réponse du modèle local simulé.","sources":[0]}',
          destroy: () => {},
        }
      },
    }
  })
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Préférences', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Recherche par IA', exact: true })).toBeVisible()
  // Libellé exact au chargement (Nicolas 2026-12-19).
  await expect(page.locator('[data-local-ai-status]')).toHaveText(
    'Votre navigateur prend en charge l’IA locale. Chrome vérifiera si le modèle peut être installé.')
  const toggle = page.getByRole('switch', { name: 'Activer la recherche par IA' })
  // Toggle toujours activable, même avant le téléchargement du modèle.
  await expect(toggle).toBeEnabled()
  await toggle.check()
  await expect(toggle).toBeChecked()
  await page.getByRole('button', { name: 'Télécharger le modèle' }).click()
  await expect(page.getByText('Modèle prêt', { exact: true })).toBeVisible()
  await expect(toggle).toBeChecked()
  await page.reload()
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Préférences', exact: true }).click()
  await expect(page.getByRole('switch', { name: 'Activer la recherche par IA' })).toBeChecked()
  await page.goto('docs/')
  const docsSearch = page.getByRole('searchbox', { name: 'Rechercher dans la documentation' })
  await docsSearch.fill('architecture')
  await page.getByRole('button', { name: 'Rechercher avec l’IA locale', exact: true }).click()
  await expect(page.getByText('Réponse du modèle local simulé.')).toBeVisible()
  await expect(page.getByText('Sources du catalogue utilisées')).toBeVisible()
})

test('E2E-SAAS-36: IA locale incompatible, bouton désactivé, barres rouge/verte par critère, repli mots-clés', async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as any).LanguageModel = {
      availability: async () => 'unavailable',
      create: async () => { throw new Error('ne doit pas être appelé') },
    }
    // Signaux d'appareil simulés : Chrome 150/Windows et 8 cœurs OK (vert),
    // palier RAM 4 Go insuffisant (rouge), disque et VRAM non mesurables
    // (gris, sans verdict ; jamais de barre disque depuis storage.estimate).
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/150.0.0.0 Safari/537.36',
    })
    Object.defineProperty(navigator, 'userAgentData', { configurable: true, value: undefined })
    Object.defineProperty(navigator, 'deviceMemory', { configurable: true, value: 4 })
    Object.defineProperty(navigator, 'hardwareConcurrency', { configurable: true, value: 8 })
  })
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Préférences', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Recherche par IA', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Télécharger le modèle' })).toBeDisabled()
  await expect(page.getByRole('switch', { name: 'Activer la recherche par IA' })).toBeEnabled()
  await page.getByRole('switch', { name: 'Activer la recherche par IA' }).check()
  await expect(page.getByText(/Chrome 148 ou plus récent/)).toBeVisible()
  await expect(page.getByText(/22 Go d’espace libre/)).toBeVisible()
  await expect(page.getByText(/16 Go de RAM/).first()).toBeVisible()
  const criterion = (id: string) => page.locator(`[data-local-ai-criterion="${id}"]`)
  await expect(criterion('browser')).toHaveAttribute('data-status', 'ok')
  await expect(criterion('cores')).toHaveAttribute('data-status', 'ok')
  await expect(criterion('storage')).toHaveAttribute('data-status', 'unknown')
  await expect(criterion('storage')).toHaveAttribute('data-kind', 'unmeasurable')
  await expect(criterion('storage')).toContainText('Non mesurable dans le navigateur')
  await expect(criterion('ram')).toHaveAttribute('data-status', 'ko')
  await expect(criterion('gpu')).toHaveAttribute('data-status', 'unknown')
  await expect(criterion('gpu')).toContainText('Non mesurable')
  // Couleurs réelles des remplissages : vert #22c55e, rouge #ef4444.
  const fillColor = (id: string) => page.locator(`[data-local-ai-bar="${id}"] > span`)
    .evaluate(element => getComputedStyle(element).backgroundColor)
  await expect.poll(() => fillColor('browser')).toBe('rgb(34, 197, 94)')
  await expect.poll(() => fillColor('cores')).toBe('rgb(34, 197, 94)')
  await expect.poll(() => fillColor('ram')).toBe('rgb(239, 68, 68)')
  await page.goto('docs/')
  await page.getByRole('searchbox', { name: 'Rechercher dans la documentation' }).fill('architecture')
  await expect(page.getByRole('button', { name: 'Rechercher avec l’IA locale', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Rechercher avec Gemini (repli)' })).toBeVisible()
  await expect(page.getByText(/IA locale indisponible : Gemini prend le relais/)).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Pages de documentation' }).getByRole('link').first()).toBeVisible()
})

test('E2E-SAAS-37: RAG aide et recherche paramètres par IA locale, sources et navigation', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('arduino-block-studio.local-ai-search-enabled', 'true')
    ;(window as any).LanguageModel = {
      availability: async () => 'available',
      create: async () => ({
        prompt: async (input: string) => input.includes('retrouver un réglage')
          ? '{"answer":"La double authentification se gère dans Sécurité.","sources":[0]}'
          : '{"answer":"Non, vos élèves ne paient pas.","sources":[0]}',
        destroy: () => {},
      }),
    }
  })
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  // Recherche dans les paramètres : langage naturel -> réglage Sécurité.
  await page.getByLabel('Rechercher un réglage').fill('activer la double authentification')
  await page.getByRole('button', { name: 'Rechercher avec l’IA locale', exact: true }).click()
  await expect(page.getByText('La double authentification se gère dans Sécurité.')).toBeVisible()
  await page.getByRole('button', { name: /Ouvrir « Sécurité »/ }).click()
  await expect(page.getByRole('heading', { name: 'Sécurité' })).toBeVisible()
  // RAG Aide / Support : réponse fondée sur la FAQ réelle, source citée.
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Aide / Support', exact: true }).click()
  await page.getByLabel('Rechercher dans l’aide').fill('mes élèves doivent-ils payer ?')
  await page.getByRole('button', { name: 'Demander à l’IA locale', exact: true }).click()
  await expect(page.getByText('Non, vos élèves ne paient pas.')).toBeVisible()
  await expect(page.getByText('Sources citées')).toBeVisible()
  await expect(page.locator('[data-help-ai-result]')).toContainText('Questions fréquentes')
})


// Absence de progression (Nicolas 2026-12-19) : Chrome ne signale
// aucun downloadprogress après le clic -> message espace libre +
// bouton réessayer, interface débloquée. Horloge Playwright pour ne
// pas attendre réellement les 30 s du watchdog.
test('E2E-SAAS-44: IA locale sans progression signalée, message espace libre et réessai fonctionnel', async ({ page }) => {
  await page.addInitScript(() => {
    let availability = 'downloadable'
    let attempts = 0
    ;(window as any).LanguageModel = {
      availability: async () => availability,
      create: (options: any) => {
        attempts += 1
        if (attempts === 1) {
          // Chrome silencieux : aucun événement, fin seulement à l'annulation.
          options?.monitor?.({ addEventListener: () => {} })
          return new Promise((_resolve, reject) => {
            options?.signal?.addEventListener('abort', () =>
              reject(new DOMException('annulé', 'AbortError')))
          })
        }
        options?.monitor?.({
          addEventListener: (_type: string, listener: any) => listener({ loaded: 1 }),
        })
        availability = 'available'
        return Promise.resolve({ prompt: async () => '{}', destroy: () => {} })
      },
    }
  })
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Préférences', exact: true }).click()
  await expect(page.locator('[data-local-ai-status]')).toHaveText(
    'Votre navigateur prend en charge l’IA locale. Chrome vérifiera si le modèle peut être installé.')
  await page.clock.install()
  await page.getByRole('button', { name: 'Télécharger le modèle' }).click()
  await page.clock.fastForward(29_000)
  await expect(page.locator('[data-local-ai-stalled]')).toHaveCount(0)
  await page.clock.fastForward(1_000)
  const stalled = page.locator('[data-local-ai-stalled]')
  await expect(stalled).toBeVisible()
  await expect(stalled).toContainText('aucune progression')
  await expect(stalled).toContainText('Vérifiez l’espace libre')
  const retry = page.getByRole('button', { name: 'Réessayer le téléchargement' })
  await expect(retry).toBeEnabled()
  await expect(page.getByRole('switch', { name: 'Activer la recherche par IA' })).toBeEnabled()
  await retry.click()
  await expect(page.getByText('Modèle prêt', { exact: true })).toBeVisible()
  await expect(page.locator('[data-local-ai-stalled]')).toHaveCount(0)
})

// IA Gemini serveur (SPEC-85, Nicolas 2026-12-19) : /api/ai/search
// simulé par interception (SSE progressif), aucune vraie clé. Gemini
// est le moteur principal, sans IA locale ni toggle.
test('E2E-SAAS-42: Gemini streaming paramètres aide et documentation, sources réelles, sans IA locale', async ({ page }) => {
  // Règle Nicolas : Gemini uniquement en repli, IA locale
  // indisponible ET toggle des Préférences activé.
  await page.addInitScript(() => {
    localStorage.setItem('arduino-block-studio.local-ai-search-enabled', 'true')
    ;(window as any).LanguageModel = {
      availability: async () => 'unavailable',
      create: async () => { throw new Error('modèle local indisponible') },
    }
  })
  await page.route('**/api/ai/search', async (route) => {
    const body = route.request().postDataJSON() as any
    const source = body.useCase === 'settings'
      ? { title: 'Sécurité', sourcePath: 'Mon compte', href: '', excerpt: 'Double authentification TOTP.', tab: 'security' }
      : body.useCase === 'help'
        ? { title: 'Mes élèves doivent-ils payer ?', sourcePath: 'Questions fréquentes', href: '', excerpt: 'Non.', tab: 'classes' }
        : body.candidates[0]
    const done = { engine: 'gemini', model: 'gemini-3.5-flash-lite', answer: 'Réponse Gemini simulée en streaming.', sources: [source] }
    await route.fulfill({
      status: 200,
      contentType: 'text/event-stream',
      body: 'event: delta\ndata: {"text":"Réponse Gemini simulée "}\n\n'
        + 'event: delta\ndata: {"text":"en streaming."}\n\n'
        + `event: done\ndata: ${JSON.stringify(done)}\n\n`,
    })
  })
  // Déconnecté : documentation en recherche classique seule, aucun
  // bouton IA malgré le toggle activé dans ce navigateur.
  await page.goto('docs/')
  await page.getByRole('searchbox', { name: 'Rechercher dans la documentation' }).fill('architecture')
  await expect(page.getByRole('button', { name: 'Rechercher avec Gemini (repli)' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Rechercher avec l’IA locale', exact: true })).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Pages de documentation' }).getByRole('link').first()).toBeVisible()
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  await page.getByLabel('Rechercher un réglage').fill('activer la double authentification')
  await expect(page.getByText(/IA locale indisponible dans ce navigateur : Gemini prend le relais/)).toBeVisible()
  await page.getByRole('button', { name: 'Rechercher avec Gemini (repli)' }).click()
  await expect(page.getByText('Réponse de Gemini en repli (IA locale indisponible)')).toBeVisible()
  await expect(page.getByText('Réponse Gemini simulée en streaming.')).toBeVisible()
  await page.getByRole('button', { name: /Ouvrir « Sécurité »/ }).click()
  await expect(page.getByRole('heading', { name: 'Sécurité' })).toBeVisible()
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Aide / Support', exact: true }).click()
  await page.getByLabel('Rechercher dans l’aide').fill('mes élèves doivent-ils payer ?')
  await page.getByRole('button', { name: 'Demander à Gemini (repli)' }).click()
  await expect(page.locator('[data-help-ai-result]')).toContainText('Réponse Gemini simulée en streaming.')
  await expect(page.locator('[data-help-ai-result]')).toContainText('Questions fréquentes')
  await page.goto('docs/')
  await page.getByRole('searchbox', { name: 'Rechercher dans la documentation' }).fill('architecture')
  await page.getByRole('button', { name: 'Rechercher avec Gemini (repli)' }).click()
  await expect(page.getByText('Réponse Gemini simulée en streaming.')).toBeVisible()
  await expect(page.getByText('Sources du catalogue utilisées')).toBeVisible()
})

// IA Aide / Support enrichie (SPEC-87, Nicolas 2026-12-19) :
// uniquement dans l'aide, l'IA locale simulée génère un câblage SVG
// rendu sanitisé, un diagramme Mermaid rendu par le vrai mermaid, et
// répond quel bloc déclarer une variable depuis le catalogue réel.
// Les paramètres restent bridés : aucun artefact n'y est rendu.
test('E2E-SAAS-45: aide IA câblage SVG, Mermaid et bloc variable, paramètres bridés', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('arduino-block-studio.local-ai-search-enabled', 'true')
    const ledSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160" onload="alert(1)">'
      + '<script>alert(2)</' + 'script>'
      + '<rect x="20" y="40" width="120" height="80" fill="#0f766e"/>'
      + '<text x="80" y="85" text-anchor="middle" fill="#ffffff">Arduino Uno</text>'
      + '<line x1="140" y1="60" x2="240" y2="60" stroke="#dc2626" stroke-width="3"/>'
      + '<text x="190" y="50" text-anchor="middle">D13</text>'
      + '<circle cx="260" cy="60" r="14" fill="#facc15"/>'
      + '<text x="260" y="95" text-anchor="middle">LED + 220 Ω</text>'
      + '<text x="260" y="140" text-anchor="middle">GND</text></svg>'
    ;(window as any).LanguageModel = {
      availability: async () => 'available',
      create: async () => ({
        prompt: async (input: string) => {
          const question = input.match(/Question : (.+)/)?.[1] ?? ''
          if (question.includes('câblage'))
            return JSON.stringify({
              answer: 'Branchez la LED + résistance 220 Ω : SIG sur D13, autre patte sur GND.',
              sources: [0],
              artifacts: [{ kind: 'wiring', title: 'LED sur D13', devices: [{ type: 'led', label: 'LED + résistance 220 Ω', pins: { SIG: 'D13', GND: 'GND' } }] }],
            })
          if (question.includes('mermaid'))
            return JSON.stringify({
              answer: 'Voici le déroulement du programme.',
              sources: [0],
              artifacts: [{
                kind: 'mermaid', title: 'Déroulement du programme',
                code: 'flowchart TD\n  A["Initialisation (Setup)"] --> B["Boucle Infinie (Loop)"]\n  B --> C{"Si (if)"}',
              }],
            })
          if (question.includes('variable'))
            return JSON.stringify({
              answer: 'Utilisez le bloc « Variable », catégorie Variables & mémoire, en mode init : nom, type (dataType) et valeur initiale.',
              sources: [0],
              artifacts: [],
            })
          // Paramètres : même si le modèle tentait un artefact, il est ignoré.
          return JSON.stringify({
            answer: 'La double authentification se gère dans Sécurité.',
            sources: [0],
            artifacts: [{ kind: 'svg', title: 'Interdit ici', svg: ledSvg }],
          })
        },
        destroy: () => {},
      }),
    }
  })
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  // Paramètres bridés : texte + navigation, aucun SVG/Mermaid rendu.
  await page.getByLabel('Rechercher un réglage').fill('activer la double authentification')
  await page.getByRole('button', { name: 'Rechercher avec l’IA locale', exact: true }).click()
  await expect(page.getByText('La double authentification se gère dans Sécurité.')).toBeVisible()
  await expect(page.locator('[data-help-ai-artifacts]')).toHaveCount(0)
  await expect(page.getByText('Interdit ici')).toHaveCount(0)
  // Aide : câblage SVG rendu et sanitisé.
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Aide / Support', exact: true }).click()
  await page.getByLabel('Rechercher dans l’aide').fill('exemple de câblage en SVG pour brancher une LED')
  await page.getByRole('button', { name: 'Demander à l’IA locale', exact: true }).click()
  const svgArtifact = page.locator('[data-help-ai-artifact="wiring"]')
  await expect(svgArtifact).toBeVisible()
  await expect(svgArtifact.locator('[data-help-ai-artifact-svg] svg')).toBeVisible()
  await expect(svgArtifact).toContainText('même rendu que l’éditeur de câblage')
  await expect(svgArtifact).toContainText('ARDUINO')
  await expect(svgArtifact).toContainText('UNO R3')
  await expect(svgArtifact).toContainText('ATmega328P')
  await expect(svgArtifact).toContainText('SIG : D13')
  await expect(svgArtifact).toContainText('GND : GND')
  const wiringHtml = await svgArtifact.locator('[data-help-ai-artifact-svg]').innerHTML()
  expect(wiringHtml).toContain('#0b1220')
  expect(wiringHtml).toContain('#125569')
  expect(wiringHtml).toContain('#111e32')
  expect(wiringHtml).toContain('viewBox="0 0 850 480"')

  await expect(svgArtifact.locator('script')).toHaveCount(0)
  await expect(page.locator('[data-help-ai-result]')).toContainText('LED + résistance 220 Ω')
  // Aide : diagramme Mermaid rendu par le vrai mermaid.
  await page.getByLabel('Rechercher dans l’aide').fill('diagramme mermaid du programme')
  await page.getByRole('button', { name: 'Demander à l’IA locale', exact: true }).click()
  const mermaidArtifact = page.locator('[data-help-ai-artifact="mermaid"]')
  await expect(mermaidArtifact).toBeVisible()
  await expect(mermaidArtifact.locator('[data-help-ai-artifact-svg] svg')).toBeVisible({ timeout: 20_000 })
  await expect(mermaidArtifact).toContainText('Initialisation (Setup)')
  await expect(mermaidArtifact).toContainText('Boucle Infinie (Loop)')
  // Aide : quel bloc pour déclarer une variable, source catalogue.
  await page.getByLabel('Rechercher dans l’aide').fill('quel bloc utiliser pour déclarer une variable ?')
  await page.getByRole('button', { name: 'Demander à l’IA locale', exact: true }).click()
  await expect(page.locator('[data-help-ai-result]')).toContainText('bloc « Variable »')
  await expect(page.locator('[data-help-ai-result]')).toContainText('mode init')
  await expect(page.locator('[data-help-ai-result]')).toContainText('Variables & mémoire')
})

// Sidebar documentation (Nicolas 2026-12-19) : « quand je fais une
// recherche ia, les résultats dépassent en bas ! Il faudrait que la
// hauteur max de la sidebar soit la hauteur de la page et au-delà la
// section devient scrollable ». Réponse IA longue simulée, géométrie
// vérifiée sur chaque projet (desktop, tablette, mobile).
test('E2E-SAAS-46: sidebar documentation bornée au viewport, résultat IA long scrollable sans dépassement', async ({ page }) => {
  const longAnswer = Array.from({ length: 40 }, (_, i) =>
    `Ligne ${i + 1} : explication détaillée de l'architecture du projet, des composants Vue, des stores Pinia et du catalogue de blocs Arduino.`).join('\n')
  await page.addInitScript((answer) => {
    localStorage.setItem('arduino-block-studio.local-ai-search-enabled', 'true')
    ;(window as any).LanguageModel = {
      availability: async () => 'available',
      create: async () => ({
        prompt: async () => JSON.stringify({ answer, sources: [0] }),
        destroy: () => {},
      }),
    }
  }, longAnswer)
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  await page.goto('docs/')
  await expect(page.locator('#docs-navigation')).toBeAttached()
  const menu = page.getByRole('button', { name: 'Afficher le sommaire' })
  if (await menu.isVisible()) await menu.click()
  await page.getByRole('searchbox', { name: 'Rechercher dans la documentation' }).fill('architecture')
  await page.getByRole('button', { name: 'Rechercher avec l’IA locale', exact: true }).click()
  const result = page.locator('[data-local-ai-result]')
  await expect(result).toBeVisible()
  await expect(result).toContainText('Ligne 1')
  // Géométrie stabilisée (chargement des polices) avant mesure.
  await expect.poll(async () => page.evaluate(() =>
    document.body.scrollHeight <= window.innerHeight + 1), { timeout: 10_000 }).toBe(true)
  const geometry = await page.evaluate(() => {
    const box = (selector: string) => {
      const el = document.querySelector(selector)!
      const rect = el.getBoundingClientRect()
      return {
        top: rect.top, bottom: rect.bottom, height: rect.height,
        clientHeight: el.clientHeight, scrollHeight: el.scrollHeight,
        overflowY: getComputedStyle(el).overflowY,
      }
    }
    return {
      innerHeight: window.innerHeight,
      sidebar: box('#docs-navigation'),
      result: box('[data-local-ai-result]'),
      nav: box('#docs-panel-documentation nav'),
      bodyScrollHeight: document.body.scrollHeight,
    }
  })
  // Hauteur max de la sidebar = hauteur de la page, aucun dépassement.
  expect(geometry.sidebar.bottom).toBeLessThanOrEqual(geometry.innerHeight + 1)
  expect(geometry.result.bottom).toBeLessThanOrEqual(geometry.innerHeight + 1)
  expect(geometry.nav.bottom).toBeLessThanOrEqual(geometry.innerHeight + 1)
  expect(geometry.bodyScrollHeight).toBeLessThanOrEqual(geometry.innerHeight + 1)
  // La section résultat IA est scrollable : contenu plus haut que la
  // zone visible, défilement interne (pas celui de la page).
  expect(geometry.result.overflowY).toBe('auto')
  expect(geometry.result.scrollHeight).toBeGreaterThan(geometry.result.clientHeight + 200)
  // Les résultats par mots-clés restent visibles sous la réponse IA.
  expect(geometry.nav.height).toBeGreaterThanOrEqual(48)
  await expect(page.getByRole('navigation', { name: 'Pages de documentation' })
    .getByRole('link').first()).toBeVisible()
  // Scroll interne jusqu'en bas : les sources deviennent visibles
  // dans le viewport, sans faire défiler la page.
  await result.evaluate(el => { el.scrollTop = el.scrollHeight })
  await expect.poll(async () => result.evaluate(el => el.scrollTop)).toBeGreaterThan(200)
  const sourceLink = result.getByRole('link').first()
  await expect(sourceLink).toBeVisible()
  const sourceBox = await sourceLink.boundingBox()
  expect(sourceBox).not.toBeNull()
  expect(sourceBox!.y + sourceBox!.height).toBeLessThanOrEqual(geometry.innerHeight + 1)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})

// Exemples de câblage sans le mot SVG (retour Nicolas 2026-12-19 :
// « J'ai essayé de lui demander des exemples de câblage et il m'a
// juste donner les liens vers l'éditeur de câblage »). Le modèle
// simulé reproduit le cas réel : aucun artefact, réponse en liens
// seuls — l'artefact wiring style éditeur doit quand même s'afficher.
test('E2E-SAAS-47: aide IA exemples de câblage sans SVG, artefact wiring garanti malgré un modèle en liens seuls', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('arduino-block-studio.local-ai-search-enabled', 'true')
    ;(window as any).LanguageModel = {
      availability: async () => 'available',
      create: async () => ({
        prompt: async () => JSON.stringify({
          answer: 'Ouvrez l’éditeur de câblage pour voir des exemples de branchements.',
          sources: [0], artifacts: [],
        }),
        destroy: () => {},
      }),
    }
  })
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  await (await openDashboardMenu(page)).getByRole('link', { name: 'Aide / Support', exact: true }).click()
  await page.getByLabel('Rechercher dans l’aide').fill('des exemples de câblage')
  await page.getByRole('button', { name: 'Demander à l’IA locale', exact: true }).click()
  const artifacts = page.locator('[data-help-ai-artifact="wiring"]')
  await expect(artifacts).toHaveCount(2)
  await expect(artifacts.first().locator('[data-help-ai-artifact-svg] svg')).toBeVisible()
  await expect(artifacts.first()).toContainText('ARDUINO')
  await expect(artifacts.first()).toContainText('SIG : D13')
  await expect(artifacts.nth(1)).toContainText('SIG : D2')
  await expect(page.locator('[data-help-ai-result]')).toContainText('Câblage — LED + résistance 220 Ω')
  // Formulation composant nommé, toujours sans le mot SVG.
  await page.getByLabel('Rechercher dans l’aide').fill('comment brancher un servomoteur ?')
  await page.getByRole('button', { name: 'Demander à l’IA locale', exact: true }).click()
  await expect(artifacts).toHaveCount(1)
  await expect(artifacts.first()).toContainText('SIG : D9')
  await expect(artifacts.first().locator('[data-help-ai-artifact-svg] svg')).toBeVisible()
})

test('E2E-SAAS-38: modération avancée, suspension motivée à durée, historique, réactivation', async ({ page }) => {
  // Compte cible créé pour ce test : aucun compte partagé n'est suspendu.
  const email = `modere-${Date.now()}@exemple.fr`
  await page.goto('inscription')
  await page.getByLabel('Nom affiché').fill('Compte À Modérer')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mot de passe').fill(devPassword('Modere'))
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page.getByRole('heading', { name: 'Confirmez votre email' })).toBeVisible()
  await page.getByLabel('Code', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Confirmer mon compte' }).click()
  await login(page, email, devPassword('Modere'))
  await page.getByRole('button', { name: 'Se déconnecter' }).click()

  await login(page, 'nicolas@exemple.fr', devPassword('Owner'), true)
  await page.goto('admin')
  await (await openDashboardMenu(page, true)).getByRole('button', { name: 'Support & modération' }).click()
  await expect(page.locator('[data-moderation-panel]')).toBeVisible()
  // Le propriétaire n'est pas suspendable.
  await expect(page.locator('[data-moderation-refusal="nicolas@exemple.fr"]'))
    .toContainText('ne peut pas être suspendu')
  // Recherche du compte cible.
  await page.getByLabel('Rechercher un compte à modérer').fill(email)
  const row = page.locator(`[data-moderation-user="${email}"]`)
  await expect(row).toBeVisible()
  await expect(page.locator('[data-moderation-count]')).toContainText('1 compte affiché')
  // Suspension : motif + durée + confirmation explicite.
  await page.locator(`[data-moderation-toggle="${email}"]`).click()
  const submit = page.locator('[data-moderation-submit]')
  await expect(submit).toBeDisabled()
  await page.locator('[data-moderation-reason]').fill('Contenu partagé contraire aux règles (test e2e)')
  await page.locator('[data-moderation-duration]').selectOption('7')
  await expect(submit).toBeDisabled()
  await page.locator('[data-moderation-confirm]').check()
  await expect(submit).toBeEnabled()
  await submit.click()
  await expect(page.getByText('Compte suspendu, motif et durée journalisés.')).toBeVisible()
  await expect(row).toContainText('suspendu')
  await expect(row).toContainText('réactivation automatique')
  // Historique d'audit : suspension avec motif et durée.
  const history = page.locator('[data-moderation-history]')
  await expect(history).toContainText('Suspension')
  await expect(history).toContainText(email)
  await expect(history).toContainText('Contenu partagé contraire aux règles (test e2e)')
  // Filtre suspendus, puis réactivation motivée.
  await page.getByLabel('Filtrer les comptes par état').selectOption('suspendus')
  await expect(row).toBeVisible()
  await page.locator(`[data-moderation-toggle="${email}"]`).click()
  await page.locator('[data-moderation-reason]').fill('Recours accepté (test e2e)')
  await page.locator('[data-moderation-confirm]').check()
  await page.locator('[data-moderation-submit]').click()
  await expect(page.getByText('Compte réactivé, motif journalisé.')).toBeVisible()
  await expect(history).toContainText('Réactivation')
  await expect(history).toContainText('Recours accepté (test e2e)')
  // Refus serveur : suspension sans motif et auto-modération du propriétaire.
  const users = (await (await page.request.get('api/admin/users')).json()).users
  const owner = users.find((u: any) => u.email === 'nicolas@exemple.fr')
  const noReason = await page.request.post(`api/admin/users/${owner.id}/suspend`, { data: {} })
  expect(noReason.status()).toBe(400)
  const selfSuspend = await page.request.post(`api/admin/users/${owner.id}/suspend`,
    { data: { reason: 'Tentative interdite', durationDays: 7 } })
  expect(selfSuspend.status()).toBe(403)
})

test('E2E-SAAS-39: pages légales éditables propriétaire — markdown et aperçu côte à côte, image locale, publication, refus autres rôles', async ({ page, request, browser, baseURL }, testInfo) => {
  test.setTimeout(120_000)
  const imageName = `clause-e2e-${Date.now()}.png`
  const marker = `Clause e2e ${testInfo.project.name} ${Date.now()}`
  await login(page, 'nicolas@exemple.fr', devPassword('Owner'), true)
  const original = (await (await page.request.get('api/admin/legal-pages/cgv')).json()).page
  let imageId = 0
  try {
    await page.goto('admin')
    // Une page d'éditeur par page légale, propriétaire uniquement.
    const adminMenu = await openDashboardMenu(page, true)
    for (const label of ['Mentions légales (éditeur)', 'CGV / CGU (éditeur)', 'Confidentialité (éditeur)'])
      await expect(adminMenu.getByRole('button', { name: label })).toBeVisible()
    await adminMenu.getByRole('button', { name: 'CGV / CGU (éditeur)' }).click()
    const textarea = page.getByLabel('Contenu markdown CGV / CGU')
    await expect(textarea).toBeVisible()
    await expect(textarea).toHaveValue(/L221-28/)
    // Aperçu interprété côte à côte (desktop) / empilé (mobile), même rendu.
    const preview = page.locator('article.legal-article').first()
    await expect(preview).toContainText('L221-28')
    const mdBox = await textarea.boundingBox(); const pvBox = await preview.boundingBox()
    expect(mdBox && pvBox).toBeTruthy()
    if (testInfo.project.name === 'desktop-chromium') expect(pvBox!.x).toBeGreaterThan(mdBox!.x + 100)
    // Upload d'image locale via l'éditeur (PNG 1x1), puis placement.
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64')
    await page.locator('input[type="file"]').setInputFiles({ name: imageName, mimeType: 'image/png', buffer: png })
    await expect(page.getByText(/téléversée/)).toBeVisible()
    await page.getByRole('button', { name: 'Images locales' }).click()
    const uploaded = page.locator('figure').filter({ hasText: imageName })
    await expect(uploaded).toBeVisible()
    await uploaded.getByRole('button', { name: 'Placer', exact: true }).click()
    await expect(textarea).toHaveValue(/\/api\/legal-images\/\d+/)
    imageId = Number((await textarea.inputValue()).match(/\/api\/legal-images\/(\d+)/)![1])
    // Image non publiée : invisible du public, visible en aperçu propriétaire.
    expect((await request.get(`api/legal-images/${imageId}`)).status()).toBe(404)
    expect((await page.request.get(`api/legal-images/${imageId}`)).status()).toBe(200)
    // Édition markdown + aperçu synchronisé, script échappé dans l'aperçu.
    const edited = `${await textarea.inputValue()}\n\n## ${marker}\n\nTexte **publié** <script>alert(1)</script>\n`
    await textarea.fill(edited)
    await expect(preview).toContainText(marker)
    await expect(preview.locator('script')).toHaveCount(0)
    // Brouillon enregistré : la page publique ne change pas encore.
    await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click()
    await expect(page.getByText(/Brouillon enregistré/)).toBeVisible()
    const beforePublish = await (await request.get('api/legal/cgv')).json()
    expect(beforePublish.page.markdown).not.toContain(marker)
    // Publication confirmée : client voit la nouvelle version sanitisée.
    page.once('dialog', dialog => dialog.accept())
    await page.getByRole('button', { name: 'Publier', exact: true }).click()
    await expect(page.getByText(/Publié : version/)).toBeVisible()
    expect((await request.get(`api/legal-images/${imageId}`)).status()).toBe(200)
    await page.goto('cgv')
    await expect(page.getByRole('heading', { name: marker })).toBeVisible()
    await expect(page.locator('article.legal-article script')).toHaveCount(0)
    const img = page.locator(`article.legal-article img[src="/api/legal-images/${imageId}"]`)
    // Le navigateur attend l’approche du viewport pour une image loading=lazy.
    await img.evaluate(el => el.scrollIntoView({ block: 'center' }))
    await expect(img).toBeVisible()
    expect(await img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)
    // Audit : sauvegarde, publication et upload journalisés.
    const audit = (await (await page.request.get('api/admin/audit')).json()).entries
    for (const action of ['legal.draft.save', 'legal.publish', 'legal.image.upload'])
      expect(audit.some((e: any) => e.action === action), action).toBe(true)
    // Refus serveur et UI pour support, finance et cliente.
    for (const [email, password, totp] of [
      ['support@exemple.fr', devPassword('Support'), true],
      ['finance@exemple.fr', devPassword('Finance'), true],
      ['marie@exemple.fr', devPassword('Maker'), false],
    ] as const) {
      const ctx = await browser.newContext({ baseURL })
      const p2 = await ctx.newPage()
      await login(p2, email, password, totp)
      expect((await p2.request.get('api/admin/legal-pages/cgv')).status(), email).toBe(403)
      expect((await p2.request.put('api/admin/legal-pages/cgv',
        { data: { title: 'X', subtitle: '', markdown: 'piraté' } })).status(), email).toBe(403)
      expect((await p2.request.post('api/admin/legal-pages/cgv/publish')).status(), email).toBe(403)
      expect((await p2.request.post('api/admin/legal-images', {
        multipart: { file: { name: 'x.png', mimeType: 'image/png', buffer: png } },
      })).status(), email).toBe(403)
      if (totp) {
        await p2.goto('admin')
        await expect(p2.getByRole('alert').filter({ hasText: 'Accès administration refusé' }).or(p2.locator('#admin-sections'))).toHaveCount(1)
        if (await p2.locator('#admin-sections').count()) await openDashboardMenu(p2, true)
        await expect(p2.getByRole('button', { name: 'CGV / CGU (éditeur)' })).toHaveCount(0)
      }
      await ctx.close()
    }
    // SVG refusé même pour le propriétaire.
    const svg = await page.request.post('api/admin/legal-images', {
      multipart: { file: { name: 'x.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg><script>alert(1)</script></svg>') } },
    })
    expect(svg.status()).toBe(400)
  } finally {
    // Restauration du contenu d'origine (état dev partagé entre projets).
    await page.request.put('api/admin/legal-pages/cgv', {
      data: { title: original.draftTitle, subtitle: original.draftSubtitle, markdown: original.draftMarkdown },
    })
    await page.request.post('api/admin/legal-pages/cgv/publish')
    if (imageId) await page.request.delete(`api/admin/legal-images/${imageId}`)
  }
})

test('E2E-SAAS-40: Super admin Readonly — dashboard complet en lecture, écriture refusée partout', async ({ page, browser }, testInfo) => {
  await login(page, 'readonly@exemple.fr', devPassword('Readonly'), true)
  await page.goto('admin')
  await expect(page.getByText(/Super admin Readonly : accès en lecture seule/)).toBeVisible()
  const adminMenu = await openDashboardMenu(page, true)
  for (const label of ['Vue d’ensemble plateforme', 'Utilisateurs & clients', 'Abonnements & paiements',
    'Plans & prix', 'Codes promo', 'Feature flags', 'Mentions légales (éditeur)', 'CGV / CGU (éditeur)',
    'Confidentialité (éditeur)', 'Support & modération', 'Super admins & rôles', 'Journal d’audit', 'Paramètres plateforme'])
    await expect(adminMenu.getByRole('button', { name: label })).toBeVisible()
  // Éditeur légal consultable : markdown + aperçu, aucune écriture UI.
  await adminMenu.getByRole('button', { name: 'CGV / CGU (éditeur)' }).click()
  const textarea = page.getByLabel('Contenu markdown CGV / CGU')
  await expect(textarea).toBeVisible()
  await expect(textarea).toHaveAttribute('readonly', '')
  await expect(page.locator('article.legal-article').first()).toContainText('L221-28')
  await expect(page.getByRole('button', { name: 'Publier', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Enregistrer le brouillon' })).toHaveCount(0)
  await expect(page.getByText(/Lecture seule \(Super admin Readonly\)/)).toBeVisible()
  // Lectures API autorisées partout.
  for (const path of ['api/admin/overview', 'api/admin/users', 'api/admin/subscriptions', 'api/admin/plans',
    'api/admin/settings', 'api/admin/promo-codes', 'api/admin/feature-flags', 'api/admin/projects',
    'api/admin/support', 'api/admin/admins', 'api/admin/audit', 'api/admin/legal-pages/cgv',
    'api/admin/legal-pages/mentions-legales', 'api/admin/legal-images'])
    expect((await page.request.get(path)).status(), `GET ${path}`).toBe(200)
  // Écritures refusées serveur sur toutes les routes sensibles.
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64')
  const writes: [string, () => Promise<any>][] = [
    ['prix/essai', () => page.request.put('api/admin/settings', { data: { trialDays: 3 } })],
    ['plan', () => page.request.patch('api/admin/plans/2', { data: { maxCloudProjects: 1 } })],
    ['promo créer', () => page.request.post('api/admin/promo-codes', { data: { code: 'READONLY10', percentOff: 10 } })],
    ['promo basculer', () => page.request.patch('api/admin/promo-codes/1', { data: { isActive: false } })],
    ['promo annuler', () => page.request.post('api/admin/promo-codes/1/cancel')],
    ['flag écrire', () => page.request.put('api/admin/feature-flags', { data: { key: 'readonly_test', enabledGlobally: true } })],
    ['flag basculer', () => page.request.patch('api/admin/feature-flags/classes_beta', { data: { enabledGlobally: true } })],
    ['flag supprimer', () => page.request.delete('api/admin/feature-flags/classes_beta')],
    ['modération suspendre', () => page.request.post('api/admin/users/1/suspend', { data: { reason: 'test', durationDays: 1 } })],
    ['modération réactiver', () => page.request.post('api/admin/users/1/reactivate', { data: { reason: 'test' } })],
    ['rôles désigner', () => page.request.post('api/admin/admins', { data: { userId: 1, role: 'support' } })],
    ['rôles révoquer', () => page.request.delete('api/admin/admins/1')],
    ['abby relancer', () => page.request.post('api/admin/billing/retry-abby')],
    ['légal brouillon', () => page.request.put('api/admin/legal-pages/cgv', { data: { title: 'X', subtitle: '', markdown: 'piraté' } })],
    ['légal publier', () => page.request.post('api/admin/legal-pages/cgv/publish')],
    ['légal image upload', () => page.request.post('api/admin/legal-images', { multipart: { file: { name: 'x.png', mimeType: 'image/png', buffer: png } } })],
    ['légal image supprimer', () => page.request.delete('api/admin/legal-images/1')],
  ]
  for (const [label, run] of writes)
    expect((await run()).status(), label).toBe(403)
  // UI écriture absente : promo, flags, modération, désignation.
  await (await openDashboardMenu(page, true)).getByRole('button', { name: 'Codes promo' }).click()
  await expect(page.getByRole('button', { name: 'Créer le code promo' })).toHaveCount(0)
  await (await openDashboardMenu(page, true)).getByRole('button', { name: 'Feature flags' }).click()
  await expect(page.getByRole('button', { name: 'Enregistrer le flag' })).toHaveCount(0)
  await (await openDashboardMenu(page, true)).getByRole('button', { name: 'Super admins & rôles' }).click()
  await expect(page.getByText('Super admin Readonly : tout le dashboard en lecture seule')).toBeVisible()
  // Le propriétaire peut assigner le rôle (idempotent sur le compte dev).
  const ctx = await browser.newContext()
  const owner = await ctx.newPage()
  await login(owner, 'nicolas@exemple.fr', devPassword('Owner'), true)
  const users = (await (await owner.request.get('api/admin/users')).json()).users
  const readonlyUser = users.find((u: any) => u.email === 'readonly@exemple.fr')
  const designated = await owner.request.post('api/admin/admins',
    { data: { userId: readonlyUser.id, role: 'super_admin_readonly' } })
  expect(designated.status()).toBe(200)
  await ctx.close()
  void testInfo
})

test('E2E-SAAS-41: historique immuable des versions légales, restauration en brouillon, acceptation CGV enregistrée', async ({ page, request, browser, baseURL }, testInfo) => {
  test.setTimeout(120_000)
  const marker = `Historique e2e ${testInfo.project.name} ${Date.now()}`
  await login(page, 'nicolas@exemple.fr', devPassword('Owner'), true)
  const original = (await (await page.request.get('api/admin/legal-pages/cgv')).json()).page
  try {
    // Publication d'une nouvelle version : l'ancienne reste dans l'historique.
    await page.request.put('api/admin/legal-pages/cgv', {
      data: { title: original.draftTitle, subtitle: original.draftSubtitle, markdown: `${original.draftMarkdown}\n\n## ${marker}\n` },
    })
    const published = (await (await page.request.post('api/admin/legal-pages/cgv/publish')).json()).page
    const history = (await (await page.request.get('api/admin/legal-pages/cgv/history')).json()).versions
    expect(history.length).toBeGreaterThanOrEqual(2)
    expect(history[0].version).toBe(published.version)
    const previous = history.find((v: any) => v.version === published.version - 1)
    expect(previous).toBeTruthy()
    const previousContent = (await (await page.request.get(`api/admin/legal-pages/cgv/history/${previous.version}`)).json()).version
    expect(previousContent.markdown).not.toContain(marker)
    // Pied de page public : version en vigueur datée.
    await page.goto('cgv')
    await expect(page.getByText(new RegExp(`Version ${published.version} — en vigueur depuis le`))).toBeVisible()
    // Restauration en brouillon : public inchangé jusqu'à republication.
    const restored = await page.request.post('api/admin/legal-pages/cgv/restore', { data: { version: previous.version } })
    expect(restored.status()).toBe(200)
    const draft = (await (await page.request.get('api/admin/legal-pages/cgv')).json()).page
    expect(draft.draftMarkdown).not.toContain(marker)
    expect(draft.publishedMarkdown).toContain(marker)
    await page.request.post('api/admin/legal-pages/cgv/publish')
    const publicAfter = (await (await request.get('api/legal/cgv')).json()).page
    expect(publicAfter.markdown).not.toContain(marker)
    expect(publicAfter.version).toBe(published.version + 1)
    // Historique toujours complet après restauration + republication.
    const history2 = (await (await page.request.get('api/admin/legal-pages/cgv/history')).json()).versions
    expect(history2.map((v: any) => v.version)).toContain(published.version)
    // Readonly : historique et acceptations consultables, restauration refusée.
    const roCtx = await browser.newContext({ baseURL })
    const ro = await roCtx.newPage()
    await login(ro, 'readonly@exemple.fr', devPassword('Readonly'), true)
    expect((await ro.request.get('api/admin/legal-pages/cgv/history')).status()).toBe(200)
    expect((await ro.request.get('api/admin/legal-acceptances')).status()).toBe(200)
    expect((await ro.request.post('api/admin/legal-pages/cgv/restore', { data: { version: previous.version } })).status()).toBe(403)
    await roCtx.close()
    // Acceptation CGV : refus sans case, enregistrement versionné avec session.
    const ctx = await browser.newContext({ baseURL })
    const client = await ctx.newPage()
    const email = `cgv-accept-${Date.now()}-${testInfo.project.name}@exemple.fr`
    await client.goto('inscription')
    await client.waitForLoadState('networkidle')
    await fillStable(client, 'Nom affiché', 'Acceptation CGV')
    await fillStable(client, 'Email', email)
    await fillStable(client, 'Mot de passe', devPassword('Eleve'))
    await submitUntil(client, 'Créer mon compte', 'Confirmez votre email', async () => {
      await fillStable(client, 'Nom affiché', 'Acceptation CGV')
      await fillStable(client, 'Email', email)
      await fillStable(client, 'Mot de passe', devPassword('Eleve'))
    })
    await client.getByLabel('Code', { exact: true }).fill('123456')
    await client.getByRole('button', { name: 'Confirmer mon compte' }).click()
    await client.waitForLoadState('networkidle')
    await login(client, email, devPassword('Eleve'))
    const refused = await client.request.post('api/me/billing/checkout', { data: { planCode: 'maker', period: 'mensuel' } })
    expect(refused.status()).toBe(400)
    const wrongVersion = await client.request.post('api/me/billing/checkout',
      { data: { planCode: 'maker', period: 'mensuel', acceptCgv: true, cgvVersion: 9999 } })
    expect(wrongVersion.status()).toBe(409)
    const checkout = await client.request.post('api/me/billing/checkout',
      { data: { planCode: 'maker', period: 'mensuel', acceptCgv: true, cgvVersion: publicAfter.version } })
    expect(checkout.status()).toBe(200)
    const acceptances = (await (await page.request.get('api/admin/legal-acceptances')).json()).acceptances
    const mine = acceptances.find((a: any) => a.email === email)
    expect(mine).toBeTruthy()
    expect(mine.legalVersion).toBe(publicAfter.version)
    expect(mine.checkoutSessionId).toMatch(/^cs_dev_/)
    expect(mine.acceptedAt).toBeTruthy()
    await ctx.close()
  } finally {
    await page.request.put('api/admin/legal-pages/cgv', {
      data: { title: original.draftTitle, subtitle: original.draftSubtitle, markdown: original.draftMarkdown },
    })
    await page.request.post('api/admin/legal-pages/cgv/publish')
  }
})

// SPEC-86 : attribuer/retirer un rôle synchronise le groupe Cognito du
// même nom (mode dev : magasin local, même contrat que l'API admin
// SigV4 réelle prouvée en unitaire avec Cognito simulé).
test('E2E-SAAS-43: désignation, changement et révocation de rôle synchronisent le groupe Cognito du même nom', async ({ page, browser }, testInfo) => {
  test.setTimeout(120_000)
  const email = `roles-sync-${Date.now()}-${testInfo.project.name}@exemple.fr`
  const password = devPassword('Roles')
  const ctx = await browser.newContext()
  const fresh = await ctx.newPage()
  expect((await fresh.request.post('api/auth/register', { data: { email, password, name: 'Rôles Sync' } })).ok()).toBeTruthy()
  expect((await fresh.request.post('api/auth/confirm', { data: { email, code: '123456' } })).ok()).toBeTruthy()
  await login(fresh, email, password)
  await login(page, 'nicolas@exemple.fr', devPassword('Owner'), true)
  const users = (await (await page.request.get('api/admin/users')).json()).users
  const target = users.find((u: any) => u.email === email)
  expect(target).toBeTruthy()
  // Désignation support : groupe « support » synchronisé, note explicite.
  const designated = await page.request.post('api/admin/admins', { data: { userId: target.id, role: 'support' } })
  expect(designated.status()).toBe(200)
  const designatedBody = await designated.json()
  expect(designatedBody.cognito).toMatchObject({ group: 'support', warnings: [] })
  expect(designatedBody.note).toContain('groupe Cognito « support » synchronisé')
  // Liste des rôles : groupe du même nom exposé.
  let admins = (await (await page.request.get('api/admin/admins')).json()).admins
  expect(admins.find((a: any) => a.userId === target.id)).toMatchObject({ role: 'support', cognitoGroup: 'support' })
  // UI administration rôles + capture jointe au rapport Playwright.
  await page.goto('admin?tab=admins')
  await expect(page.getByText('groupe Cognito « support »').first()).toBeVisible()
  await expect(page.getByText(/attribuer un rôle ajoute la personne au groupe Cognito du même nom/)).toBeVisible()
  await testInfo.attach('administration-roles-groupes-cognito', {
    body: await page.screenshot({ fullPage: true }), contentType: 'image/png',
  })
  // Changement de rôle : ajout finance, retrait support.
  const changed = await page.request.post('api/admin/admins', { data: { userId: target.id, role: 'finance' } })
  expect(changed.status()).toBe(200)
  const changedBody = await changed.json()
  expect(changedBody.cognito.group).toBe('finance')
  expect(changedBody.cognito.removedGroups).toContain('support')
  admins = (await (await page.request.get('api/admin/admins')).json()).admins
  expect(admins.find((a: any) => a.userId === target.id)).toMatchObject({ role: 'finance', cognitoGroup: 'finance' })
  // Révocation : retrait du groupe, rôle disparu, audit complet.
  const revoked = await page.request.delete(`api/admin/admins/${target.id}`)
  expect(revoked.status()).toBe(200)
  expect((await revoked.json()).note).toContain('retiré du groupe Cognito « finance »')
  admins = (await (await page.request.get('api/admin/admins')).json()).admins
  expect(admins.find((a: any) => a.userId === target.id)).toBeFalsy()
  const audit = (await (await page.request.get('api/admin/audit')).json()).entries
  const mine = audit.filter((e: any) => String(e.targetId) === String(target.id)
    && ['admin.designate', 'admin.revoke'].includes(e.action))
  expect(mine.map((e: any) => e.action)).toEqual(expect.arrayContaining(['admin.designate', 'admin.revoke']))
  expect(mine.find((e: any) => e.action === 'admin.revoke').detail).toMatchObject({ role: 'finance', group: 'finance' })
  await ctx.close()
})

test('E2E-SAAS-48: ajout de rôle lent affiche le loader plein écran libellé, bloque la page, puis disparaît', async ({ page, browser }, testInfo) => {
  test.setTimeout(120_000)
  const email = `loader-admin-${Date.now()}-${testInfo.project.name}@exemple.fr`
  const password = devPassword('Loader')
  const ctx = await browser.newContext()
  const fresh = await ctx.newPage()
  expect((await fresh.request.post('api/auth/register', { data: { email, password, name: 'Loader Admin' } })).ok()).toBeTruthy()
  expect((await fresh.request.post('api/auth/confirm', { data: { email, code: '123456' } })).ok()).toBeTruthy()
  await login(fresh, email, password)
  await login(page, 'nicolas@exemple.fr', devPassword('Owner'), true)
  const users = (await (await page.request.get('api/admin/users')).json()).users
  const target = users.find((u: any) => u.email === email)
  expect(target).toBeTruthy()
  // Action lente simulée : la désignation met 6 s à répondre.
  await page.route('**/api/admin/admins', async (route) => {
    if (route.request().method() === 'POST')
      await new Promise(r => setTimeout(r, 6000))
    await route.continue()
  })
  await page.goto('admin?tab=admins')
  await expect(page.getByRole('heading', { name: 'Super admins & rôles' })).toBeVisible()
  await page.locator('select').first().selectOption(String(target.id))
  await page.locator('select').nth(1).selectOption('support')
  await page.getByRole('button', { name: 'Désigner' }).click()
  const loader = page.locator('[data-admin-loader]')
  await expect(loader).toBeVisible()
  await expect(loader).toContainText('Ajout du rôle en cours…')
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(1)
  // Overlay plein écran : il couvre tout le viewport.
  const box = await loader.boundingBox()
  const viewport = page.viewportSize()!
  expect(box!.width).toBeGreaterThanOrEqual(viewport.width - 1)
  expect(box!.height).toBeGreaterThanOrEqual(viewport.height - 1)
  // Interactions bloquées : zone d'administration inert et overlay au
  // premier plan au centre comme aux coins du viewport.
  const blocked = await page.evaluate(() => {
    const busy = document.querySelector('[aria-busy="true"]')
    const at = (x: number, y: number) =>
      document.elementFromPoint(x, y)?.closest('[data-admin-loader]') != null
    return {
      inert: busy?.hasAttribute('inert') ?? false,
      center: at(innerWidth / 2, innerHeight / 2),
      corner: at(5, 5),
    }
  })
  expect(blocked).toEqual({ inert: true, center: true, corner: true })
  await testInfo.attach('administration-loader-plein-ecran', {
    body: await page.screenshot(), contentType: 'image/png',
  })
  await page.screenshot({ path: 'test-results/admin-loader-plein-ecran.png' })
  // Succès : loader disparu, note de synchronisation affichée.
  await expect(loader).toBeHidden({ timeout: 15_000 })
  await expect(page.getByText(/groupe Cognito « support » synchronisé/)).toBeVisible()
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
  // Nettoyage : révocation du rôle de test.
  expect((await page.request.delete(`api/admin/admins/${target.id}`)).status()).toBe(200)
  await ctx.close()
})

// Navigation dashboard (SPEC-89, demande Nicolas 2026-12-19) : chaque
// onglet est une page distincte, le rafraîchissement retombe sur le
// même onglet, avant/arrière traverse les onglets, anciennes URL
// ?onglet= migrées vers la page canonique.
test('E2E-SAAS-49: chaque onglet du dashboard est une page distincte, refresh et avant/arrière cohérents', async ({ page }, testInfo) => {
  test.setTimeout(180_000)
  await login(page, 'nicolas@exemple.fr', devPassword('Owner'), true)
  await expect(page).toHaveURL(/\/dashboard\/vue-ensemble$/)
  const tabs: Array<[string, string, string]> = [
    ['Vue d’ensemble', 'vue-ensemble', 'Bonjour'],
    ['Mes projets', 'projets', 'Mes projets'],
    ['Ma classe', 'classe', 'Ma classe'],
    ['Projets par classe', 'projets-classe', 'Projets par classe'],
    ['Mon profil', 'profil', 'Mon profil'],
    ['Mon abonnement', 'abonnement', 'Mon abonnement'],
    ['Factures', 'factures', 'Factures'],
    ['Sécurité', 'securite', 'Sécurité de mon compte'],
    ['Préférences', 'preferences', 'Préférences'],
    ['Aide / Support', 'aide', 'Comment pouvons-nous vous aider ?'],
  ]
  for (const [label, slug, heading] of tabs) {
    const menu = await openDashboardMenu(page)
    const link = menu.getByRole('link', { name: label, exact: true })
    await expect(link).toHaveAttribute('href', `/dashboard/${slug}`)
    await link.click()
    await expect(page).toHaveURL(new RegExp(`/dashboard/${slug}$`))
    await expect(page.getByRole('heading', { name: heading, exact: false }).first()).toBeVisible()
    if ((page.viewportSize()?.width ?? 1440) <= 760) await expect(menu).toBeHidden()
    const active = page.locator('#dashboard-navigation a[href="/dashboard/' + slug + '"]')
    await expect(active).toHaveAttribute('aria-current', 'page')
    await expect(page.locator('main')).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
    // Rafraîchir retombe sur le même onglet.
    await page.reload()
    await expect(page).toHaveURL(new RegExp(`/dashboard/${slug}$`))
    await expect(page.getByRole('heading', { name: heading, exact: false }).first()).toBeVisible()
    await expect(active).toHaveAttribute('aria-current', 'page')
  }
  await testInfo.attach('dashboard-aide.png', { body: await page.screenshot(), contentType: 'image/png' })
  // Avant/arrière : on retraverse les onglets visités.
  await page.goBack()
  await expect(page).toHaveURL(/\/dashboard\/preferences$/)
  await expect(page.getByRole('heading', { name: 'Préférences' })).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\/dashboard\/securite$/)
  await page.getByLabel('Mot de passe actuel').fill('exemple')
  await page.getByLabel('Nouveau mot de passe').fill('nouveau')
  await page.getByLabel('Confirmer le mot de passe').fill('différent')
  await page.getByRole('button', { name: 'Changer mon mot de passe' }).click()
  await expect(page.getByRole('alert')).toHaveText('Les deux mots de passe ne correspondent pas.')
  await page.goForward()
  await expect(page).toHaveURL(/\/dashboard\/preferences$/)
  // Anciennes URL et entrées connues migrées proprement.
  await page.goto('dashboard?onglet=projets')
  await expect(page).toHaveURL(/\/dashboard\/projets$/)
  const creation = page.getByRole('button', { name: '+ Nouveau projet' })
  await expect(creation).toBeVisible()
  if (await creation.getAttribute('aria-expanded') === 'false') await creation.click()
  await expect(page.getByPlaceholder('Nom du nouveau projet')).toBeVisible()
  await page.goto('dashboard?onglet=abonnement&plan=maker&periode=annuel')
  await expect(page).toHaveURL(/\/dashboard\/abonnement\?plan=maker&periode=annuel$/)
  await page.goto('dashboard')
  await expect(page).toHaveURL(/\/dashboard\/vue-ensemble$/)
  await page.goto('dashboard/onglet-inconnu')
  await expect(page).toHaveURL(/\/dashboard\/vue-ensemble$/)
})

// Connexion / inscription déjà connecté (SPEC-89) : ouverture directe
// du site -> home, arrivée depuis une page interne -> retour à cette
// page, destination ?redirect= respectée (ancienne URL migrée),
// destination externe rejetée.
test('E2E-SAAS-50: connexion et inscription déjà connecté redirigent selon l’arrivée', async ({ page, context, baseURL }, testInfo) => {
  test.setTimeout(120_000)
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  await expect(page).toHaveURL(/\/dashboard\/vue-ensemble$/)
  // Ouverture directe du site sur la connexion (nouvel onglet, aucune
  // page précédente) : home, pas de formulaire.
  const direct = await context.newPage()
  await direct.goto('connexion')
  await expect(direct).toHaveURL(new URL('/', baseURL).href)
  await expect(direct.locator('h1')).toContainText('Vos idées prennent vie sur Arduino.')
  await testInfo.attach('connexion-connecte-home.png', { body: await direct.screenshot(), contentType: 'image/png' })
  // Même logique pour l’inscription.
  const directInscription = await context.newPage()
  await directInscription.goto('inscription')
  await expect(directInscription).toHaveURL(new URL('/', baseURL).href)
  // Destination externe rejetée : home, jamais hors du site.
  const external = await context.newPage()
  await external.goto('connexion?redirect=https%3A%2F%2Fevil.example%2Fphishing')
  await expect(external).toHaveURL(new URL('/', baseURL).href)
  await direct.close(); await directInscription.close(); await external.close()
  // Arrivée depuis une page interne (vrai lien) : retour à cette page.
  await page.goto('abonnements')
  await page.evaluate(() => {
    const a = document.createElement('a')
    a.href = '/connexion'; a.textContent = 'Se connecter'; document.body.appendChild(a); a.click()
  })
  await expect(page).toHaveURL(/\/abonnements$/)
  await page.evaluate(() => {
    const a = document.createElement('a')
    a.href = '/inscription'; a.textContent = 'Créer un compte'; document.body.appendChild(a); a.click()
  })
  await expect(page).toHaveURL(/\/abonnements$/)
  // Destination explicite : la page vers laquelle l’utilisateur allait.
  await page.goto('connexion?redirect=%2Fdashboard%2Fprojets')
  await expect(page).toHaveURL(/\/dashboard\/projets$/)
  await expect(page.getByRole('heading', { name: 'Mes projets', exact: true })).toBeVisible()
  // Ancienne destination ?onglet= migrée vers la page de l’onglet.
  await page.goto('connexion?redirect=%2Fdashboard%3Fonglet%3Dfactures')
  await expect(page).toHaveURL(/\/dashboard\/factures$/)
  await expect(page.getByRole('heading', { name: 'Factures', exact: true })).toBeVisible()
})

// Header documentation + liens aide (Nicolas 2026-12-19, SPEC-90) :
// « dans le header on abandonnera les 2 bouton de droite pour la
// vignette profile / déconnexion et a gauche le titre / logo
// pointera sur la home et plus l'éditeur » ; « si certaines parties
// de réponse IA pointent vers une page de la documentation,
// n'hésite pas a placer le lien pour y accéder directement ».
test('E2E-SAAS-51: header documentation vignette profil, brand home, aide IA lien direct documentation', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    localStorage.setItem('arduino-block-studio.local-ai-search-enabled', 'true')
    ;(window as any).LanguageModel = {
      availability: async () => 'available',
      create: async () => ({
        prompt: async () => JSON.stringify({
          answer: 'Utilisez le bloc « Variable », catégorie Variables & mémoire, en mode init : nom, type (dataType) et valeur initiale.',
          sources: [0], artifacts: [],
        }),
        destroy: () => {},
      }),
    }
  })
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  // Aide : lien direct dans la réponse + source, page réelle du bloc.
  await (await openDashboardMenu(page))
    .getByRole('link', { name: 'Aide / Support', exact: true }).click()
  await page.getByLabel('Rechercher dans l’aide').fill('quel bloc utiliser pour déclarer une variable ?')
  await page.getByRole('button', { name: 'Demander à l’IA locale', exact: true }).click()
  const result = page.locator('[data-help-ai-result]')
  const expectedHref = '/docs/blocks/donnees-et-operations/variables-et-memoire/variable/'
  await expect(result.locator('[data-help-doc-link]')).toHaveAttribute('href', expectedHref)
  await expect(result.locator('[data-help-doc-link]')).toContainText('Variable')
  await expect(result).toContainText('mode init')
  await expect(result.locator('[data-help-source-link]')).toHaveAttribute('href', expectedHref)
  await expect(result.locator('[data-help-source-link]')).toContainText('Ouvrir la documentation')
  await testInfo.attach('aide-lien-documentation.png', {
    body: await page.screenshot(), contentType: 'image/png',
  })
  await page.screenshot({ path: 'test-results/aide-lien-documentation.png' })
  // Le lien direct mène à la vraie page du bloc.
  await result.locator('[data-help-doc-link]').click()
  await expect(page).toHaveURL(new RegExp(expectedHref.replaceAll('/', '\\/') + '$'))
  await expect(page.locator('[data-docs-markdown] h1')).toContainText('Variable')
  // Header documentation connecté : brand home, vignette profil /
  // déconnexion, plus les boutons Documentation / Éditeur.
  const header = page.locator('header')
  await expect(header.locator('[data-docs-brand]')).toHaveAttribute('href', '/')
  const chip = header.locator('[data-docs-user-chip]')
  await expect(chip).toBeVisible()
  await expect(chip.getByRole('link')).toHaveAttribute('href', '/dashboard/profil')
  await expect(header.getByRole('link', { name: /éditeur/i }).first()).toHaveCount(0)
  await expect(header.getByRole('link', { name: 'Documentation', exact: true })).toHaveCount(0)
  await expect(header.locator('[data-docs-login]')).toHaveCount(0)
  await testInfo.attach('docs-header-connecte.png', {
    body: await page.screenshot(), contentType: 'image/png',
  })
  await page.screenshot({ path: 'test-results/docs-header-connecte.png' })
  // Déconnexion depuis la vignette, puis header déconnecté cohérent.
  await chip.getByRole('button', { name: 'Se déconnecter' }).click()
  await expect(page).toHaveURL(/\/connexion\?deconnecte=1$/)
  await page.goto('docs/')
  await expect(page.locator('#docs-navigation')).toBeAttached()
  await expect(page.locator('header [data-docs-brand]')).toHaveAttribute('href', '/')
  await expect(page.locator('header [data-docs-login]')).toBeVisible()
  await expect(page.locator('header [data-docs-user-chip]')).toHaveCount(0)
  await testInfo.attach('docs-header-deconnecte.png', {
    body: await page.screenshot(), contentType: 'image/png',
  })
  await page.screenshot({ path: 'test-results/docs-header-deconnecte.png' })
  // Brand → home.
  await page.locator('header [data-docs-brand]').click()
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Vos idées prennent vie sur Arduino.' })).toBeVisible()
})

// Marque unique, suffixe du titre Classe & Pro et dashboard SSR
// (SPEC-91, demandes Nicolas 2026-12-20) : même taille de logo/titre
// sur toutes les pages ; champ suffixe en Préférences, « - ICARE »
// header / « ICARE » footer, aucun tiret sans suffixe, refus serveur
// Maker ; onglets du dashboard présents dans le HTML initial (SSR),
// aucun chargement visible après l'affichage.
test('E2E-SAAS-52: dashboard SSR tous onglets, suffixe ICARE header/footer puis effacé', async ({ page, request }, testInfo) => {
  test.setTimeout(180_000)
  // Déconnecté : redirection serveur, aucun contenu d'onglet servi.
  const anonymous = await request.get('dashboard/preferences', { maxRedirects: 0 })
  expect(anonymous.status()).toBe(302)
  expect(anonymous.headers().location).toContain('/connexion?redirect=%2Fdashboard%2Fpreferences')
  await login(page, 'nicolas@exemple.fr', devPassword('Owner'), true)
  // HTML initial (avant hydratation) de chaque onglet : contenu déjà
  // présent, aucun « Chargement… », données du compte connecté.
  const tabs: Array<[string, string]> = [
    ['vue-ensemble', 'Bonjour Nicolas 👋'],
    ['projets', 'Nom du nouveau projet'],
    ['classe', 'Ma classe'],
    ['projets-classe', 'Projets par classe'],
    ['profil', 'Nom facturé'],
    ['abonnement', 'Plan actuel'],
    ['factures', 'Factures'],
    ['securite', 'Double authentification'],
    ['preferences', 'Suffixe du titre'],
    ['aide', 'Comment pouvons-nous vous aider ?'],
  ]
  for (const [slug, expected] of tabs) {
    const response = await page.request.get(`dashboard/${slug}`)
    expect(response.status(), slug).toBe(200)
    const html = await response.text()
    expect(html, slug).toContain(expected)
    expect(html, slug).toContain('Nicolas Choquet')
    expect(html, slug).not.toContain('Chargement…')
    // Onglets de navigation présents dès le HTML initial.
    expect(html, slug).toContain('href="/dashboard/preferences"')
  }
  // Définir le suffixe en Préférences (propriétaire = Classe & Pro).
  await page.goto('dashboard/preferences')
  const input = page.locator('[data-title-suffix-input]')
  await expect(input).toBeEnabled()
  await input.fill('ICARE')
  await expect(page.locator('[data-title-suffix-preview]')).toContainText('Arduino Block - ICARE')
  await expect(page.locator('[data-title-suffix-preview]')).toContainText('Arduino Block ICARE Studio')
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await expect(page.locator('header [data-brand-title]')).toHaveText('Arduino Block - ICARE')
  await expect(page.locator('footer [data-footer-title]')).toHaveText('Arduino Block ICARE Studio')
  await testInfo.attach('dashboard-suffixe-icare.png', { body: await page.screenshot(), contentType: 'image/png' })
  await page.screenshot({ path: 'test-results/dashboard-suffixe-icare.png' })
  // Persistance : le HTML SSR suivant porte déjà le suffixe.
  const ssrHtml = await (await page.request.get('dashboard/preferences')).text()
  expect(ssrHtml).toContain('Arduino Block - ICARE')
  expect(ssrHtml).toContain('Arduino Block ICARE Studio')
  // Même suffixe sur home, éditeur et documentation.
  await page.goto('./')
  await expect(page.locator('header [data-brand-title]')).toHaveText('Arduino Block - ICARE')
  await expect(page.locator('footer [data-footer-title]')).toHaveText('Arduino Block ICARE Studio')
  await testInfo.attach('home-suffixe-icare.png', { body: await page.screenshot(), contentType: 'image/png' })
  await page.goto('editor/')
  await expect(page.locator('header [data-brand-title]')).toHaveText('Arduino Block - ICARE')
  await expect(page.locator('footer [data-footer-title]')).toHaveText('Arduino Block ICARE Studio')
  await page.goto('docs/')
  await expect(page.locator('header [data-brand-title]')).toHaveText('Arduino Block - ICARE')
  await expect(page.locator('header [data-brand-section]')).toHaveText('Doc')
  // Effacer le suffixe : retour à l'affichage par défaut, sans tiret.
  await page.goto('dashboard/preferences')
  await page.locator('[data-title-suffix-input]').fill('')
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await expect(page.locator('header [data-brand-title]')).toHaveText('Arduino Block')
  await expect(page.locator('footer [data-footer-title]')).toHaveText('Arduino Block Studio')
  const clearedHtml = await (await page.request.get('dashboard/preferences')).text()
  expect(clearedHtml).not.toContain('Arduino Block - ICARE')
})

test('E2E-SAAS-53: même taille de logo et de titre sur toutes les pages, suffixe refusé en Maker', async ({ page }, testInfo) => {
  test.setTimeout(180_000)
  const measure = async () => page.evaluate(() => {
    const logo = document.querySelector('[data-brand-logo]')!.getBoundingClientRect()
    const title = document.querySelector('[data-brand-title]')!
    const section = document.querySelector('[data-brand-section]')!
    return {
      logoWidth: Math.round(logo.width), logoHeight: Math.round(logo.height),
      titleFont: getComputedStyle(title).fontSize,
      sectionFont: getComputedStyle(section).fontSize,
      titleText: title.textContent?.trim(),
    }
  })
  const measures: Record<string, Awaited<ReturnType<typeof measure>>> = {}
  for (const [name, url] of [['home', './'], ['abonnements', 'abonnements'], ['connexion', 'connexion'], ['documentation', 'docs/'], ['editeur', 'editor/']] as const) {
    await page.goto(url)
    await expect(page.locator('[data-brand-logo]').first()).toBeVisible()
    measures[name] = await measure()
    expect(measures[name]!.titleText, name).toBe('Arduino Block')
  }
  await login(page, 'marie@exemple.fr', devPassword('Maker'))
  for (const [name, url] of [['dashboard', 'dashboard/preferences'], ['admin', 'admin']] as const) {
    await page.goto(url)
    await expect(page.locator('[data-brand-logo]').first()).toBeVisible()
    measures[name] = await measure()
  }
  const sizes = Object.values(measures).map(m => [m.logoWidth, m.logoHeight, m.titleFont, m.sectionFont].join('/'))
  expect(new Set(sizes).size, JSON.stringify(measures)).toBe(1)
  const viewportWidth = page.viewportSize()?.width ?? 0
  expect(sizes[0]).toBe(viewportWidth > 800 ? '44/44/17px/17px' : '36/36/14px/14px')
  // Maker : champ verrouillé dans les Préférences, refus serveur 403,
  // aucun suffixe affiché.
  await page.goto('dashboard/preferences')
  await expect(page.locator('[data-title-suffix-input]')).toBeDisabled()
  await expect(page.getByText(/inclus dans le plan Classe & Pro/)).toBeVisible()
  const refused = await page.request.patch('api/me/profile', { data: { titleSuffix: 'ICARE' } })
  expect(refused.status()).toBe(403)
  expect((await refused.json()).data.code).toBe('PLAN_TITLE_SUFFIX')
  await expect(page.locator('header [data-brand-title]')).toHaveText('Arduino Block')
  await testInfo.attach('dashboard-maker-suffixe-verrouille.png', { body: await page.screenshot(), contentType: 'image/png' })
  await page.screenshot({ path: 'test-results/dashboard-maker-suffixe-verrouille.png' })
})
