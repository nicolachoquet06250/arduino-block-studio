// Tarification effective (ADR-0031/0033) : prix Stripe sélectionnés par
// le propriétaire (ID + montant persistés en base = derniers prix connus),
// secours Price IDs d'environnement, puis valeurs proposées. Point unique
// lu par la home, /abonnements, le dashboard et le Checkout Stripe.
// Aucun appel Stripe ici : Stripe injoignable ne casse jamais les pages
// publiques de prix. Base injoignable : repli valeurs proposées + essai env.
import { mergePlanPrices, resolveTrialDays, type Pricing } from '#shared/saas/pricing'
import type { SaasConfig } from './saasConfig'
import { getStoredTrialDays, listPlans } from './store'

export async function getPricing(c: SaasConfig): Promise<Pricing> {
  try {
    const [plans, storedTrial] = await Promise.all([listPlans(c), getStoredTrialDays(c)])
    const merged = mergePlanPrices(plans as any, envPriceIds(c))
    const trial = resolveTrialDays(storedTrial, c.stripeTrialDays)
    return { plans: merged.plans, pricesSource: merged.source, trialDays: trial.trialDays, trialSource: trial.source }
  } catch {
    const merged = mergePlanPrices(null, envPriceIds(c))
    const trial = resolveTrialDays(null, c.stripeTrialDays)
    return { plans: merged.plans, pricesSource: merged.source, trialDays: trial.trialDays, trialSource: trial.source }
  }
}

export const envPriceIds = (c: SaasConfig) => ({
  makerMonthly: c.stripePriceMakerMonthly, makerYearly: c.stripePriceMakerYearly,
  classeMonthly: c.stripePriceClasseMonthly, classeYearly: c.stripePriceClasseYearly,
})
