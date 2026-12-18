// Codes promo globaux ou assignés à une personne (demande Nicolas
// 2026-12-18) : logique pure partagée admin/checkout. Un code assigné
// est aussi restreint au client Stripe de cette personne côté Stripe
// (promotion_codes.customer) et revérifié serveur au Checkout.
import { dbBoolean } from './plans'

export interface PromoLike {
  code?: string
  percentOff?: number | null
  amountOffCents?: number | null
  assignedUserId?: number | string | null
  expiresAt?: string | Date | null
  cancelledAt?: string | Date | null
  isActive?: unknown
  maxRedemptions?: number | null
  timesRedeemed?: number | null
}
export type PromoStatus = 'actif' | 'inactif' | 'expire' | 'annule' | 'epuise'
export function promoStatus(promo: PromoLike, at: Date = new Date()): PromoStatus {
  if (promo.cancelledAt) return 'annule'
  if (promo.expiresAt && new Date(promo.expiresAt).getTime() <= at.getTime()) return 'expire'
  if (promo.maxRedemptions != null && (promo.timesRedeemed ?? 0) >= promo.maxRedemptions) return 'epuise'
  return dbBoolean(promo.isActive) ? 'actif' : 'inactif'
}
export const PROMO_STATUS_LABELS: Record<PromoStatus, string> = {
  actif: 'actif', inactif: 'désactivé', expire: 'expiré', annule: 'annulé', epuise: 'épuisé',
}
export type PromoUseRefusal = 'PROMO_NOT_FOUND' | 'PROMO_ASSIGNED_OTHER' | 'PROMO_INACTIVE' | 'PROMO_EXPIRED' | 'PROMO_CANCELLED' | 'PROMO_EXHAUSTED'
export function promoUseDecision(promo: PromoLike | null | undefined, userId: number, at: Date = new Date()):
  { allowed: true } | { allowed: false, reason: PromoUseRefusal, message: string } {
  if (!promo) return { allowed: false, reason: 'PROMO_NOT_FOUND', message: 'Code promo introuvable.' }
  if (promo.assignedUserId != null && Number(promo.assignedUserId) !== Number(userId))
    return { allowed: false, reason: 'PROMO_ASSIGNED_OTHER', message: 'Ce code promo est assigné à une autre personne et ne peut pas être utilisé sur votre compte.' }
  const status = promoStatus(promo, at)
  if (status === 'annule') return { allowed: false, reason: 'PROMO_CANCELLED', message: 'Ce code promo a été annulé.' }
  if (status === 'expire') return { allowed: false, reason: 'PROMO_EXPIRED', message: 'Ce code promo a expiré.' }
  if (status === 'epuise') return { allowed: false, reason: 'PROMO_EXHAUSTED', message: 'Ce code promo a atteint son nombre maximal d’utilisations.' }
  if (status === 'inactif') return { allowed: false, reason: 'PROMO_INACTIVE', message: 'Ce code promo est désactivé.' }
  return { allowed: true }
}
export function validatePromoInput(input: {
  code?: unknown, percentOff?: unknown, amountOffCents?: unknown,
  expiresAt?: unknown, maxRedemptions?: unknown,
}, at: Date = new Date()): string | null {
  const code = String(input.code ?? '').trim().toUpperCase()
  if (!/^[A-Z0-9][A-Z0-9_-]{2,63}$/.test(code))
    return 'Code promo invalide : 3 à 64 caractères (lettres, chiffres, tiret, underscore).'
  const percent = input.percentOff == null || input.percentOff === '' ? null : Number(input.percentOff)
  const amount = input.amountOffCents == null || input.amountOffCents === '' ? null : Number(input.amountOffCents)
  if ((percent == null) === (amount == null))
    return 'Choisissez une remise en pourcentage OU en montant, pas les deux.'
  if (percent != null && (!Number.isInteger(percent) || percent < 1 || percent > 100))
    return 'Remise en pourcentage invalide : 1 à 100 %.'
  if (amount != null && (!Number.isInteger(amount) || amount < 1))
    return 'Remise en montant invalide.'
  if (input.expiresAt) {
    const expires = new Date(String(input.expiresAt)).getTime()
    if (!Number.isFinite(expires) || expires <= at.getTime())
      return 'Date de péremption invalide : elle doit être dans le futur.'
  }
  if (input.maxRedemptions != null && input.maxRedemptions !== ''
    && (!Number.isInteger(Number(input.maxRedemptions)) || Number(input.maxRedemptions) < 1))
    return 'Nombre maximal d’utilisations invalide.'
  return null
}
/** Montant après remise (double dev et affichage), jamais négatif. */
export function promoDiscountedCents(amountCents: number, promo: PromoLike): number {
  if (promo.percentOff) return Math.max(0, Math.round(amountCents * (100 - promo.percentOff) / 100))
  if (promo.amountOffCents) return Math.max(0, amountCents - promo.amountOffCents)
  return amountCents
}

// Feature flags branchés sur un effet réel ; les autres sont signalés
// honnêtement « sans effet branché » dans l'administration.
export const KNOWN_FEATURE_FLAGS: Record<string, { label: string, effect: string, defaultEnabled: boolean }> = {
  classes_beta: { label: 'Classes et sessions', effect: 'Bloque Ma classe, Projets par classe et la jonction élève quand désactivé.', defaultEnabled: true },
  partage_public: { label: 'Partage de projets', effect: 'Bloque le passage d’un projet en visibilité partagée quand désactivé.', defaultEnabled: true },
}
export function featureFlagEnabled(
  flag: { enabledGlobally?: unknown, enabledForPlans?: string | null } | null | undefined,
  key: string, planCode?: string | null,
): boolean {
  if (!flag) return KNOWN_FEATURE_FLAGS[key]?.defaultEnabled ?? false
  if (dbBoolean(flag.enabledGlobally)) return true
  const plans = String(flag.enabledForPlans ?? '').split(',').map(p => p.trim()).filter(Boolean)
  return !!planCode && plans.includes(planCode)
}
