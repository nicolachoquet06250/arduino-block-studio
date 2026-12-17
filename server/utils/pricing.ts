// Tarification effective (ADR-0031) : base > environnement > valeurs
// proposées. Point unique lu par la home, /abonnements, le dashboard et
// le Checkout Stripe. Base non configurée ou injoignable : repli propre
// sur les valeurs proposées + NUXT_STRIPE_TRIAL_DAYS, jamais de 503 sur
// les pages publiques de prix.
import { mergePlanPrices, resolveTrialDays, type Pricing } from '#shared/saas/pricing'
import type { SaasConfig } from './saasConfig'
import { getStoredTrialDays, listPlans } from './store'

export async function getPricing(c: SaasConfig): Promise<Pricing> {
  try {
    const [plans, storedTrial] = await Promise.all([listPlans(c), getStoredTrialDays(c)])
    const merged = mergePlanPrices(plans as any)
    const trial = resolveTrialDays(storedTrial, c.stripeTrialDays)
    return { plans: merged.plans, pricesSource: merged.source, trialDays: trial.trialDays, trialSource: trial.source }
  } catch {
    const merged = mergePlanPrices(null)
    const trial = resolveTrialDays(null, c.stripeTrialDays)
    return { plans: merged.plans, pricesSource: merged.source, trialDays: trial.trialDays, trialSource: trial.source }
  }
}
