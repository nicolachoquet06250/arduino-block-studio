import { describe, expect, it } from 'vitest'
import { authPathWithRedirect, connectedAuthRedirect, internalOriginFromReferrer, planQuerySuffix, safeAuthRedirect } from '../../shared/saas/authRedirect'

describe('redirection post-connexion', () => {
  it('UNIT-SAAS-37: préserve chemin, paramètres et ancre internes', () => {
    // Ancienne destination ?onglet= migrée vers la page de l’onglet (SPEC-89).
    expect(safeAuthRedirect('/dashboard?onglet=profil')).toBe('/dashboard/profil')
    expect(safeAuthRedirect('/dashboard/profil')).toBe('/dashboard/profil')
    expect(safeAuthRedirect('/admin#audit')).toBe('/admin#audit')
    expect(authPathWithRedirect('/connexion', '/dashboard?onglet=profil')).toBe('/connexion?redirect=%2Fdashboard%2Fprofil')
  })
  it('UNIT-SAAS-38: rejette les destinations externes et les boucles auth', () => {
    for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', '\\\\evil.example', '/connexion', '/inscription?redirect=/admin', 'javascript:alert(1)', '', null, 42])
      expect(safeAuthRedirect(bad)).toBe('/dashboard/vue-ensemble')
  })
  it('UNIT-SAAS-NAV-03: déjà connecté, destination puis plan puis page précédente puis home', () => {
    // Destination explicite : la page vers laquelle l’utilisateur allait.
    expect(connectedAuthRedirect({ redirect: '/dashboard/projets', internalOrigin: '/abonnements' }))
      .toBe('/dashboard/projets')
    expect(connectedAuthRedirect({ redirect: '/dashboard?onglet=projets' })).toBe('/dashboard/projets')
    // Présélection de plan ensuite.
    expect(connectedAuthRedirect({ planTarget: '/dashboard/abonnement?plan=maker&periode=annuel', internalOrigin: '/' }))
      .toBe('/dashboard/abonnement?plan=maker&periode=annuel')
    // Navigation interne : retour à la page d’où l’utilisateur vient.
    expect(connectedAuthRedirect({ internalOrigin: '/abonnements' })).toBe('/abonnements')
    expect(connectedAuthRedirect({ internalOrigin: '/dashboard/factures' })).toBe('/dashboard/factures')
    // Ouverture directe du site sur la connexion : home.
    expect(connectedAuthRedirect({})).toBe('/')
    expect(connectedAuthRedirect({ internalOrigin: '' })).toBe('/')
    // Origine externe ou page d’authentification : jamais suivie, home.
    expect(connectedAuthRedirect({ internalOrigin: 'https://evil.example' })).toBe('/')
    expect(connectedAuthRedirect({ internalOrigin: '//evil.example' })).toBe('/')
    expect(connectedAuthRedirect({ internalOrigin: '/connexion' })).toBe('/')
    expect(connectedAuthRedirect({ redirect: 'https://evil.example/phishing' })).toBe('/')
  })
  it('UNIT-SAAS-NAV-04: origine interne uniquement depuis un referrer de même origine', () => {
    expect(internalOriginFromReferrer('https://studio.exemple/abonnements?x=1#tarifs', 'https://studio.exemple'))
      .toBe('/abonnements?x=1#tarifs')
    expect(internalOriginFromReferrer('https://evil.example/abonnements', 'https://studio.exemple')).toBe('')
    expect(internalOriginFromReferrer('', 'https://studio.exemple')).toBe('')
    expect(internalOriginFromReferrer(undefined, 'https://studio.exemple')).toBe('')
    expect(internalOriginFromReferrer('pas une url', 'https://studio.exemple')).toBe('')
  })
  it('UNIT-SAAS-39: présélection de plan inchangée', () => {
    expect(planQuerySuffix({ plan: 'maker', periode: 'annuel' }, '?')).toBe('?plan=maker&periode=annuel')
    expect(planQuerySuffix({ plan: 'decouverte' }, '&')).toBe('')
  })
})
