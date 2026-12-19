import './nuxtAutoImport'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ClassSessionCard from '~/components/saas/ClassSessionCard.vue'
import TeacherClassesPanel from '~/components/saas/TeacherClassesPanel.vue'
import ClassProjectsPanel from '~/components/saas/ClassProjectsPanel.vue'
import ThemePreferenceCards from '~/components/saas/ThemePreferenceCards.vue'
import HelpSupportPanel from '~/components/saas/HelpSupportPanel.vue'

// SPEC-81 + préférences/aide (demandes Nicolas 2026-12-18).
describe('sessions de classe, préférences et aide', () => {
  it('COMP-SAAS-CLASSE-01: élève Découverte, bouton rejoindre puis saisie du code', async () => {
    const wrapper = mount(ClassSessionCard, { props: { participation: null } })
    const button = wrapper.findAll('button').find(b => b.text() === 'Rejoindre une session à plusieurs')!
    expect(button).toBeDefined()
    await button.trigger('click')
    await wrapper.get('input[name="class-session-code"]').setValue('abcd-efgh-jklm')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('join')).toEqual([['abcd-efgh-jklm']])
  })

  it('COMP-SAAS-CLASSE-02: session active visible, départ possible, session terminée claire', async () => {
    const active = mount(ClassSessionCard, { props: { participation: {
      status: 'active', className: '6e B', teacherDisplayName: 'Mme Martin',
      expiresAt: new Date(Date.now() + 3600_000).toISOString(), projectCount: 2, maxSessionProjects: 30,
    } } })
    expect(active.text()).toContain('Session active : 6e B')
    expect(active.text()).toContain('tout projet que vous créez est enregistré dans le cloud dans cette classe')
    await active.findAll('button').find(b => b.text() === 'Quitter la session')!.trigger('click')
    expect(active.emitted('leave')).toHaveLength(1)

    const ended = mount(ClassSessionCard, { props: { participation: { status: 'inactive', className: '6e B' } } })
    expect(ended.text()).toContain('désactivée')
    expect(ended.text()).toContain('Vos projets existants sont conservés')
  })

  it('COMP-SAAS-CLASSE-03: enseignant, code affiché une fois, participants, activation', async () => {
    const wrapper = mount(TeacherClassesPanel, { props: {
      classes: [{ id: 7, name: '6e B', projectCount: 3,
        session: { id: 9, status: 'active', codeLast4: 'JKLM', expiresAt: new Date(Date.now() + 3600_000).toISOString() },
        participants: [{ id: 1, displayName: 'Élève Test', leftAt: null, projectCount: 2 }] }],
      generatedCodes: { 7: 'ABCD-EFGH-JKLM' },
    } })
    expect(wrapper.text()).toContain('ABCD-EFGH-JKLM')
    expect(wrapper.text()).toContain('il ne sera plus affiché après rechargement')
    expect(wrapper.text()).toContain('Élève Test')
    await wrapper.findAll('button').find(b => b.text() === 'Désactiver la session')!.trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([[7, 9, false, 8]])
    await wrapper.findAll('button').find(b => b.text() === 'Régénérer un code')!.trigger('click')
    expect(wrapper.emitted('generate')).toEqual([[7, 8]])
  })

  it('COMP-SAAS-CLASSE-04: projets par classe regroupés, auteur et consultation', async () => {
    const wrapper = mount(ClassProjectsPanel, { props: {
      groups: [{ class: { id: 7, name: '6e B' }, projects: [
        { id: 42, name: 'Feu tricolore', authorDisplayName: 'Élève Test', blockCount: 5, updatedAt: new Date().toISOString() },
      ] }],
      consultation: null,
    } })
    expect(wrapper.text()).toContain('6e B')
    expect(wrapper.text()).toContain('Feu tricolore')
    expect(wrapper.text()).toContain('par Élève Test')
    expect(wrapper.get('a').attributes('href')).toBe('/editor/?projetClasse=42')
    await wrapper.findAll('button').find(b => b.text() === 'Consulter')!.trigger('click')
    expect(wrapper.emitted('consult')).toEqual([[42]])
  })

  it('COMP-SAAS-CLASSE-05: cartes de thème Clair Système Sombre accessibles au clavier', async () => {
    const wrapper = mount(ThemePreferenceCards, { props: { modelValue: 'systeme' } })
    const radios = wrapper.findAll('input[type="radio"]')
    expect(radios.map(r => (r.element as HTMLInputElement).value)).toEqual(['clair', 'systeme', 'sombre'])
    expect((radios[1]!.element as HTMLInputElement).checked).toBe(true)
    expect(wrapper.text()).toContain('Clair')
    expect(wrapper.text()).toContain('Système suit automatiquement le thème de votre appareil.')
    await radios[0]!.setValue()
    expect(wrapper.emitted('update:modelValue')).toEqual([['clair']])
  })

  it('COMP-SAAS-CLASSE-06: aide aérée, FAQ et raccourcis sans promesse inventée', async () => {
    const wrapper = mount(HelpSupportPanel)
    expect(wrapper.text()).toContain('Comment pouvons-nous vous aider ?')
    expect(wrapper.text()).toContain('Documentation')
    expect(wrapper.text()).toContain('Questions fréquentes')
    expect(wrapper.text()).toContain('Mes élèves doivent-ils payer ?')
    // Jonction ouverte quel que soit le plan (Nicolas 2026-12-18).
    expect(wrapper.text()).toContain('quel que soit leur plan')
    expect(wrapper.text()).not.toMatch(/@|sous 24|délai de réponse|chat en direct/i)
    await wrapper.findAll('button').find(b => b.text().includes('Abonnement'))!.trigger('click')
    expect(wrapper.emitted('navigate')).toEqual([['subscription']])
  })
})

import { readFileSync } from 'node:fs'
describe('règle cartes', () => {
  it('COMP-SAAS-CLASSE-07: aucune carte imbriquée dans les onglets dashboard et préférences', () => {
    const dashboard = readFileSync('app/pages/dashboard.vue', 'utf8')
    // Les conteneurs d'onglet sont plats ; les cartes thèmes, classes
    // et projets par classe vivent directement sur le fond de page.
    expect(dashboard).not.toMatch(/<SaasCard[^>]*>\s*<(TeacherClassesPanel|ClassProjectsPanel|ThemePreferenceCards|HelpSupportPanel)/)
    expect(dashboard).toContain('flatSection')
    const shell = readFileSync('app/components/saas/SaasShell.vue', 'utf8')
    expect(shell).not.toContain('background-color: #0f172a; border: 1px solid var(--saas-line); border-top: none')
  })
})

import PromoCodesPanel from '~/components/saas/PromoCodesPanel.vue'
import FeatureFlagsPanel from '~/components/saas/FeatureFlagsPanel.vue'
describe('admin codes promo et flags', () => {
  it('COMP-SAAS-PROMO-01: code assigné, péremption et état Stripe affichés, annulation émise', async () => {
    const promo = { id: 3, code: 'PERSO20', percentOff: 20, status: 'actif', timesRedeemed: 0,
      assignedUser: { displayName: 'Marie Dupont', email: 'marie@exemple.fr' },
      expiresAt: new Date(Date.now() + 864e5).toISOString(), stripePromotionCodeId: 'promo_1', stripeActive: true }
    const wrapper = mount(PromoCodesPanel, { props: { promos: [promo], users: [{ id: 2, displayName: 'Marie Dupont', email: 'marie@exemple.fr' }] } })
    expect(wrapper.text()).toContain('assigné à Marie Dupont')
    expect(wrapper.text()).toContain('Stripe : actif')
    await wrapper.findAll('button').find(b => b.text() === 'Désactiver')!.trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([[promo]])
    await wrapper.findAll('button').find(b => b.text() === 'Annuler définitivement')!.trigger('click')
    expect(wrapper.emitted('cancel')).toEqual([[promo]])
  })

  it('COMP-SAAS-PROMO-02: flag activable désactivable supprimable, effet signalé', async () => {
    const flag = { id: 1, key: 'classes_beta', description: 'Classes', enabledGlobally: false, enabledForPlans: 'classe_pro', known: true, effect: 'Bloque Ma classe quand désactivé.' }
    const wrapper = mount(FeatureFlagsPanel, { props: { flags: [flag, { id: 2, key: 'inconnu', description: '', enabledGlobally: false, enabledForPlans: null, known: false, effect: 'Sans effet branché : ce flag ne pilote encore aucune fonctionnalité.' }] } })
    expect(wrapper.text()).toContain('Bloque Ma classe')
    expect(wrapper.text()).toContain('Sans effet branché')
    await wrapper.findAll('button').find(b => b.text() === 'Désactiver')!.trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([[flag]])
    await wrapper.findAll('button').filter(b => b.text() === 'Supprimer')[0]!.trigger('click')
    expect(wrapper.emitted('remove')).toEqual([[flag]])
  })
})

describe('jonction tous plans', () => {
  it('COMP-SAAS-CLASSE-08: bouton rejoindre visible quel que soit le plan, sans restriction classesEnabled', () => {
    const dashboard = readFileSync('app/pages/dashboard.vue', 'utf8')
    // La carte (et son bouton) est rendue sans condition de plan :
    // Découverte, Maker, Classe & Pro et propriétaire la voient.
    expect(dashboard).toContain('<ClassSessionCard :participation="classSession"')
    expect(dashboard).not.toMatch(/<ClassSessionCard[^>]*v-if/)
    expect(dashboard).not.toContain('!overview.plan.classesEnabled')
    // « Ma classe » / « Projets par classe » restent Classe & Pro.
    expect(dashboard).toContain('planAllowsClasses')
    // Le texte de session active ne parle plus du seul Découverte.
    const card = mount(ClassSessionCard, { props: { participation: {
      status: 'active', className: '6e B', teacherDisplayName: 'Mme Martin',
      expiresAt: new Date(Date.now() + 3600_000).toISOString(), projectCount: 1, maxSessionProjects: 30,
    } } })
    expect(card.text()).toContain('sans consommer vos projets personnels')
    expect(card.text()).not.toContain('projets personnels Découverte')
  })
})
