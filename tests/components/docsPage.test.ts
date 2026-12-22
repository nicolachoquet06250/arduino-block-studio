import './nuxtAutoImport'
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import DocsPage from '~/pages/docs/[[...slug]].vue'
import { docsEntries, docsHomeHref } from '~/services/docsCatalog'

describe('documentation web Vue', () => {
  afterEach(() => { vi.unstubAllGlobals() })
  it('COMP-DOCSWEB-01: renders documentation with the public header, Markdown links and images', async () => {
    const entry = docsEntries.find(page => page.sourcePath ===
      'docs/blocks/programmation-et-logique/programme/initialisation-setup.md')!
    expect(entry).toBeDefined()
    window.history.replaceState(null, '', entry.href)
    const wrapper = mount(DocsPage, { attachTo: document.body })
    try {
      expect(wrapper.get('#docs-tab-blocks').attributes('aria-selected')).toBe('true')
      expect(wrapper.find('[data-docs-markdown] h1').text()).toContain('Initialisation')
      expect(wrapper.find('[data-docs-markdown] img').attributes('src')).toBeTruthy()
      expect(wrapper.find('nav[aria-label="Fil d’Ariane"]').exists()).toBe(true)
      expect(wrapper.find('aside[aria-label="Navigation de la documentation"]').exists()).toBe(true)
      // SPEC-90 (Nicolas 2026-12-19) : titre / logo vers la home,
      // plus l'éditeur ; les 2 boutons de droite ont disparu.
      const brand = wrapper.get('header [data-docs-brand]')
      expect(brand.attributes('href')).toBe('/')
      expect(brand.attributes('aria-label')).toBe('Arduino Block Studio — Accueil')
      const logo = brand.get('[data-brand-mark] img[data-brand-logo]')
      expect(logo.attributes('src')).toBe('/figma-public/pictogramme.png')
      expect(logo.attributes('alt')).toBe('')
      expect(brand.get('[data-brand-title]').text()).toBe('Arduino Block')
      expect(brand.get('[data-brand-section]').text()).toBe('Studio')
      expect(brand.get('[data-docs-subtitle]').text()).toBe('Documentation et référence des blocs')
      await wrapper.get('button[aria-label="Afficher le sommaire"]').trigger('click')
      expect(wrapper.get('[aria-controls="docs-navigation"]').attributes('aria-expanded')).toBe('true')
      await wrapper.get('button[aria-label="Fermer le sommaire"]').trigger('click')
      expect(wrapper.get('[aria-controls="docs-navigation"]').attributes('aria-expanded')).toBe('false')
      const header = wrapper.get('header')
      expect(header.findAll('a').map(a => a.text().trim()))
        .not.toContain('Documentation')
      expect(header.findAll('a').map(a => a.text().trim())).not.toContain('Éditeur')
      expect(header.find('a[href="/editor/"]').exists()).toBe(false)
    } finally { wrapper.unmount() }
  })

  it('COMP-DOCSWEB-02: shows the documentation overview and filters both sections independently', async () => {
    window.history.replaceState(null, '', docsHomeHref)
    const wrapper = mount(DocsPage, { attachTo: document.body })
    try {
      await nextTick()
      const overview = wrapper.get('[data-docs-overview]')
      expect(overview.get('h1').text()).toBe('Documentation ArduinoBlock Studio')
      expect(overview.text()).toContain('75 blocs')
      expect(overview.findAll('a[href^="/docs/blocks/"]')).toHaveLength(6)
      const links = overview.findAll('a')
      expect(links).toHaveLength(11)
      for (const link of links) {
        const path = link.attributes('href')?.split('?')[0]
        expect(docsEntries.some(entry => entry.href === path), path).toBe(true)
      }
      const docsTab = wrapper.get('#docs-tab-documentation')
      const blocksTab = wrapper.get('#docs-tab-blocks')
      const docsPanel = wrapper.get('#docs-panel-documentation')
      const blocksPanel = wrapper.get('#docs-panel-blocks')
      const docsSearch = docsPanel.get<HTMLInputElement>('input[type="search"]')
      const blocksSearch = blocksPanel.get<HTMLInputElement>('input[type="search"]')
      expect(docsSearch.attributes('placeholder')).toBe('Rechercher une page…')
      expect(blocksSearch.attributes('placeholder')).toBe('Rechercher un bloc…')
      expect(docsTab.attributes('aria-selected')).toBe('true')
      expect(docsPanel.find('a[href*="/docs/blocks/"]').exists()).toBe(false)
      await docsSearch.setValue('architecture')
      expect(docsPanel.findAll('nav a').length).toBeGreaterThan(0)
      expect(docsPanel.find('a[href*="/docs/blocks/"]').exists()).toBe(false)

      await docsTab.trigger('keydown', { key: 'ArrowRight' })
      expect(blocksTab.attributes('aria-selected')).toBe('true')
      expect(document.activeElement).toBe(blocksTab.element)
      expect(docsPanel.isVisible()).toBe(false)
      expect(blocksSearch.element.value).toBe('')
      await blocksSearch.setValue('EEPROM')
      const results = blocksPanel.findAll('nav a')
      expect(results.length).toBeGreaterThan(0)
      expect(results.every(result => result.attributes('href')?.includes('/docs/blocks/'))).toBe(true)

      await docsTab.trigger('click')
      expect(docsSearch.element.value).toBe('architecture')
      await blocksTab.trigger('click')
      expect(blocksSearch.element.value).toBe('EEPROM')
      await blocksSearch.setValue('unmatched-docs-zxy9')
      expect(blocksPanel.get('[role="status"]').text()).toContain('Aucun document')
      await blocksPanel.get('button[aria-label="Effacer la recherche"]').trigger('click')
      expect(blocksSearch.element.value).toBe('')
      expect(docsSearch.element.value).toBe('architecture')
    } finally { wrapper.unmount() }
  })

  it('COMP-DOCSWEB-04: sidebar bornée à la hauteur de la page, résultat IA scrollable sans dépassement', () => {
    // Demande Nicolas 2026-12-19 : « la hauteur max de la sidebar soit
    // la hauteur de la page et au-delà la section devient scrollable ».
    const source = readFileSync('app/pages/docs/[[...slug]].vue', 'utf8')
    const rule = (selector: string) => {
      const start = source.indexOf(`.${selector} {`)
      expect(start, `.${selector}`).toBeGreaterThan(-1)
      return source.slice(start, source.indexOf('}', start))
    }
    // Sidebar : jamais plus haute que la page, rien ne dépasse en bas.
    expect(rule('sidebar')).toMatch(/max-height:calc\(100dvh - \d+px\)/)
    expect(rule('sidebar')).toContain('min-height:0')
    expect(rule('sidebar')).toContain('overflow:hidden')
    expect(rule('shell')).toContain('max-height:100dvh')
    expect(rule('shell')).toContain('overflow:hidden')
    expect(rule('panel')).toContain('min-height:0')
    expect(rule('panel')).toContain('overflow:hidden')
    // Section IA : peut rétrécir, son résultat défile à l'intérieur.
    expect(rule('localAi')).toContain('min-height:0')
    expect(rule('localAiResult')).toContain('min-height:0')
    expect(rule('localAiResult')).toContain('overflow-y:auto')
    expect(rule('localAiResult')).toContain('overscroll-behavior:contain')
    // Section plate : pas de carte (fond + bordure + coins) imbriquée.
    expect(rule('localAiResult')).not.toContain('border-radius')
    expect(rule('localAiResult')).not.toContain('background:')
    // Navigation mots-clés : bande toujours visible sous le résultat IA.
    expect(rule('navigation')).toContain('min-height:clamp(48px, 15%, 120px)')
    expect(rule('navigation')).toContain('overflow-y:auto')
    // Région scrollable atteignable et défilable au clavier.
    expect(source).toContain('data-local-ai-result tabindex="0" role="region"')
  })

  it('COMP-DOCSWEB-03: gives a clear 404 view for an unknown documentation document', () => {
    window.history.replaceState(null, '', docsHomeHref + 'does-not-exist/')
    const wrapper = mount(DocsPage)
    expect(wrapper.get('[role="status"]').text()).toContain('Document introuvable')
    expect(wrapper.find('[data-docs-markdown]').exists()).toBe(false)
  })

  it('COMP-DOCSWEB-05: header déconnecté cohérent home, Se connecter et Essayer gratuitement, pas de vignette', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })))
    window.history.replaceState(null, '', docsHomeHref)
    const wrapper = mount(DocsPage, { attachTo: document.body })
    try {
      await flushPromises(); await nextTick()
      const header = wrapper.get('header')
      expect(header.get('[data-docs-brand]').attributes('href')).toBe('/')
      expect(header.get('[data-docs-login]').attributes('href')).toBe('/connexion')
      expect(header.get('[data-docs-login]').text()).toContain('Se connecter')
      expect(header.get('[data-docs-try]').attributes('href')).toBe('/connexion')
      expect(header.get('[data-docs-try]').text()).toContain('Essayer gratuitement')
      expect(header.find('[data-docs-user-chip]').exists()).toBe(false)
      expect(header.find('button[aria-label="Se déconnecter"]').exists()).toBe(false)
      // Sur la page d’accueil le sommaire reste en ligne, même sur mobile.
      expect(header.find('button[aria-controls="docs-navigation"]').exists()).toBe(false)
      expect(wrapper.get('#docs-navigation').isVisible()).toBe(true)
      expect(wrapper.get('[data-docs-overview]').text()).not.toContain('IA')
    } finally { wrapper.unmount() }
  })

  it('COMP-DOCSWEB-06: header connecté, vignette profil et déconnexion comme les autres pages', async () => {
    const fetchMock = vi.fn(async (url: string) => url === '/api/auth/session'
      ? new Response(JSON.stringify({ user: { displayName: 'Marie' }, plan: { name: 'Maker' } }),
        { status: 200, headers: { 'content-type': 'application/json' } })
      : new Response('{}', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const assign = vi.fn()
    Object.defineProperty(window, 'location', {
      value: { ...window.location, assign, href: window.location.href },
      configurable: true,
    })
    window.history.replaceState(null, '', docsHomeHref)
    const wrapper = mount(DocsPage, { attachTo: document.body })
    try {
      await flushPromises(); await nextTick()
      const header = wrapper.get('header')
      expect(header.get('[data-docs-brand]').attributes('href')).toBe('/')
      const chip = header.get('[data-docs-user-chip]')
      expect(chip.get('a').attributes('href')).toBe('/dashboard/profil')
      expect(chip.get('a').text()).toBe('Marie · Maker')
      expect(header.find('[data-docs-login]').exists()).toBe(false)
      expect(header.find('[data-docs-try]').exists()).toBe(false)
      expect(header.findAll('a').map(a => a.text().trim())).not.toContain('Éditeur')
      await chip.get('button[aria-label="Se déconnecter"]').trigger('click')
      await flushPromises()
      expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' })
      expect(assign).toHaveBeenCalledWith('/connexion?deconnecte=1')
    } finally { wrapper.unmount() }
  })
})
