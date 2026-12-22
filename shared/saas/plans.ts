// Plans SaaS (SPEC-73) — prix proposés dans les maquettes, à valider par
// Nicolas avant le lot Stripe. Plafonds chiffrés volontairement ouverts.
export type PlanCode = 'decouverte' | 'maker' | 'classe_pro'
export interface SaasPlan {
  code: PlanCode
  name: string
  priceMonthlyCents: number
  priceYearlyCents: number
  maxCloudProjects: number | null
  maxHistoryVersions: number | null
  sharingEnabled: boolean
  classesEnabled: boolean
  prioritySupport: boolean
  features: string[]
}
export const SAAS_PLANS: SaasPlan[] = [
  { code: 'decouverte', name: 'Découverte', priceMonthlyCents: 0, priceYearlyCents: 0, maxCloudProjects: 3, maxHistoryVersions: 5, sharingEnabled: false, classesEnabled: false, prioritySupport: false,
    features: ['Éditeur complet, compilation et téléversement', '3 projets cloud', 'Historique limité'] },
  { code: 'maker', name: 'Maker', priceMonthlyCents: 900, priceYearlyCents: 8640, maxCloudProjects: null, maxHistoryVersions: null, sharingEnabled: true, classesEnabled: false, prioritySupport: true,
    features: ['Projets cloud illimités et synchronisés', 'Historique complet', 'Partage de projets', 'Support prioritaire'] },
  { code: 'classe_pro', name: 'Classe & Pro', priceMonthlyCents: 1900, priceYearlyCents: 18240, maxCloudProjects: null, maxHistoryVersions: null, sharingEnabled: true, classesEnabled: true, prioritySupport: true,
    features: ['Tout Maker', 'Classes et élèves', 'Projets partagés à la classe', 'Suffixe personnalisé du titre', 'Support prioritaire'] },
]
export const planByCode = (code: string | null | undefined): SaasPlan =>
  SAAS_PLANS.find(p => p.code === code) ?? SAAS_PLANS[0]!
export const formatPrice = (cents: number): string =>
  cents === 0 ? '0 €' : `${(cents / 100).toFixed(2).replace('.', ',').replace(',00', '')} €`

// Booléen venu de MySQL/driver : selon le type de colonne et le chemin
// (tinyint, bit, JSON, magasin mémoire), la même valeur vraie peut arriver
// en boolean, 1, '1', 1n ou Buffer [1]. La reconnaissance propriétaire et
// les droits de plan ne doivent jamais dépendre de cette représentation
// (constat production 2026-12-17 : propriétaire affiché en Découverte).
export const dbBoolean = (value: unknown): boolean => {
  if (value === true || value === 1 || value === '1' || value === 1n) return true
  if (value instanceof Uint8Array) return value.length > 0 && value[0] === 1
  return false
}

// Onglet « Ma classe » du dashboard : uniquement Classe & Pro (le plan
// propriétaire interne a classesEnabled=true). Demande Nicolas 2026-12-17 :
// même en Découverte, l'onglet ne doit pas être visible.
export const planAllowsClasses = (plan: { classesEnabled?: unknown } | null | undefined): boolean =>
  dbBoolean(plan?.classesEnabled)

// Plan effectif exposé par TOUS les endpoints (session, overview,
// subscription) : le propriétaire voit toujours Classe & Pro, même si
// l'abonnement brut en base est encore Découverte (bascule en cours,
// identifiant Stripe résiduel…). Comparaison d'identifiants insensible
// au type driver (number / string / bigint).
export const sameId = (a: unknown, b: unknown): boolean =>
  a !== null && a !== undefined && b !== null && b !== undefined && Number(a) === Number(b)
export function effectivePlan<T extends { id?: unknown, code?: string, name?: string }>(
  plans: T[], subscription: { planId?: unknown } | null | undefined, isOwner: boolean,
): { code: PlanCode, name: string } {
  if (isOwner) {
    const top = planByCode('classe_pro')
    return { code: top.code, name: top.name }
  }
  const row = plans.find(p => sameId(p.id, subscription?.planId)) ?? plans[0]
  const fallback = planByCode(row?.code)
  return { code: fallback.code, name: row?.name ?? fallback.name }
}

// Fonctionnalités affichées des cartes tarifs (home + /abonnements) :
// source unique dérivée des droits/plafonds réels du plan (base via
// /api/pricing, repli SAAS_PLANS), comme le tableau de comparaison.
// Aucune promesse non appliquée :
// ni sièges chiffrés, ni LED/LCD ou moniteur « avancés », ni historique
// en jours (le plafond réel est en nombre de versions).
export interface PlanLimitsLike {
  code: PlanCode
  maxCloudProjects?: number | null
  maxHistoryVersions?: number | null
  sharingEnabled?: unknown
  classesEnabled?: unknown
  prioritySupport?: unknown
}
export function planFeatureLines(plan: PlanLimitsLike) {
  return featureLines(plan, false)
}

// Les cartes résument les outils communs et réunissent l’import et le
// partage uniquement si les deux droits ont le même état pour cette offre.
export function planCardLines(plan: PlanLimitsLike) {
  return featureLines(plan, true)
}

function featureLines(plan: PlanLimitsLike, compact: boolean): { included: string[], excluded: string[] } {
  const paid = plan.code === 'maker' || plan.code === 'classe_pro'
  const sharing = dbBoolean(plan.sharingEnabled)
  const included = [
    ...(compact && paid
      ? ['Blocs, simulation, câblage et envoi USB']
      : ['Éditeur par blocs, simulateur et câblage', 'Compilation + téléversement USB']),
    plan.maxCloudProjects == null
      ? 'Projets cloud illimités et synchronisés'
      : `${plan.maxCloudProjects} projets cloud synchronisés`,
    plan.maxHistoryVersions == null
      ? 'Historique de versions illimité'
      : `Historique de versions (${plan.maxHistoryVersions} versions)`,
  ]
  const excluded: string[] = []
  const imports = paid ? included : excluded
  if (compact && paid === sharing) {
    imports.push('Import .ino et .hex, partage par lien')
  } else {
    imports.push('Import .ino et .hex')
    const links = sharing ? included : excluded
    links.push('Partage de projets par lien')
  }
  if (dbBoolean(plan.classesEnabled)) included.push('Espaces classe et élèves')
  else excluded.push('Espaces classe et élèves')
  // Suffixe du titre (SPEC-91) : Classe & Pro uniquement (le
  // propriétaire a classesEnabled=true en plan interne).
  if (plan.code === 'classe_pro') included.push('Suffixe personnalisé du titre')
  else excluded.push('Suffixe personnalisé du titre')
  included.push(dbBoolean(plan.prioritySupport) ? 'Support prioritaire' : 'Support communauté')
  return { included, excluded }
}
