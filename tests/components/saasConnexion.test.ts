import './nuxtAutoImport'
import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import ConnexionPage from '~/pages/connexion.vue'
import InscriptionPage from '~/pages/inscription.vue'

// SPEC-74 (2026-12-18) : l'écran de connexion consomme la réponse serveur
// (profil créé à la volée côté serveur, userCreated) et affiche le message
// français affiné sans jamais exposer le détail AWS.
const devPassword = (label: string) => `${label}!${2026}`
describe('écran de connexion SaaS', () => {
  it('COMP-SAAS-AUTH-01: connexion réussie vers le dashboard, erreur affinée affichée', async () => {
    const clearNuxtData = vi.fn()
    vi.stubGlobal('clearNuxtData', clearNuxtData)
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
    expect(clearNuxtData).toHaveBeenCalledExactlyOnceWith('dashboard-initial')
    expect(clearNuxtData).toHaveBeenCalledBefore(navigateTo)
    expect(navigateTo).toHaveBeenCalledWith('/dashboard/vue-ensemble')
    clearNuxtData.mockClear()
    navigateTo.mockClear()
    wrapper.unmount()

    fetchMock.mockImplementation(async (url: string) => { if (url === '/api/auth/session') throw new Error('déconnecté'); throw { data: { statusMessage: 'Adresse email invalide, vérifiez son format.' } } })
    const failing = mount(ConnexionPage)
    await failing.get('input[type="email"]').setValue('pas-un-email')
    await failing.get('input[type="password"]').setValue(devPassword('Eleve'))
    await failing.get('form').trigger('submit')
    await flushPromises()
    expect(clearNuxtData).toHaveBeenCalledExactlyOnceWith('dashboard-initial')
    expect(navigateTo).not.toHaveBeenCalled()
    expect(failing.get('[role="alert"]').text()).toBe('Adresse email invalide, vérifiez son format.')
    expect(failing.text()).not.toContain('InvalidParameterException')
    failing.unmount()
  })
  // SPEC-89 (2026-12-19) : déjà connecté, la page de connexion ne
  // montre pas le formulaire. Ouverture directe du site -> home ;
  // arrivée depuis une page interne -> retour à cette page ;
  // destination ?redirect= -> cette destination.
  it('COMP-SAAS-NAV-01: connexion déjà connecté, home en ouverture directe, retour page interne, destination respectée', async () => {
    const navigateTo = vi.fn(async () => {})
    const fetchMock = vi.fn(async (url: string) => {
      if (url === '/api/auth/session') return { user: { displayName: 'Marie' } }
      return { authenticated: true }
    })
    vi.stubGlobal('useSeoMeta', vi.fn())
    vi.stubGlobal('navigateTo', navigateTo)
    vi.stubGlobal('$fetch', fetchMock)
    window.history.replaceState({}, '')

    // Ouverture directe (aucune page précédente, pas de referrer) : home.
    vi.stubGlobal('useRoute', () => ({ query: {} }))
    const direct = mount(ConnexionPage)
    await flushPromises()
    expect(navigateTo).toHaveBeenCalledWith('/', { replace: true })
    direct.unmount()

    // Arrivée depuis une page interne du site : retour à cette page.
    navigateTo.mockClear()
    window.history.replaceState({ back: '/abonnements' }, '')
    const internal = mount(ConnexionPage)
    await flushPromises()
    expect(navigateTo).toHaveBeenCalledWith('/abonnements', { replace: true })
    internal.unmount()

    // Destination explicite : elle prime sur la page précédente, et
    // l’ancienne URL ?onglet= est migrée vers la page de l’onglet.
    navigateTo.mockClear()
    vi.stubGlobal('useRoute', () => ({ query: { redirect: '/dashboard?onglet=projets' } }))
    const destination = mount(ConnexionPage)
    await flushPromises()
    expect(navigateTo).toHaveBeenCalledWith('/dashboard/projets', { replace: true })
    destination.unmount()

    // Juste après déconnexion explicite : formulaire affiché, aucun rebond.
    navigateTo.mockClear()
    vi.stubGlobal('useRoute', () => ({ query: { deconnecte: '1' } }))
    const loggedOut = mount(ConnexionPage)
    await flushPromises()
    expect(navigateTo).not.toHaveBeenCalled()
    loggedOut.unmount()
    window.history.replaceState({}, '')
  })

  it('COMP-SAAS-NAV-02: inscription déjà connecté, même redirection que la connexion', async () => {
    const navigateTo = vi.fn(async () => {})
    vi.stubGlobal('useSeoMeta', vi.fn())
    vi.stubGlobal('useRoute', () => ({ query: {} }))
    vi.stubGlobal('navigateTo', navigateTo)
    vi.stubGlobal('$fetch', vi.fn(async (url: string) => {
      if (url === '/api/auth/session') return { user: { displayName: 'Marie' } }
      return {}
    }))
    window.history.replaceState({}, '')
    const wrapper = mount(InscriptionPage)
    await flushPromises()
    expect(navigateTo).toHaveBeenCalledWith('/', { replace: true })
    wrapper.unmount()
  })
})
