import { describe, expect, it } from 'vitest'
import {
  classSessionDurationHours, classSessionJoinDecision, classSessionStatus, cleanClassName, formatClassSessionCode,
  isClassSessionCodeFormat, joinAttemptAllowed, normalizeClassSessionCode,
  projectCreationDecision, CLASS_SESSION_MAX_PROJECTS_PER_STUDENT,
} from '#shared/saas/classSession'
import { generateClassSessionCode, hashClassSessionCode } from '../../server/utils/classSessions'
import { interfaceThemeFor, normalizeThemePreference } from '#shared/saas/themePreference'

// SPEC-81 / ADR-0037 : sessions de classe à plusieurs.
describe('sessions de classe', () => {
  it('UNIT-SAAS-CLASSE-01: code normalisé, format strict sans caractères ambigus', () => {
    expect(normalizeClassSessionCode(' abcd-efgh jklm ')).toBe('ABCDEFGHJKLM')
    expect(formatClassSessionCode('abcdefghjklm')).toBe('ABCD-EFGH-JKLM')
    expect(isClassSessionCodeFormat('ABCD-EFGH-JKLM')).toBe(true)
    expect(isClassSessionCodeFormat('ABCD-EFGH-JKL')).toBe(false)
    expect(isClassSessionCodeFormat('ABCD-EFGH-JKLO')).toBe(false) // O ambigu exclu
    expect(isClassSessionCodeFormat('')).toBe(false)
    expect(cleanClassName('  6e   B  ')).toBe('6e B')
    expect(cleanClassName(' x ')).toBeNull()
  })

  it('UNIT-SAAS-CLASSE-02: génération cryptographique unique, empreinte seule stockée', () => {
    const codes = new Set(Array.from({ length: 200 }, () => generateClassSessionCode()))
    expect(codes.size).toBe(200)
    for (const code of codes) expect(isClassSessionCodeFormat(code)).toBe(true)
    const [code] = [...codes]
    const hash = hashClassSessionCode(code)
    expect(hash).toMatch(/^[0-9a-f]{64}$/)
    expect(hash).not.toContain(normalizeClassSessionCode(code))
    expect(hashClassSessionCode(code!.toLowerCase().replaceAll('-', ' '))).toBe(hash)
  })

  it('UNIT-SAAS-CLASSE-03: état de session et durées bornées', () => {
    const future = new Date(Date.now() + 3600_000)
    const past = new Date(Date.now() - 1000)
    expect(classSessionStatus({ status: 'active', expiresAt: future })).toBe('active')
    expect(classSessionStatus({ status: 'active', expiresAt: past })).toBe('expired')
    expect(classSessionStatus({ status: 'inactive', expiresAt: future })).toBe('inactive')
    expect(classSessionStatus(null)).toBe('inactive')
    expect(classSessionDurationHours(2)).toBe(2)
    expect(classSessionDurationHours(24)).toBe(24)
    expect(classSessionDurationHours(999)).toBe(8)
    expect(classSessionDurationHours('nimporte')).toBe(8)
  })

  it('UNIT-SAAS-CLASSE-04: projet de classe hors quota Découverte, plafond de session', () => {
    // Élève Découverte déjà à 3 projets personnels : en session, ça passe.
    expect(projectCreationDecision({ sessionActive: true, sessionProjectCount: 0, personalProjectCount: 3, maxPersonalProjects: 3 }))
      .toEqual({ scope: 'classe', allowed: true })
    expect(projectCreationDecision({ sessionActive: true, sessionProjectCount: CLASS_SESSION_MAX_PROJECTS_PER_STUDENT, personalProjectCount: 0, maxPersonalProjects: 3 }))
      .toEqual({ scope: 'classe', allowed: false, reason: 'CLASS_SESSION_LIMIT' })
    expect(projectCreationDecision({ sessionActive: false, sessionProjectCount: 0, personalProjectCount: 3, maxPersonalProjects: 3 }))
      .toEqual({ scope: 'personnel', allowed: false, reason: 'CLOUD_LIMIT' })
    expect(projectCreationDecision({ sessionActive: false, sessionProjectCount: 0, personalProjectCount: 99, maxPersonalProjects: null }))
      .toEqual({ scope: 'personnel', allowed: true })
  })

  it('UNIT-SAAS-CLASSE-05: tentatives de jonction limitées par fenêtre', () => {
    const now = 1_000_000_000
    expect(joinAttemptAllowed(Array.from({ length: 9 }, () => now), now)).toBe(true)
    expect(joinAttemptAllowed(Array.from({ length: 10 }, () => now), now)).toBe(false)
    expect(joinAttemptAllowed(Array.from({ length: 10 }, () => now - 11 * 60_000), now)).toBe(true)
  })

  it('UNIT-SAAS-CLASSE-07: jonction ouverte à tous les plans, refus propre classe et session inactive conservés', () => {
    // Décision Nicolas 2026-12-18 : rejoindre par code peu importe
    // le plan — Découverte, Maker, Classe & Pro et propriétaire.
    for (const planCode of ['decouverte', 'maker', 'classe_pro'])
      expect(classSessionJoinDecision({ planCode, isOwner: false, isOwnClass: false, sessionStatus: 'active' }))
        .toEqual({ allowed: true })
    expect(classSessionJoinDecision({ planCode: 'classe_pro', isOwner: true, isOwnClass: false, sessionStatus: 'active' }))
      .toEqual({ allowed: true })
    // Règles conservées, quel que soit le plan.
    for (const planCode of ['decouverte', 'maker', 'classe_pro']) {
      expect(classSessionJoinDecision({ planCode, isOwner: false, isOwnClass: true, sessionStatus: 'active' }))
        .toEqual({ allowed: false, reason: 'CLASS_OWN_SESSION' })
      expect(classSessionJoinDecision({ planCode, isOwner: false, isOwnClass: false, sessionStatus: 'inactive' }))
        .toEqual({ allowed: false, reason: 'CLASS_SESSION_INACTIVE' })
      expect(classSessionJoinDecision({ planCode, isOwner: false, isOwnClass: false, sessionStatus: 'expired' }))
        .toEqual({ allowed: false, reason: 'CLASS_SESSION_EXPIRED' })
    }
    expect(classSessionJoinDecision({ planCode: 'classe_pro', isOwner: true, isOwnClass: true, sessionStatus: 'active' }))
      .toEqual({ allowed: false, reason: 'CLASS_OWN_SESSION' })
    // Plafond de session conservé même quota personnel illimité
    // (Maker / Classe & Pro / propriétaire) : il borne la classe.
    expect(projectCreationDecision({ sessionActive: true, sessionProjectCount: CLASS_SESSION_MAX_PROJECTS_PER_STUDENT - 1, personalProjectCount: 999, maxPersonalProjects: null }))
      .toEqual({ scope: 'classe', allowed: true })
    expect(projectCreationDecision({ sessionActive: true, sessionProjectCount: CLASS_SESSION_MAX_PROJECTS_PER_STUDENT, personalProjectCount: 0, maxPersonalProjects: null }))
      .toEqual({ scope: 'classe', allowed: false, reason: 'CLASS_SESSION_LIMIT' })
  })

  it('UNIT-SAAS-CLASSE-06: préférence de thème persistée et appliquée', () => {
    expect(normalizeThemePreference('clair')).toBe('clair')
    expect(normalizeThemePreference('sombre')).toBe('sombre')
    expect(normalizeThemePreference('autre')).toBe('systeme')
    expect(interfaceThemeFor('clair')).toBe('light')
    expect(interfaceThemeFor('sombre')).toBe('dark')
    expect(interfaceThemeFor('systeme')).toBe('system')
  })
})

import { featureFlagEnabled, promoDiscountedCents, promoStatus, promoUseDecision, validatePromoInput } from '#shared/saas/promoCode'
import { buildCheckoutPayload } from '#shared/saas/billing'
describe('codes promo et feature flags', () => {
  it('UNIT-SAAS-PROMO-01: code global utilisable, code assigné refusé à un autre', () => {
    expect(promoUseDecision({ code: 'GLOBAL20', isActive: true, assignedUserId: null }, 42)).toEqual({ allowed: true })
    expect(promoUseDecision({ code: 'PERSO20', isActive: true, assignedUserId: 7 }, 7)).toEqual({ allowed: true })
    const refused = promoUseDecision({ code: 'PERSO20', isActive: true, assignedUserId: 7 }, 42)
    expect(refused).toMatchObject({ allowed: false, reason: 'PROMO_ASSIGNED_OTHER' })
  })

  it('UNIT-SAAS-PROMO-02: péremption, annulation, désactivation et épuisement refusés', () => {
    const past = new Date(Date.now() - 1000).toISOString()
    expect(promoStatus({ isActive: true, expiresAt: past })).toBe('expire')
    expect(promoUseDecision({ isActive: true, expiresAt: past }, 1)).toMatchObject({ reason: 'PROMO_EXPIRED' })
    expect(promoUseDecision({ isActive: false, cancelledAt: past }, 1)).toMatchObject({ reason: 'PROMO_CANCELLED' })
    expect(promoUseDecision({ isActive: false }, 1)).toMatchObject({ reason: 'PROMO_INACTIVE' })
    expect(promoUseDecision({ isActive: true, maxRedemptions: 2, timesRedeemed: 2 }, 1)).toMatchObject({ reason: 'PROMO_EXHAUSTED' })
    expect(validatePromoInput({ code: 'OK20', percentOff: 20, expiresAt: past })).toMatch(/péremption/)
    expect(validatePromoInput({ code: 'OK20', percentOff: 20, amountOffCents: 500 })).toMatch(/pas les deux/)
    expect(validatePromoInput({ code: 'OK20', percentOff: 20 })).toBeNull()
  })

  it('UNIT-SAAS-PROMO-03: remise appliquée et Checkout Stripe avec promotion_code validé', () => {
    expect(promoDiscountedCents(900, { percentOff: 20 })).toBe(720)
    expect(promoDiscountedCents(900, { amountOffCents: 500 })).toBe(400)
    const payload = buildCheckoutPayload({
      customerId: 'cus_1', userId: 7, plan: 'maker', period: 'mensuel', origin: 'https://exemple.fr',
      pricing: { amountCents: 900, planName: 'Maker', trialDays: 0, stripePriceId: 'price_1' },
      promotionCodeId: 'promo_123',
    })
    expect(payload.discounts).toEqual([{ promotion_code: 'promo_123' }])
    expect(payload.allow_promotion_codes).toBeUndefined()
  })

  it('UNIT-SAAS-PROMO-04: feature flags connus, plans et défaut après suppression', () => {
    expect(featureFlagEnabled(null, 'classes_beta', 'classe_pro')).toBe(true)
    expect(featureFlagEnabled({ enabledGlobally: false, enabledForPlans: 'classe_pro' }, 'classes_beta', 'classe_pro')).toBe(true)
    expect(featureFlagEnabled({ enabledGlobally: false, enabledForPlans: null }, 'classes_beta', 'classe_pro')).toBe(false)
    expect(featureFlagEnabled({ enabledGlobally: true }, 'partage_public', 'decouverte')).toBe(true)
    expect(featureFlagEnabled(null, 'flag_inconnu', 'maker')).toBe(false)
  })
})
