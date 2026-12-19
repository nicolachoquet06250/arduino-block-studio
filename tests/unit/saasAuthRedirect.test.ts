import { describe, expect, it } from 'vitest'
import { authPathWithRedirect, planQuerySuffix, safeAuthRedirect } from '../../shared/saas/authRedirect'

describe('redirection post-connexion', () => {
  it('UNIT-SAAS-37: préserve chemin, paramètres et ancre internes', () => {
    expect(safeAuthRedirect('/dashboard?onglet=profil')).toBe('/dashboard?onglet=profil')
    expect(safeAuthRedirect('/admin#audit')).toBe('/admin#audit')
    expect(authPathWithRedirect('/connexion', '/dashboard?onglet=profil')).toBe('/connexion?redirect=%2Fdashboard%3Fonglet%3Dprofil')
  })
  it('UNIT-SAAS-38: rejette les destinations externes et les boucles auth', () => {
    for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', '\\\\evil.example', '/connexion', '/inscription?redirect=/admin', 'javascript:alert(1)', '', null, 42])
      expect(safeAuthRedirect(bad)).toBe('/dashboard')
  })
  it('UNIT-SAAS-39: présélection de plan inchangée', () => {
    expect(planQuerySuffix({ plan: 'maker', periode: 'annuel' }, '?')).toBe('?plan=maker&periode=annuel')
    expect(planQuerySuffix({ plan: 'decouverte' }, '&')).toBe('')
  })
})
