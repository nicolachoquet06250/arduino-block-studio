import { describe, expect, it } from 'vitest'
import { priceMapFromPlans } from '#shared/saas/billing'
import { mergePlanPrices, normalizeStripePrices, stripeDashboardProductsUrl, stripeModeFromKey, stripePriceLabel, validateStripeSelection } from '#shared/saas/pricing'
import { getPricing } from '../../server/utils/pricing'
import { listStripePrices } from '../../server/utils/stripe'
import { listPlans, updatePlan } from '../../server/utils/store'
import type { SaasConfig } from '../../server/utils/saasConfig'

// ADR-0033 : dropdowns prix Stripe en administration (double Stripe local,
// aucun appel réel), sélection persistée, replis, lien dashboard.
const rawPrice = (over: Record<string, any> = {}) => ({
  id: 'price_1', active: true, type: 'recurring', currency: 'eur', unit_amount: 1200,
  nickname: 'Maker mensuel', tax_behavior: 'inclusive', lookup_key: null,
  recurring: { interval: 'month', interval_count: 1 },
  product: { id: 'prod_1', name: 'ArduinoBlock Studio Maker', active: true }, ...over,
})

describe('normalisation du catalogue Stripe', () => {
  it('ne garde que les prix actifs récurrents mensuels/annuels à montant fixe', () => {
    const prices = normalizeStripePrices({ data: [
      rawPrice(),
      rawPrice({ id: 'price_arch', active: false }),
      rawPrice({ id: 'price_once', type: 'one_time', recurring: null }),
      rawPrice({ id: 'price_week', recurring: { interval: 'week', interval_count: 1 } }),
      rawPrice({ id: 'price_3m', recurring: { interval: 'month', interval_count: 3 } }),
      rawPrice({ id: 'price_tiered', unit_amount: null }),
      rawPrice({ id: 'price_year', unit_amount: 11520, recurring: { interval: 'year', interval_count: 1 } }),
      rawPrice({ id: 'price_prod_arch', product: { id: 'prod_x', name: 'Ancien', active: false } }),
    ] })
    expect(prices.map(p => p.id)).toEqual(['price_1', 'price_year'])
    expect(prices[0]).toMatchObject({ amountCents: 1200, currency: 'eur', interval: 'month', productName: 'ArduinoBlock Studio Maker' })
    expect(stripePriceLabel(prices[0]!)).toContain('12,00 EUR TTC / mois')
    expect(stripePriceLabel(prices[0]!)).toContain('price_1')
  })
  it('réponse vide ou aberrante : liste vide, jamais d’exception', () => {
    expect(normalizeStripePrices(null)).toEqual([])
    expect(normalizeStripePrices({})).toEqual([])
  })
})

describe('lien dashboard Stripe test/live', () => {
  it('mode déduit de la clé, URL produits et produit', () => {
    expect(stripeModeFromKey('sk_test_abc')).toBe('test')
    expect(stripeModeFromKey('rk_live_abc')).toBe('live')
    expect(stripeModeFromKey('')).toBeNull()
    expect(stripeDashboardProductsUrl('test')).toBe('https://dashboard.stripe.com/test/products')
    expect(stripeDashboardProductsUrl('live')).toBe('https://dashboard.stripe.com/products')
    expect(stripeDashboardProductsUrl('test', 'prod_1')).toBe('https://dashboard.stripe.com/test/products/prod_1')
  })
})

describe('validation de sélection', () => {
  const [monthly] = normalizeStripePrices({ data: [rawPrice()] })
  it('prix actif mensuel EUR accepté, période/devise/Découverte/archivé refusés', () => {
    expect(validateStripeSelection('maker', 'mensuel', monthly)).toBeNull()
    expect(validateStripeSelection('maker', 'annuel', monthly)).toMatch(/mensuel/)
    expect(validateStripeSelection('maker', 'mensuel', { ...monthly!, currency: 'usd' })).toMatch(/euros/)
    expect(validateStripeSelection('decouverte', 'mensuel', monthly)).toMatch(/gratuit/)
    expect(validateStripeSelection('maker', 'mensuel', null)).toMatch(/archivé/)
  })
})

describe('priorité base > environnement > aucun', () => {
  it('ID base fait foi, environnement en secours, Découverte verrouillé', () => {
    const merged = mergePlanPrices(
      [{ code: 'maker', stripePriceMonthlyId: 'price_base_m', stripePriceYearlyId: null }],
      { makerMonthly: 'price_env_m', makerYearly: 'price_env_y', classeMonthly: 'price_env_cm' },
    )
    const maker = merged.plans.find(p => p.code === 'maker')!
    expect(maker).toMatchObject({ stripePriceMonthlyId: 'price_base_m', stripePriceYearlyId: 'price_env_y', stripePriceSource: 'base' })
    expect(merged.plans.find(p => p.code === 'classe_pro')).toMatchObject({ stripePriceMonthlyId: 'price_env_cm', stripePriceSource: 'environnement' })
    expect(merged.plans.find(p => p.code === 'decouverte')).toMatchObject({ stripePriceMonthlyId: null, stripePriceSource: 'aucun' })
  })
  it('mapping webhook : base d’abord, environnement en secours', () => {
    const map = priceMapFromPlans(
      [{ code: 'maker', stripePriceMonthlyId: 'price_base_m' }],
      { makerMonthly: 'price_env_m', makerYearly: 'price_env_y', classeMonthly: 'price_env_cm', classeYearly: 'price_env_cy' },
    )
    expect(map).toMatchObject({ makerMonthly: 'price_base_m', makerYearly: 'price_env_y' })
  })
})

describe('double Stripe et replis serveur', () => {
  it('mode dev : catalogue de démonstration listé, lien test', async () => {
    const catalog = await listStripePrices({ authDevMode: true, stripeSecretKey: '' } as SaasConfig)
    expect(catalog.mode).toBe('dev')
    expect(catalog.dashboardUrl).toBe('https://dashboard.stripe.com/test/products')
    expect(catalog.prices.some(p => p.id === 'price_dev_maker_monthly_1200' && p.amountCents === 1200)).toBe(true)
    expect(catalog.error).toBeNull()
  })
  it('Stripe non configuré hors dev : message clair, aucun prix inventé', async () => {
    const catalog = await listStripePrices({ authDevMode: false, stripeSecretKey: '' } as SaasConfig)
    expect(catalog.configured).toBe(false)
    expect(catalog.prices).toEqual([])
    expect(catalog.error).toMatch(/non configuré/)
    expect(catalog.error).toMatch(/derniers prix connus/)
  })
})

describe('sélection persistée reflétée dans le pricing public', () => {
  it('ID + montant enregistrés en base, relus par getPricing', async () => {
    const c = { authDevMode: true, databaseUrl: '', stripeTrialDays: 14 } as SaasConfig
    const maker = (await listPlans(c)).find(p => p.code === 'maker')!
    await updatePlan(c, maker.id, {
      stripePriceMonthlyId: 'price_dev_maker_monthly_1200', priceMonthlyCents: 1200,
      stripePriceYearlyId: 'price_dev_maker_yearly_11520', priceYearlyCents: 11520,
    })
    const pricing = await getPricing(c)
    expect(pricing.plans.find(p => p.code === 'maker')).toMatchObject({
      priceMonthlyCents: 1200, priceYearlyCents: 11520,
      stripePriceMonthlyId: 'price_dev_maker_monthly_1200', stripePriceSource: 'base',
    })
    // Restauration pour les autres tests (magasin mémoire partagé).
    await updatePlan(c, maker.id, { stripePriceMonthlyId: null, priceMonthlyCents: 900, stripePriceYearlyId: null, priceYearlyCents: 8640 })
  })
})
