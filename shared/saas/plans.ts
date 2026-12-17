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
    features: ['Tout Maker', 'Classes et élèves', 'Projets partagés à la classe', 'Support prioritaire'] },
]
export const planByCode = (code: string | null | undefined): SaasPlan =>
  SAAS_PLANS.find(p => p.code === code) ?? SAAS_PLANS[0]!
export const formatPrice = (cents: number): string =>
  cents === 0 ? '0 €' : `${(cents / 100).toFixed(2).replace('.', ',').replace(',00', '')} €`

// Onglet « Ma classe » du dashboard : uniquement Classe & Pro (le plan
// propriétaire interne a classesEnabled=true). Demande Nicolas 2026-12-17 :
// même en Découverte, l'onglet ne doit pas être visible.
export const planAllowsClasses = (plan: { classesEnabled?: unknown } | null | undefined): boolean =>
  plan?.classesEnabled === true
