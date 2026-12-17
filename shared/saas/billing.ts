// Logique facturation pure (SPEC-77) : testable sans Stripe ni Abby.
import type { PlanCode } from './plans'

export type BillingPeriod = 'mensuel' | 'annuel'
export interface PriceMap { makerMonthly: string, makerYearly: string, classeMonthly: string, classeYearly: string }

export function priceIdFor(prices: PriceMap, plan: PlanCode, period: BillingPeriod): string {
  if (plan === 'maker') return period === 'annuel' ? prices.makerYearly : prices.makerMonthly
  if (plan === 'classe_pro') return period === 'annuel' ? prices.classeYearly : prices.classeMonthly
  return ''
}
export function planFromPriceId(prices: PriceMap, priceId: string): { plan: PlanCode, period: BillingPeriod } | null {
  if (priceId && priceId === prices.makerMonthly) return { plan: 'maker', period: 'mensuel' }
  if (priceId && priceId === prices.makerYearly) return { plan: 'maker', period: 'annuel' }
  if (priceId && priceId === prices.classeMonthly) return { plan: 'classe_pro', period: 'mensuel' }
  if (priceId && priceId === prices.classeYearly) return { plan: 'classe_pro', period: 'annuel' }
  return null
}
// Statuts Stripe -> statuts internes (SPEC-73/77).
export function mapStripeSubscriptionStatus(status: string): string {
  switch (status) {
    case 'active': return 'actif'
    case 'trialing': return 'essai'
    case 'past_due': case 'unpaid': return 'impaye'
    case 'canceled': case 'incomplete_expired': return 'annule'
    case 'incomplete': return 'en_attente'
    case 'paused': return 'pause'
    default: return status || 'en_attente'
  }
}
// Nom facturé (champ « Nom facturé » de Mon profil, colonne billing_name) :
// utilisé pour le contact Abby et le customer Stripe quand il est renseigné,
// sinon repli sur le nom d'affichage, puis l'email.
export function billingDisplayName(user: { billingName?: string | null, displayName?: string | null, email?: string | null }): string {
  return user.billingName?.trim() || user.displayName?.trim() || user.email?.trim() || ''
}
export const isPaidPlanActive = (status: string) => ['actif', 'essai'].includes(status)
// Idempotence Abby : une facture déjà émise ne doit jamais être réémise.
export function abbyActionFor(invoice: { abbyInvoiceId?: string | null, status?: string } | null): 'emit' | 'skip' {
  if (!invoice) return 'emit'
  if (invoice.abbyInvoiceId) return 'skip'
  if (invoice.status === 'rapprochee') return 'skip'
  return 'emit'
}
export function retryDelayMinutes(attempts: number): number {
  return Math.min(24 * 60, 5 * 2 ** Math.max(0, attempts))
}

// Checkout Stripe au Price ID sélectionné en administration (ADR-0033,
// remplace le prix dynamique price_data d'ADR-0031) : le catalogue Stripe
// fait foi, l'ID choisi par le propriétaire est facturé tel quel, avec
// l'essai paramétré en base. Sans ID sélectionné ni secours
// environnement, l'API refuse le Checkout avec un message clair plutôt
// que de facturer un prix ad hoc divergent du catalogue.
export interface CheckoutPricing { amountCents: number, planName: string, trialDays: number, stripePriceId: string }
export function buildCheckoutPayload(args: {
  customerId: string, userId: number, plan: PlanCode, period: BillingPeriod,
  pricing: CheckoutPricing, origin: string,
}): Record<string, any> {
  const { pricing } = args
  return {
    mode: 'subscription', customer: args.customerId,
    line_items: [{ price: pricing.stripePriceId, quantity: 1 }],
    allow_promotion_codes: true,
    subscription_data: {
      ...(pricing.trialDays > 0 ? { trial_period_days: pricing.trialDays } : {}),
      metadata: { user_id: String(args.userId), plan_code: args.plan, billing_period: args.period, stripe_price_id: pricing.stripePriceId, price_cents_ttc: String(pricing.amountCents), trial_days: String(pricing.trialDays) },
    },
    metadata: { user_id: String(args.userId), plan_code: args.plan, billing_period: args.period },
    success_url: `${args.origin}/paiement/succes?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${args.origin}/paiement/annule`,
  }
}
// Mapping webhook : Price IDs sélectionnés en base d'abord, environnement
// en secours (abonnements créés avant la sélection en administration).
export function priceMapFromPlans(
  plans: Array<{ code?: string, stripePriceMonthlyId?: string | null, stripePriceYearlyId?: string | null }>,
  env: PriceMap,
): PriceMap {
  const by = (code: string) => plans.find(p => p.code === code)
  return {
    makerMonthly: by('maker')?.stripePriceMonthlyId?.trim() || env.makerMonthly,
    makerYearly: by('maker')?.stripePriceYearlyId?.trim() || env.makerYearly,
    classeMonthly: by('classe_pro')?.stripePriceMonthlyId?.trim() || env.classeMonthly,
    classeYearly: by('classe_pro')?.stripePriceYearlyId?.trim() || env.classeYearly,
  }
}
