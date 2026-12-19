import './nuxtAutoImport'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import ModerationPanel from '~/components/saas/ModerationPanel.vue'

const users = [
  { id: 1, displayName: 'Marie Dupont', email: 'marie@exemple.fr', status: 'actif', planCode: 'maker' },
  { id: 2, displayName: 'Léo Martin', email: 'leo@exemple.fr', status: 'suspendu', planCode: 'decouverte', suspensionReason: 'Spam répété', suspendedAt: '2026-12-18T08:00:00Z', suspendedUntil: '2026-12-25T08:00:00Z' },
  { id: 4, displayName: 'Nicolas Choquet', email: 'nicolas@exemple.fr', status: 'actif', adminRole: 'proprietaire', isOwner: true },
]
const history = [
  { id: 10, action: 'user.suspend', createdAt: '2026-12-18T08:00:00Z', actorEmail: 'nicolas@exemple.fr', actorRole: 'proprietaire', targetId: '2', targetEmail: 'leo@exemple.fr', reason: 'Spam répété', durationDays: 7, suspendedUntil: '2026-12-25T08:00:00Z' },
]

describe('panneau Support & modération avancée', () => {
  it('COMP-SAAS-MOD-01: recherche, filtre, suspension motivée confirmée et historique affiché', async () => {
    const wrapper = mount(ModerationPanel, {
      props: { users, history, actorId: 4, actorRole: 'proprietaire' },
    })
    await nextTick()
    // Comptes réels, pas de compteur décoratif : résultats du filtre.
    expect(wrapper.get('[data-moderation-count]').text()).toContain('3 comptes affichés sur 3')
    // Le propriétaire n'est pas suspendable, le refus est expliqué.
    expect(wrapper.get('[data-moderation-refusal="nicolas@exemple.fr"]').text())
      .toContain('ne peut pas être suspendu')
    // Suspension en cours : motif et échéance visibles.
    expect(wrapper.get('[data-moderation-user="leo@exemple.fr"]').text()).toContain('Spam répété')
    expect(wrapper.get('[data-moderation-user="leo@exemple.fr"]').text())
      .toContain('réactivation automatique')
    // Historique d'audit affiché avec acteur, cible, motif, durée.
    const historyText = wrapper.get('[data-moderation-history]').text()
    expect(historyText).toContain('Suspension')
    expect(historyText).toContain('leo@exemple.fr')
    expect(historyText).toContain('Spam répété')
    expect(historyText).toContain('7 jours')

    // Recherche + filtre suspendus.
    await wrapper.get('[data-moderation-search]').setValue('marie')
    await nextTick()
    expect(wrapper.get('[data-moderation-count]').text()).toContain('1 compte affiché sur 3')
    await wrapper.get('[data-moderation-search]').setValue('')
    await wrapper.get('[data-moderation-filter]').setValue('suspendus')
    await nextTick()
    expect(wrapper.findAll('[data-moderation-user]')).toHaveLength(1)
    await wrapper.get('[data-moderation-filter]').setValue('tous')
    await nextTick()

    // Suspension : motif + durée + confirmation explicite obligatoires.
    await wrapper.get('[data-moderation-toggle="marie@exemple.fr"]').trigger('click')
    await nextTick()
    const submit = wrapper.get<HTMLButtonElement>('[data-moderation-submit]')
    expect(submit.element.disabled).toBe(true)
    await wrapper.get('[data-moderation-reason]').setValue('Contenu partagé contraire aux règles')
    await wrapper.get('[data-moderation-duration]').setValue('30')
    await nextTick()
    expect(wrapper.get<HTMLButtonElement>('[data-moderation-submit]').element.disabled).toBe(true)
    await wrapper.get('[data-moderation-confirm]').setValue(true)
    await nextTick()
    expect(wrapper.get<HTMLButtonElement>('[data-moderation-submit]').element.disabled).toBe(false)
    await wrapper.get('[data-moderation-form="marie@exemple.fr"]').trigger('submit')
    expect(wrapper.emitted('suspend')).toEqual([[
      { userId: 1, reason: 'Contenu partagé contraire aux règles', durationDays: 30 },
    ]])

    // Réactivation motivée et confirmée.
    await wrapper.get('[data-moderation-toggle="leo@exemple.fr"]').trigger('click')
    await nextTick()
    await wrapper.get('[data-moderation-reason]').setValue('Recours accepté après échange')
    await wrapper.get('[data-moderation-confirm]').setValue(true)
    await nextTick()
    await wrapper.get('[data-moderation-form="leo@exemple.fr"]').trigger('submit')
    expect(wrapper.emitted('reactivate')).toEqual([[
      { userId: 2, reason: 'Recours accepté après échange' },
    ]])
    wrapper.unmount()
  })
})
