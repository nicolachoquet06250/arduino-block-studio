// Routes d'authentification maison (SPEC-74) : aucun mot de passe stocké chez
// nous, Cognito eu-west-3 via variables d'environnement, cookies httpOnly.
import QRCode from 'qrcode'
import { effectivePlan, sameId } from '#shared/saas/plans'
import { editorRightsFor } from '#shared/saas/editorRights'
import { isClassSessionActive } from '#shared/saas/classSession'
import { effectiveTitleSuffix } from '#shared/saas/titleSuffix'
import { trialState } from '#shared/saas/trial'
import { AuthError, authChangePassword, authConfirm, authDeleteUser, authForgot, authGlobalSignOut, authLogin, authMfa, authRegister, authResend, authReset, authTotpDisable, authTotpEnroll, authTotpVerify } from '../../utils/cognito'
import { saasConfig, cognitoConfigured } from '../../utils/saasConfig'
import { clearSessionCookies, provisionVerifiedSession, requireSession, setSessionCookies } from '../../utils/session'
import { getAdmin, getParticipationContext, getUserById, isOwnerAdminRow, isOwnerEmail, getSubscription, listPlans, storeMode, updateUser } from '../../utils/store'

export default defineEventHandler(async (event) => {
  const c = saasConfig(event)
  const action = (getRouterParam(event, 'action') ?? '').replace(/\/$/, '')
  const method = getMethod(event)
  try {
    if (action === 'status' && method === 'GET')
      return { cognitoConfigured: cognitoConfigured(c), region: c.cognitoRegion, storeMode: storeMode(c), devMode: c.authDevMode }
    if (action === 'session' && method === 'GET') {
      const ctx = await requireSession(event)
      const [plans, sub, participation] = await Promise.all([
        listPlans(c), getSubscription(c, ctx.user.id), getParticipationContext(c, ctx.user.id),
      ])
      // Même override propriétaire que /api/me : le sous-titre dashboard
      // (session.plan.name) ne doit jamais afficher Découverte pour le
      // propriétaire, même si l'abonnement brut n'est pas encore basculé.
      const plan = effectivePlan(plans, sub, ctx.isOwner)
      // La marque du salon est indépendante des préférences et droits du participant.
      let classBrand = null
      if (participation && isClassSessionActive({ status: participation.sessionStatus, expiresAt: participation.expiresAt })) {
        const id = participation.creatorId
        const [creator, subscription, admin] = await Promise.all([
          getUserById(c, id), getSubscription(c, id), getAdmin(c, id),
        ])
        if (creator) {
          const owner = isOwnerAdminRow(admin) || isOwnerEmail(c, creator.email)
          const creatorPlan = effectivePlan(plans, subscription, owner)
          classBrand = {
            titleSuffix: effectiveTitleSuffix(creator.titleSuffix, creatorPlan.code, owner),
            expiresAt: participation.expiresAt,
          }
        }
      }
      return {
        classBrand,
        user: { id: ctx.user.id, email: ctx.user.email, displayName: ctx.user.displayName, themePreference: ctx.user.themePreference,
          // Suffixe du titre (SPEC-91) : uniquement si le plan réel y
          // donne droit (Classe & Pro / propriétaire), sinon null —
          // le header/footer n'affichent jamais un suffixe non dû.
          titleSuffix: effectiveTitleSuffix(ctx.user.titleSuffix, plan.code, ctx.isOwner) },
        plan, isOwner: ctx.isOwner,
        // Droits d'éditeur décidés côté serveur depuis le plan réel
        // (déconnecté = démo, jamais de session donc jamais ces droits).
        editor: { ...editorRightsFor(plan.code, ctx.isOwner), maxCloudProjects: ctx.isOwner ? null : (plans.find((row: any) => row.code === plan.code)?.maxCloudProjects ?? editorRightsFor(plan.code).maxCloudProjects) },
        subscription: sub, trial: trialState(ctx.user, sub, plans.find((row: any) => sameId(row.id, sub?.planId))?.code, ctx.isOwner), adminRole: ctx.adminRole, totpEnabled: ctx.identity.totpEnabled, devMode: c.authDevMode,
      }
    }
    if (method !== 'POST') throw createError({ statusCode: 405, statusMessage: 'Méthode non autorisée.' })
    const body = await readBody(event).catch(() => ({})) ?? {}
    const email = String(body.email ?? ''), password = String(body.password ?? ''), code = String(body.code ?? '')
    switch (action) {
      case 'register': return await authRegister(c, email, password, String(body.name ?? ''))
      case 'confirm': return await authConfirm(c, email, code)
      case 'resend': return await authResend(c, email)
      case 'forgot': return await authForgot(c, email)
      case 'reset': return await authReset(c, email, code, password)
      case 'login': {
        const result = await authLogin(c, email, password)
        if (result.kind === 'tokens') {
          // Identité revérifiée serveur puis profil base créé à la volée si
          // absent (idempotent) AVANT de poser les cookies de session.
          const provisioned = await provisionVerifiedSession(c, result.tokens)
          setSessionCookies(event, result.tokens)
          return { authenticated: true, userCreated: provisioned.created, isOwner: provisioned.isOwner }
        }
        // Le compte précédent ne doit pas rester actif pendant le défi MFA.
        clearSessionCookies(event)
        return { challenge: result.kind, session: result.session, email }
      }
      case 'mfa': {
        const tokens = await authMfa(c, email, String(body.session ?? ''), code)
        const provisioned = await provisionVerifiedSession(c, tokens)
        setSessionCookies(event, tokens)
        return { authenticated: true, userCreated: provisioned.created, isOwner: provisioned.isOwner }
      }
      case 'logout': {
        const access = getCookie(event, 'abs_access')
        if (access) await authGlobalSignOut(c, access)
        clearSessionCookies(event); return { loggedOut: true }
      }
      case 'totp/enroll': {
        const ctx = await requireSession(event)
        const enroll = await authTotpEnroll(c, ctx.accessToken, ctx.identity.email)
        return { ...enroll, qrDataUrl: await QRCode.toDataURL(enroll.otpauth, { width: 220, margin: 1 }) }
      }
      case 'totp/verify': {
        const ctx = await requireSession(event)
        return await authTotpVerify(c, ctx.accessToken, ctx.identity.sub, code)
      }
      case 'totp/disable': {
        const ctx = await requireSession(event)
        if (ctx.adminRole) throw createError({ statusCode: 403, statusMessage: 'MFA obligatoire pour les administrateurs : désactivation refusée.' })
        return await authTotpDisable(c, ctx.accessToken, ctx.identity.sub)
      }
      case 'password': {
        const ctx = await requireSession(event)
        return await authChangePassword(c, ctx.accessToken, ctx.identity.sub, String(body.previous ?? ''), String(body.proposed ?? ''))
      }
      case 'delete-account': {
        const ctx = await requireSession(event)
        if (body.confirm !== 'SUPPRIMER') throw createError({ statusCode: 400, statusMessage: 'Confirmation « SUPPRIMER » requise.' })
        await updateUser(c, ctx.user.id, { status: 'supprime', deletedAt: new Date() })
        await authDeleteUser(c, ctx.accessToken, ctx.identity.sub)
        clearSessionCookies(event); return { deleted: true }
      }
      default: throw createError({ statusCode: 404, statusMessage: 'Route auth inconnue.' })
    }
  } catch (err: any) {
    if (method === 'POST' && (action === 'login' || action === 'mfa')) clearSessionCookies(event)
    if (err instanceof AuthError) throw createError({ statusCode: 400, statusMessage: err.message, data: { code: err.code } })
    throw err
  }
})
