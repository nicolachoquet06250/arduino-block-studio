import { describe, expect, it } from 'vitest'
import { canAdmin, roleFromGroups } from '#shared/saas/permissions'
import { SAAS_PLANS, formatPrice, planByCode } from '#shared/saas/plans'

// E2E-SAAS-04..08 (unitaire) : matrice ADR-0029 et plans SPEC-73.
describe('matrice de permissions super admin (ADR-0029)', () => {
  it('le propriétaire peut tout, y compris désigner', () => {
    for (const cap of ['kpi', 'users', 'support', 'suspend', 'subscriptions', 'refund', 'plans', 'promo', 'flags', 'audit', 'designate_admin', 'reset_admin_mfa'] as const)
      expect(canAdmin('proprietaire', cap)).toBe(true)
  })
  it('support : utilisateurs et modération, pas les finances', () => {
    expect(canAdmin('support', 'users')).toBe(true)
    expect(canAdmin('support', 'suspend')).toBe(true)
    expect(canAdmin('support', 'subscriptions')).toBe(false)
    expect(canAdmin('support', 'plans')).toBe(false)
    expect(canAdmin('support', 'audit')).toBe(false)
  })
  it('finance : abonnements, prix, promo, audit, pas la modération', () => {
    expect(canAdmin('finance', 'subscriptions')).toBe(true)
    expect(canAdmin('finance', 'promo')).toBe(true)
    expect(canAdmin('finance', 'audit')).toBe(true)
    expect(canAdmin('finance', 'users')).toBe(false)
    expect(canAdmin('finance', 'flags')).toBe(false)
  })
  it('seul le propriétaire désigne ou révoque', () => {
    expect(canAdmin('super_admin', 'designate_admin')).toBe(false)
    expect(canAdmin(null, 'kpi')).toBe(false)
  })
  it('groupes Cognito vers rôles', () => {
    expect(roleFromGroups(['super-admin'])).toBe('super_admin')
    expect(roleFromGroups(['support'])).toBe('support')
    expect(roleFromGroups([])).toBeNull()
    expect(roleFromGroups(undefined)).toBeNull()
  })
})
describe('plans SaaS', () => {
  it('trois plans, annuel -20 %', () => {
    expect(SAAS_PLANS.map(p => p.code)).toEqual(['decouverte', 'maker', 'classe_pro'])
    expect(planByCode('maker').priceYearlyCents).toBe(8640)
    expect(planByCode('inconnu').code).toBe('decouverte')
    expect(formatPrice(900)).toBe('9 €')
    expect(formatPrice(0)).toBe('0 €')
  })
})
