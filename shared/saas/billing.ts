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
