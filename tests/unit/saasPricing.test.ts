import { describe, expect, it } from 'vitest'
import { buildCheckoutPayload } from '#shared/saas/billing'
import { canAdmin } from '#shared/saas/permissions'
import { annualDiscountPercent, mergePlanPrices, resolveTrialDays, validatePriceCents, validateTrialDays, yearlyFromDiscount } from '#shared/saas/pricing'
import { getStoredTrialDays, setStoredTrialDays, updatePlan, listPlans, audit, listAudit } from '../../server/utils/store'
import { getPricing } from '../../server/utils/pricing'
import type { SaasConfig } from '../../server/utils/saasConfig'

// ADR-0031/0033 : prix Stripe sélectionnés + essai propriétaire, base > env.
const devConfig = (trial = 14) => ({ authDevMode: true, databaseUrl: '', stripeTrialDays: trial } as SaasConfig)

describe('capacité pricing propriétaire uniquement', () => {
  it('refuse support, finance, super admin non-propriétaire et client', () => {
    expect(canAdmin('proprietaire', 'pricing')).toBe(true)
    for (const role of ['super_admin', 'support', 'finance'] as const)
      expect(canAdmin(role, 'pricing')).toBe(false)
    expect(canAdmin(null, 'pricing')).toBe(false)
    // Finance/super admin gardent la lecture des plans.
    expect(canAdmin('finance', 'plans')).toBe(true)
  })
})

describe('priorité base > environnement (essai)', () => {
  it('sans réglage en base : repli environnement', () => {
    expect(resolveTrialDays(null, 14)).toEqual({ trialDays: 14, source: 'environnement' })
    expect(resolveTrialDays(undefined, 7)).toEqual({ trialDays: 7, source: 'environnement' })
  })
  it('réglage base fait foi, y compris 0 (essai désactivé)', () => {
    expect(resolveTrialDays(21, 14)).toEqual({ trialDays: 21, source: 'base' })
    expect(resolveTrialDays(0, 14)).toEqual({ trialDays: 0, source: 'base' })
  })
  it('valeurs aberrantes rejetées vers le repli', () => {
    expect(resolveTrialDays(999, 14).trialDays).toBe(14)
    expect(resolveTrialDays(null, -3).trialDays).toBe(14)
  })
})

describe('validation prix TTC et essai', () => {
  it('prix entier borné, Découverte gratuit', () => {
    expect(validatePriceCents('maker', 1200)).toBeNull()
    expect(validatePriceCents('maker', -1)).toMatch(/invalide/)
    expect(validatePriceCents('maker', 12.5)).toMatch(/invalide/)
    expect(validatePriceCents('decouverte', 100)).toMatch(/gratuit/)
    expect(validatePriceCents('decouverte', 0)).toBeNull()
  })
  it('essai 0..90 jours', () => {
    expect(validateTrialDays(0)).toBeNull()
    expect(validateTrialDays(90)).toBeNull()
    expect(validateTrialDays(91)).toMatch(/invalides/)
    expect(validateTrialDays(1.5)).toMatch(/invalides/)
  })
})

describe('prix publics et remise annuelle', () => {
  it('base vide : valeurs proposées', () => {
    const merged = mergePlanPrices(null)
    expect(merged.source).toBe('defaut')
    expect(merged.plans.map(p => p.priceMonthlyCents)).toEqual([0, 900, 1900])
  })
  it('lignes base : prix paramétrés reflétés', () => {
    const merged = mergePlanPrices([{ code: 'maker', name: 'Maker', priceMonthlyCents: 1200, priceYearlyCents: 11520 }])
    expect(merged.source).toBe('base')
    expect(merged.plans[1]).toMatchObject({ priceMonthlyCents: 1200, priceYearlyCents: 11520 })
    expect(annualDiscountPercent(1200, 11520)).toBe(20)
    expect(yearlyFromDiscount(1200, 20)).toBe(11520)
  })
})

describe('Checkout Stripe au Price ID sélectionné (ADR-0033)', () => {
  it('line_items price = ID sélectionné + trial_period_days des réglages', () => {
    const payload = buildCheckoutPayload({
      customerId: 'cus_1', userId: 42, plan: 'maker', period: 'annuel',
      pricing: { amountCents: 11520, planName: 'Maker', trialDays: 21, stripePriceId: 'price_maker_yearly' }, origin: 'https://exemple.fr',
    })
    expect(payload.line_items).toEqual([{ price: 'price_maker_yearly', quantity: 1 }])
    expect(payload.line_items[0].price_data).toBeUndefined()
    expect(payload.subscription_data.trial_period_days).toBe(21)
    expect(payload.subscription_data.metadata).toMatchObject({ plan_code: 'maker', stripe_price_id: 'price_maker_yearly', price_cents_ttc: '11520' })
  })
  it('essai à 0 : aucun trial_period_days', () => {
    const payload = buildCheckoutPayload({
      customerId: 'cus_1', userId: 42, plan: 'classe_pro', period: 'mensuel',
      pricing: { amountCents: 2400, planName: 'Classe & Pro', trialDays: 0, stripePriceId: 'price_classe_monthly' }, origin: 'https://exemple.fr',
    })
    expect(payload.subscription_data.trial_period_days).toBeUndefined()
    expect(payload.line_items[0].price).toBe('price_classe_monthly')
  })
})

describe('magasin mémoire : réglages persistés et audit', () => {
  it('essai enregistré puis relu, pricing effectif en base', async () => {
    const c = devConfig(14)
    // État partagé du magasin mémoire entre tests du fichier : on pose
    // explicitement la valeur puis on vérifie la priorité sur l'env.
    await setStoredTrialDays(c, 2, 21)
    expect(await getStoredTrialDays(c)).toBe(21)
    const pricing = await getPricing(devConfig(14))
    expect(pricing.trialDays).toBe(21)
    expect(pricing.trialSource).toBe('base')
    await setStoredTrialDays(c, 2, 14)
  })
  it('prix de plan modifié puis relu dans pricing', async () => {
    const c = devConfig()
    const maker = (await listPlans(c)).find(p => p.code === 'maker')!
    await updatePlan(c, maker.id, { priceMonthlyCents: 1200, priceYearlyCents: 11520 })
    const pricing = await getPricing(c)
    expect(pricing.plans.find(p => p.code === 'maker')).toMatchObject({ priceMonthlyCents: 1200, priceYearlyCents: 11520 })
    await updatePlan(c, maker.id, { priceMonthlyCents: 900, priceYearlyCents: 8640 })
  })
  it('audit journalise les changements de réglages', async () => {
    const c = devConfig()
    await audit(c, 2, 'proprietaire', 'settings.update', 'platform_settings', '1', { trialDaysBefore: 14, trialDaysAfter: 21 })
    const entries = await listAudit(c)
    expect(entries[0]).toMatchObject({ action: 'settings.update', actorRole: 'proprietaire' })
    expect(entries[0].detail).toMatchObject({ trialDaysAfter: 21 })
  })
})
