// Prix publics TTC + jours d'essai (home, /abonnements) : montants des
// prix Stripe sélectionnés par le propriétaire, persistés en base
// (derniers prix connus, ADR-0033), repli environnement/valeurs proposées.
// Aucune donnée personnelle, aucun secret.
import { getPricing } from '../utils/pricing'
import { saasConfig } from '../utils/saasConfig'

export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'no-store')
  const pricing = await getPricing(saasConfig(event))
  return { plans: pricing.plans.map(({ code, name, priceMonthlyCents, priceYearlyCents }) => ({ code, name, priceMonthlyCents, priceYearlyCents })), trialDays: pricing.trialDays, currency: 'EUR', pricesIncludeTax: true }
})
