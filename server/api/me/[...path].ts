// Dashboard client (SPEC-75) : uniquement les données de l'utilisateur du
// jeton, filtrées côté serveur. Aucun identifiant d'autrui ne renvoie de donnée.
import { planByCode, sameId } from '#shared/saas/plans'
import { recordStripePayment } from '../../utils/abby'
import { abbyConfigured, saasConfig, saasUnavailable, stripeConfigured } from '../../utils/saasConfig'
import { billingDevMode, createCheckoutSession, createPortalSession, ensureStripeCustomer } from '../../utils/stripe'
import { requireSession } from '../../utils/session'
import { createClass, createProject, deleteProject, getInvoiceById, getSubscription, isOwnerEmail, listClasses, listInvoices, listPlans, listProjects, updateProject, updateUser, upsertSubscription } from '../../utils/store'

export default defineEventHandler(async (event) => {
  const c = saasConfig(event)
  const ctx = await requireSession(event)
  const path = (getRouterParam(event, 'path') ?? '').replace(/\/$/, '')
  const method = getMethod(event)
  const body = method === 'GET' ? {} : await readBody(event).catch(() => ({})) ?? {}
  const plans = await listPlans(c)
  const sub = await getSubscription(c, ctx.user.id)
  const planRow = plans.find(p => sameId(p.id, sub?.planId))
  // Propriétaire : plan max interne gratuit, aucune limite appliquée même si
  // les plafonds du plan sont modifiés en base (SPEC-73).
  const isOwner = ctx.isOwner || isOwnerEmail(c, ctx.user.email) || ctx.adminRole === 'proprietaire'
  const plan = isOwner
    ? { ...planByCode('classe_pro'), maxCloudProjects: null, maxHistoryVersions: null, sharingEnabled: true, classesEnabled: true, prioritySupport: true }
    : planByCode(planRow?.code)
  const effectivePlanRow = isOwner ? { ...plans.find(p => p.code === 'classe_pro'), ...plan } : planRow

  if (path === 'overview' && method === 'GET') {
    const projects = await listProjects(c, ctx.user.id)
    return { user: ctx.user, plan: { ...plan, ...effectivePlanRow }, subscription: sub, isOwner, projects: projects.slice(0, 5), projectCount: projects.length, totpEnabled: ctx.identity.totpEnabled }
  }
  if (path === 'projects' && method === 'GET') return { projects: await listProjects(c, ctx.user.id), plan }
  if (path === 'projects' && method === 'POST') {
    const projects = await listProjects(c, ctx.user.id)
    const max = isOwner ? null : (planRow?.maxCloudProjects ?? plan.maxCloudProjects)
    if (max !== null && max !== undefined && projects.length >= max)
      throw createError({ statusCode: 403, statusMessage: `Limite du plan ${plan.name} atteinte (${max} projets cloud) : passez à Maker pour continuer.` })
    const name = String(body.name ?? '').trim()
    if (!name) throw createError({ statusCode: 400, statusMessage: 'Nom de projet requis.' })
    return { project: await createProject(c, ctx.user.id, name, String(body.description ?? '')) }
  }
  const projectMatch = path.match(/^projects\/(\d+)$/)
  if (projectMatch && method === 'PATCH') {
    const patch: Record<string, any> = {}
    if (body.name) patch.name = String(body.name)
    if (body.description !== undefined) patch.description = String(body.description)
    if (body.visibility) patch.visibility = String(body.visibility)
    if (body.blocks !== undefined) patch.blocks = body.blocks
    const project = await updateProject(c, ctx.user.id, Number(projectMatch[1]), patch)
    if (!project) throw createError({ statusCode: 404, statusMessage: 'Projet introuvable.' })
    return { project }
  }
  if (projectMatch && method === 'DELETE') {
    if (!await deleteProject(c, ctx.user.id, Number(projectMatch[1])))
      throw createError({ statusCode: 404, statusMessage: 'Projet introuvable.' })
    return { deleted: true }
  }
  if (path === 'profile' && method === 'GET') return { user: ctx.user }
  if (path === 'profile' && method === 'PATCH') {
    const patch: Record<string, any> = {}
    for (const key of ['displayName', 'billingName', 'billingAddress', 'billingVatNumber', 'themePreference'])
      if (body[key] !== undefined) patch[key] = String(body[key])
    return { user: await updateUser(c, ctx.user.id, patch) }
  }
  if (path === 'subscription' && method === 'GET')
    return { plan: { ...plan, ...effectivePlanRow }, subscription: sub, isOwner, plans, billingConfigured: stripeConfigured(c) || billingDevMode(c), billingDevMode: billingDevMode(c), abbyConfigured: abbyConfigured(c) }
  if (path === 'billing/checkout' && method === 'POST') {
    if (isOwner) throw createError({ statusCode: 403, statusMessage: 'Compte propriétaire : plan max interne gratuit, aucun paiement.' })
    if (!stripeConfigured(c) && !billingDevMode(c)) throw saasUnavailable('Paiement Stripe')
    const planCode = String(body.planCode ?? '')
    const period = body.period === 'annuel' ? 'annuel' : 'mensuel'
    if (!['maker', 'classe_pro'].includes(planCode)) throw createError({ statusCode: 400, statusMessage: 'Plan payant invalide.' })
    const customerId = await ensureStripeCustomer(c, ctx.user)
    if (customerId !== ctx.user.stripeCustomerId) await updateUser(c, ctx.user.id, { stripeCustomerId: customerId })
    const url = await createCheckoutSession(c, ctx.user, customerId, planCode as any, period)
    if (billingDevMode(c)) {
      // Double dev local uniquement : simule checkout.session.completed +
      // invoice.paid (jamais en production, aucun faux paiement silencieux).
      const targetPlan = plans.find(p => p.code === planCode)!
      const amount = period === 'annuel' ? targetPlan.priceYearlyCents : targetPlan.priceMonthlyCents
      const newSub = await upsertSubscription(c, ctx.user.id, targetPlan.id, {
        stripeSubscriptionId: `sub_dev_${ctx.user.id}`, status: 'actif', billingPeriod: period,
        currentPeriodStart: new Date(), currentPeriodEnd: new Date(Date.now() + (period === 'annuel' ? 365 : 30) * 864e5),
      })
      await recordStripePayment(c, { userId: ctx.user.id, subscriptionId: newSub.id, stripeInvoiceId: `in_dev_${Date.now()}`, amountCents: amount })
    }
    return { url }
  }
  if (path === 'billing/portal' && method === 'POST') {
    if (isOwner) throw createError({ statusCode: 403, statusMessage: 'Compte propriétaire : aucun abonnement Stripe à gérer.' })
    if (!stripeConfigured(c) && !billingDevMode(c)) throw saasUnavailable('Portail Stripe')
    const customerId = await ensureStripeCustomer(c, ctx.user)
    if (customerId !== ctx.user.stripeCustomerId) await updateUser(c, ctx.user.id, { stripeCustomerId: customerId })
    return { url: await createPortalSession(c, customerId) }
  }
  const pdfMatch = path.match(/^invoices\/(\d+)\/pdf$/)
  if (pdfMatch && method === 'GET') {
    const invoice = await getInvoiceById(c, Number(pdfMatch[1]))
    if (!invoice || invoice.userId !== ctx.user.id) throw createError({ statusCode: 404, statusMessage: 'Facture introuvable.' })
    if (invoice.pdfUrl && !invoice.pdfUrl.startsWith('/api/')) return sendRedirect(event, invoice.pdfUrl, 302)
    if (!invoice.abbyInvoiceId) throw createError({ statusCode: 404, statusMessage: 'Facture en cours d’émission.' })
    // Double dev / repli : document texte tenant lieu de PDF de démonstration.
    setHeader(event, 'content-type', 'application/pdf')
    setHeader(event, 'content-disposition', `attachment; filename="facture-${invoice.id}.pdf"`)
    const text = `Facture Abby ${invoice.abbyInvoiceId} - ${(invoice.amountCents / 100).toFixed(2)} EUR - ArduinoBlock Studio`
    return `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length ${text.length + 40}>>stream\nBT /F1 14 Tf 50 780 Td (${text}) Tj ET\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF`
  }
  if (path === 'invoices' && method === 'GET') return { invoices: await listInvoices(c, ctx.user.id) }
  if (path === 'classes' && method === 'GET') {
    if (!plan.classesEnabled) throw createError({ statusCode: 403, statusMessage: 'Ma classe est réservée au plan Classe & Pro.' })
    return { classes: await listClasses(c, ctx.user.id) }
  }
  if (path === 'classes' && method === 'POST') {
    if (!plan.classesEnabled) throw createError({ statusCode: 403, statusMessage: 'Ma classe est réservée au plan Classe & Pro.' })
    return { class: await createClass(c, ctx.user.id, String(body.name ?? 'Nouvelle classe')) }
  }
  if (path === 'export' && method === 'GET') {
    return { exportedAt: new Date().toISOString(), user: ctx.user, projects: await listProjects(c, ctx.user.id), subscription: sub, invoices: await listInvoices(c, ctx.user.id) }
  }
  throw createError({ statusCode: 404, statusMessage: 'Route dashboard inconnue.' })
})
