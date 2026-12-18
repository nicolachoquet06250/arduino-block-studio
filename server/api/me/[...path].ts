// Dashboard client (SPEC-75) : uniquement les données de l'utilisateur du
// jeton, filtrées côté serveur. Aucun identifiant d'autrui ne renvoie de donnée.
import { planByCode, sameId } from '#shared/saas/plans'
import { editorRightsFor } from '#shared/saas/editorRights'
import { effectiveTrialDays, trialState } from '#shared/saas/trial'
import { cloudContentError, cloudLimitReached, decodeCloudProject, encodeCloudProject, planLocalImport } from '#shared/saas/cloudProject'
import { estimateProrationCents, mapStripeSubscriptionStatus, planChangeDecision } from '#shared/saas/billing'
import { recordStripePayment } from '../../utils/abby'
import { abbyConfigured, saasConfig, saasUnavailable, stripeConfigured } from '../../utils/saasConfig'
import { billingDevMode, changeSubscriptionPlan, createCheckoutSession, createPortalSession, ensureStripeCustomer, previewSubscriptionChange, subscriptionPeriod } from '../../utils/stripe'
import { getPricing } from '../../utils/pricing'
import { requireSession } from '../../utils/session'
import { createClass, createProject, deleteProject, getInvoiceById, getProject, getSubscription, isOwnerEmail, listClasses, listInvoices, listPlans, listProjects, markTrialConsumed, updateProject, updateUser, upsertSubscription } from '../../utils/store'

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
  // Éditeur cloud (SPEC-79) : limite de plan appliquée côté serveur,
  // propriétaire illimité. Le contenu est l'enveloppe versionnée des blocs.
  const cloudMax = isOwner ? null : (planRow?.maxCloudProjects ?? plan.maxCloudProjects)
  const limitError = () => createError({ statusCode: 403, statusMessage: `Limite du plan ${plan.name} atteinte (${cloudMax} projets cloud) : passez à Maker pour continuer. Vos projets locaux sont conservés.`, data: { code: 'CLOUD_LIMIT', max: cloudMax } })
  if (path === 'projects' && method === 'GET') return { projects: await listProjects(c, ctx.user.id), plan, isOwner, maxCloudProjects: cloudMax, editor: { ...editorRightsFor(plan.code, isOwner), maxCloudProjects: cloudMax } }
  if (path === 'projects' && method === 'POST') {
    const projects = await listProjects(c, ctx.user.id)
    if (cloudLimitReached(projects.length, cloudMax)) throw limitError()
    const name = String(body.name ?? '').trim().slice(0, 160)
    if (!name) throw createError({ statusCode: 400, statusMessage: 'Nom de projet requis.' })
    let blocks: unknown = []
    if (body.content !== undefined) {
      const invalid = cloudContentError(body.content)
      if (invalid) throw createError({ statusCode: 400, statusMessage: invalid })
      blocks = encodeCloudProject({ ...body.content, name })
    }
    return { project: await createProject(c, ctx.user.id, name, String(body.description ?? ''), blocks) }
  }
  // Import en masse des projets locaux (première connexion) : jusqu'à la
  // limite du plan, le reste est signalé et reste local — jamais de perte.
  if (path === 'projects/import' && method === 'POST') {
    const items: any[] = Array.isArray(body.projects) ? body.projects.slice(0, 50) : []
    const existing = await listProjects(c, ctx.user.id)
    const knownLocalIds = new Set(existing.map(p => decodeCloudProject(p.blocks, p.name).localId).filter(Boolean))
    const fresh = items.filter((item: any) => !item?.content?.localId || !knownLocalIds.has(item.content.localId))
    const { toImport, skipped } = planLocalImport(fresh, existing.length, cloudMax)
    const imported: any[] = []
    for (const item of toImport) {
      const name = String(item?.name ?? item?.content?.name ?? '').trim().slice(0, 160)
      if (!name || cloudContentError(item?.content)) { skipped.push(item); continue }
      imported.push(await createProject(c, ctx.user.id, name, '', encodeCloudProject({ ...item.content, name })))
    }
    return { imported, skippedCount: skipped.length, alreadyImportedCount: items.length - fresh.length, maxCloudProjects: cloudMax }
  }
  const projectGetMatch = path.match(/^projects\/(\d+)$/)
  if (projectGetMatch && method === 'GET') {
    const project = await getProject(c, ctx.user.id, Number(projectGetMatch[1]))
    if (!project) throw createError({ statusCode: 404, statusMessage: 'Projet introuvable.' })
    return { project, content: decodeCloudProject(project.blocks, project.name) }
  }
  const projectMatch = path.match(/^projects\/(\d+)$/)
  if (projectMatch && method === 'PATCH') {
    const patch: Record<string, any> = {}
    if (body.name) patch.name = String(body.name)
    if (body.description !== undefined) patch.description = String(body.description)
    if (body.visibility) {
      // Partage réservé aux plans avec sharingEnabled (Maker+) ; le
      // propriétaire est illimité. Revérifié serveur, jamais l'UI seule.
      if (String(body.visibility) !== 'prive' && !isOwner && !plan.sharingEnabled)
        throw createError({ statusCode: 403, statusMessage: `Le partage de projets est réservé aux plans Maker et Classe & Pro (plan actuel : ${plan.name}).`, data: { code: 'PLAN_SHARING' } })
      patch.visibility = String(body.visibility)
    }
    if (body.content !== undefined) {
      const invalid = cloudContentError(body.content)
      if (invalid) throw createError({ statusCode: 400, statusMessage: invalid })
      patch.blocks = encodeCloudProject({ ...body.content, name: patch.name ?? body.content.name })
    } else if (body.blocks !== undefined) patch.blocks = body.blocks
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
  if (path === 'subscription' && method === 'GET') {
    const pricing = await getPricing(c)
    const trial = trialState(ctx.user, sub, planRow?.code, isOwner)
    return { plan: { ...plan, ...effectivePlanRow }, subscription: sub, isOwner, plans, trialDays: pricing.trialDays, trial, trialEligible: trial.eligible && pricing.trialDays > 0, billingConfigured: stripeConfigured(c) || billingDevMode(c), billingDevMode: billingDevMode(c), abbyConfigured: abbyConfigured(c) }
  }
  // Changement de plan sans double abonnement (ADR-0036, décision
  // Nicolas 2026-12-18 : effet immédiat dans les deux sens avec
  // prorata). Abonnement payant en cours : mise à jour de l'abonnement
  // Stripe existant au nouveau prix sélectionné en administration,
  // jamais de second Checkout ni de nouvel essai. Première souscription
  // payante / retour après annulation : Checkout inchangé, essai unique.
  // Même plan + même période : refus 409. Propriétaire inchangé.
  if ((path === 'billing/checkout' || path === 'billing/plan-change/preview') && method === 'POST') {
    if (isOwner) throw createError({ statusCode: 403, statusMessage: 'Compte propriétaire : plan max interne gratuit, aucun paiement.' })
    if (!stripeConfigured(c) && !billingDevMode(c)) throw saasUnavailable('Paiement Stripe')
    const planCode = String(body.planCode ?? '')
    const period = body.period === 'annuel' ? 'annuel' : 'mensuel'
    if (!['maker', 'classe_pro'].includes(planCode)) throw createError({ statusCode: 400, statusMessage: 'Plan payant invalide.' })
    const decision = planChangeDecision({
      currentPlanCode: planRow?.code, currentPeriod: sub?.billingPeriod,
      currentStatus: sub?.status,
      hasStripeSubscription: !!sub?.stripeSubscriptionId || billingDevMode(c),
      targetPlan: planCode as any, targetPeriod: period,
    })
    if (decision === 'refuse_same')
      throw createError({ statusCode: 409, statusMessage: 'Ce plan est déjà votre plan actuel (même période).' })
    const pricing = await getPricing(c)
    const priced = pricing.plans.find(p => p.code === planCode)!
    const amountCents = period === 'annuel' ? priced.priceYearlyCents : priced.priceMonthlyCents
    // Price ID sélectionné en administration (base > environnement).
    const stripePriceId = period === 'annuel' ? priced.stripePriceYearlyId : priced.stripePriceMonthlyId
    const trialing = sub?.status === 'essai'
    if (path === 'billing/plan-change/preview') {
      // Estimation avant confirmation : montant seulement s'il est
      // calculable honnêtement (même intervalle), sinon null et l'UI
      // annonce le prorata Stripe sans inventer de chiffre.
      let estimateCents: number | null = null
      if (decision === 'update_existing' && !trialing) {
        const sameInterval = (sub?.billingPeriod ?? 'mensuel') === period
        if (billingDevMode(c) || !sub?.stripeSubscriptionId) {
          const currentPriced = pricing.plans.find(p => p.code === planRow?.code)
          const currentAmount = period === 'annuel' ? currentPriced?.priceYearlyCents : currentPriced?.priceMonthlyCents
          estimateCents = currentAmount === undefined ? null : estimateProrationCents({
            currentAmountCents: currentAmount, targetAmountCents: amountCents,
            periodStart: sub?.currentPeriodStart, periodEnd: sub?.currentPeriodEnd, sameInterval,
          })
        } else {
          estimateCents = await previewSubscriptionChange(c, {
            stripeSubscriptionId: sub.stripeSubscriptionId, targetAmountCents: amountCents, sameInterval,
          }).catch(() => null)
        }
      }
      return { mode: decision === 'update_existing' ? 'change' : 'checkout', planCode, period, trialing, trialEndsAt: sub?.trialEndsAt ?? null, estimateCents }
    }
    const customerId = await ensureStripeCustomer(c, ctx.user)
    if (customerId !== ctx.user.stripeCustomerId) await updateUser(c, ctx.user.id, { stripeCustomerId: customerId })
    if (decision === 'update_existing') {
      if (!stripePriceId && !billingDevMode(c))
        throw createError({ statusCode: 503, statusMessage: 'Prix Stripe non sélectionné pour ce plan : le propriétaire doit choisir un prix actif dans Administration → Plans & prix.' })
      const targetPlan = plans.find(p => p.code === planCode)!
      if (billingDevMode(c)) {
        // Double dev local : même abonnement simulé (jamais un second),
        // statut et fin d'essai conservés, prorata estimé facturé si
        // positif (Abby idempotente), crédité sans facture si négatif.
        const sameInterval = (sub?.billingPeriod ?? 'mensuel') === period
        const currentPriced = pricing.plans.find(p => p.code === planRow?.code)
        const currentAmount = period === 'annuel' ? currentPriced?.priceYearlyCents : currentPriced?.priceMonthlyCents
        const prorationCents = trialing || currentAmount === undefined ? null : estimateProrationCents({
          currentAmountCents: currentAmount, targetAmountCents: amountCents,
          periodStart: sub?.currentPeriodStart, periodEnd: sub?.currentPeriodEnd, sameInterval,
        })
        const now = new Date()
        const changed = await upsertSubscription(c, ctx.user.id, targetPlan.id, {
          stripeSubscriptionId: sub?.stripeSubscriptionId ?? `sub_dev_${ctx.user.id}`,
          status: sub?.status ?? 'actif', billingPeriod: period,
          trialEndsAt: sub?.trialEndsAt ?? null,
          currentPeriodStart: sameInterval ? (sub?.currentPeriodStart ?? now) : now,
          currentPeriodEnd: sameInterval ? (sub?.currentPeriodEnd ?? new Date(now.getTime() + (period === 'annuel' ? 365 : 30) * 864e5))
            : new Date(now.getTime() + (period === 'annuel' ? 365 : 30) * 864e5),
          cancelAt: null,
        })
        if (prorationCents !== null && prorationCents > 0)
          await recordStripePayment(c, { userId: ctx.user.id, subscriptionId: changed.id, stripeInvoiceId: `in_dev_prorata_${Date.now()}`, amountCents: prorationCents })
        return { changed: true, dev: true, planCode, period, trialing, trialEndsAt: changed.trialEndsAt ?? null, prorationCents, invoiceUrl: null }
      }
      const result = await changeSubscriptionPlan(c, {
        stripeSubscriptionId: sub!.stripeSubscriptionId, customerId,
        priceId: stripePriceId!, userId: ctx.user.id,
        plan: planCode as any, period, trialing,
      })
      // Synchronisation immédiate depuis la réponse Stripe ; le webhook
      // customer.subscription.updated reste la resynchronisation de
      // référence (même ligne, même stripeSubscriptionId).
      const { start, end } = subscriptionPeriod(result.subscription)
      const toDate = (sec: any) => sec ? new Date(Number(sec) * 1000) : null
      await upsertSubscription(c, ctx.user.id, targetPlan.id, {
        stripeSubscriptionId: result.subscription.id,
        status: mapStripeSubscriptionStatus(result.subscription.status),
        billingPeriod: period,
        trialEndsAt: toDate(result.subscription.trial_end),
        currentPeriodStart: toDate(start), currentPeriodEnd: toDate(end),
        cancelAt: toDate(result.subscription.cancel_at),
        canceledAt: toDate(result.subscription.canceled_at),
      }).catch(() => null) // webhook resynchronisera si la base échoue ici
      const invoice = result.invoice
      const prorationCents = !trialing && invoice && Number.isFinite(Number(invoice.total)) ? Number(invoice.total) : null
      const amountDue = Number(invoice?.amount_due ?? 0)
      return {
        changed: true, planCode, period, trialing,
        trialEndsAt: toDate(result.subscription.trial_end)?.toISOString() ?? null,
        prorationCents,
        // Facture de prorata restant à payer (3-D Secure, moyen absent) :
        // page Stripe hébergée, jamais de carte chez nous.
        invoiceUrl: !trialing && invoice?.hosted_invoice_url && amountDue > 0 && invoice.status !== 'paid'
          ? String(invoice.hosted_invoice_url) : null,
      }
    }
    // Essai unique : trial_period_days seulement si le compte n'a jamais
    // consommé d'essai de plan payant (changement de plan inclus).
    const trial = trialState(ctx.user, sub, planRow?.code, isOwner)
    const grantedTrialDays = effectiveTrialDays(pricing.trialDays, trial)
    if (!stripePriceId && !billingDevMode(c))
      throw createError({ statusCode: 503, statusMessage: 'Prix Stripe non sélectionné pour ce plan : le propriétaire doit choisir un prix actif dans Administration → Plans & prix.' })
    const url = await createCheckoutSession(c, ctx.user, customerId, planCode as any, period,
      { amountCents, planName: priced.name, trialDays: grantedTrialDays, stripePriceId: stripePriceId ?? '' })
    if (billingDevMode(c)) {
      // Double dev local uniquement : simule checkout.session.completed +
      // invoice.paid (jamais en production, aucun faux paiement silencieux).
      const targetPlan = plans.find(p => p.code === planCode)!
      const amount = amountCents // montant du prix Stripe sélectionné
      const newSub = await upsertSubscription(c, ctx.user.id, targetPlan.id, {
        stripeSubscriptionId: `sub_dev_${ctx.user.id}`,
        status: grantedTrialDays > 0 ? 'essai' : 'actif', billingPeriod: period,
        trialEndsAt: grantedTrialDays > 0 ? new Date(Date.now() + grantedTrialDays * 864e5) : null,
        currentPeriodStart: new Date(), currentPeriodEnd: new Date(Date.now() + (period === 'annuel' ? 365 : 30) * 864e5),
      })
      if (grantedTrialDays > 0) await markTrialConsumed(c, ctx.user.id, planCode)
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
