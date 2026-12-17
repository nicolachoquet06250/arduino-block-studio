import { describe, expect, it } from 'vitest'
import { abbyActionFor, billingDisplayName, mapStripeSubscriptionStatus, planFromPriceId, priceIdFor, retryDelayMinutes } from '#shared/saas/billing'
import { signStripePayloadForTest, verifyStripeSignature } from '../../server/utils/stripe'

// UNIT-SAAS-07..10 (lot 3, SPEC-77) : mapping plans/statuts, idempotence
// Abby, signature webhook Stripe.
const prices = { makerMonthly: 'price_m_m', makerYearly: 'price_m_y', classeMonthly: 'price_c_m', classeYearly: 'price_c_y' }

describe('mapping prix Stripe <-> plans (SPEC-77)', () => {
  it('priceIdFor couvre mensuel et annuel des deux plans payants', () => {
    expect(priceIdFor(prices, 'maker', 'mensuel')).toBe('price_m_m')
    expect(priceIdFor(prices, 'maker', 'annuel')).toBe('price_m_y')
    expect(priceIdFor(prices, 'classe_pro', 'mensuel')).toBe('price_c_m')
    expect(priceIdFor(prices, 'classe_pro', 'annuel')).toBe('price_c_y')
    expect(priceIdFor(prices, 'decouverte', 'mensuel')).toBe('')
  })
  it('planFromPriceId inverse le mapping et rejette l’inconnu', () => {
    expect(planFromPriceId(prices, 'price_c_y')).toEqual({ plan: 'classe_pro', period: 'annuel' })
    expect(planFromPriceId(prices, 'price_inconnu')).toBeNull()
    expect(planFromPriceId(prices, '')).toBeNull()
  })
  it('statuts Stripe traduits en statuts internes', () => {
    expect(mapStripeSubscriptionStatus('active')).toBe('actif')
    expect(mapStripeSubscriptionStatus('trialing')).toBe('essai')
    expect(mapStripeSubscriptionStatus('past_due')).toBe('impaye')
    expect(mapStripeSubscriptionStatus('canceled')).toBe('annule')
  })
})
describe('idempotence Abby (SPEC-77)', () => {
  it('facture déjà émise ou rapprochée : ne jamais réémettre', () => {
    expect(abbyActionFor({ abbyInvoiceId: 'abby_1', status: 'rapprochee' })).toBe('skip')
    expect(abbyActionFor({ abbyInvoiceId: null, status: 'rapprochee' })).toBe('skip')
    expect(abbyActionFor({ abbyInvoiceId: null, status: 'a_reprendre' })).toBe('emit')
    expect(abbyActionFor(null)).toBe('emit')
  })
  it('délai de reprise croissant et plafonné à 24 h', () => {
    expect(retryDelayMinutes(0)).toBe(5)
    expect(retryDelayMinutes(2)).toBe(20)
    expect(retryDelayMinutes(50)).toBe(1440)
  })
})
describe('signature webhook Stripe (SPEC-77)', () => {
  const secret = 'whsec_test_unitaire'
  const payload = JSON.stringify({ type: 'invoice.paid', data: { object: { id: 'in_1' } } })
  it('accepte une signature valide dans la tolérance', () => {
    const now = 1_700_000_000
    expect(verifyStripeSignature(payload, signStripePayloadForTest(payload, secret, now), secret, 300, now + 60)).toBe(true)
  })
  it('rejette signature fausse, secret faux et horodatage périmé', () => {
    const now = 1_700_000_000
    const header = signStripePayloadForTest(payload, secret, now)
    expect(verifyStripeSignature(payload + ' ', header, secret, 300, now)).toBe(false)
    expect(verifyStripeSignature(payload, header, 'whsec_autre', 300, now)).toBe(false)
    expect(verifyStripeSignature(payload, header, secret, 300, now + 3600)).toBe(false)
    expect(verifyStripeSignature(payload, '', secret, 300, now)).toBe(false)
  })
})

describe('nom facturé (SPEC-75/77)', () => {
  it('nom facturé prioritaire, sinon nom affiché, sinon email', () => {
    expect(billingDisplayName({ billingName: ' Studio Exemple ', displayName: 'Marie', email: 'm@exemple.fr' })).toBe('Studio Exemple')
    expect(billingDisplayName({ billingName: '', displayName: 'Marie', email: 'm@exemple.fr' })).toBe('Marie')
    expect(billingDisplayName({ billingName: null, displayName: null, email: 'm@exemple.fr' })).toBe('m@exemple.fr')
    expect(billingDisplayName({})).toBe('')
  })
})
