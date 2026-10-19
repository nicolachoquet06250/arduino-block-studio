import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import DocsPage from '@/components/DocsPage.vue'
import { docsEntries, docsHomeHref } from '@/services/docsCatalog'

describe('documentation web Vue', () => {
  it('COMP-DOCSWEB-01: renders documentation with the original theme, Markdown links and images', async () => {
    const entry = docsEntries.find(page => page.sourcePath ===
      'docs/blocks/programmation-et-logique/programme/initialisation-setup.md')!
    expect(entry).toBeDefined()
    window.history.replaceState(null, '', entry.href)
    const wrapper = mount(DocsPage, { attachTo: document.body })
    try {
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
      const search = wrapper.find('input[aria-label="Rechercher dans la documentation"]')
      await search.setValue('EEPROM')
      expect(wrapper.findAll('nav[aria-label="Pages de documentation"] a').length).toBeGreaterThan(0)
      expect(wrapper.find('nav[aria-label="Pages de documentation"]').text()).toMatch(/EEPROM/i)
      await search.setValue('unmatched-docs-zxy9')
      expect(wrapper.find('[role="status"]').text()).toContain('Aucun document')
      await wrapper.find('button[aria-label="Effacer la recherche"]').trigger('click')
      expect(wrapper.find('nav[aria-label="Pages de documentation"]').text()).toContain('blocks')
      await wrapper.find('button[aria-label="Afficher le sommaire"]').trigger('click')
      expect(wrapper.find('button[aria-label="Afficher le sommaire"]').attributes('aria-expanded')).toBe('true')
      await wrapper.find('button[aria-label="Fermer le sommaire"]').trigger('click')
      expect(wrapper.find('button[aria-label="Afficher le sommaire"]').attributes('aria-expanded')).toBe('false')
    } finally { wrapper.unmount() }
  })

  it('COMP-DOCSWEB-03: gives a clear 404 view for an unknown documentation document', () => {
    window.history.replaceState(null, '', docsHomeHref + 'does-not-exist/')
    const wrapper = mount(DocsPage)
    expect(wrapper.get('[role="status"]').text()).toContain('Document introuvable')
    expect(wrapper.find('[data-docs-markdown]').exists()).toBe(false)
  })
})
