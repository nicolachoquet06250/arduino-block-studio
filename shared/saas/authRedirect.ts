// Destination post-connexion : chemin interne validé uniquement (anti open-redirect).
const AUTH_PATHS = new Set(['/connexion', '/inscription', '/confirmation', '/mot-de-passe-oublie'])

export function safeAuthRedirect(value: unknown, fallback = '/dashboard'): string {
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
  return `${url.pathname}${url.search}${url.hash}`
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
