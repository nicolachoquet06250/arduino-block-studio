import './nuxtAutoImport'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'
import * as nuxt from '../stubs/nuxt-imports'
import LandingHeader from '~/components/landing/LandingHeader.vue'
import PricingSection from '~/components/landing/PricingSection.vue'

// Home tarifs connectée/déconnectée (demande Nicolas 2026-12-18) :
// pas de « Mon espace » en nav, plan actuel désactivé, essai unique
// non promis aux non-éligibles, mêmes droits sur les cartes et le tableau.
afterEach(() => { vi.restoreAllMocks(); delete (globalThis as any).$fetch })

function mockSession(session: any) {
  ;(globalThis as any).$fetch = vi.fn(async () => {
    if (!session) throw new Error('401')
    return session
  })
}

describe('tarifs et comparatif', () => {
  it('COMP-TARIFS-01: déconnecté, essai proposé et droits réels dans les cartes et le comparatif', async () => {
    mockSession(null)
    const data = ref<unknown>(null)
    vi.spyOn(nuxt, 'useFetch').mockReturnValue({ data })
    const wrapper = mount(PricingSection)
    await flushPromises()
    const table = wrapper.get('table[aria-label="Comparatif détaillé"]')
    const rows = table.findAll('tbody tr')
    expect(table.findAll('thead th').map(cell => cell.text())).toEqual(['Comparatif détaillé', 'Découverte', 'Maker', 'Classe & Pro'])
    expect(rows[2]!.findAll('td').map(cell => cell.text())).toEqual(['3', 'Illimités', 'Illimités'])
    expect(rows[3]!.findAll('td').map(cell => cell.text())).toEqual(['5 versions', 'Illimité', 'Illimité'])
    expect(wrapper.get('article').text()).toContain('3 projets cloud synchronisés')
    expect(wrapper.get('article').text()).toContain('Historique de versions (5 versions)')
    expect(wrapper.text()).not.toMatch(/5 projets, en local|90 jours|30 sièges|0,50/)
    expect(wrapper.findAll('a').filter(a => /Essayer 14 jours/.test(a.text()))).toHaveLength(2)
    expect(wrapper.findAll('button[disabled]')).toHaveLength(0)

    // Les réglages du propriétaire remplacent les valeurs de repli dans les deux vues.
    data.value = {
      plans: [
        { code: 'decouverte', maxCloudProjects: 7, maxHistoryVersions: 9, sharingEnabled: true },
        { code: 'maker', priceYearlyCents: 7200, sharingEnabled: false },
      ],
      trialDays: 0,
    }
    await flushPromises()
    expect(wrapper.get('article').text()).toContain('7 projets cloud synchronisés')
    expect(wrapper.get('article').text()).toContain('Historique de versions (9 versions)')
    expect(rows[2]!.get('td').text()).toBe('7')
    expect(rows[3]!.get('td').text()).toBe('9 versions')
    expect(rows[4]!.findAll('td').map(cell => cell.text())).toEqual(['Partage seul', 'Import seul', '✓'])
    expect(wrapper.text()).not.toContain('Essayer')
    const annual = wrapper.get('[aria-pressed="false"]')
    expect(annual.text()).toBe('Annuel')
    await annual.trigger('click')
    expect(wrapper.text()).toContain('6 € / mois')
    expect(wrapper.get('a[href*="plan=maker"]').attributes('href')).toBe('/inscription?plan=maker&periode=annuel')
  })

  it('COMP-TARIFS-02: connecté Maker essai consommé, plan actuel désactivé, essai non promis', async () => {
    mockSession({ user: { displayName: 'Marie' }, plan: { code: 'maker', name: 'Maker' }, isOwner: false, trial: { eligible: false, consumed: true }, subscription: { status: 'actif', billingPeriod: 'mensuel' } })
    const wrapper = mount(PricingSection)
    await flushPromises()
    const current = wrapper.findAll('button[disabled]').find(b => b.text() === 'Plan actuel')
    expect(current).toBeDefined()
    expect(wrapper.text()).not.toMatch(/Essayer 14 jours/)
    // ADR-0036 : changement immédiat avec prorata, sans nouvel essai.
    expect(wrapper.text()).toContain('Changement immédiat avec prorata Stripe · sans nouvel essai')
    const classe = wrapper.findAll('a').find(a => a.text() === 'Changer pour Classe & Pro')
    expect(classe?.attributes('href')).toContain('/dashboard/abonnement?plan=classe_pro')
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

  it('COMP-TARIFS-06: connecté Maker mensuel, bascule annuelle proposée avec prorata', async () => {
    mockSession({ user: { displayName: 'Marie' }, plan: { code: 'maker', name: 'Maker' }, isOwner: false, trial: { eligible: false, consumed: true }, subscription: { status: 'actif', billingPeriod: 'mensuel' } })
    const wrapper = mount(PricingSection)
    await flushPromises()
    const annuel = wrapper.findAll('button').find(b => b.text().startsWith('Annuel'))!
    await annuel.trigger('click')
    await flushPromises()
    expect(annuel.attributes('aria-pressed')).toBe('true')
    expect(annuel.text()).toBe('Annuel −20 %')
    expect(wrapper.findAll('article')).toHaveLength(3)
    expect(wrapper.text().match(/7,20 € \/ mois/g)).toHaveLength(1)
    expect(wrapper.findAll('article')[1]!.text()).toContain('7,20 € / mois')
    expect(wrapper.findAll('article')[2]!.text()).toContain('15,20 € / mois')
    expect(wrapper.text()).toContain('Soit 86,40 € TTC facturés une fois par an')
    expect(wrapper.text()).toContain('Soit 182,40 € TTC facturés une fois par an')
    const passer = wrapper.findAll('a').find(a => a.text() === 'Passer en annuel')
    expect(passer?.attributes('href')).toContain('/dashboard/abonnement?plan=maker&periode=annuel')
    expect(wrapper.findAll('button[disabled]').map(b => b.text())).not.toContain('Plan actuel')
    expect(wrapper.text()).toContain('Changement immédiat avec prorata Stripe')
    await wrapper.get('[aria-pressed="false"]').trigger('click')
    expect(wrapper.text()).not.toContain('Tarifs — Annuel')
    expect(wrapper.findAll('article')[1]!.text()).toContain('9 € / mois')
    expect(wrapper.get('button[disabled]').text()).toBe('Plan actuel')
  })

  it('COMP-TARIFS-07: FAQ changement de plan immédiat avec prorata sans second abonnement', async () => {
    mockSession(null)
    const wrapper = mount(PricingSection, { props: { exclusiveFaq: true } })
    await flushPromises()
    expect(wrapper.findAll('details[name="faq-prix"]')).toHaveLength(5)
    expect(wrapper.findAll('details[open]')).toHaveLength(0)
    expect(wrapper.text()).toContain('Puis-je changer de plan ou de période ?')
    expect(wrapper.text()).toContain('jamais de second abonnement')
    expect(wrapper.text()).toContain('crédité sur vos prochaines factures')
  })

  it('COMP-TARIFS-05: nav connectée sans « Mon espace », vignette pseudo présente', async () => {
    mockSession({ user: { displayName: 'Marie Dupont' }, plan: { code: 'maker' }, isOwner: false })
    const wrapper = mount(LandingHeader, { props: { theme: 'system' } })
    await flushPromises()
    const navLinks = wrapper.get('nav').findAll('a').map(a => a.text())
    expect(navLinks).not.toContain('Mon espace')
    expect(wrapper.findAll('a').find(a => a.text() === 'Marie Dupont')?.attributes('href')).toBe('/dashboard/profil')
  })
})
