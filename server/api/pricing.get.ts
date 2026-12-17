// Prix publics TTC + jours d'essai (home, /abonnements) : réglages
// propriétaire en base, repli environnement/valeurs proposées (ADR-0031).
// Aucune donnée personnelle, aucun secret.
import { getPricing } from '../utils/pricing'
import { saasConfig } from '../utils/saasConfig'

export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'no-store')
  const pricing = await getPricing(saasConfig(event))
  return { plans: pricing.plans, trialDays: pricing.trialDays, currency: 'EUR', pricesIncludeTax: true }
})
