import './nuxtAutoImport'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import LandingHeader from '~/components/landing/LandingHeader.vue'
import PricingSection from '~/components/landing/PricingSection.vue'

// Home tarifs connectée/déconnectée (demande Nicolas 2026-12-18) :
// pas de « Mon espace » en nav, plan actuel désactivé, essai unique
// non promis aux non-éligibles, comparatif fusionné dans les cartes.
afterEach(() => { vi.restoreAllMocks(); delete (globalThis as any).$fetch })

function mockSession(session: any) {
  ;(globalThis as any).$fetch = vi.fn(async () => {
    if (!session) throw new Error('401')
    return session
  })
}

describe('pricing section fusionnée', () => {
  it('COMP-TARIFS-01: déconnecté, essai proposé, aucun comparatif séparé, droits réels', async () => {
    mockSession(null)
    const wrapper = mount(PricingSection)
    await flushPromises()
    expect(wrapper.text()).not.toContain('Comparatif détaillé')
    expect(wrapper.text()).toContain('3 projets cloud synchronisés')
    expect(wrapper.text()).toContain('Historique de versions (5 versions)')
    expect(wrapper.text()).not.toMatch(/5 projets, en local|90 jours|30 sièges|0,50/)
    expect(wrapper.findAll('a').filter(a => /Essayer 14 jours/.test(a.text()))).toHaveLength(2)
    expect(wrapper.findAll('button[disabled]')).toHaveLength(0)
  })

  it('COMP-TARIFS-02: connecté Maker essai consommé, plan actuel désactivé, essai non promis', async () => {
    mockSession({ user: { displayName: 'Marie' }, plan: { code: 'maker', name: 'Maker' }, isOwner: false, trial: { eligible: false, consumed: true } })
    const wrapper = mount(PricingSection)
    await flushPromises()
    const current = wrapper.findAll('button[disabled]').find(b => b.text() === 'Plan actuel')
    expect(current).toBeDefined()
    expect(wrapper.text()).not.toMatch(/Essayer 14 jours/)
    expect(wrapper.text()).toContain('Essai unique déjà utilisé')
    const classe = wrapper.findAll('a').find(a => a.text() === 'Passer à Classe & Pro')
    expect(classe?.attributes('href')).toContain('/dashboard?onglet=abonnement&plan=classe_pro')
  })

  it('COMP-TARIFS-03: connecté Découverte éligible, plan actuel désactivé, essai proposé sur les payants', async () => {
    mockSession({ user: { displayName: 'Élève' }, plan: { code: 'decouverte', name: 'Découverte' }, isOwner: false, trial: { eligible: true, consumed: false } })
    const wrapper = mount(PricingSection)
    await flushPromises()
    expect(wrapper.findAll('button[disabled]').map(b => b.text())).toContain('Plan actuel')
    expect(wrapper.findAll('a').filter(a => /Essayer 14 jours/.test(a.text()))).toHaveLength(2)
  })

  it('COMP-TARIFS-04: propriétaire, Classe & Pro actuel désactivé, autres inclus désactivés', async () => {
    mockSession({ user: { displayName: 'Nicolas' }, plan: { code: 'classe_pro', name: 'Classe & Pro' }, isOwner: true, trial: { eligible: false, consumed: false } })
    const wrapper = mount(PricingSection)
    await flushPromises()
    const disabled = wrapper.findAll('button[disabled]').map(b => b.text())
    expect(disabled).toContain('Plan actuel — propriétaire')
    expect(disabled.filter(t => t === 'Inclus')).toHaveLength(2)
    expect(wrapper.text()).not.toMatch(/Essayer 14 jours/)
  })

  it('COMP-TARIFS-05: nav connectée sans « Mon espace », vignette pseudo présente', async () => {
    mockSession({ user: { displayName: 'Marie Dupont' }, plan: { code: 'maker' }, isOwner: false })
    const wrapper = mount(LandingHeader, { props: { theme: 'system' } })
    await flushPromises()
    const navLinks = wrapper.get('nav').findAll('a').map(a => a.text())
    expect(navLinks).not.toContain('Mon espace')
    expect(wrapper.findAll('a').find(a => a.text() === 'Marie Dupont')?.attributes('href')).toBe('/dashboard?onglet=profil')
  })
})
