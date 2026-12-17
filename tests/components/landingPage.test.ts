import './nuxtAutoImport'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import LandingPage from '~/pages/index.vue'

const editor = '/editor/'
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
      expect(wrapper.get('header img').attributes('src')).toContain('brand/pictogramme.webp')
      expect(wrapper.get('img[src$="/editor-screenshot.png"]').attributes('alt')).toContain('Setup et Loop')
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-02: every call to action opens the editor on /editor', () => {
    const wrapper = mount(LandingPage)
    try {
      const ctas = wrapper.findAll('a').filter(link => /Essayer gratuitement/.test(link.text()))
      expect(ctas).toHaveLength(2)
      for (const cta of ctas) expect(cta.attributes('href')).toBe(editor)
      expect(wrapper.get('a[href="#tarifs"]').text()).toBe('Éditeur gratuit')
      expect(wrapper.get('nav a[href="#fonctionnalites"]').text()).toBe('Fonctionnalités')
      expect(wrapper.get('#fonctionnalites h2').text()).toBe('Des blocs au circuit')
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-03: shows the SaaS pricing section from the mockup', () => {
    const wrapper = mount(LandingPage)
    try {
      expect(wrapper.text()).toContain('Abonnements')
      expect(wrapper.text()).toContain('Commencez gratuitement, évoluez quand vous voulez')
      expect(wrapper.text()).toContain('Le plus choisi')
      expect(wrapper.text()).toContain('9 €')
      expect(wrapper.text()).toContain('19 €')
      expect(wrapper.get('nav a[href="/abonnements"]').text()).toBe('Tarifs')
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-04: presents the three benefits without claiming universal hardware support', () => {
    const wrapper = mount(LandingPage)
    try {
      expect(wrapper.text()).toContain('Sans compte · Sans installation')
      expect(wrapper.get('#fonctionnalites').text()).toContain('navigateur compatible')
      expect(wrapper.get('#fonctionnalites').findAll('li')).toHaveLength(3)
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-05: links the real wiring screenshot section directly to wiring mode', () => {
    const wrapper = mount(LandingPage)
    try {
      const section = wrapper.get('section[aria-labelledby="landing-wiring-title"]')
      expect(section.get('h2').text()).toBe('Visualisez vos branchements')
      expect(section.get('img').attributes('src')).toContain('landing/wiring-screenshot.png')
      expect(section.get('a').attributes('href')).toBe(editor + '?mode=wiring')
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-06: defaults to System, persists overrides and clears them on return to System', async () => {
    localStorage.setItem(themeKey, 'invalid')
    const wrapper = mount(LandingPage)
    try {
      const group = wrapper.get('[role="radiogroup"][aria-label="Thème de la page"]')
      const options = group.findAll<HTMLInputElement>('input[type=radio]')
      expect(options.map(option => option.attributes('aria-label'))).toEqual(['Clair', 'Système', 'Sombre'])
      expect(group.findAll('svg[aria-hidden=true]')).toHaveLength(3)
      expect(options.map(option => option.element.checked)).toEqual([false, true, false])
      expect(group.attributes('data-selected-theme')).toBe('system')
      expect(group.get('[data-theme-indicator]').attributes('aria-hidden')).toBe('true')
      expect(wrapper.attributes('data-theme')).toBe('system')
      await group.get<HTMLInputElement>('input[value="dark"]').setValue(true)
      expect(wrapper.attributes('data-theme')).toBe('dark')
      expect(localStorage.getItem(themeKey)).toBe('dark')
      expect(group.attributes('data-selected-theme')).toBe('dark')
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

  it('COMP-LANDING-08: pricing FAQ is a native exclusive accordion with a right marker', () => {
    const wrapper = mount(LandingPage)
    try {
      const items = wrapper.findAll('details[name="faq-prix"]')
      expect(items).toHaveLength(4)
      for (const item of items) {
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
      expect(footer.text()).toContain(`© ${new Date().getFullYear()} - Arduino Block ICARE Studio`)
      // Documentation en dernier de la 2e ligne (nav), poussé à droite par
      // margin-left:auto (demande Nicolas 2026-12-17).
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
      expect(navLinks[navLinks.length - 1]?.attributes('href')).toBe('/docs/')
      expect(footer.get('a[href="/docs/"]').text()).toContain('Documentation')
    } finally { wrapper.unmount() }
  })
})
