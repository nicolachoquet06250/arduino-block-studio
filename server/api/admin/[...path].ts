import { listPromosWithUsage } from '../../utils/stripePromoUsage'
// Administration super admin (SPEC-76, matrice ADR-0029) : refus serveur par
// rôle, TOTP obligatoire, toute action journalisée dans audit_log.
import type { Capability } from '#shared/saas/permissions'
import { sameId } from '#shared/saas/plans'
import { stripeDashboardProductsUrl, validateStripeSelection, validateTrialDays } from '#shared/saas/pricing'
import { processPendingAbby } from '../../utils/abby'
import { getPricing } from '../../utils/pricing'
import { saasConfig, stripeConfigured } from '../../utils/saasConfig'
import { billingDevMode, createStripePromotion, ensureStripeCustomer, listStripePrices, setStripePromotionActive } from '../../utils/stripe'
import { KNOWN_FEATURE_FLAGS, promoStatus, validatePromoInput } from '#shared/saas/promoCode'
import { moderationRefusal, moderationUntil, validateModerationInput } from '#shared/saas/moderation'
import { requireAdmin } from '../../utils/session'
import { cognitoGroupForRole, isAssignableAdminRole } from '#shared/saas/permissions'
import { designateRoleWithCognitoSync, revokeRoleWithCognitoSync } from '../../utils/adminRoleSync'
import { isLegalSlug, legalPageDefault, validateLegalDraft } from '#shared/saas/legalPages'
import { cleanLegalImageFilename, validateLegalImageUpload } from '../../utils/legalImages'
import { audit, createLegalImage, createPromo, deleteLegalImage, getLegalPage, getLegalVersion, legalImageUsage, listLegalAcceptances, listLegalImages, listLegalVersions, publishLegalPage, restoreLegalVersionToDraft, saveLegalDraft, deleteFlag, getFlag, getPromoByCode, getPromoById, getUserById, listAdmins, listAllProjects, listAudit, listFlags, listInvoices, listPlans, listSubscriptions, listUsers, overview, setStoredTrialDays, updatePlan, updatePromo, updateUser, upsertFlag } from '../../utils/store'

export default defineEventHandler(async (event) => {
  const c = saasConfig(event)
  const path = (getRouterParam(event, 'path') ?? '').replace(/\/$/, '')
  const method = getMethod(event)
  const isLegalImageUpload = path === 'legal-images' && method === 'POST'
  const body = method === 'GET' || isLegalImageUpload ? {} : await readBody(event).catch(() => ({})) ?? {}
  // Toute route non-GET est une écriture : refusée au Super admin Readonly
  // par construction, y compris les futures routes.
  const guard = (capability?: Capability) => requireAdmin(event, capability, method !== 'GET')
  const log = async (ctx: any, action: string, targetType?: string, targetId?: string, detail?: any) =>
    audit(c, ctx.user.id, ctx.adminRole, action, targetType, targetId, detail)

  if (path === 'overview' && method === 'GET') { await guard('kpi'); return await overview(c) }
  if (path === 'users' && method === 'GET') {
    await guard('users')
    const [users, subs, plans, admins] = await Promise.all([listUsers(c), listSubscriptions(c), listPlans(c), listAdmins(c)])
    return { users: users.map(u => { const admin = admins.find(a => sameId(a.userId, u.id)); return { ...u, planCode: admin?.isOwner ? 'classe_pro' : plans.find(p => sameId(p.id, subs.find(s => sameId(s.userId, u.id))?.planId))?.code ?? 'decouverte', adminRole: admin?.role ?? null } }) }
  }
  // Modération avancée (SPEC-76) : suspension motivée à durée bornée ou
  // sans date de fin, réactivation motivée, historique dans audit_log.
  // Droits serveur : capacité suspend (support/super admin/propriétaire),
  // propriétaire jamais suspendable, pas d'auto-modération, modérer un
  // administrateur réservé au propriétaire.
  const suspend = path.match(/^users\/(\d+)\/(suspend|reactivate)$/)
  if (suspend && method === 'POST') {
    const ctx = await guard('suspend')
    const suspending = suspend[2] === 'suspend'
    const invalid = validateModerationInput(body, suspending)
    if (invalid) throw createError({ statusCode: 400, statusMessage: invalid })
    const targetId = Number(suspend[1])
    const [target, admins] = await Promise.all([getUserById(c, targetId), listAdmins(c)])
    if (!target) throw createError({ statusCode: 404, statusMessage: 'Compte introuvable.' })
    const targetAdmin = admins.find(a => sameId(a.userId, targetId) && !a.revokedAt)
    const refusal = moderationRefusal({
      actorId: ctx.user.id, actorRole: ctx.adminRole,
      target: { id: targetId, adminRole: targetAdmin?.role ?? null, isOwner: !!targetAdmin?.isOwner },
    })
    if (refusal) throw createError({ statusCode: 403, statusMessage: refusal })
    if (target.status === 'supprime')
      throw createError({ statusCode: 409, statusMessage: 'Ce compte est supprimé : modération sans objet.' })
    if (suspending && target.status === 'suspendu')
      throw createError({ statusCode: 409, statusMessage: 'Ce compte est déjà suspendu : réactivez-le avant une nouvelle suspension.' })
    if (!suspending && target.status !== 'suspendu')
      throw createError({ statusCode: 409, statusMessage: 'Ce compte n’est pas suspendu.' })
    const reason = String(body.reason).trim()
    const durationDays = suspending
      ? (body.durationDays === undefined ? null : body.durationDays) : null
    const suspendedUntil = suspending ? moderationUntil(durationDays) : null
    const user = await updateUser(c, targetId, suspending
      ? { status: 'suspendu', suspensionReason: reason, suspendedAt: new Date(), suspendedUntil }
      : { status: 'actif', suspensionReason: null, suspendedAt: null, suspendedUntil: null })
    await log(ctx, `user.${suspend[2]}`, 'user', suspend[1], {
      reason, targetEmail: target.email,
      ...(suspending ? { durationDays, suspendedUntil: suspendedUntil?.toISOString() ?? null } : {}),
    })
    return { user }
  }
  if (path === 'subscriptions' && method === 'GET') {
    await guard('subscriptions')
    const [subs, users, plans, invoices] = await Promise.all([listSubscriptions(c), listUsers(c), listPlans(c), listInvoices(c)])
    return { subscriptions: subs.map(s => ({ ...s, email: users.find(u => sameId(u.id, s.userId))?.email, planCode: plans.find(p => sameId(p.id, s.planId))?.code })), invoices }
  }
  if (path === 'plans' && method === 'GET') {
    await guard('plans')
    const [plans, pricing, stripe] = await Promise.all([listPlans(c), getPricing(c), listStripePrices(c)])
    // Statut de chaque sélection : prix actif retrouvé dans le catalogue,
    // ou archivé/introuvable (signalé, derniers prix connus conservés).
    const selections = pricing.plans.filter(pl => pl.code !== 'decouverte').flatMap(pl =>
      (['mensuel', 'annuel'] as const).map((period) => {
        const priceId = period === 'mensuel' ? pl.stripePriceMonthlyId : pl.stripePriceYearlyId
        const found = priceId ? stripe.prices.find(pr => pr.id === priceId) ?? null : null
        return { planCode: pl.code, period, priceId, source: pl.stripePriceSource,
          status: !priceId ? 'aucun' : found ? 'actif' : stripe.error ? 'inconnu' : 'archive',
          amountCents: found?.amountCents ?? (period === 'mensuel' ? pl.priceMonthlyCents : pl.priceYearlyCents),
          productUrl: found ? stripeDashboardProductsUrl(stripe.mode, found.productId) : null }
      }))
    return { plans, pricing, stripe: { ...stripe, selections } }
  }
  // Réglages plateforme (ADR-0031) : lecture finance/super admin/propriétaire,
  // écriture des jours d'essai réservée au propriétaire (capacité pricing).
  if (path === 'settings' && method === 'GET') { await guard('plans'); return { pricing: await getPricing(c) } }
  if (path === 'settings' && method === 'PUT') {
    const ctx = await guard('pricing')
    const invalid = validateTrialDays(body.trialDays)
    if (invalid) throw createError({ statusCode: 400, statusMessage: invalid })
    const before = (await getPricing(c)).trialDays
    await setStoredTrialDays(c, ctx.user.id, body.trialDays)
    await log(ctx, 'settings.update', 'platform_settings', '1', { trialDaysBefore: before, trialDaysAfter: body.trialDays })
    return { pricing: await getPricing(c) }
  }
  const planPatch = path.match(/^plans\/(\d+)$/)
  if (planPatch && method === 'PATCH') {
    // Sélection de prix Stripe : propriétaire uniquement (capacité
    // pricing). Limites/activation : capacité plans. La saisie libre de
    // montants est supprimée (ADR-0033) : le catalogue Stripe fait foi.
    const touchesPrice = body.stripePriceMonthlyId !== undefined || body.stripePriceYearlyId !== undefined
      || body.priceMonthlyCents !== undefined || body.priceYearlyCents !== undefined
    const ctx = await guard(touchesPrice ? 'pricing' : 'plans')
    const existing = (await listPlans(c)).find(pl => sameId(pl.id, Number(planPatch[1])))
    if (!existing) throw createError({ statusCode: 404, statusMessage: 'Plan introuvable.' })
    if (body.priceMonthlyCents !== undefined || body.priceYearlyCents !== undefined)
      throw createError({ statusCode: 400, statusMessage: 'Saisie libre de prix supprimée : choisissez un prix Stripe actif dans la liste déroulante (création/modification dans le dashboard Stripe).' })
    const patch: Record<string, any> = {}
    for (const k of ['maxCloudProjects', 'maxHistoryVersions', 'isActive'])
      if (body[k] !== undefined) patch[k] = body[k]
    const auditDetail: Record<string, any> = { code: existing.code }
    if (touchesPrice) {
      const catalog = await listStripePrices(c)
      if (catalog.error) throw createError({ statusCode: 502, statusMessage: catalog.error })
      for (const [field, period, idKey, centsKey] of [
        ['stripePriceMonthlyId', 'mensuel', 'stripePriceMonthlyId', 'priceMonthlyCents'],
        ['stripePriceYearlyId', 'annuel', 'stripePriceYearlyId', 'priceYearlyCents'],
      ] as const) {
        if (body[field] === undefined) continue
        const priceId = String(body[field] ?? '').trim()
        if (!priceId) throw createError({ statusCode: 400, statusMessage: `Choisissez un prix Stripe ${period} dans la liste.` })
        const price = catalog.prices.find(pr => pr.id === priceId) ?? null
        const invalid = validateStripeSelection(existing.code, period, price)
        if (invalid) throw createError({ statusCode: 400, statusMessage: invalid })
        patch[idKey] = price!.id
        patch[centsKey] = price!.amountCents // derniers prix connus affichés partout
        patch.stripeProductId = price!.productId || existing.stripeProductId || null
        auditDetail[`${field}Before`] = existing[idKey] ?? null
        auditDetail[`${field}After`] = price!.id
        auditDetail[`${centsKey}Before`] = existing[centsKey]
        auditDetail[`${centsKey}After`] = price!.amountCents
        auditDetail[`${period}ProductName`] = price!.productName
        auditDetail[`${period}TaxBehavior`] = price!.taxBehavior
      }
    }
    const plan = await updatePlan(c, Number(planPatch[1]), patch)
    await log(ctx, touchesPrice ? 'plan.price.update' : 'plan.update', 'plan', planPatch[1], { ...auditDetail, patch })
    return { plan, pricing: await getPricing(c) }
  }
  // Codes promo globaux / assignés, péremption, annulation et
  // synchronisation Stripe (demande Nicolas 2026-12-18). Règle de
  // synchronisation : Stripe d'abord, base ensuite — si Stripe
  // refuse, le statut local ne change pas et l'erreur est journalisée
  // (bug corrigé : désactivation locale sans effet Stripe).
  const enrichPromo = async (promo: any) => {
    const assigned = promo.assignedUserId ? await getUserById(c, Number(promo.assignedUserId)) : null
    return { ...promo, status: promoStatus(promo),
      assignedUser: assigned ? { id: assigned.id, email: assigned.email, displayName: assigned.displayName } : null }
  }
  if (path === 'promo-codes' && method === 'GET') {
    await guard('promo')
    return { promoCodes: await Promise.all((await listPromosWithUsage(c)).map(enrichPromo)) }
  }
  if (path === 'promo-codes' && method === 'POST') {
    const ctx = await guard('promo')
    const invalid = validatePromoInput(body)
    if (invalid) throw createError({ statusCode: 400, statusMessage: invalid })
    const code = String(body.code).trim().toUpperCase()
    if (await getPromoByCode(c, code))
      throw createError({ statusCode: 409, statusMessage: `Le code promo ${code} existe déjà.` })
    const percentOff = body.percentOff == null || body.percentOff === '' ? null : Number(body.percentOff)
    const amountOffCents = body.amountOffCents == null || body.amountOffCents === '' ? null : Number(body.amountOffCents)
    const maxRedemptions = body.maxRedemptions == null || body.maxRedemptions === '' ? null : Number(body.maxRedemptions)
    const expiresAt = body.expiresAt ? new Date(String(body.expiresAt)) : null
    const assignedUserId = body.assignedUserId ? Number(body.assignedUserId) : null
    let customerId: string | null = null
    if (assignedUserId) {
      const assigned = await getUserById(c, assignedUserId)
      if (!assigned) throw createError({ statusCode: 404, statusMessage: 'Personne assignée introuvable.' })
      // Restriction Stripe au client de la personne assignée.
      if (stripeConfigured(c) || billingDevMode(c)) {
        customerId = await ensureStripeCustomer(c, assigned)
      }
    }
    let stripeIds: any = {}
    if (stripeConfigured(c) || billingDevMode(c)) {
      try {
        stripeIds = await createStripePromotion(c, { code, percentOff, amountOffCents, maxRedemptions, expiresAt, customerId, assignedUserId })
      } catch (e: any) {
        await log(ctx, 'promo.stripe_create_failed', 'promo_code', code, { error: e?.statusMessage ?? String(e) })
        throw e
      }
    }
    const promo = await createPromo(c, ctx.user.id, {
      code, percentOff, amountOffCents, maxRedemptions, expiresAt, assignedUserId,
      stripeCouponId: stripeIds.couponId ?? null, stripePromotionCodeId: stripeIds.promotionCodeId ?? null,
      stripeActive: stripeIds.promotionCodeId ? true : null,
      stripeSyncedAt: stripeIds.promotionCodeId ? new Date() : null, stripeSyncError: null,
    })
    await log(ctx, 'promo.create', 'promo_code', String(promo.id),
      { code, scope: assignedUserId ? 'assigne' : 'global', assignedUserId, expiresAt: expiresAt?.toISOString() ?? null })
    return { promo: await enrichPromo(promo) }
  }
  const promoCancel = path.match(/^promo-codes\/(\d+)\/cancel$/)
  const promoPatch = path.match(/^promo-codes\/(\d+)$/)
  if ((promoPatch && method === 'PATCH') || (promoCancel && method === 'POST')) {
    const ctx = await guard('promo')
    const id = Number((promoCancel ?? promoPatch)![1])
    const existing = await getPromoById(c, id)
    if (!existing) throw createError({ statusCode: 404, statusMessage: 'Code promo introuvable.' })
    const cancelling = !!promoCancel
    if (existing.cancelledAt)
      throw createError({ statusCode: 409, statusMessage: 'Ce code promo est déjà annulé définitivement.' })
    const targetActive = cancelling ? false : !!body.isActive
    if (targetActive && promoStatus(existing) === 'epuise')
      throw createError({ statusCode: 409, statusMessage: 'Ce code promo est épuisé.' })
    if (targetActive && promoStatus(existing) === 'expire')
      throw createError({ statusCode: 409, statusMessage: 'Ce code promo a expiré : créez-en un nouveau avec une nouvelle date de péremption.' })
    // Stripe d'abord : en cas d'échec, aucun changement local.
    let stripeActive: boolean | null = existing.stripeActive ?? null
    if (existing.stripePromotionCodeId && (stripeConfigured(c) || billingDevMode(c))) {
      try {
        stripeActive = await setStripePromotionActive(c, existing.stripePromotionCodeId, targetActive)
      } catch (e: any) {
        await updatePromo(c, id, { stripeSyncError: e?.statusMessage ?? String(e) })
        await log(ctx, 'promo.stripe_sync_failed', 'promo_code', String(id), { targetActive, error: e?.statusMessage ?? String(e) })
        throw createError({ statusCode: 502, statusMessage: `Synchronisation Stripe refusée, statut inchangé dans l’application : ${e?.statusMessage ?? 'erreur Stripe'}` })
      }
    }
    const promo = await updatePromo(c, id, {
      isActive: targetActive,
      ...(cancelling ? { cancelledAt: new Date() } : {}),
      stripeActive, stripeSyncedAt: existing.stripePromotionCodeId ? new Date() : existing.stripeSyncedAt,
      stripeSyncError: null,
    })
    await log(ctx, cancelling ? 'promo.cancel' : targetActive ? 'promo.activate' : 'promo.deactivate',
      'promo_code', String(id), { code: existing.code, stripeActive })
    return { promo: await enrichPromo(promo) }
  }
  // Feature flags : activables/désactivables et supprimables
  // (capacité flags = super admin + propriétaire, matrice ADR-0029).
  // Effet réel pour les flags connus, signalement honnête sinon.
  const enrichFlag = (flag: any) => ({ ...flag,
    known: !!KNOWN_FEATURE_FLAGS[flag.key],
    effect: KNOWN_FEATURE_FLAGS[flag.key]?.effect ?? 'Sans effet branché : ce flag ne pilote encore aucune fonctionnalité.' })
  if (path === 'feature-flags' && method === 'GET') {
    await guard('flags')
    return { flags: (await listFlags(c)).map(enrichFlag) }
  }
  if (path === 'feature-flags' && method === 'PUT') {
    const ctx = await guard('flags')
    const key = String(body.key ?? '').trim()
    if (!/^[a-z][a-z0-9_]{1,95}$/.test(key))
      throw createError({ statusCode: 400, statusMessage: 'Clé de flag invalide : minuscules, chiffres et underscores (ex. classes_beta).' })
    const flag = await upsertFlag(c, ctx.user.id, key, {
      description: String(body.description ?? ''), enabledGlobally: !!body.enabledGlobally,
      enabledForPlans: body.enabledForPlans ? String(body.enabledForPlans) : null,
    })
    await log(ctx, 'flag.upsert', 'feature_flag', flag.key, { enabledGlobally: flag.enabledGlobally, enabledForPlans: flag.enabledForPlans })
    return { flag: enrichFlag(flag) }
  }
  const flagMatch = path.match(/^feature-flags\/([a-z0-9_]+)$/)
  if (flagMatch && method === 'PATCH') {
    const ctx = await guard('flags')
    const existing = await getFlag(c, flagMatch[1]!)
    if (!existing) throw createError({ statusCode: 404, statusMessage: 'Feature flag introuvable.' })
    const enabled = !!body.enabledGlobally
    // Désactivation complète : globale coupée et plans retirés, sinon
    // le flag resterait actif pour les plans listés.
    const flag = await upsertFlag(c, ctx.user.id, flagMatch[1]!, {
      description: existing.description, enabledGlobally: enabled,
      enabledForPlans: enabled ? existing.enabledForPlans : null,
    })
    await log(ctx, enabled ? 'flag.enable' : 'flag.disable', 'feature_flag', flag.key)
    return { flag: enrichFlag(flag) }
  }
  if (flagMatch && method === 'DELETE') {
    const ctx = await guard('flags')
    if (!await deleteFlag(c, flagMatch[1]!))
      throw createError({ statusCode: 404, statusMessage: 'Feature flag introuvable.' })
    await log(ctx, 'flag.delete', 'feature_flag', flagMatch[1])
    return { deleted: true, key: flagMatch[1] }
  }
  if (path === 'billing/retry-abby' && method === 'POST') {
    const ctx = await guard('subscriptions')
    const result = await processPendingAbby(c)
    await log(ctx, 'abby.retry', 'invoice', undefined, result)
    return result
  }
  if (path === 'projects' && method === 'GET') {
    await guard('support')
    const [projects, users] = await Promise.all([listAllProjects(c), listUsers(c)])
    return { projects: projects.map(p => ({ id: p.id, name: p.name, visibility: p.visibility, classId: p.classId, updatedAt: p.updatedAt, ownerEmail: users.find(u => u.id === p.ownerUserId)?.email })) }
  }
  if (path === 'support' && method === 'GET') {
    await guard('support')
    const [users, subs, plans, admins, entries] = await Promise.all(
      [listUsers(c), listSubscriptions(c), listPlans(c), listAdmins(c), listAudit(c, 500)])
    const enriched = users.map((u) => {
      const admin = admins.find(a => sameId(a.userId, u.id) && !a.revokedAt)
      return {
        id: u.id, displayName: u.displayName, email: u.email, status: u.status,
        planCode: admin?.isOwner ? 'classe_pro'
          : plans.find(pl => sameId(pl.id, subs.find(x => sameId(x.userId, u.id))?.planId))?.code ?? 'decouverte',
        adminRole: admin?.role ?? null, isOwner: !!admin?.isOwner,
        suspensionReason: u.suspensionReason ?? null,
        suspendedAt: u.suspendedAt ?? null, suspendedUntil: u.suspendedUntil ?? null,
        createdAt: u.createdAt ?? null,
      }
    })
    // Historique de modération : les entrées d'audit user.suspend /
    // user.reactivate, acteur et cible résolus, motif et durée du détail.
    const history = entries
      .filter(e => e.action === 'user.suspend' || e.action === 'user.reactivate')
      .map(e => ({
        id: e.id, action: e.action, createdAt: e.createdAt,
        actorEmail: users.find(u => sameId(u.id, e.actorUserId))?.email ?? null,
        actorRole: e.actorRole,
        targetId: e.targetId,
        targetEmail: e.detail?.targetEmail
          ?? users.find(u => String(u.id) === String(e.targetId))?.email ?? null,
        reason: e.detail?.reason ?? null,
        durationDays: e.detail?.durationDays ?? null,
        suspendedUntil: e.detail?.suspendedUntil ?? null,
      }))
    return {
      users: enriched,
      history,
      suspended: enriched.filter(u => u.status === 'suspendu'),
      totalUsers: enriched.length,
    }
  }
  if (path === 'admins' && method === 'GET') {
    await guard()
    const [admins, users] = await Promise.all([listAdmins(c), listUsers(c)])
    return { admins: admins.map(a => ({ ...a, cognitoGroup: cognitoGroupForRole(a.role), email: users.find(u => sameId(u.id, a.userId))?.email, displayName: users.find(u => sameId(u.id, a.userId))?.displayName })) }
  }
  // Désignation / révocation (SPEC-86) : le rôle base et le groupe
  // Cognito du même nom sont synchronisés par adminRoleSync (Cognito
  // d'abord, base ensuite, échecs partiels explicites et audités).
  if (path === 'admins' && method === 'POST') {
    const ctx = await guard('designate_admin')
    const role = String(body.role ?? '')
    if (!isAssignableAdminRole(role))
      throw createError({ statusCode: 400, statusMessage: 'Rôle invalide.' })
    const target = await getUserById(c, Number(body.userId))
    if (!target) throw createError({ statusCode: 404, statusMessage: 'Compte introuvable.' })
    const result = await designateRoleWithCognitoSync(c, { actorId: ctx.user.id, target, role },
      (action, detail) => log(ctx, action, 'user', String(target.id), detail))
    return result
  }
  const adminDelete = path.match(/^admins\/(\d+)$/)
  if (adminDelete && method === 'DELETE') {
    const ctx = await guard('designate_admin')
    const target = await getUserById(c, Number(adminDelete[1]))
    if (!target) throw createError({ statusCode: 404, statusMessage: 'Compte introuvable.' })
    const result = await revokeRoleWithCognitoSync(c, { target },
      (action, detail) => log(ctx, action, 'user', String(target.id), detail))
    if (!result)
      throw createError({ statusCode: 403, statusMessage: 'Révocation refusée : le propriétaire est non révocable (ou aucun rôle actif).' })
    return result
  }
  if (path === 'audit' && method === 'GET') {
    await guard('audit')
    const [entries, users] = await Promise.all([listAudit(c), listUsers(c)])
    return { entries: entries.map(e => ({ ...e, actorEmail: users.find(u => u.id === e.actorUserId)?.email })) }
  }

  // Pages légales éditables (SPEC-84) : propriétaire uniquement (capacité
  // legal_pages, comme les prix). Une page d'éditeur par page légale dans
  // l'administration ; brouillon sauvegardé puis publication explicite,
  // chaque action journalisée (slug/version/taille, jamais le contenu).
  const legalPage = path.match(/^legal-pages\/([a-z-]+)(\/publish)?$/)
  if (legalPage && (method === 'GET' || method === 'PUT' || (method === 'POST' && legalPage[2]))) {
    const ctx = await guard(method === 'GET' ? 'legal_consult' : 'legal_pages')
    const slug = legalPage[1]!
    if (!isLegalSlug(slug)) throw createError({ statusCode: 404, statusMessage: 'Page légale inconnue.' })
    if (method === 'GET') {
      const page = await getLegalPage(c, slug)
      return { page, label: legalPageDefault(slug)!.label,
        hasUnpublishedChanges: !!page && (page.draftMarkdown !== page.publishedMarkdown
          || page.draftTitle !== page.title || page.draftSubtitle !== page.subtitle) }
    }
    if (method === 'PUT') {
      const invalid = validateLegalDraft(body)
      if (invalid) throw createError({ statusCode: 400, statusMessage: invalid })
      const page = await saveLegalDraft(c, slug, ctx.user.id,
        { title: String(body.title), subtitle: String(body.subtitle ?? ''), markdown: String(body.markdown) })
      await log(ctx, 'legal.draft.save', 'legal_page', slug, { chars: String(body.markdown).length })
      return { page, hasUnpublishedChanges: true }
    }
    const page = await publishLegalPage(c, slug, ctx.user.id)
    await log(ctx, 'legal.publish', 'legal_page', slug, { version: page.version, chars: String(page.publishedMarkdown).length })
    return { page, hasUnpublishedChanges: false }
  }
  const legalHistory = path.match(/^legal-pages\/([a-z-]+)\/history(?:\/(\d+))?$/)
  if (legalHistory && method === 'GET') {
    await guard('legal_consult')
    const slug = legalHistory[1]!
    if (!isLegalSlug(slug)) throw createError({ statusCode: 404, statusMessage: 'Page légale inconnue.' })
    if (legalHistory[2]) {
      const version = await getLegalVersion(c, slug, Number(legalHistory[2]))
      if (!version) throw createError({ statusCode: 404, statusMessage: 'Version historique introuvable.' })
      return { version }
    }
    return { versions: await listLegalVersions(c, slug) }
  }
  const legalRestore = path.match(/^legal-pages\/([a-z-]+)\/restore$/)
  if (legalRestore && method === 'POST') {
    const ctx = await guard('legal_pages')
    const slug = legalRestore[1]!
    if (!isLegalSlug(slug)) throw createError({ statusCode: 404, statusMessage: 'Page légale inconnue.' })
    const version = Number(body.version)
    if (!Number.isInteger(version) || version <= 0)
      throw createError({ statusCode: 400, statusMessage: 'Version à restaurer invalide.' })
    const page = await restoreLegalVersionToDraft(c, slug, version, ctx.user.id)
    if (!page) throw createError({ statusCode: 404, statusMessage: 'Version historique introuvable.' })
    await log(ctx, 'legal.restore', 'legal_page', slug, { restoredVersion: version, currentVersion: page.version })
    return { page, hasUnpublishedChanges: true, restoredVersion: version }
  }
  if (path === 'legal-acceptances' && method === 'GET') {
    await guard('legal_consult')
    return { acceptances: await listLegalAcceptances(c) }
  }
  if (path === 'legal-images' && method === 'GET') {
    await guard('legal_consult')
    const images = await listLegalImages(c)
    return { images: await Promise.all(images.map(async img => ({ ...img, usage: await legalImageUsage(c, Number(img.id)) }))) }
  }
  if (isLegalImageUpload) {
    const ctx = await guard('legal_pages')
    const parts = await readMultipartFormData(event).catch(() => null)
    const file = parts?.find(part => part.name === 'file' && part.data?.length)
    if (!file) throw createError({ statusCode: 400, statusMessage: 'Aucun fichier image reçu (champ « file »).' })
    const filename = cleanLegalImageFilename(file.filename ?? 'image')
    const checked = validateLegalImageUpload(filename, file.data)
    if ('error' in checked) throw createError({ statusCode: 400, statusMessage: checked.error })
    const altText = String(parts?.find(part => part.name === 'alt')?.data?.toString('utf8') ?? '').trim().slice(0, 300)
    const image = await createLegalImage(c, ctx.user.id, { filename, mimeType: checked.mimeType, altText, data: file.data })
    await log(ctx, 'legal.image.upload', 'legal_page_image', String(image.id), { filename, mimeType: checked.mimeType, sizeBytes: image.sizeBytes })
    return { image }
  }
  const legalImageDelete = path.match(/^legal-images\/(\d+)$/)
  if (legalImageDelete && method === 'DELETE') {
    const ctx = await guard('legal_pages')
    const id = Number(legalImageDelete[1])
    const usage = await legalImageUsage(c, id)
    if (usage.published.length)
      throw createError({ statusCode: 409, statusMessage: `Image utilisée par la page publiée « ${usage.published.join(', ')} » : retirez-la du texte et publiez avant de la supprimer.` })
    if (!await deleteLegalImage(c, id))
      throw createError({ statusCode: 404, statusMessage: 'Image introuvable.' })
    await log(ctx, 'legal.image.delete', 'legal_page_image', String(id), { draftUsage: usage.draft })
    return { deleted: true, id }
  }
  throw createError({ statusCode: 404, statusMessage: 'Route administration inconnue.' })
})
