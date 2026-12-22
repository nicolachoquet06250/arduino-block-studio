import './nuxtAutoImport'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { planCardLines, SAAS_PLANS } from '#shared/saas/plans'
import LandingHeader from '~/components/landing/LandingHeader.vue'
import PricingSection from '~/components/landing/PricingSection.vue'

// Home tarifs connectée/déconnectée (demande Nicolas 2026-12-18) :
// pas de « Mon espace » en nav, plan actuel désactivé, essai unique
// non promis aux non-éligibles, comparatif relié aux mêmes données que les cartes.
afterEach(() => { vi.restoreAllMocks(); delete (globalThis as any).$fetch })

function mockSession(session: any) {
  ;(globalThis as any).$fetch = vi.fn(async () => {
    if (!session) throw new Error('401')
    return session
  })
}

describe('tarifs et comparatif', () => {
  it('COMP-TARIFS-01: déconnecté, essai proposé, comparatif des trois offres, droits réels', async () => {
    mockSession(null)
    const wrapper = mount(PricingSection)
    await flushPromises()
    const table = wrapper.get('table')
    expect(table.findAll('th[scope="col"]').map(th => th.text()))
      .toEqual(['Comparatif détaillé', 'Découverte', 'Maker', 'Classe & Pro'])
    expect(table.findAll('th[scope="row"]')).toHaveLength(7)
    const plans = wrapper.findAll('article')
    expect(plans.map(plan => plan.get('h3').text())).toEqual(['Découverte', 'Maker', 'Classe & Pro'])
    expect(plans[0]!.get('svg[aria-label=".ino et .hex"]').element.closest('li')?.textContent)
      .toContain('Non inclus')
    expect(plans[1]!.get('svg[aria-label=".ino et .hex"]').element.closest('li')?.textContent)
      .not.toContain('Non inclus')
    expect(wrapper.get('[role="group"] [aria-pressed="true"]').text()).toBe('Mensuel')
    expect(wrapper.findAll('details[open]')).toHaveLength(4)
    expect(plans.map(plan => plan.findAll('li').length)).toEqual([8, 7, 7])
    for (const plan of plans) {
      expect(plan.get('svg[aria-label=".ino et .hex"]').element.closest('li')?.textContent)
        .toContain('partage par lien')
      expect(plan.text()).toContain('Suffixe personnalisé du titre')
    }
    // Un réglage du catalogue peut dissocier le partage de l’import.
    const maker = planCardLines({ ...SAAS_PLANS[1]!, sharingEnabled: false })
    expect(maker.included).toContain('Import .ino et .hex')
    expect(maker.excluded).toContain('Partage de projets par lien')
    const free = planCardLines({ ...SAAS_PLANS[0]!, sharingEnabled: true })
    expect(free.included).toContain('Partage de projets par lien')
    expect(free.excluded).toContain('Import .ino et .hex')
    expect(wrapper.find('details[name]').exists()).toBe(false)
    expect(wrapper.text()).toContain('3 projets cloud synchronisés')
    expect(wrapper.text()).toContain('Historique de versions (5 versions)')
    expect(wrapper.text()).not.toMatch(/5 projets, en local|90 jours|30 sièges|0,50/)
    expect(wrapper.findAll('a').filter(a => /Essayer 14 jours/.test(a.text()))).toHaveLength(2)
    for (const plan of plans.slice(1)) {
      expect(plan.text()).toContain('14 jours d’essai, puis abonnement payant')
      expect(plan.text()).not.toContain('sans carte')
    }
    const trial = wrapper.findAll('details')[1]!.text()
    expect(trial).toContain('Stripe peut demander une carte')
    expect(trial).toContain('Annulez avant la fin des 14 jours pour éviter la facturation')
    expect(wrapper.findAll('button[disabled]')).toHaveLength(0)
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
    const passer = wrapper.findAll('a').find(a => a.text() === 'Passer en annuel')
    expect(passer?.attributes('href')).toContain('/dashboard/abonnement?plan=maker&periode=annuel')
    expect(wrapper.findAll('button[disabled]').map(b => b.text())).not.toContain('Plan actuel')
    expect(wrapper.text()).toContain('Changement immédiat avec prorata Stripe')
  })

  it('COMP-TARIFS-07: FAQ changement de plan immédiat avec prorata sans second abonnement', async () => {
    mockSession(null)
    const wrapper = mount(PricingSection)
    await flushPromises()
    const item = wrapper.get('details')
    expect(item.get('summary').text()).toContain('Puis-je annuler quand je veux ?')
    expect(item.text()).toContain('Changer de plan ou de période')
    expect(item.text()).toContain('le même abonnement au prorata')
    expect(item.text()).toContain('débit immédiat ou avoir sur facture')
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
