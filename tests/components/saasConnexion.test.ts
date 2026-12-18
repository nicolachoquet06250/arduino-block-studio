import './nuxtAutoImport'
import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import ConnexionPage from '~/pages/connexion.vue'

// SPEC-74 (2026-12-18) : l'écran de connexion consomme la réponse serveur
// (profil créé à la volée côté serveur, userCreated) et affiche le message
// français affiné sans jamais exposer le détail AWS.
const devPassword = (label: string) => `${label}!${2026}`
describe('écran de connexion SaaS', () => {
  it('COMP-SAAS-AUTH-01: connexion réussie vers le dashboard, erreur affinée affichée', async () => {
    const navigateTo = vi.fn(async () => {})
    const fetchMock = vi.fn(async (url: string) => { if (url === '/api/auth/session') throw new Error('déconnecté'); return { authenticated: true, userCreated: true, isOwner: false } })
    vi.stubGlobal('useSeoMeta', vi.fn())
    vi.stubGlobal('useRoute', () => ({ query: {} }))
    vi.stubGlobal('navigateTo', navigateTo)
    vi.stubGlobal('$fetch', fetchMock)

    const wrapper = mount(ConnexionPage)
    await wrapper.get('input[type="email"]').setValue('eleve@exemple.fr')
    await wrapper.get('input[type="password"]').setValue(devPassword('Eleve'))
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/login', {
      method: 'POST', body: { email: 'eleve@exemple.fr', password: devPassword('Eleve') },
    })
    expect(navigateTo).toHaveBeenCalledWith('/dashboard')
    wrapper.unmount()

    fetchMock.mockImplementation(async (url: string) => { if (url === '/api/auth/session') throw new Error('déconnecté'); throw { data: { statusMessage: 'Adresse email invalide, vérifiez son format.' } } })
    const failing = mount(ConnexionPage)
    await failing.get('input[type="email"]').setValue('pas-un-email')
    await failing.get('input[type="password"]').setValue(devPassword('Eleve'))
    await failing.get('form').trigger('submit')
    await flushPromises()
    expect(failing.get('[role="alert"]').text()).toBe('Adresse email invalide, vérifiez son format.')
    expect(failing.text()).not.toContain('InvalidParameterException')
  })
})
