// Destination post-connexion : chemin interne validé uniquement (anti open-redirect).
import { DASHBOARD_HOME_PATH, migrateLegacyDashboardPath } from './dashboardTabs'

const AUTH_PATHS = new Set(['/connexion', '/inscription', '/confirmation', '/mot-de-passe-oublie'])

export function safeAuthRedirect(value: unknown, fallback = DASHBOARD_HOME_PATH): string {
  if (typeof value !== 'string' || !value) return fallback
  let decoded: string
  try { decoded = decodeURIComponent(value) } catch { return fallback }
  if (!decoded.startsWith('/') || decoded.startsWith('//') || decoded.includes('\\')) return fallback
  if (/[\u0000-\u001f\u007f]/.test(decoded)) return fallback
  let url: URL
  try { url = new URL(decoded, 'http://interne.invalid') } catch { return fallback }
  if (url.origin !== 'http://interne.invalid') return fallback
  const path = url.pathname.replace(/\/+$/, '') || '/'
  if (AUTH_PATHS.has(path)) return fallback
  // Ancienne destination « /dashboard?onglet=profil » : migrée vers la
  // page canonique de l’onglet (SPEC-89), autres paramètres préservés.
  return migrateLegacyDashboardPath(`${url.pathname}${url.search}${url.hash}`)
}

export function authPathWithRedirect(path: string, destination: unknown): string {
  const safe = safeAuthRedirect(destination, '')
  if (!safe) return path
  const sep = path.includes('?') ? '&' : '?'
  return `${path}${sep}redirect=${encodeURIComponent(safe)}`
}

export function planQuerySuffix(query: Record<string, unknown>, leading: '?' | '&'): string {
  return ['maker', 'classe_pro'].includes(String(query.plan))
    ? `${leading}plan=${query.plan}&periode=${query.periode === 'annuel' ? 'annuel' : 'mensuel'}`
    : ''
}

// Page de connexion (ou d’inscription) visitée alors que l’utilisateur
// est déjà connecté (demande Nicolas 2026-12-19, SPEC-89) :
//   1. destination explicite « ?redirect= » interne validée : c’est la
//      page vers laquelle l’utilisateur allait, elle prime toujours ;
//   2. présélection de plan : page Mon abonnement du dashboard ;
//   3. arrivée depuis une autre page du site (navigation interne) :
//      retour à cette page, l’utilisateur ne perd pas sa place ;
//   4. ouverture directe du site sur la page de connexion (aucune page
//      interne précédente : lien externe, saisie directe, nouvel
//      onglet) : redirection vers la home.
export function connectedAuthRedirect(options: {
  redirect?: unknown
  planTarget?: string | null
  internalOrigin?: unknown
}): string {
  const destination = safeAuthRedirect(options.redirect, '')
  if (destination) return destination
  if (options.planTarget) return options.planTarget
  const origin = safeAuthRedirect(options.internalOrigin, '')
  if (origin) return origin
  return '/'
}

// Origine interne depuis le referrer d’un chargement complet (les liens
// du site sont de vrais <a href>) : même origine uniquement, sinon
// chaîne vide (ouverture directe ou arrivée depuis un autre site).
export function internalOriginFromReferrer(referrer: unknown, currentOrigin: string): string {
  if (typeof referrer !== 'string' || !referrer) return ''
  try {
    const url = new URL(referrer)
    if (url.origin !== currentOrigin) return ''
    return `${url.pathname}${url.search}${url.hash}`
  } catch { return '' }
}
