// Tarification pilotée par le propriétaire (SPEC-73/76/77, ADR-0031) :
// les prix TTC des plans payants et le nombre de jours d'essai sont
// paramétrés dans l'administration et persistés en base. Priorité :
// base de données > variables d'environnement > valeurs proposées.
// Les variables d'environnement ne sont qu'un secours initial (base vide
// ou non configurée), jamais une source qui écrase un réglage enregistré.
import { dbBoolean, SAAS_PLANS, type PlanCode } from './plans'

export interface PublicPlanPrice {
  code: PlanCode
  name: string
  priceMonthlyCents: number
  priceYearlyCents: number
  // Price ID Stripe sélectionné (base > environnement), null si aucun :
  // le Checkout l'utilise, l'administration l'affiche. Découverte : null.
  stripePriceMonthlyId: string | null
  stripePriceYearlyId: string | null
  stripePriceSource: 'base' | 'environnement' | 'aucun'
  // Plafonds/droits réels affichés dans les cartes tarifs fusionnées
  // (source unique, base > valeurs proposées) : aucun comparatif séparé.
  maxCloudProjects: number | null
  maxHistoryVersions: number | null
  sharingEnabled: boolean
  classesEnabled: boolean
  prioritySupport: boolean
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
export type EnvPriceIds = Partial<Record<'makerMonthly' | 'makerYearly' | 'classeMonthly' | 'classeYearly', string>>
export function mergePlanPrices(
  rows: Array<Partial<PublicPlanPrice> & { code?: string }> | null | undefined,
  envPrices: EnvPriceIds = {},
): { plans: PublicPlanPrice[], source: 'base' | 'defaut' } {
  const byCode = new Map((rows ?? []).map(r => [r.code, r]))
  const fromDb = SAAS_PLANS.some(p => byCode.has(p.code))
  const envFor = (code: PlanCode, period: 'monthly' | 'yearly'): string | null => {
    const v = code === 'maker' ? (period === 'monthly' ? envPrices.makerMonthly : envPrices.makerYearly)
      : code === 'classe_pro' ? (period === 'monthly' ? envPrices.classeMonthly : envPrices.classeYearly) : ''
    return v?.trim() ? v.trim() : null
  }
  return {
    source: fromDb ? 'base' : 'defaut',
    plans: SAAS_PLANS.map((p) => {
      const row = byCode.get(p.code)
      const monthly = row && Number.isInteger(row.priceMonthlyCents) ? row.priceMonthlyCents! : p.priceMonthlyCents
      const yearly = row && Number.isInteger(row.priceYearlyCents) ? row.priceYearlyCents! : p.priceYearlyCents
      // Sélection Stripe : base fait foi, Price IDs d'environnement en
      // secours initial uniquement (ADR-0033). Découverte verrouillé.
      const dbMonthly = p.code === 'decouverte' ? null : (row?.stripePriceMonthlyId?.trim() || null)
      const dbYearly = p.code === 'decouverte' ? null : (row?.stripePriceYearlyId?.trim() || null)
      const stripePriceMonthlyId = dbMonthly ?? envFor(p.code, 'monthly')
      const stripePriceYearlyId = dbYearly ?? envFor(p.code, 'yearly')
      const stripePriceSource = (dbMonthly || dbYearly) ? 'base' as const
        : (stripePriceMonthlyId || stripePriceYearlyId) ? 'environnement' as const : 'aucun' as const
      return { code: p.code, name: row?.name || p.name, priceMonthlyCents: monthly, priceYearlyCents: yearly, stripePriceMonthlyId, stripePriceYearlyId, stripePriceSource,
        maxCloudProjects: row && 'maxCloudProjects' in row ? (row.maxCloudProjects ?? null) : p.maxCloudProjects,
        maxHistoryVersions: row && 'maxHistoryVersions' in row ? (row.maxHistoryVersions ?? null) : p.maxHistoryVersions,
        sharingEnabled: row && 'sharingEnabled' in row ? dbBoolean(row.sharingEnabled) : p.sharingEnabled,
        classesEnabled: row && 'classesEnabled' in row ? dbBoolean(row.classesEnabled) : p.classesEnabled,
        prioritySupport: row && 'prioritySupport' in row ? dbBoolean(row.prioritySupport) : p.prioritySupport }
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

// ---- Prix Stripe sélectionnables (ADR-0033) ----
// Le catalogue Stripe fait foi : l'administration liste les prix actifs
// récurrents mensuels/annuels, le propriétaire en choisit un par plan et
// période, l'ID et le montant (derniers prix connus) sont persistés en
// base. Aucune création/modification de prix depuis l'application : le
// lien dashboard Stripe sert à modifier le catalogue.
export interface StripePriceOption {
  id: string
  productId: string
  productName: string
  nickname: string | null
  amountCents: number
  currency: string
  interval: 'month' | 'year'
  active: boolean
  taxBehavior: string | null
  lookupKey: string | null
}
// Normalise la réponse GET /v1/prices (product expansé) : seuls les prix
// actifs, récurrents, mensuels ou annuels (interval_count 1), à montant
// fixe, sont proposés dans les dropdowns.
export function normalizeStripePrices(raw: unknown): StripePriceOption[] {
  const data = Array.isArray((raw as any)?.data) ? (raw as any).data : Array.isArray(raw) ? raw : []
  const out: StripePriceOption[] = []
  for (const p of data) {
    const interval = p?.recurring?.interval
    if (!p?.id || p.active !== true || p.type !== 'recurring') continue
    if (interval !== 'month' && interval !== 'year') continue
    if ((p.recurring?.interval_count ?? 1) !== 1) continue
    if (!Number.isInteger(p.unit_amount)) continue
    const product = typeof p.product === 'object' && p.product ? p.product : null
    if (product && product.active === false) continue
    out.push({
      id: String(p.id),
      productId: product?.id ? String(product.id) : String(p.product ?? ''),
      productName: product?.name ? String(product.name) : '',
      nickname: p.nickname ? String(p.nickname) : null,
      amountCents: p.unit_amount,
      currency: String(p.currency ?? 'eur').toLowerCase(),
      interval,
      active: true,
      taxBehavior: p.tax_behavior ? String(p.tax_behavior) : null,
      lookupKey: p.lookup_key ? String(p.lookup_key) : null,
    })
  }
  return out.sort((a, b) => a.interval.localeCompare(b.interval)
    || a.productName.localeCompare(b.productName) || a.amountCents - b.amountCents)
}
export const stripePriceLabel = (p: StripePriceOption): string => {
  const amount = `${(p.amountCents / 100).toFixed(2).replace('.', ',')} ${p.currency.toUpperCase()}`
  const period = p.interval === 'year' ? 'an' : 'mois'
  const name = p.nickname || p.productName || 'Produit Stripe'
  return `${amount} TTC / ${period} — ${name} (${p.id})`
}
// Mode Stripe déduit de la clé (jamais exposée) pour le lien dashboard.
export const stripeModeFromKey = (key: string): 'test' | 'live' | null =>
  /^(sk|rk)_test_/.test(key ?? '') ? 'test' : /^(sk|rk)_live_/.test(key ?? '') ? 'live' : null
export function stripeDashboardProductsUrl(mode: 'test' | 'live' | 'dev' | null, productId?: string | null): string {
  const base = mode === 'test' || mode === 'dev' ? 'https://dashboard.stripe.com/test' : 'https://dashboard.stripe.com'
  return productId ? `${base}/products/${encodeURIComponent(productId)}` : `${base}/products`
}
// Validation d'une sélection avant persistance : le prix doit exister dans
// la liste active Stripe, correspondre à la période, être en euros (les
// montants publics sont affichés TTC en €) et rester sous le garde-fou.
export function validateStripeSelection(
  code: string, period: 'mensuel' | 'annuel', price: StripePriceOption | null | undefined,
): string | null {
  if (code === 'decouverte') return 'Le plan Découverte reste gratuit (0 € TTC) : aucun prix Stripe.'
  if (!price) return 'Prix Stripe introuvable ou archivé : choisissez un prix actif dans la liste.'
  const wanted = period === 'annuel' ? 'year' : 'month'
  if (price.interval !== wanted) return `Ce prix Stripe est ${price.interval === 'year' ? 'annuel' : 'mensuel'}, pas ${period}.`
  if (price.currency !== 'eur') return 'Seuls les prix Stripe en euros peuvent être sélectionnés (affichage TTC en €).'
  return validatePriceCents(code, price.amountCents)
}
