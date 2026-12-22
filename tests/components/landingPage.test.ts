import './nuxtAutoImport'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import LandingPage from '~/pages/index.vue'

const editor = '/editor/?demo=1'
const themeKey = 'arduino-block-studio.landing-theme'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('landing page', () => {
  it('COMP-LANDING-01: renders the hero title with the real logo and the real editor screenshot', () => {
    const wrapper = mount(LandingPage)
    try {
      expect(wrapper.get('h1').text()).toBe('Vos idées prennent vie sur Arduino.')
      expect(wrapper.get('header [data-brand-logo]').attributes('src')).toBe('/figma-public/pictogramme.png')
      expect(wrapper.get('img[src="/figma-public/uno-hero.png"]').attributes('alt')).toBe('')
      expect(wrapper.get('img[src$="/editor-screenshot.png"]').attributes('alt')).toContain('Setup et Loop')
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-02: header CTA goes to login when disconnected, page CTA opens the demo editor', () => {
    const wrapper = mount(LandingPage)
    try {
      const ctas = wrapper.findAll('a').filter(link => /Essayer gratuitement/.test(link.text()))
      expect(ctas).toHaveLength(2)
      // En-tête déconnecté -> connexion ; bouton dans la page -> démo.
      const headerCta = wrapper.get('header').findAll('a[href="/connexion"]')
        .find(link => /Essayer gratuitement/.test(link.text()))
      expect(headerCta).toBeDefined()
      expect(wrapper.get('main a[href="/editor/?demo=1"]').text()).toContain('Essayer gratuitement')
      expect(wrapper.get('section[aria-labelledby="landing-title"]').text()).toContain('Sans compte · Sans installation')
      // Bandeau « Éditeur gratuit … Abonnements » supprimé (demande
      // Nicolas 2026-12-18) ; la section prix elle-même reste.
      expect(wrapper.find('#landing-offer-title').exists()).toBe(false)
      expect(wrapper.text()).not.toContain('Éditeur gratuit')
      expect(wrapper.find('#tarifs').exists()).toBe(true)
      expect(wrapper.get('nav a[href="#fonctionnalites"]').text()).toBe('Fonctionnalités')
      expect(wrapper.get('#fonctionnalites h2').text()).toBe('Des blocs au circuit')
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-03: shows the SaaS pricing section from the mockup', () => {
    const wrapper = mount(LandingPage)
    try {
      const pricing = wrapper.get('#tarifs')
      expect(pricing.text()).toContain('Commencez gratuitement, évoluez quand vous voulez')
      expect(pricing.text()).toContain('Maker — le plus choisi')
      expect(pricing.text()).toContain('Le plus choisi')
      expect(pricing.text()).toContain('9 €')
      expect(pricing.text()).toContain('19 €')
      expect(pricing.get('table[aria-label="Comparatif détaillé"]').text()).toContain('Maker')
      expect(wrapper.get('nav a[href="#tarifs"]').text()).toBe('Tarifs')
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-04: presents the three benefits without claiming universal hardware support', () => {
    const wrapper = mount(LandingPage)
    try {
      const features = wrapper.get('#fonctionnalites')
      expect(features.text()).not.toMatch(/sans compte|sans installation/i)
      expect(features.text()).toContain('navigateur compatible')
      expect(features.findAll('li h3').map(title => title.text()))
        .toEqual(['Créez avec des blocs', 'Testez sans matériel', 'Passez sur votre carte'])
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-05: links the real wiring screenshot section directly to wiring mode', () => {
    const wrapper = mount(LandingPage)
    try {
      const section = wrapper.get('section[aria-labelledby="landing-wiring-title"]')
      expect(section.get('h2').text()).toBe('Visualisez vos branchements')
      expect(section.attributes('id')).toBe('cablage')
      expect(section.get('a img').attributes('src')).toContain('landing/wiring-screenshot.png')
      expect(section.get('a').attributes('href')).toBe(editor + '&mode=wiring')
      expect(wrapper.get('a[href="#cablage"]').text()).toBe('Voir le câblage')
      // Déconnecté inchangé : pas de « Créer un projet », section
      // branchements conservée.
      expect(wrapper.findAll('a').filter(link => /Créer un projet/.test(link.text()))).toHaveLength(0)
      expect(section.get('a').attributes('aria-label')).toContain('Ouvrir l’éditeur de câblage')
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-06: defaults to System, persists overrides and clears them on return to System', async () => {
    localStorage.setItem(themeKey, 'invalid')
    const wrapper = mount(LandingPage)
    try {
      // Deux instances synchronisées du même toggle : desktop dans
      // l'en-tête, mobile dans le menu burger (une seule visible selon
      // la largeur, CSS ≤ 800 px — vérifié en e2e E2E-LAND-07).
      const groups = wrapper.findAll('[role="radiogroup"][aria-label="Thème de la page"]')
      expect(groups).toHaveLength(2)
      expect(wrapper.get('nav [data-theme-toggle="mobile"]')).toBeDefined()
      expect(wrapper.get('[data-theme-toggle="desktop"]')).toBeDefined()
      const group = groups[0]!
      const options = group.findAll<HTMLInputElement>('input[type=radio]')
      expect(options.map(option => option.attributes('aria-label'))).toEqual(['Clair', 'Système', 'Sombre'])
      expect(group.findAll('img[aria-hidden=true]').map(icon => icon.attributes('src'))).toEqual([
        '/figma-public/light.svg', '/figma-public/system.svg', '/figma-public/dark.svg',
      ])
      expect(options.map(option => option.element.checked)).toEqual([false, true, false])
      expect(group.attributes('data-selected-theme')).toBe('system')
      expect(group.get('[data-theme-indicator]').attributes('aria-hidden')).toBe('true')
      expect(wrapper.attributes('data-theme')).toBe('system')
      await group.get<HTMLInputElement>('input[value="dark"]').setValue(true)
      expect(wrapper.attributes('data-theme')).toBe('dark')
      expect(localStorage.getItem(themeKey)).toBe('dark')
      expect(group.attributes('data-selected-theme')).toBe('dark')
      // L'instance desktop suit le même modèle.
      const desktop = wrapper.get('[data-theme-toggle="desktop"]')
      expect(desktop.attributes('data-selected-theme')).toBe('dark')
      expect(desktop.get<HTMLInputElement>('input[value="dark"]').element.checked).toBe(true)
      await group.get<HTMLInputElement>('input[value="light"]').setValue(true)
      expect(wrapper.attributes('data-theme')).toBe('light')
      await group.get<HTMLInputElement>('input[value="system"]').setValue(true)
      expect(wrapper.attributes('data-theme')).toBe('system')
      expect(localStorage.getItem(themeKey)).toBeNull()
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-07: explicit selection still works when storage is blocked', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('Storage disabled') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage disabled') })
    const wrapper = mount(LandingPage)
    try {
      expect(wrapper.attributes('data-theme')).toBe('system')
      await wrapper.get<HTMLInputElement>('input[value=dark]').setValue(true)
      expect(wrapper.attributes('data-theme')).toBe('dark')
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-08: homepage shows four independently expandable pricing answers with a right marker', () => {
    const wrapper = mount(LandingPage)
    try {
      const items = wrapper.findAll('#tarifs details')
      expect(items).toHaveLength(4)
      expect(items.map(item => item.get('summary').text())).toEqual([
        'Puis-je annuler quand je veux ?',
        'Comment fonctionne l’essai de 14 jours ?',
        'Et si je suis enseignant, mes élèves paient-ils ?',
        'Les prix incluent-ils la TVA ?',
      ])
      for (const item of items) {
        expect(item.element.hasAttribute('open')).toBe(true)
        expect(item.element.hasAttribute('name')).toBe(false)
        const summary = item.get('summary')
        // Question à gauche, marker chevron à droite dans le summary.
        expect(summary.element.children).toHaveLength(2)
        expect(summary.element.lastElementChild?.querySelector('svg')).not.toBeNull()
        expect(summary.element.lastElementChild?.getAttribute('aria-hidden')).toBe('true')
      }
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-09: home footer is the editor footer plus the documentation link', () => {
    const wrapper = mount(LandingPage)
    try {
      const footer = wrapper.get('footer')
      expect(footer.text()).toContain('By Nicolas Choquet | nicovers06.fr')
      expect(footer.text()).toContain(`© ${new Date().getFullYear()} - Arduino Block Studio`)
      expect(footer.findAll('a').map(link => link.attributes('href'))).toEqual([
        'https://nicovers06.fr',
        'https://www.linkedin.com/in/nicolas-choquet-23323993',
        'https://github.com/nicolachoquet06250/arduino-block-studio',
        'https://github.com/nicolachoquet06250',
        // Pages légales brouillon (SPEC-80), Documentation toujours en dernier.
        '/mentions-legales',
        '/cgv',
        '/confidentialite',
        '/docs/',
      ])
      const navLinks = footer.get('nav').findAll('a')
      // Les SVG peuvent être intégrés au bundle par Vite.
      expect(footer.findAll('nav a[aria-label] img[alt=""]')).toHaveLength(3)
      expect(footer.get('a[href="/docs/"] img').attributes('alt')).toBe('')
      expect(navLinks[navLinks.length - 1]?.attributes('href')).toBe('/docs/')
      expect(footer.get('a[href="/docs/"]').text()).toContain('Documentation')
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-10: connected header shows the profile/logout chip instead of the CTA', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url === '/api/auth/session') return { user: { displayName: 'Marie Dupont' } }
      return { loggedOut: true }
    })
    vi.stubGlobal('$fetch', fetchMock)
    const navigateMock = vi.fn(async () => {})
    vi.stubGlobal('navigateTo', navigateMock)
    const wrapper = mount(LandingPage)
    try {
      await vi.waitFor(() => expect(wrapper.get('header').text()).toContain('Marie Dupont'))
      const header = wrapper.get('header')
      expect(header.findAll('a').filter(link => /Essayer gratuitement/.test(link.text()))).toHaveLength(0)
      const chip = header.get('a[href="/dashboard/profil"]')
      expect(chip.text()).toBe('Marie Dupont')
      const logout = header.get('button[aria-label="Se déconnecter"]')
      expect(logout.text()).toBe('')
      expect(logout.find('svg').exists()).toBe(true)
      await logout.trigger('click')
      expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' })
      expect(navigateMock).toHaveBeenCalledWith('/connexion?deconnecte=1')
    } finally { wrapper.unmount(); vi.unstubAllGlobals() }
  })

  it('COMP-LANDING-11: connected hero becomes Créer un projet and Voir le câblage disappears', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url === '/api/auth/session') return { user: { displayName: 'Marie Dupont' } }
      return { loggedOut: true }
    })
    vi.stubGlobal('$fetch', fetchMock)
    const wrapper = mount(LandingPage)
    try {
      const main = wrapper.get('main')
      await vi.waitFor(() => expect(main.findAll('a').some(link => /Créer un projet/.test(link.text()))).toBe(true))
      const create = main.findAll('a').find(link => /Créer un projet/.test(link.text()))
      expect(create?.attributes('href')).toBe('/dashboard/projets')
      // Connecté : plus d'« Essayer gratuitement » dans la page, plus de
      // « Voir le câblage » ; en-tête vignette inchangée.
      expect(main.findAll('a').filter(link => /Essayer gratuitement/.test(link.text()))).toHaveLength(0)
      expect(wrapper.findAll('a').filter(link => link.text() === 'Voir le câblage')).toHaveLength(0)
      expect(main.text()).not.toContain('Sans compte · Sans installation')
      expect(wrapper.get('header a[href="/dashboard/profil"]').text()).toBe('Marie Dupont')
      const section = wrapper.get('section[aria-labelledby="landing-wiring-title"]')
      expect(section.get('a').attributes('aria-label')).toContain('Ouvrir l’éditeur de câblage')
      expect(section.get('a').attributes('href')).toBe(editor + '&mode=wiring')
    } finally { wrapper.unmount(); vi.unstubAllGlobals() }
  })

  it('COMP-LANDING-12: mobile theme toggle lives in the burger menu and a long pseudo stays in the chip', async () => {
    const longName = 'PseudoVraimentTresLongQuiDepasseLargementLaVignetteMobile'
    const fetchMock = vi.fn(async (url: string) => {
      if (url === '/api/auth/session') return { user: { displayName: longName } }
      return { loggedOut: true }
    })
    vi.stubGlobal('$fetch', fetchMock)
    const wrapper = mount(LandingPage)
    try {
      await vi.waitFor(() => expect(wrapper.get('header').text()).toContain(longName))
      // Le toggle mobile est dans la navigation (menu burger), pas dans
      // les actions de l'en-tête ; il pilote le même thème clair /
      // système / sombre que l'instance desktop.
      const mobileToggle = wrapper.get('nav#landing-navigation [data-theme-toggle="mobile"]')
      expect(mobileToggle.findAll('input[type=radio]').map(input => input.attributes('aria-label')))
        .toEqual(['Clair', 'Système', 'Sombre'])
      await mobileToggle.get<HTMLInputElement>('input[value="dark"]').setValue(true)
      expect(wrapper.attributes('data-theme')).toBe('dark')
      expect(localStorage.getItem(themeKey)).toBe('dark')
      await mobileToggle.get<HTMLInputElement>('input[value="light"]').setValue(true)
      expect(wrapper.attributes('data-theme')).toBe('light')
      await mobileToggle.get<HTMLInputElement>('input[value="system"]').setValue(true)
      expect(wrapper.attributes('data-theme')).toBe('system')
      // Vignette : pseudo complet dans le DOM (ellipsis visuelle en CSS,
      // mesurée en e2e), titre = pseudo entier, déconnexion présente.
      const chip = wrapper.get('header [data-user-chip]')
      const profile = chip.get('a[href="/dashboard/profil"]')
      expect(profile.text()).toBe(longName)
      expect(profile.attributes('title')).toBe(longName)
      expect(chip.get('button[aria-label="Se déconnecter"]').exists()).toBe(true)
      // Contrat CSS de la vignette adaptative (le rendu réel est mesuré
      // par E2E-LAND-07) : rétrécissement flex autorisé et ellipsis.
      const { readFileSync } = await import('node:fs')
      const { resolve } = await import('node:path')
      const header = readFileSync(resolve(process.cwd(), 'app/components/landing/LandingHeader.vue'), 'utf8')
      expect(header).toMatch(/\.userChip \{[^}]*min-width: 0;[^}]*max-width: min\(100%, 280px\)/)
      expect(header).toMatch(/\.userNameText \{[^}]*white-space: nowrap;[^}]*overflow: hidden;[^}]*text-overflow: ellipsis;/)
      expect(header).toMatch(/\.headerActions \{[^}]*min-width: 0;/)
      expect(header).toContain('.headerActions .desktopTheme { display: none; }')
      expect(header).toMatch(/\.nav \.mobileTheme \{ display: flex;/)
    } finally { wrapper.unmount(); vi.unstubAllGlobals() }
  })
})
