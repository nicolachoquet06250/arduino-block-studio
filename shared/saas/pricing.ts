// Tarification pilotée par le propriétaire (SPEC-73/76/77, ADR-0031) :
// les prix TTC des plans payants et le nombre de jours d'essai sont
// paramétrés dans l'administration et persistés en base. Priorité :
// base de données > variables d'environnement > valeurs proposées.
// Les variables d'environnement ne sont qu'un secours initial (base vide
// ou non configurée), jamais une source qui écrase un réglage enregistré.
import { SAAS_PLANS, type PlanCode } from './plans'

export interface PublicPlanPrice {
  code: PlanCode
  name: string
  priceMonthlyCents: number
  priceYearlyCents: number
}
export interface Pricing {
  plans: PublicPlanPrice[]
  trialDays: number
  // Provenance affichée dans l'administration : d'où vient chaque réglage.
  pricesSource: 'base' | 'defaut'
  trialSource: 'base' | 'environnement'
}

export const MAX_PRICE_CENTS = 100_000 // 1 000 € TTC, garde-fou anti-saisie
export const MAX_TRIAL_DAYS = 90

// Prix valide : entier de centimes entre 0 et le plafond. Découverte reste
// gratuit : seul un plan payant peut porter un prix non nul.
export function validatePriceCents(code: string, cents: unknown): string | null {
  if (!Number.isInteger(cents) || (cents as number) < 0 || (cents as number) > MAX_PRICE_CENTS)
    return 'Prix TTC invalide : montant en centimes entier entre 0 et 100 000 (1 000 €).'
  if (code === 'decouverte' && cents !== 0)
    return 'Le plan Découverte reste gratuit (0 € TTC).'
  return null
}
export function validateTrialDays(days: unknown): string | null {
  if (!Number.isInteger(days) || (days as number) < 0 || (days as number) > MAX_TRIAL_DAYS)
    return `Jours d'essai invalides : entier entre 0 (aucun essai) et ${MAX_TRIAL_DAYS}.`
  return null
}

// Essai effectif : la valeur enregistrée en base fait foi, même à 0
// (essai désactivé par le propriétaire) ; sans ligne en base, repli sur
// NUXT_STRIPE_TRIAL_DAYS (défaut 14 dans saasConfig).
export function resolveTrialDays(stored: number | null | undefined, envDays: number): { trialDays: number, source: 'base' | 'environnement' } {
  if (stored !== null && stored !== undefined && Number.isInteger(stored) && stored >= 0 && stored <= MAX_TRIAL_DAYS)
    return { trialDays: stored, source: 'base' }
  const env = Number.isInteger(envDays) && envDays >= 0 && envDays <= MAX_TRIAL_DAYS ? envDays : 14
  return { trialDays: env, source: 'environnement' }
}

// Prix publics : lignes base si présentes, sinon valeurs proposées
// (shared/saas/plans.ts). Toujours les trois plans, dans l'ordre d'offre.
export function mergePlanPrices(rows: Array<Partial<PublicPlanPrice> & { code?: string }> | null | undefined): { plans: PublicPlanPrice[], source: 'base' | 'defaut' } {
  const byCode = new Map((rows ?? []).map(r => [r.code, r]))
  const fromDb = SAAS_PLANS.some(p => byCode.has(p.code))
  return {
    source: fromDb ? 'base' : 'defaut',
    plans: SAAS_PLANS.map((p) => {
      const row = byCode.get(p.code)
      const monthly = row && Number.isInteger(row.priceMonthlyCents) ? row.priceMonthlyCents! : p.priceMonthlyCents
      const yearly = row && Number.isInteger(row.priceYearlyCents) ? row.priceYearlyCents! : p.priceYearlyCents
      return { code: p.code, name: row?.name || p.name, priceMonthlyCents: monthly, priceYearlyCents: yearly }
    }),
  }
}

// Remise annuelle implicite (affichage « Annuel −20 % ») calculée depuis
// les prix réellement paramétrés, jamais codée en dur.
export function annualDiscountPercent(monthlyCents: number, yearlyCents: number): number {
  if (!monthlyCents || monthlyCents <= 0) return 0
  return Math.round((1 - yearlyCents / (monthlyCents * 12)) * 100)
}
export const yearlyFromDiscount = (monthlyCents: number, percent: number): number =>
  Math.round(monthlyCents * 12 * (1 - Math.min(90, Math.max(0, percent)) / 100))
