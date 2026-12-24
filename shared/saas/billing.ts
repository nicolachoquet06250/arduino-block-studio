// Logique facturation pure (SPEC-77) : testable sans Stripe ni Abby.
import type { PlanCode } from './plans'
import { nullableProfileValue } from './profile'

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
  return nullableProfileValue(user.billingName) || user.displayName?.trim() || user.email?.trim() || ''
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
  /** Code promo validé serveur (global ou assigné à ce compte). */
  promotionCodeId?: string | null,
}): Record<string, any> {
  const { pricing } = args
  return {
    mode: 'subscription', locale: 'fr', customer: args.customerId,
    line_items: [{ price: pricing.stripePriceId, quantity: 1 }],
    // Code validé dans l'app : appliqué directement, saisie Stripe
    // fermée. Sans code : saisie libre Stripe pour les codes globaux.
    ...(args.promotionCodeId
      ? { discounts: [{ promotion_code: args.promotionCodeId }] }
      : { allow_promotion_codes: true }),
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

// ---- Changement de plan sans double abonnement (ADR-0036) ----
// Décision Nicolas 2026-12-18 : effet immédiat dans les deux sens avec
// prorata. Un abonnement payant déjà en cours (actif, essai, voire impayé)
// n'est JAMAIS doublé par un nouveau Checkout : on met à jour
// l'abonnement Stripe existant (nouveau Price ID sélectionné en
// administration). Le Checkout ne sert qu'à la première souscription
// payante ou au retour après annulation. Même plan + même période :
// refus propre (409). Même plan, autre période : changement légitime
// par le même mécanisme.
export type PlanChangeDecision = 'refuse_same' | 'update_existing' | 'checkout'
export function planChangeDecision(args: {
  currentPlanCode: string | null | undefined
  currentPeriod: string | null | undefined
  currentStatus: string | null | undefined
  hasStripeSubscription: boolean
  targetPlan: PlanCode
  targetPeriod: BillingPeriod
}): PlanChangeDecision {
  const paidCurrent = args.currentPlanCode === 'maker' || args.currentPlanCode === 'classe_pro'
  const inCourse = ['actif', 'essai', 'impaye'].includes(args.currentStatus ?? '')
  if (!paidCurrent || !inCourse) return 'checkout'
  if (args.currentPlanCode === args.targetPlan && (args.currentPeriod ?? 'mensuel') === args.targetPeriod)
    return 'refuse_same'
  return args.hasStripeSubscription ? 'update_existing' : 'checkout'
}

// Payload de mise à jour de l'abonnement Stripe existant : on remplace le
// prix de l'item courant, aucun nouvel essai (trial_end jamais touché :
// l'essai en cours garde sa date de fin, l'essai consommé ne revient
// pas), annulation programmée levée (changer de plan = continuer).
// Prorata : hors essai, `always_invoice` facture immédiatement le
// prorata — upgrade prélevé tout de suite, downgrade crédité sur le
// solde Stripe et déduit des prochaines factures. Pendant l'essai, rien
// n'a été payé : `none`, aucun montant, le nouveau plan est facturé à
// la fin de l'essai inchangée.
export function buildSubscriptionUpdatePayload(args: {
  itemId: string, priceId: string, userId: number,
  plan: PlanCode, period: BillingPeriod, trialing: boolean,
}): Record<string, any> {
  return {
    items: [{ id: args.itemId, price: args.priceId }],
    proration_behavior: args.trialing ? 'none' : 'always_invoice',
    cancel_at_period_end: false,
    metadata: { user_id: String(args.userId), plan_code: args.plan, billing_period: args.period },
    expand: ['latest_invoice'],
  }
}

// Estimation honnête du prorata avant confirmation : uniquement à
// intervalle identique (mensuel→mensuel, annuel→annuel), au prorata du
// temps restant dans la période en cours. Positif = facturé tout de
// suite, négatif = crédité. Changement d'intervalle ou dates
// inexploitables : null, l'UI annonce le prorata Stripe sans inventer
// de chiffre (Stripe redémarre la période et crédite le temps non
// utilisé, montant exact calculé par Stripe).
export function estimateProrationCents(args: {
  currentAmountCents: number, targetAmountCents: number,
  periodStart: unknown, periodEnd: unknown, now?: number,
  sameInterval: boolean,
}): number | null {
  if (!args.sameInterval) return null
  const toTime = (v: unknown) => v === null || v === undefined || v === '' ? Number.NaN : new Date(v as any).getTime()
  const start = toTime(args.periodStart)
  const end = toTime(args.periodEnd)
  const now = args.now ?? Date.now()
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || now < start || now > end)
    return null
  return Math.round((args.targetAmountCents - args.currentAmountCents) * (end - now) / (end - start))
}

// Facture Stripe payée à enregistrer chez Abby : uniquement un montant
// réellement encaissé. Une facture de prorata créditrice (downgrade,
// total négatif ou nul) ou une facture d'essai à 0 € ne crée pas de
// facture Abby négative/à zéro : le crédit Stripe réduira la prochaine
// facture encaissée, que Abby reflétera. Idempotence par
// stripe_invoice_id inchangée pour les montants positifs.
export const shouldRecordStripePayment = (amountPaidCents: number): boolean =>
  Number.isFinite(amountPaidCents) && amountPaidCents > 0
