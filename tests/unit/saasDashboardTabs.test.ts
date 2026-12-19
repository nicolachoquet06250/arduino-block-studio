import { describe, expect, it } from 'vitest'
import {
  DASHBOARD_TABS,
  dashboardTabKeyFromLegacyOnglet,
  dashboardTabKeyFromSlug,
  dashboardTabPath,
  migrateLegacyDashboardPath,
} from '../../shared/saas/dashboardTabs'

describe('pages distinctes des onglets du dashboard (SPEC-89)', () => {
  it('UNIT-SAAS-NAV-01: chaque onglet a une URL canonique distincte', () => {
    expect(DASHBOARD_TABS.map(t => dashboardTabPath(t.key))).toEqual([
      '/dashboard/vue-ensemble',
      '/dashboard/projets',
      '/dashboard/classe',
      '/dashboard/projets-classe',
      '/dashboard/profil',
      '/dashboard/abonnement',
      '/dashboard/factures',
      '/dashboard/securite',
      '/dashboard/preferences',
      '/dashboard/aide',
    ])
    // Slugs uniques et aller-retour slug <-> clé pour chaque onglet :
    // rafraîchir la page retombe sur le même onglet.
    expect(new Set(DASHBOARD_TABS.map(t => t.slug)).size).toBe(DASHBOARD_TABS.length)
    for (const tab of DASHBOARD_TABS)
      expect(dashboardTabKeyFromSlug(tab.slug)).toBe(tab.key)
    expect(dashboardTabKeyFromSlug('inconnu')).toBeNull()
    expect(dashboardTabKeyFromSlug(undefined)).toBeNull()
    expect(dashboardTabPath('inconnu')).toBe('/dashboard/vue-ensemble')
  })

  it('UNIT-SAAS-NAV-02: anciennes URL ?onglet= migrées sans perdre paramètres ni ancre', () => {
    expect(migrateLegacyDashboardPath('/dashboard?onglet=projets')).toBe('/dashboard/projets')
    expect(migrateLegacyDashboardPath('/dashboard?onglet=profil')).toBe('/dashboard/profil')
    expect(migrateLegacyDashboardPath('/dashboard?onglet=classe')).toBe('/dashboard/classe')
    expect(migrateLegacyDashboardPath('/dashboard?onglet=projets-classe')).toBe('/dashboard/projets-classe')
    expect(migrateLegacyDashboardPath('/dashboard?onglet=abonnement&plan=maker&periode=annuel'))
      .toBe('/dashboard/abonnement?plan=maker&periode=annuel')
    expect(migrateLegacyDashboardPath('/dashboard?onglet=factures#recap')).toBe('/dashboard/factures#recap')
    // Onglet inconnu : repli Vue d’ensemble, jamais d’écran vide.
    expect(migrateLegacyDashboardPath('/dashboard?onglet=nimporte')).toBe('/dashboard/vue-ensemble')
    // Paramètre redondant sur une page canonique : retiré, page conservée.
    expect(migrateLegacyDashboardPath('/dashboard/profil?onglet=projets')).toBe('/dashboard/profil')
    // Sans paramètre onglet ou hors dashboard : inchangé.
    expect(migrateLegacyDashboardPath('/dashboard/projets')).toBe('/dashboard/projets')
    expect(migrateLegacyDashboardPath('/dashboard')).toBe('/dashboard')
    expect(migrateLegacyDashboardPath('/abonnements?onglet=projets')).toBe('/abonnements?onglet=projets')
    expect(dashboardTabKeyFromLegacyOnglet('abonnement')).toBe('subscription')
    expect(dashboardTabKeyFromLegacyOnglet('subscription')).toBe('subscription')
    expect(dashboardTabKeyFromLegacyOnglet('')).toBeNull()
  })
})
