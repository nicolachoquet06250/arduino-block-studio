import { describe, expect, it } from 'vitest'
import {
  buildSubscriptionUpdatePayload, estimateProrationCents,
  planChangeDecision, shouldRecordStripePayment,
} from '#shared/saas/billing'

// Changement de plan sans double abonnement (ADR-0036, décision Nicolas
// 2026-12-18 : effet immédiat dans les deux sens avec prorata). Double
// Stripe = payload pur vérifié ici + simulation dev en e2e ; aucun appel
// Stripe réel.
const base = {
  currentPlanCode: 'maker', currentPeriod: 'mensuel', currentStatus: 'actif',
  hasStripeSubscription: true, targetPlan: 'classe_pro' as const, targetPeriod: 'mensuel' as const,
}

describe('décision changement de plan (ADR-0036)', () => {
  it('UNIT-SAAS-CHANGE-01: upgrade Maker actif vers Classe & Pro met à jour l’abonnement existant', () => {
    expect(planChangeDecision(base)).toBe('update_existing')
  })
  it('UNIT-SAAS-CHANGE-02: downgrade Classe & Pro actif vers Maker met à jour l’abonnement existant', () => {
    expect(planChangeDecision({ ...base, currentPlanCode: 'classe_pro', targetPlan: 'maker' })).toBe('update_existing')
  })
  it('UNIT-SAAS-CHANGE-03: même plan mensuel vers annuel met à jour l’abonnement existant', () => {
    expect(planChangeDecision({ ...base, targetPlan: 'maker', targetPeriod: 'annuel' })).toBe('update_existing')
    expect(planChangeDecision({ ...base, currentPeriod: 'annuel', targetPlan: 'maker', targetPeriod: 'mensuel' })).toBe('update_existing')
  })
  it('UNIT-SAAS-CHANGE-04: même plan et même période refusé proprement', () => {
    expect(planChangeDecision({ ...base, targetPlan: 'maker' })).toBe('refuse_same')
    expect(planChangeDecision({ ...base, currentStatus: 'essai', targetPlan: 'maker' })).toBe('refuse_same')
  })
  it('UNIT-SAAS-CHANGE-05: sans abonnement payant en cours, Checkout de première souscription', () => {
    expect(planChangeDecision({ ...base, currentPlanCode: 'decouverte', currentStatus: 'actif', hasStripeSubscription: false })).toBe('checkout')
    expect(planChangeDecision({ ...base, currentStatus: 'annule' })).toBe('checkout')
    expect(planChangeDecision({ ...base, currentPlanCode: null, currentStatus: null, hasStripeSubscription: false })).toBe('checkout')
  })
  it('UNIT-SAAS-CHANGE-06: abonnement impayé mis à jour, jamais doublé par un Checkout', () => {
    expect(planChangeDecision({ ...base, currentStatus: 'impaye' })).toBe('update_existing')
    expect(planChangeDecision({ ...base, currentStatus: 'essai' })).toBe('update_existing')
  })
})

describe('payload Stripe de mise à jour (ADR-0036)', () => {
  it('UNIT-SAAS-CHANGE-07: hors essai, prorata facturé immédiatement, aucun essai touché', () => {
    const payload = buildSubscriptionUpdatePayload({
      itemId: 'si_123', priceId: 'price_classe_mensuel', userId: 7,
      plan: 'classe_pro', period: 'mensuel', trialing: false,
    })
    expect(payload.items).toEqual([{ id: 'si_123', price: 'price_classe_mensuel' }])
    expect(payload.proration_behavior).toBe('always_invoice')
    expect(payload.payment_behavior).toBe('error_if_incomplete')
    expect(payload.cancel_at_period_end).toBe(false)
    expect(payload).not.toHaveProperty('trial_end')
    expect(payload).not.toHaveProperty('trial_period_days')
    expect(payload.metadata).toMatchObject({ user_id: '7', plan_code: 'classe_pro', billing_period: 'mensuel' })
  })
  it('UNIT-SAAS-CHANGE-08: pendant l’essai, aucun prorata ni nouvel essai, fin d’essai intacte', () => {
    const payload = buildSubscriptionUpdatePayload({
      itemId: 'si_123', priceId: 'price_classe_annuel', userId: 7,
      plan: 'classe_pro', period: 'annuel', trialing: true,
    })
    expect(payload.proration_behavior).toBe('none')
    expect(payload).not.toHaveProperty('trial_end')
    expect(payload).not.toHaveProperty('trial_period_days')
  })
})

describe('estimation de prorata avant confirmation (ADR-0036)', () => {
  const start = Date.UTC(2026, 11, 1)
  const end = Date.UTC(2026, 11, 31)
  const mid = Date.UTC(2026, 11, 16)
  it('UNIT-SAAS-CHANGE-09: upgrade à mi-période estimé au prorata du temps restant', () => {
    expect(estimateProrationCents({
      currentAmountCents: 900, targetAmountCents: 1900,
      periodStart: start, periodEnd: end, now: mid, sameInterval: true,
    })).toBe(500)
  })
  it('UNIT-SAAS-CHANGE-10: downgrade à mi-période estimé en crédit négatif', () => {
    expect(estimateProrationCents({
      currentAmountCents: 1900, targetAmountCents: 900,
      periodStart: start, periodEnd: end, now: mid, sameInterval: true,
    })).toBe(-500)
  })
  it('UNIT-SAAS-CHANGE-11: changement d’intervalle ou dates inexploitables, aucun chiffre inventé', () => {
    expect(estimateProrationCents({
      currentAmountCents: 900, targetAmountCents: 8640,
      periodStart: start, periodEnd: end, now: mid, sameInterval: false,
    })).toBeNull()
    expect(estimateProrationCents({
      currentAmountCents: 900, targetAmountCents: 1900,
      periodStart: null, periodEnd: end, now: mid, sameInterval: true,
    })).toBeNull()
    expect(estimateProrationCents({
      currentAmountCents: 900, targetAmountCents: 1900,
      periodStart: start, periodEnd: end, now: end + 1, sameInterval: true,
    })).toBeNull()
  })
  it('UNIT-SAAS-CHANGE-12: facture Abby dès zéro euro, hors crédit négatif', () => {
    expect(shouldRecordStripePayment(500)).toBe(true)
    expect(shouldRecordStripePayment(0)).toBe(true)
    expect(shouldRecordStripePayment(-500)).toBe(false)
  })
})
