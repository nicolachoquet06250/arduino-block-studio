// Administration super admin (SPEC-76, matrice ADR-0029) : refus serveur par
// rôle, TOTP obligatoire, toute action journalisée dans audit_log.
import type { Capability } from '#shared/saas/permissions'
import { sameId } from '#shared/saas/plans'
import { stripeDashboardProductsUrl, validateStripeSelection, validateTrialDays } from '#shared/saas/pricing'
import { processPendingAbby } from '../../utils/abby'
import { getPricing } from '../../utils/pricing'
import { saasConfig, stripeConfigured } from '../../utils/saasConfig'
import { billingDevMode, createStripePromotion, listStripePrices } from '../../utils/stripe'
import { requireAdmin } from '../../utils/session'
import { audit, createPromo, designateAdmin, listAdmins, listAllProjects, listAudit, listFlags, listInvoices, listPlans, listPromos, listSubscriptions, listUsers, overview, revokeAdmin, setStoredTrialDays, updatePlan, updatePromo, updateUser, upsertFlag } from '../../utils/store'

export default defineEventHandler(async (event) => {
  const c = saasConfig(event)
  const path = (getRouterParam(event, 'path') ?? '').replace(/\/$/, '')
  const method = getMethod(event)
  const body = method === 'GET' ? {} : await readBody(event).catch(() => ({})) ?? {}
  const guard = (capability?: Capability) => requireAdmin(event, capability)
  const log = async (ctx: any, action: string, targetType?: string, targetId?: string, detail?: any) =>
    audit(c, ctx.user.id, ctx.adminRole, action, targetType, targetId, detail)

  if (path === 'overview' && method === 'GET') { await guard('kpi'); return await overview(c) }
  if (path === 'users' && method === 'GET') {
    await guard('users')
    const [users, subs, plans, admins] = await Promise.all([listUsers(c), listSubscriptions(c), listPlans(c), listAdmins(c)])
    return { users: users.map(u => { const admin = admins.find(a => sameId(a.userId, u.id)); return { ...u, planCode: admin?.isOwner ? 'classe_pro' : plans.find(p => sameId(p.id, subs.find(s => sameId(s.userId, u.id))?.planId))?.code ?? 'decouverte', adminRole: admin?.role ?? null } }) }
  }
  const suspend = path.match(/^users\/(\d+)\/(suspend|reactivate)$/)
  if (suspend && method === 'POST') {
    const ctx = await guard('suspend')
    const user = await updateUser(c, Number(suspend[1]), { status: suspend[2] === 'suspend' ? 'suspendu' : 'actif' })
    await log(ctx, `user.${suspend[2]}`, 'user', suspend[1])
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
  if (path === 'promo-codes' && method === 'GET') { await guard('promo'); return { promoCodes: await listPromos(c) } }
  if (path === 'promo-codes' && method === 'POST') {
    const ctx = await guard('promo')
    const code = String(body.code ?? '').trim().toUpperCase()
    const percentOff = body.percentOff ? Number(body.percentOff) : null
    const amountOffCents = body.amountOffCents ? Number(body.amountOffCents) : null
    const maxRedemptions = body.maxRedemptions ? Number(body.maxRedemptions) : null
    let stripeIds: any = {}
    if (stripeConfigured(c) || billingDevMode(c))
      stripeIds = await createStripePromotion(c, code, percentOff, amountOffCents, maxRedemptions)
    const promo = await createPromo(c, ctx.user.id, {
      code, percentOff, amountOffCents, maxRedemptions,
      stripeCouponId: stripeIds.couponId ?? null, stripePromotionCodeId: stripeIds.promotionCodeId ?? null,
    })
    await log(ctx, 'promo.create', 'promo_code', String(promo.id), { code: promo.code })
    return { promo }
  }
  const promoPatch = path.match(/^promo-codes\/(\d+)$/)
  if (promoPatch && method === 'PATCH') {
    const ctx = await guard('promo')
    const promo = await updatePromo(c, Number(promoPatch[1]), { isActive: !!body.isActive })
    await log(ctx, 'promo.update', 'promo_code', promoPatch[1], { isActive: !!body.isActive })
    return { promo }
  }
  if (path === 'feature-flags' && method === 'GET') { await guard('flags'); return { flags: await listFlags(c) } }
  if (path === 'feature-flags' && method === 'PUT') {
    const ctx = await guard('flags')
    const flag = await upsertFlag(c, ctx.user.id, String(body.key ?? ''), {
      description: String(body.description ?? ''), enabledGlobally: !!body.enabledGlobally,
      enabledForPlans: body.enabledForPlans ? String(body.enabledForPlans) : null,
    })
    await log(ctx, 'flag.upsert', 'feature_flag', flag.key, { enabledGlobally: flag.enabledGlobally })
    return { flag }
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
    const users = await listUsers(c)
    return { suspended: users.filter(u => u.status === 'suspendu'), totalUsers: users.length }
  }
  if (path === 'admins' && method === 'GET') {
    await guard()
    const [admins, users] = await Promise.all([listAdmins(c), listUsers(c)])
    return { admins: admins.map(a => ({ ...a, email: users.find(u => sameId(u.id, a.userId))?.email, displayName: users.find(u => sameId(u.id, a.userId))?.displayName })) }
  }
  if (path === 'admins' && method === 'POST') {
    const ctx = await guard('designate_admin')
    const role = String(body.role ?? '')
    if (!['super_admin', 'support', 'finance'].includes(role))
      throw createError({ statusCode: 400, statusMessage: 'Rôle invalide.' })
    const admin = await designateAdmin(c, ctx.user.id, Number(body.userId), role)
    await log(ctx, 'admin.designate', 'user', String(body.userId), { role })
    return { admin, note: 'Pensez à ajouter aussi l’utilisateur au groupe Cognito correspondant (super-admin/support/finance).' }
  }
  const adminDelete = path.match(/^admins\/(\d+)$/)
  if (adminDelete && method === 'DELETE') {
    const ctx = await guard('designate_admin')
    if (!await revokeAdmin(c, Number(adminDelete[1])))
      throw createError({ statusCode: 403, statusMessage: 'Révocation refusée : le propriétaire est non révocable.' })
    await log(ctx, 'admin.revoke', 'user', adminDelete[1])
    return { revoked: true }
  }
  if (path === 'audit' && method === 'GET') {
    await guard('audit')
    const [entries, users] = await Promise.all([listAudit(c), listUsers(c)])
    return { entries: entries.map(e => ({ ...e, actorEmail: users.find(u => u.id === e.actorUserId)?.email })) }
  }
  throw createError({ statusCode: 404, statusMessage: 'Route administration inconnue.' })
})
