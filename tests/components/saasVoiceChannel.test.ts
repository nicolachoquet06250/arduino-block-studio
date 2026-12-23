import './nuxtAutoImport'
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import VoiceChannelPanel from '~/components/saas/VoiceChannelPanel.vue'
import ClassSessionCard from '~/components/saas/ClassSessionCard.vue'
import TeacherClassesPanel from '~/components/saas/TeacherClassesPanel.vue'
import { BLOCK_COLOR_PALETTE } from '#shared/saas/voiceChannel'

// SPEC-82 : fenêtre vocale, vignettes avec initiales et rôles,
// contour blanc gras quand on parle, strictement optionnel.
const participants = [
  { peerId: 'p1', userId: 1, displayName: 'Mme Martin', initials: 'MM', color: BLOCK_COLOR_PALETTE[6], role: 'enseignant' as const, muted: false, speaking: false, listenOnly: false },
  { peerId: 'p2', userId: 2, displayName: 'Élève Test', initials: 'ÉT', color: BLOCK_COLOR_PALETTE[2], role: 'eleve' as const, muted: false, speaking: true, listenOnly: false },
  { peerId: 'p3', userId: 3, displayName: 'Nicolas', initials: 'N', color: BLOCK_COLOR_PALETTE[0], role: 'eleve' as const, muted: true, speaking: false, listenOnly: false },
]

describe('canal vocal de classe', () => {
  it('COMP-SAAS-VOCAL-01: grille de participants, initiales et rôles', () => {
    const wrapper = mount(VoiceChannelPanel, { props: {
      state: 'connected', participants, selfPeerId: 'p2', className: '6e B', turnConfigured: true,
    } })
    expect(wrapper.text()).toContain('Classe 6e B')
    expect(wrapper.text()).toContain('3 participants')
    const tiles = wrapper.findAll('[data-voice-peer]')
    expect(tiles).toHaveLength(3)
    expect(tiles[0]!.text()).toContain('MM')
    expect(tiles[0]!.text()).toContain('Mme Martin')
    expect(tiles[0]!.text()).toContain('Enseignant')
    expect(tiles[1]!.text()).toContain('ÉT')
    expect(tiles[1]!.text()).toContain('Élève Test (vous)')
    expect(tiles[1]!.text()).toContain('Élève · Parle')
    expect(wrapper.text()).not.toContain('Sans relais TURN')
    expect(tiles[2]!.text()).toContain('Micro coupé')
  })

  it('COMP-SAAS-VOCAL-02: parole = contour blanc gras, micro coupé jamais en parole', async () => {
    const wrapper = mount(VoiceChannelPanel, { props: {
      state: 'connected', participants, selfPeerId: 'p2', turnConfigured: true,
    } })
    const speakingTile = wrapper.find('[data-voice-peer="p2"]')
    expect(speakingTile.attributes('data-speaking')).toBe('true')
    expect(speakingTile.classes().join(' ')).toMatch(/speaking/)
    expect(wrapper.find('[data-voice-peer="p1"]').attributes('data-speaking')).toBe('false')
    // Présence synchronisée : la parole passe à l'enseignante.
    await wrapper.setProps({ participants: participants.map(p => ({ ...p, speaking: p.peerId === 'p1' })) })
    expect(wrapper.find('[data-voice-peer="p1"]').attributes('data-speaking')).toBe('true')
    expect(wrapper.find('[data-voice-peer="p2"]').attributes('data-speaking')).toBe('false')
    // Même « parlant » côté données, un micro coupé n'affiche pas le contour.
    await wrapper.setProps({ participants: participants.map(p => ({ ...p, speaking: true })) })
    expect(wrapper.find('[data-voice-peer="p3"]').attributes('data-speaking')).toBe('false')
  })

  it('COMP-SAAS-VOCAL-03: contrôles micro, quitter le vocal, état de connexion', async () => {
    const wrapper = mount(VoiceChannelPanel, { props: {
      state: 'connected', participants, selfPeerId: 'p2', muted: false, turnConfigured: false,
    } })
    expect(wrapper.find('[data-voice-state]').text()).toContain('Connecté')
    expect(wrapper.text()).toContain('Sans relais TURN')
    await wrapper.findAll('button').find(b => b.text() === 'Couper mon micro')!.trigger('click')
    expect(wrapper.emitted('toggleMute')).toHaveLength(1)
    await wrapper.setProps({ muted: true })
    expect(wrapper.findAll('button').some(b => b.text() === 'Rétablir mon micro')).toBe(true)
    await wrapper.findAll('button').find(b => b.text() === 'Quitter le canal vocal')!.trigger('click')
    expect(wrapper.emitted('leave')).toHaveLength(1)
    await wrapper.setProps({ state: 'listen-only', participants: [{ ...participants[1]!, listenOnly: true }] })
    expect(wrapper.find('[data-voice-peer]').attributes('data-speaking')).toBe('false')
    expect(wrapper.find('[data-voice-peer]').text()).toContain('Écoute seule')
    expect(wrapper.findAll('button').map(button => button.text())).toEqual(['Quitter le canal vocal'])
    await wrapper.setProps({ state: 'closed', notice: 'La session de classe est terminée : le canal vocal est fermé.' })
    expect(wrapper.find('[data-voice-state]').text()).toContain('Canal vocal fermé')
    expect(wrapper.text()).toContain('le canal vocal est fermé')
  })

  it('COMP-SAAS-VOCAL-04: optionnel, aucun micro au montage ni à la jonction de session', async () => {
    const getUserMedia = vi.fn()
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
    // Fenêtre vocale ouverte : rien avant le clic explicite de jonction.
    const panel = mount(VoiceChannelPanel, { props: { state: 'idle', participants: [] } })
    expect(panel.text()).toContain('participation est facultative')
    expect(panel.text()).toContain('Aucun enregistrement audio')
    expect(panel.text()).toContain('Le canal vocal est indépendant')
    expect(getUserMedia).not.toHaveBeenCalled()
    await panel.findAll('button').find(b => b.text() === 'Rejoindre le canal vocal')!.trigger('click')
    expect(panel.emitted('start')).toHaveLength(1)
    expect(getUserMedia).not.toHaveBeenCalled() // le panneau émet, le composable demandera

    // Rejoindre la session de classe n'ouvre pas le vocal.
    const card = mount(ClassSessionCard, { props: { participation: null } })
    await card.findAll('button').find(b => b.text() === 'Rejoindre une session à plusieurs')!.trigger('click')
    await card.get('input[name="class-session-code"]').setValue('abcd-efgh-jklm')
    await card.get('form').trigger('submit')
    expect(card.emitted('join')).toEqual([['abcd-efgh-jklm']])
    expect(card.emitted('openVoice')).toBeUndefined()
    expect(getUserMedia).not.toHaveBeenCalled()

    // Session active : bouton vocal optionnel explicite, élève et enseignant.
    const active = mount(ClassSessionCard, { props: { participation: {
      status: 'active', className: '6e B', teacherDisplayName: 'Mme Martin',
      expiresAt: new Date(Date.now() + 3600_000).toISOString(), projectCount: 0, maxSessionProjects: 30,
    } } })
    expect(active.text()).toContain('strictement optionnel')
    await active.findAll('button').find(b => b.text() === 'Ouvrir le canal vocal (optionnel)')!.trigger('click')
    expect(active.emitted('openVoice')).toHaveLength(1)

    const teacher = mount(TeacherClassesPanel, { props: { classes: [{
      id: 7, name: '6e B', projectCount: 0,
      session: { id: 9, status: 'active', codeLast4: 'JKLM', expiresAt: new Date(Date.now() + 3600_000).toISOString() },
      participants: [],
    }] } })
    await teacher.findAll('button').find(b => b.text() === 'Ouvrir le canal vocal (optionnel)')!.trigger('click')
    expect(teacher.emitted('openVoice')).toEqual([[7, 9]])
    expect(getUserMedia).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})
