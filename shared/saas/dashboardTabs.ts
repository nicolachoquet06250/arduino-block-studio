// Onglets du dashboard client : chaque onglet est une page distincte
// avec sa propre URL (demande Nicolas 2026-12-19, SPEC-89), pour que le
// rafraîchissement retombe sur le même onglet et que la navigation
// avant/arrière du navigateur traverse les onglets visités.
//
//   Vue d’ensemble      /dashboard/vue-ensemble
//   Mes projets         /dashboard/projets
//   Ma classe           /dashboard/classe
//   Projets par classe  /dashboard/projets-classe
//   Mon profil          /dashboard/profil
//   Mon abonnement      /dashboard/abonnement
//   Factures            /dashboard/factures
//   Sécurité            /dashboard/securite
//   Préférences         /dashboard/preferences
//   Aide / Support      /dashboard/aide
//
// Les anciennes URL « /dashboard?onglet=… » restent acceptées et sont
// migrées vers la page canonique (voir migrateLegacyDashboardPath),
// sans perdre les autres paramètres (plan, periode…) ni l’ancre.
export const DASHBOARD_TABS = [
  { key: 'overview', slug: 'vue-ensemble', label: 'Vue d’ensemble' },
  { key: 'projects', slug: 'projets', label: 'Mes projets' },
  { key: 'classes', slug: 'classe', label: 'Ma classe' },
  { key: 'classProjects', slug: 'projets-classe', label: 'Projets par classe' },
  { key: 'profile', slug: 'profil', label: 'Mon profil' },
  { key: 'subscription', slug: 'abonnement', label: 'Mon abonnement' },
  { key: 'invoices', slug: 'factures', label: 'Factures' },
  { key: 'security', slug: 'securite', label: 'Sécurité' },
  { key: 'preferences', slug: 'preferences', label: 'Préférences' },
  { key: 'help', slug: 'aide', label: 'Aide / Support' },
] as const

export type DashboardTabKey = typeof DASHBOARD_TABS[number]['key']

export const DASHBOARD_HOME_PATH = '/dashboard/vue-ensemble'

export function dashboardTabPath(key: string, suffix = ''): string {
  const tab = DASHBOARD_TABS.find(t => t.key === key)
  return `/dashboard/${tab?.slug ?? 'vue-ensemble'}${suffix}`
}

export function dashboardTabLabel(key: string): string {
  return DASHBOARD_TABS.find(t => t.key === key)?.label ?? 'Vue d’ensemble'
}

export function dashboardTabKeyFromSlug(slug: unknown): DashboardTabKey | null {
  if (typeof slug !== 'string') return null
  return DASHBOARD_TABS.find(t => t.slug === slug)?.key ?? null
}

// Valeurs historiques du paramètre ?onglet= (projets, profil,
// abonnement, classe, projets-classe) : ce sont les slugs actuels,
// donc la même table sert pour l’ancien paramètre et pour le segment
// d’URL. Les clés internes anglaises sont aussi tolérées.
export function dashboardTabKeyFromLegacyOnglet(value: unknown): DashboardTabKey | null {
  if (typeof value !== 'string' || !value) return null
  return dashboardTabKeyFromSlug(value)
    ?? DASHBOARD_TABS.find(t => t.key === value)?.key
    ?? null
}

// Migre une ancienne URL dashboard vers la page canonique de l’onglet :
//   /dashboard?onglet=projets            -> /dashboard/projets
//   /dashboard?onglet=abonnement&plan=maker&periode=annuel
//     -> /dashboard/abonnement?plan=maker&periode=annuel
//   /dashboard/profil?onglet=projets     -> /dashboard/profil (paramètre retiré)
// Toute autre URL est renvoyée inchangée. Entrée supposée interne
// (chemin commençant par « / »), validée par l’appelant.
export function migrateLegacyDashboardPath(path: string): string {
  let url: URL
  try { url = new URL(path, 'http://interne.invalid') } catch { return path }
  const pathname = url.pathname.replace(/\/+$/, '') || '/'
  const onglet = url.searchParams.get('onglet')
  if (onglet === null) return path
  const slugMatch = pathname.match(/^\/dashboard\/([^/]+)$/)
  if (pathname !== '/dashboard' && !slugMatch) return path
  url.searchParams.delete('onglet')
  const rest = url.searchParams.toString()
  const slug = slugMatch
    ? slugMatch[1]
    : (DASHBOARD_TABS.find(t => t.key === dashboardTabKeyFromLegacyOnglet(onglet))?.slug ?? 'vue-ensemble')
  return `/dashboard/${slug}${rest ? `?${rest}` : ''}${url.hash}`
}
