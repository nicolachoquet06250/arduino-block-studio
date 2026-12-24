import { describe, expect, it } from 'vitest'
import { buildCheckoutPayload } from '#shared/saas/billing'
import { planFeatureLines, SAAS_PLANS } from '#shared/saas/plans'
import { mergePlanPrices } from '#shared/saas/pricing'
import { effectiveTrialDays, stripeTrialConsumed, trialState } from '#shared/saas/trial'
import { ensureUser, markTrialConsumed } from '../../server/utils/store'
import type { SaasConfig } from '../../server/utils/saasConfig'

// Essai unique + comparatif fusionné (demande Nicolas 2026-12-18).
const devConfig = () => ({ authDevMode: true, databaseUrl: '', ownerEmail: '' } as unknown as SaasConfig)

describe('essai unique : éligibilité', () => {
  it('UNIT-SAAS-ESSAI-01: jamais d’essai passé, éligible', () => {
    const st = trialState({ trialConsumedAt: null }, { status: 'actif', trialEndsAt: null, billingPeriod: 'mensuel' }, 'decouverte')
    expect(st).toMatchObject({ eligible: true, consumed: false })
    expect(effectiveTrialDays(14, st)).toBe(14)
  })
  it('UNIT-SAAS-ESSAI-02: essai consommé persisté, changement de plan sans nouvel essai', () => {
    const st = trialState(
      { trialConsumedAt: '2026-12-01T00:00:00.000Z', trialPlanCode: 'maker' },
      { status: 'actif', trialEndsAt: null, billingPeriod: 'mensuel' }, 'maker')
    expect(st).toMatchObject({ eligible: false, consumed: true, planCode: 'maker' })
    expect(effectiveTrialDays(14, st)).toBe(0)
    const payload = buildCheckoutPayload({
      customerId: 'cus_1', userId: 1, plan: 'classe_pro', period: 'mensuel',
      pricing: { amountCents: 1900, planName: 'Classe & Pro', trialDays: effectiveTrialDays(14, st), stripePriceId: 'price_classe' },
      origin: 'https://exemple.fr',
    })
    expect(payload.subscription_data.trial_period_days).toBeUndefined()
  })
  it('UNIT-SAAS-ESSAI-03: historique abonnement en essai puis annulé, consommé même sans colonne', () => {
    for (const sub of [
      { status: 'essai', trialEndsAt: '2026-12-15T00:00:00.000Z', billingPeriod: 'mensuel' },
      { status: 'annule', trialEndsAt: '2026-12-15T00:00:00.000Z', billingPeriod: 'mensuel' },
      { status: 'actif', trialEndsAt: '2026-12-15T00:00:00.000Z', billingPeriod: 'annuel' },
    ]) expect(trialState({}, sub, 'classe_pro').eligible).toBe(false)
  })
  it('UNIT-SAAS-ESSAI-04: abonnement payant sans essai ne consomme pas, propriétaire jamais éligible', () => {
    expect(trialState({}, { status: 'actif', trialEndsAt: null, billingPeriod: 'mensuel' }, 'maker').eligible).toBe(true)
    expect(trialState({}, { status: 'actif', trialEndsAt: null, billingPeriod: 'interne' }, 'classe_pro', true).eligible).toBe(false)
    expect(effectiveTrialDays(0, trialState({}, null, 'decouverte'))).toBe(0)
  })
  it('UNIT-SAAS-ESSAI-05: webhook Stripe, essai consommé dès trialing/trial_start/trial_end', () => {
    expect(stripeTrialConsumed({ status: 'trialing' })).toBe(true)
    expect(stripeTrialConsumed({ status: 'canceled', trial_start: 1, trial_end: 2 })).toBe(true)
    expect(stripeTrialConsumed({ status: 'active', trial_start: null, trial_end: null })).toBe(false)
    expect(stripeTrialConsumed(null)).toBe(false)
  })
  it('UNIT-SAAS-ESSAI-06: persistance idempotente, première activation fait foi', async () => {
    const c = devConfig()
    const user = await ensureUser(c, 'dev-essai-unique', 'essai-unique@exemple.fr', 'Essai Unique')
    await markTrialConsumed(c, user.id, 'maker', new Date('2026-12-01T00:00:00Z'))
    await markTrialConsumed(c, user.id, 'classe_pro', new Date('2026-12-10T00:00:00Z'))
    const again = await ensureUser(c, 'dev-essai-unique', 'essai-unique@exemple.fr', 'Essai Unique')
    expect(new Date(again.trialConsumedAt).toISOString()).toBe('2026-12-01T00:00:00.000Z')
    expect(again.trialPlanCode).toBe('maker')
  })
})

describe('comparatif fusionné : source unique des cartes', () => {
  it('UNIT-SAAS-ESSAI-07: lignes dérivées des droits réels, contradictions réconciliées', () => {
    const [decouverte, maker, classe] = SAAS_PLANS.map(planFeatureLines)
    // Découverte réel : 3 projets cloud (pas 5 en local), historique 5 versions (pas —).
    expect(decouverte!.included).toContain('3 projets cloud synchronisés')
    expect(decouverte!.included).toContain('Historique de versions (5 versions)')
    expect(decouverte!.excluded).toEqual(expect.arrayContaining(['Import .ino et .hex', 'Partage de projets par lien', 'Espaces classe et élèves']))
    // Maker réel : historique illimité (pas 90 jours), support prioritaire (pas email).
    expect(maker!.included).toContain('Historique de versions illimité')
    expect(maker!.included).toContain('Support prioritaire')
    expect(maker!.excluded).toContain('Espaces classe et élèves')
    expect(classe!.included).toContain('Espaces classe et élèves')
    expect(classe!.excluded).toHaveLength(0)
    const all = [...decouverte!.included, ...maker!.included, ...classe!.included].join(' ')
    expect(all).not.toMatch(/30 sièges|0,50|90 jours|LED Matrix|90 jours/)
  })
  it('UNIT-SAAS-ESSAI-08: plafonds base exposés par mergePlanPrices, repli valeurs proposées', () => {
    const merged = mergePlanPrices([
      { code: 'decouverte', priceMonthlyCents: 0, priceYearlyCents: 0, maxCloudProjects: 7, maxHistoryVersions: 9, sharingEnabled: 0, classesEnabled: 0, prioritySupport: 0 },
    ] as any)
    expect(merged.plans[0]).toMatchObject({ maxCloudProjects: 7, maxHistoryVersions: 9, sharingEnabled: false })
    expect(merged.plans[1]).toMatchObject({ maxCloudProjects: null, sharingEnabled: true, prioritySupport: true })
    expect(planFeatureLines(merged.plans[0]!).included).toContain('7 projets cloud synchronisés')
  })
})
