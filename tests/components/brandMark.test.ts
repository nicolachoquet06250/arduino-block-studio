import './nuxtAutoImport'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import BrandMark from '~/components/BrandMark.vue'
import AppFooter from '~/components/AppFooter.vue'
import { clearBrandTitleSuffix } from '~/composables/useBrandTitleSuffix'

// Marque unique + suffixe du titre (SPEC-91, demande Nicolas
// 2026-12-20) : même taille de logo/titre sur toutes les pages,
// « - ICARE » header / « ICARE » footer en Classe & Pro, aucun tiret
// sans suffixe.

describe('marque unique et suffixe du titre', () => {
  afterEach(() => { clearBrandTitleSuffix(); vi.unstubAllGlobals() })

  it('COMP-SAAS-SUFFIXE-01: sans suffixe, titre sans tiret, section Studio ou Doc', () => {
    const studio = mount(BrandMark, { props: { titleSuffix: null } })
    expect(studio.attributes('aria-label')).toBe('Arduino Block Studio')
    expect(studio.get('[data-brand-title]').text()).toBe('Arduino Block')
    expect(studio.get('[data-brand-section]').text()).toBe('Studio')
    expect(studio.get('[data-brand-logo]').attributes('src')).toContain('/brand/pictogramme.webp')
    const doc = mount(BrandMark, { props: { section: 'Doc', titleSuffix: null } })
    expect(doc.attributes('aria-label')).toBe('Arduino Block Doc')
    expect(doc.get('[data-brand-title]').text()).not.toContain('-')
  })

  it('COMP-SAAS-SUFFIXE-02: avec suffixe ICARE, header avec tiret et footer sans tiret', () => {
    const brand = mount(BrandMark, { props: { titleSuffix: 'ICARE' } })
    expect(brand.attributes('aria-label')).toBe('Arduino Block - ICARE Studio')
    expect(brand.get('[data-brand-title]').text()).toBe('Arduino Block - ICARE')
    const footer = mount(AppFooter, { props: { documentation: true, titleSuffix: 'ICARE' } })
    expect(footer.get('[data-footer-title]').text()).toBe('Arduino Block ICARE Studio')
    const footerDefault = mount(AppFooter, { props: { titleSuffix: null } })
    expect(footerDefault.get('[data-footer-title]').text()).toBe('Arduino Block Studio')
  })

  it('COMP-SAAS-SUFFIXE-03: suffixe lu depuis la session connectée, absent déconnecté', async () => {
    vi.stubGlobal('$fetch', vi.fn(async () => ({ user: { displayName: 'Nicolas', titleSuffix: 'ICARE' } })))
    const connected = mount(BrandMark)
    await flushPromises()
    expect(connected.get('[data-brand-title]').text()).toBe('Arduino Block - ICARE')
    connected.unmount()
    clearBrandTitleSuffix()
    vi.stubGlobal('$fetch', vi.fn(async () => { throw new Error('401') }))
    const anonymous = mount(BrandMark)
    await flushPromises()
    expect(anonymous.get('[data-brand-title]').text()).toBe('Arduino Block')
    expect(anonymous.attributes('aria-label')).toBe('Arduino Block Studio')
    anonymous.unmount()

    vi.useFakeTimers()
    try {
      const user = { titleSuffix: 'Personnel' }
      const expiresAt = new Date(Date.now() + 20000).toISOString()
      const fetch = vi.fn()
        .mockResolvedValueOnce({ user, classBrand: { titleSuffix: 'ICARE', expiresAt } })
        .mockResolvedValueOnce({ user, classBrand: { titleSuffix: null, expiresAt } })
        .mockResolvedValue({ user })
      vi.stubGlobal('$fetch', fetch)
      const header = mount(BrandMark)
      const footer = mount(AppFooter)
      await flushPromises()
      expect(header.attributes('aria-label')).toBe('Arduino Block - ICARE Studio')
      expect(footer.get('[data-footer-title]').text()).toBe('Arduino Block ICARE Studio')
      expect(fetch).toHaveBeenCalledTimes(1)
      await vi.advanceTimersByTimeAsync(15000)
      expect(header.attributes('aria-label')).toBe('Arduino Block Studio')
      await vi.advanceTimersByTimeAsync(5000)
      expect(header.attributes('aria-label')).toBe('Arduino Block - Personnel Studio')
      header.unmount()
      footer.unmount()
      expect(vi.getTimerCount()).toBe(0)
    } finally { vi.useRealTimers() }
  })

  it('COMP-SAAS-SUFFIXE-04: marque publique et marque de l’éditeur, suffixe et titre de documentation', () => {
    const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')
    const brand = read('app/components/BrandMark.vue')
    // Marque de l’éditeur : 44 px / 17 px desktop, 36 px / 14 px mobile.
    expect(brand).toMatch(/\.brandIcon \{\s*display: block;\s*width: 44px;\s*height: 44px;/)
    expect(brand).toMatch(/\.brandWordmarkTitle,\s*\.brandWordmarkSection \{\s*font-size: 17px;/)
    expect(brand).toMatch(/@media \(max-width: 800px\) \{[\s\S]*\.brandIcon \{ width: 36px; height: 36px; \}[\s\S]*font-size: 14px;/)
    // Aucun header ne redéfinit sa propre taille de marque.
    for (const header of [
      'app/components/landing/LandingHeader.vue',
      'app/components/saas/SaasShell.vue',
      'app/components/AppHeader.vue',
      'app/pages/docs/[[...slug]].vue',
    ]) {
      const source = read(header)
      expect(source, header).toContain('BrandMark')
      expect(source, header).not.toMatch(/\.brand img|\.brand \{[^}]*font-size: clamp/)
    }
    const landing = mount(BrandMark, { props: { publicDesign: true, titleSuffix: 'ICARE' } })
    expect(landing.get('[data-brand-logo]').attributes('src')).toBe('/figma-public/pictogramme.png')
    expect(landing.get('[data-brand-title]').text()).toBe('ArduinoBlock - ICARE')
    expect(landing.attributes('aria-label')).toBe('Arduino Block - ICARE Studio')
    const docs = read('app/pages/docs/[[...slug]].vue')
    expect(docs).toContain('brandHeaderLine(docsTitleSuffix)')
    expect(docs).toContain('data-docs-brand')
    // Dashboard SSR : données avant le premier rendu, pas en onMounted.
    const dashboard = read('app/pages/dashboard.vue')
    expect(dashboard).toContain('useAsyncData(')
    expect(dashboard).toContain('useRequestFetch()')
    expect(dashboard).not.toMatch(/onMounted\(async \(\) => \{\s*await canonicalizeDashboardUrl\(\)/)
  })
})
