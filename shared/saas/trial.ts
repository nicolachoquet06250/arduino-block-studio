// Essai gratuit unique (demande Nicolas 2026-12-18) : un seul essai de
// plan payant par compte, tous plans confondus. L'essai est consommé dès
// son activation (statut trialing/essai ou trial_end Stripe), pas à sa
// fin : annuler avant la fin, changer de plan pendant l'essai ou revenir
// après annulation ne redonne jamais d'essai. Un abonnement payant sans
// essai (essai désactivé à l'époque) ne consomme pas l'essai.

export interface TrialUserLike { trialConsumedAt?: unknown, trialPlanCode?: unknown }
export interface TrialSubscriptionLike {
  status?: string | null
  trialEndsAt?: unknown
  billingPeriod?: string | null
}
export interface TrialState {
  eligible: boolean
  consumed: boolean
  consumedAt: string | null
  planCode: string | null
}

const toIso = (v: unknown): string | null => {
  if (!v) return null
  const d = v instanceof Date ? v : new Date(String(v))
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

export function trialState(
  user: TrialUserLike | null | undefined,
  subscription: TrialSubscriptionLike | null | undefined,
  subscriptionPlanCode: string | null | undefined,
  isOwner = false,
): TrialState {
  const consumedAt = toIso(user?.trialConsumedAt)
  const paidPlan = subscriptionPlanCode === 'maker' || subscriptionPlanCode === 'classe_pro'
  // Repli historique (avant la colonne trial_consumed_at) : un abonnement
  // payant passé par l'essai (statut essai ou trial_ends_at renseigné)
  // prouve la consommation, même si la migration n'a pas encore backfillé.
  const fromSubscription = paidPlan && subscription?.billingPeriod !== 'interne'
    && (subscription?.status === 'essai' || !!toIso(subscription?.trialEndsAt))
  const consumed = !!consumedAt || fromSubscription
  return {
    eligible: !isOwner && !consumed,
    consumed,
    consumedAt: consumedAt ?? (fromSubscription ? toIso(subscription?.trialEndsAt) : null),
    planCode: typeof user?.trialPlanCode === 'string' && user.trialPlanCode
      ? user.trialPlanCode
      : (fromSubscription ? subscriptionPlanCode! : null),
  }
}

// Jours d'essai réellement accordés au Checkout : 0 si non éligible,
// propriétaire, ou essai désactivé par le propriétaire en administration.
export function effectiveTrialDays(configuredDays: number, state: TrialState): number {
  if (!state.eligible || !Number.isInteger(configuredDays) || configuredDays <= 0) return 0
  return configuredDays
}

// Objet subscription Stripe : l'essai est consommé dès qu'il existe,
// quel que soit le statut ultérieur (actif, annulé, impayé…).
export function stripeTrialConsumed(subscription: any): boolean {
  return !!subscription && (subscription.status === 'trialing'
    || !!subscription.trial_start || !!subscription.trial_end)
}
