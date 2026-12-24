// Session serveur : jetons Cognito en cookies httpOnly, droits revérifiés
// à chaque requête (JWT JWKS + groupes + rôle base + TOTP admin).
import { roleFromGroups, type AdminRole } from '#shared/saas/permissions'
import { authRefresh, verifyIdentity, type AuthIdentity, type AuthTokens } from './cognito'
import { syncBillingProfile } from './stripeProfile'
import { ensureStripeCustomer } from './stripe'
import { saasConfig, stripeConfigured, type SaasConfig } from './saasConfig'
import { isSuspensionActive } from '#shared/saas/moderation'
import { ensureUserWithStatus, getAdmin, isOwnerAdminRow, isOwnerEmail, updateUser, type Row } from './store'

const COOKIE = { httpOnly: true, sameSite: 'lax' as const, path: '/', secure: process.env.NODE_ENV === 'production' }
export function setSessionCookies(event: any, tokens: AuthTokens) {
  setCookie(event, 'abs_id', tokens.idToken, { ...COOKIE, maxAge: tokens.expiresIn })
  setCookie(event, 'abs_access', tokens.accessToken, { ...COOKIE, maxAge: tokens.expiresIn })
  if (tokens.refreshToken) setCookie(event, 'abs_refresh', tokens.refreshToken, { ...COOKIE, maxAge: 30 * 86400 })
  else deleteCookie(event, 'abs_refresh', { path: '/' })
}
export function clearSessionCookies(event: any) {
  for (const name of ['abs_id', 'abs_access', 'abs_refresh']) deleteCookie(event, name, { path: '/' })
}
export interface SessionContext {
  identity: AuthIdentity
  user: Row
  adminRole: AdminRole | null
  isOwner: boolean
  accessToken: string
}
// Provisionnement à la connexion (SPEC-74) : les jetons frais sont revérifiés
// côté serveur (verifyIdentity) AVANT toute création en base ; identité non
// vérifiée ou compte suspendu -> aucune création, aucun cookie posé par
// l'appelant. Création à la volée idempotente via ensureUserWithStatus.
// Suspension à durée bornée échue : réactivation automatique à la
// première requête, champs de modération nettoyés (l'historique reste
// dans audit_log). Sans date de fin, seule une réactivation manuelle
// dans Support & modération rouvre le compte.
async function refuseIfSuspended(c: SaasConfig, user: Row): Promise<Row> {
  if (user.status !== 'suspendu') return user
  if (!isSuspensionActive(user)) {
    const reactivated = await updateUser(c, user.id,
      { status: 'actif', suspensionReason: null, suspendedAt: null, suspendedUntil: null })
    return reactivated ?? { ...user, status: 'actif' }
  }
  const until = user.suspendedUntil
    ? ` jusqu’au ${new Date(user.suspendedUntil).toLocaleDateString('fr-FR')}` : ''
  throw createError({ statusCode: 403, statusMessage: `Compte suspendu${until} : contactez le support.` })
}
// Après validation du compte et hors transaction MySQL. Une panne de facturation
// ne doit pas empêcher la connexion ni déclencher un appel à chaque requête.
async function provisionCustomer(c: SaasConfig, user: Row) {
  if (!stripeConfigured(c)) return
  try {
    user.stripeCustomerId = await ensureStripeCustomer(c, user)
    if (user.stripeBillingRevision) await syncBillingProfile(c, user.id)
  } catch {
    console.warn(JSON.stringify({ event: 'saas.stripe.customer_sync_failed', userId: user.id }))
  }
}

export async function provisionVerifiedSession(c: SaasConfig, tokens: AuthTokens) {
  const identity = await verifyIdentity(c, tokens.idToken, tokens.accessToken)
  if (!identity) throw createError({ statusCode: 401, statusMessage: 'Session expirée ou absente : reconnectez-vous.' })
  const provisioned = await ensureUserWithStatus(c, identity.sub, identity.email, identity.name)
  const { created } = provisioned
  const user = await refuseIfSuspended(c, provisioned.user)
  await provisionCustomer(c, user)
  const admin = await getAdmin(c, user.id)
  const isOwner = isOwnerAdminRow(admin) || isOwnerEmail(c, user.email) || isOwnerEmail(c, identity.email)
  return { identity, user, created, isOwner }
}
export async function requireSession(event: any): Promise<SessionContext> {
  const c = saasConfig(event)
  const idToken = getCookie(event, 'abs_id') ?? ''
  let accessToken = getCookie(event, 'abs_access') ?? ''
  let identity = idToken ? await verifyIdentity(c, idToken, accessToken) : null
  if (!identity) {
    const refresh = getCookie(event, 'abs_refresh')
    // Le sub est lu sans confiance pour le SECRET_HASH ; le nouveau jeton est revérifié.
    const sub = idToken ? safeSub(idToken) : ''
    if (refresh && sub) {
      const tokens = await authRefresh(c, refresh, sub)
      if (tokens) {
        const refreshed = await verifyIdentity(c, tokens.idToken, tokens.accessToken)
        if (refreshed?.sub === sub) {
          identity = refreshed
          accessToken = tokens.accessToken
          setSessionCookies(event, tokens)
        } else clearSessionCookies(event)
      }
    }
  }
  if (!identity) throw createError({ statusCode: 401, statusMessage: 'Session expirée ou absente : reconnectez-vous.' })
  const provisioned = await ensureUserWithStatus(c, identity.sub, identity.email, identity.name)
  const user = await refuseIfSuspended(c, provisioned.user)
  if (provisioned.created) await provisionCustomer(c, user)
  const admin = await getAdmin(c, user.id)
  const groupRole = roleFromGroups(identity.groups)
  // Divergence groupe/base : on refuse plutôt qu'accorder le droit le plus large (SPEC-76),
  // sauf propriétaire désigné en base par SAAS_OWNER_EMAIL et mode dev documenté.
  let adminRole: AdminRole | null = null
  if (isOwnerAdminRow(admin)) adminRole = 'proprietaire'
  else if (admin && (c.authDevMode || groupRole === admin.role)) adminRole = admin.role as AdminRole
  return { identity, user, adminRole, isOwner: adminRole === 'proprietaire' || isOwnerEmail(c, user.email) || isOwnerEmail(c, identity.email), accessToken }
}
function safeSub(jwt: string): string {
  if (jwt.startsWith('dev-id.')) return jwt.slice(7)
  try { return String(JSON.parse(Buffer.from(jwt.split('.')[1]!, 'base64url').toString()).sub ?? '') } catch { return '' }
}
export async function requireAdmin(event: any, capability?: Parameters<typeof import('#shared/saas/permissions').canAdmin>[1], write = false): Promise<SessionContext> {
  const { canAdmin, isReadonlyAdmin } = await import('#shared/saas/permissions')
  const ctx = await requireSession(event)
  if (!ctx.adminRole) throw createError({ statusCode: 403, statusMessage: 'Accès administration refusé.' })
  if (!ctx.identity.totpEnabled)
    throw createError({ statusCode: 403, statusMessage: 'MFA TOTP obligatoire pour l’administration : enrôlez votre application d’authentification.', data: { code: 'TOTP_REQUIRED' } })
  if (capability && !canAdmin(ctx.adminRole, capability))
    throw createError({ statusCode: 403, statusMessage: 'Rôle insuffisant pour cette action.' })
  // Super admin Readonly : lecture complète, écriture toujours refusée.
  if (write && isReadonlyAdmin(ctx.adminRole))
    throw createError({ statusCode: 403, statusMessage: 'Super admin Readonly : accès en lecture seule, aucune écriture autorisée.' })
  return ctx
}
