import './nuxtAutoImport'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import DocsPage from '~/pages/docs/[[...slug]].vue'
import { docsEntries, docsHomeHref } from '~/services/docsCatalog'

describe('documentation web Vue', () => {
  it('COMP-DOCSWEB-01: renders documentation with the original theme, Markdown links and images', async () => {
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
      const brand = wrapper.get('header a[aria-label="Arduino Block Doc — Éditeur"]')
      expect(brand.attributes('href')).toBeTruthy()
      expect(brand.text()).toContain('Arduino Block')
      expect(brand.text()).toContain('Doc')
      expect(brand.text()).not.toContain('Studio')
      expect(brand.find('[aria-label="Arduino Block - ICARE Doc"]').exists()).toBe(true)
      expect(brand.get('img').attributes('src')).toContain('/icons/icon-64.png')
      expect(brand.get('img').attributes('alt')).toBe('')
      expect(wrapper.text()).toContain('Éditeur')
    } finally { wrapper.unmount() }
  })

  it('COMP-DOCSWEB-02: filters all documentation and opens the mobile sidebar', async () => {
    window.history.replaceState(null, '', docsHomeHref)
    const wrapper = mount(DocsPage, { attachTo: document.body })
    try {
      const docsTab = wrapper.get('#docs-tab-documentation')
      const blocksTab = wrapper.get('#docs-tab-blocks')
      const docsPanel = wrapper.get('#docs-panel-documentation')
      const blocksPanel = wrapper.get('#docs-panel-blocks')
      const docsSearch = docsPanel.get<HTMLInputElement>('input[type="search"]')
      const blocksSearch = blocksPanel.get<HTMLInputElement>('input[type="search"]')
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
      await wrapper.find('button[aria-label="Afficher le sommaire"]').trigger('click')
      expect(wrapper.find('button[aria-label="Afficher le sommaire"]').attributes('aria-expanded')).toBe('true')
      await wrapper.find('button[aria-label="Fermer le sommaire"]').trigger('click')
      expect(wrapper.find('button[aria-label="Afficher le sommaire"]').attributes('aria-expanded')).toBe('false')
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
    expect(rule('sidebar')).toContain('max-height:100%')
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
})
