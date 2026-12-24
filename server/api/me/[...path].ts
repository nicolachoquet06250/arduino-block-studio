import { checkPromoUsage } from '../../utils/stripePromoUsage'
import { suggestFrenchAddress } from '../../utils/frenchAddress'
// Dashboard client (SPEC-75) : uniquement les données de l'utilisateur du
// jeton, filtrées côté serveur. Aucun identifiant d'autrui ne renvoie de donnée.
import { planByCode, sameId } from '#shared/saas/plans'
import { editorRightsFor } from '#shared/saas/editorRights'
import { effectiveTrialDays, trialState } from '#shared/saas/trial'
import { cloudContentError, cloudLimitReached, decodeCloudProject, encodeCloudProject, planLocalImport } from '#shared/saas/cloudProject'
import { estimateProrationCents, mapStripeSubscriptionStatus, planChangeDecision } from '#shared/saas/billing'
import { abbyDevMode, clientInvoice, downloadAbbyInvoice, recordStripePayment } from '../../utils/abby'
import { abbyConfigured, saasConfig, saasUnavailable, stripeConfigured } from '../../utils/saasConfig'
import { billingDevMode, changeSubscriptionPlan, createCheckoutSession, createPortalSession, ensureStripeCustomer, previewSubscriptionChange, subscriptionPeriod } from '../../utils/stripe'
import { getPricing } from '../../utils/pricing'
import { requireSession } from '../../utils/session'
import { audit, countSessionProjects, createClass, createClassSession, createProject, deleteProject, getClassForOwner, getClassSessionByCodeHash, getClassSessionById, getCurrentParticipation, getInvoiceById, getProject, getSubscription, getTeacherClassProject, isOwnerEmail, joinClassSession, leaveClassSession, listClasses, listClassSessions, listInvoices, listPlans, listProjects, listSessionParticipants, listTeacherClassProjects, markTrialConsumed, getPublishedLegalPage, recordLegalAcceptance, updateClassForOwner, updateClassSession, updatePromo, updateProject, upsertSubscription, getFlag, getPromoByCode } from '../../utils/store'
import { classSessionDurationHours, classSessionJoinDecision, classSessionStatus, cleanClassName, isClassSessionActive, isClassSessionCodeFormat, normalizeClassSessionCode, projectCreationDecision, CLASS_SESSION_MAX_PROJECTS_PER_STUDENT } from '#shared/saas/classSession'
import { clearJoinAttempts, generateClassSessionCode, hashClassSessionCode, recordJoinAttempt } from '../../utils/classSessions'
import { isThemePreference } from '#shared/saas/themePreference'
import { saveBillingProfile } from '../../utils/stripeProfile'
import { planAllowsTitleSuffix, validateTitleSuffix } from '#shared/saas/titleSuffix'
import { featureFlagEnabled, promoDiscountedCents, promoUseDecision } from '#shared/saas/promoCode'
import { cleanVoiceSignal, voiceAccessDecision, voiceIceServers, voiceTurnConfigured } from '#shared/saas/voiceChannel'
import { closeVoiceRoom, getVoicePeer, joinVoiceRoom, leaveVoiceRoom, publicVoicePeer, relayVoiceSignal, updateVoicePeerState, voiceRoster } from '../../utils/voiceChannel'

import { reconcileSubscription, scheduleDiscovery } from '../../utils/stripeSubscription'
import { createRateLimiter } from '../../utils/gemini'

const syncLimiter = createRateLimiter(10, 60_000)

export default defineEventHandler(async (event) => {
  const c = saasConfig(event)
  const ctx = await requireSession(event)
  const path = (getRouterParam(event, 'path') ?? '').replace(/\/$/, '')
  const method = getMethod(event)
  const body = method === 'GET' ? {} : await readBody(event).catch(() => ({})) ?? {}
  if (path === 'address-suggestions' && method === 'POST') return suggestFrenchAddress(ctx.user.id, body)
  const plans = await listPlans(c)
  const sub = await getSubscription(c, ctx.user.id)
  const planRow = plans.find(p => sameId(p.id, sub?.planId))
  // Propriétaire : plan max interne gratuit, aucune limite appliquée même si
  // les plafonds du plan sont modifiés en base (SPEC-73).
  const isOwner = ctx.isOwner || isOwnerEmail(c, ctx.user.email) || ctx.adminRole === 'proprietaire'
  if (path === 'billing/sync' && method === 'POST') {
    if (isOwner) throw createError({ statusCode: 403, statusMessage: 'Plan interne.' })
    if (!syncLimiter.allow(String(ctx.user.id))) throw createError({ statusCode: 429 })
    if (billingDevMode(c) && sub?.stripeSubscriptionId === `sub_dev_${ctx.user.id}`)
      return { plan: planRow?.name, period: sub.billingPeriod, trial: sub.status === 'essai', invoice: 'simulation' }
    if (!stripeConfigured(c)) throw saasUnavailable('Paiement Stripe')
    return reconcileSubscription(c, ctx.user, body.sessionId)
  }
  const plan = isOwner
    ? { ...planByCode('classe_pro'), maxCloudProjects: null, maxHistoryVersions: null, sharingEnabled: true, classesEnabled: true, prioritySupport: true }
    : planByCode(planRow?.code)
  const effectivePlanRow = isOwner ? { ...plans.find(p => p.code === 'classe_pro'), ...plan } : planRow
  // Sessions de classe (SPEC-81) : participation courante de l'élève,
  // état recalculé serveur à chaque requête (désactivation/expiration
  // prennent effet immédiatement, projets existants conservés).
  const participation = await getCurrentParticipation(c, ctx.user.id)
  const participationStatus = participation
    ? classSessionStatus({ status: participation.sessionStatus, expiresAt: participation.expiresAt }) : null
  const activeParticipation = participation && participationStatus === 'active' ? participation : null
  const publicParticipation = participation ? {
    id: participation.id, sessionId: participation.sessionId, classId: participation.classId,
    className: participation.className, teacherDisplayName: participation.teacherDisplayName,
    status: participationStatus, expiresAt: participation.expiresAt,
    joinedAt: participation.joinedAt, projectCount: participation.projectCount,
    maxSessionProjects: CLASS_SESSION_MAX_PROJECTS_PER_STUDENT,
  } : null
  const actorRole = isOwner ? 'proprietaire' : plan.classesEnabled ? 'enseignant' : 'eleve'
  // Feature flags branchés (SPEC-76) : effet réel, refus serveur.
  // Le flag classes_beta est activé pour le plan enseignant
  // (classe_pro) : un participant de n'importe quel plan doit
  // pouvoir rejoindre, son plan personnel ne bloque pas la jonction.
  const classesFlagOn = featureFlagEnabled(await getFlag(c, 'classes_beta'), 'classes_beta', 'classe_pro')
  const sharingFlagOn = featureFlagEnabled(await getFlag(c, 'partage_public'), 'partage_public', plan.code)

  if (path === 'overview' && method === 'GET') {
    const projects = await listProjects(c, ctx.user.id)
    // Quota personnel : les projets de classe n'y comptent pas (SPEC-81).
    const personal = projects.filter(p => !p.classId)
    return { user: ctx.user, plan: { ...plan, ...effectivePlanRow }, subscription: sub, isOwner, projects: projects.slice(0, 5), projectCount: personal.length, classProjectCount: projects.length - personal.length, classSession: publicParticipation, totpEnabled: ctx.identity.totpEnabled }
  }
  // Éditeur cloud (SPEC-79) : limite de plan appliquée côté serveur,
  // propriétaire illimité. Le contenu est l'enveloppe versionnée des blocs.
  const cloudMax = isOwner ? null : (planRow?.maxCloudProjects ?? plan.maxCloudProjects)
  const limitError = () => createError({ statusCode: 403, statusMessage: `Limite du plan ${plan.name} atteinte (${cloudMax} projets cloud) : passez à Maker pour continuer. Vos projets locaux sont conservés.`, data: { code: 'CLOUD_LIMIT', max: cloudMax } })
  if (path === 'projects' && method === 'GET') {
    const projects = await listProjects(c, ctx.user.id)
    return { projects, personalProjectCount: projects.filter(p => !p.classId).length, plan, isOwner, maxCloudProjects: cloudMax, classSession: publicParticipation, editor: { ...editorRightsFor(plan.code, isOwner), maxCloudProjects: cloudMax } }
  }
  if (path === 'projects' && method === 'POST') {
    const projects = await listProjects(c, ctx.user.id)
    // Session active : tout projet créé va dans la classe, hors quota
    // personnel (quel que soit le plan), plafond de session dédié
    // de 30 conservé même pour les plans illimités (SPEC-81).
    const decision = projectCreationDecision({
      sessionActive: !!activeParticipation,
      sessionProjectCount: activeParticipation ? await countSessionProjects(c, activeParticipation.sessionId, ctx.user.id) : 0,
      personalProjectCount: projects.filter(p => !p.classId).length,
      maxPersonalProjects: cloudMax,
    })
    if (!decision.allowed && decision.reason === 'CLASS_SESSION_LIMIT')
      throw createError({ statusCode: 403, statusMessage: `Limite de session atteinte (${CLASS_SESSION_MAX_PROJECTS_PER_STUDENT} projets par élève et par session) : vos projets de classe existants sont conservés.`, data: { code: 'CLASS_SESSION_LIMIT' } })
    if (!decision.allowed) throw limitError()
    // Import .ino/.hex depuis le dashboard (2026-12-18) : réservé Maker,
    // Classe & Pro et propriétaire, revérifié serveur — Découverte refusé.
    if (body.importSketch === true && !editorRightsFor(plan.code, isOwner).importSketch)
      throw createError({ statusCode: 403, statusMessage: `L'import .ino/.hex est réservé aux plans Maker et Classe & Pro (plan actuel : ${plan.name}).`, data: { code: 'PLAN_IMPORT' } })
    const name = String(body.name ?? '').trim().slice(0, 160)
    if (!name) throw createError({ statusCode: 400, statusMessage: 'Nom de projet requis.' })
    let blocks: unknown = []
    if (body.content !== undefined) {
      const invalid = cloudContentError(body.content)
      if (invalid) throw createError({ statusCode: 400, statusMessage: invalid })
      blocks = encodeCloudProject({ ...body.content, name })
    }
    const project = await createProject(c, ctx.user.id, name, String(body.description ?? ''), blocks,
      decision.scope === 'classe' && activeParticipation
        ? { classId: activeParticipation.classId, classSessionId: activeParticipation.sessionId } : {})
    return { project, classSession: publicParticipation, scope: decision.scope }
  }
  // Import en masse des projets locaux (première connexion) : jusqu'à la
  // limite du plan, le reste est signalé et reste local — jamais de perte.
  if (path === 'projects/import' && method === 'POST') {
    const items: any[] = Array.isArray(body.projects) ? body.projects.slice(0, 50) : []
    const existing = await listProjects(c, ctx.user.id)
    const knownLocalIds = new Set(existing.map(p => decodeCloudProject(p.blocks, p.name).localId).filter(Boolean))
    const fresh = items.filter((item: any) => !item?.content?.localId || !knownLocalIds.has(item.content.localId))
    // Session active : l'import crée aussi des projets de classe
    // (plafond de session), sinon quota personnel hors projets de classe.
    const room = activeParticipation
      ? Math.max(0, CLASS_SESSION_MAX_PROJECTS_PER_STUDENT - await countSessionProjects(c, activeParticipation.sessionId, ctx.user.id))
      : null
    const { toImport, skipped } = activeParticipation
      ? { toImport: fresh.slice(0, room!), skipped: fresh.slice(room!) }
      : planLocalImport(fresh, existing.filter(p => !p.classId).length, cloudMax)
    const imported: any[] = []
    for (const item of toImport) {
      const name = String(item?.name ?? item?.content?.name ?? '').trim().slice(0, 160)
      if (!name || cloudContentError(item?.content)) { skipped.push(item); continue }
      imported.push(await createProject(c, ctx.user.id, name, '', encodeCloudProject({ ...item.content, name }),
        activeParticipation ? { classId: activeParticipation.classId, classSessionId: activeParticipation.sessionId } : {}))
    }
    return { imported, skippedCount: skipped.length, alreadyImportedCount: items.length - fresh.length, maxCloudProjects: cloudMax, classSession: publicParticipation }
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
      if (String(body.visibility) !== 'prive' && !sharingFlagOn)
        throw createError({ statusCode: 403, statusMessage: 'Le partage de projets est temporairement désactivé par l’administration (feature flag partage_public).', data: { code: 'FEATURE_FLAG' } })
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
    if (body.themePreference !== undefined && !isThemePreference(body.themePreference))
      throw createError({ statusCode: 400, statusMessage: 'Thème invalide : clair, système ou sombre.' })
    // Suffixe du titre (SPEC-91) : réservé Classe & Pro /
    // propriétaire, revérifié serveur (jamais l'UI seule).
    // Découverte / Maker qui tentent de définir un suffixe : 403.
    // L'effacer (vide -> null) reste autorisé pour tout compte, y
    // compris après un retour à un plan inférieur.
    if (body.titleSuffix !== undefined) {
      const validation = validateTitleSuffix(body.titleSuffix)
      if (!validation.ok)
        throw createError({ statusCode: 400, statusMessage: validation.error, data: { code: 'TITLE_SUFFIX_INVALID' } })
      if (validation.value !== null && !planAllowsTitleSuffix(plan.code, isOwner))
        throw createError({ statusCode: 403, statusMessage: `Le suffixe personnalisé du titre est réservé au plan Classe & Pro (plan actuel : ${plan.name}).`, data: { code: 'PLAN_TITLE_SUFFIX' } })
    }
    // Champs nullable (nom facturé, adresse, TVA) : vide enregistré
    // comme null, jamais la chaîne « null » (Nicolas 2026-12-19).
    return saveBillingProfile(c, ctx.user.id, body)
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
  // Validation d'un code promo avant Checkout : global ou assigné à
  // ce compte uniquement, péremption/annulation/désactivation
  // respectées serveur (le code assigné est aussi restreint au
  // client Stripe de la personne).
  const resolvePromo = async (rawCode: unknown) => {
    const code = String(rawCode ?? '').trim().toUpperCase()
    if (!code) return null
    let promo = await getPromoByCode(c, code)
    if (promo && promoUseDecision(promo, ctx.user.id).allowed) {
      try { promo = await checkPromoUsage(c, promo) }
      catch { throw createError({ statusCode: 503, statusMessage: 'Vérification du code promo indisponible. Réessayez dans quelques instants.' }) }
    }
    const decision = promoUseDecision(promo, ctx.user.id)
    if (!decision.allowed)
      throw createError({ statusCode: decision.reason === 'PROMO_ASSIGNED_OTHER' ? 403 : 400, statusMessage: decision.message, data: { code: decision.reason } })
    return promo
  }
  if (path === 'billing/promo/validate' && method === 'POST') {
    const promo = await resolvePromo(body.code)
    if (!promo) throw createError({ statusCode: 400, statusMessage: 'Saisissez un code promo.' })
    return { promo: { code: promo.code, percentOff: promo.percentOff, amountOffCents: promo.amountOffCents,
      scope: promo.assignedUserId ? 'assigne' : 'global', expiresAt: promo.expiresAt } }
  }
  if ((path === 'billing/checkout' || path === 'billing/plan-change/preview') && method === 'POST') {
    if (isOwner) throw createError({ statusCode: 403, statusMessage: 'Compte propriétaire : plan max interne gratuit, aucun paiement.' })
    if (!stripeConfigured(c) && !billingDevMode(c)) throw saasUnavailable('Paiement Stripe')
    const planCode = String(body.planCode ?? '')
    const period = body.period === 'annuel' ? 'annuel' : 'mensuel'
    if (!['maker', 'classe_pro'].includes(planCode)) throw createError({ statusCode: 400, statusMessage: 'Plan payant invalide.' })
    const promo = path === 'billing/checkout' ? await resolvePromo(body.promoCode) : null
    const decision = planChangeDecision({
      currentPlanCode: planRow?.code, currentPeriod: sub?.billingPeriod,
      currentStatus: sub?.status,
      hasStripeSubscription: !!sub?.stripeSubscriptionId || billingDevMode(c),
      targetPlan: planCode as any, targetPeriod: period,
    })
    if (promo && decision === 'update_existing')
      throw createError({ statusCode: 400, statusMessage: 'Un code promo s’applique à une nouvelle souscription, pas à un changement de plan sur abonnement en cours.' })
    if (decision === 'refuse_same')
      throw createError({ statusCode: 409, statusMessage: 'Ce plan est déjà votre plan actuel (même période).' })
    // Acceptation CGV (SPEC-84) : exigée serveur à la souscription et au
    // changement de plan, version en vigueur lue en base (jamais celle
    // déclarée par le client) ; écart de version = relecture demandée.
    let cgvVersion = 0
    if (path === 'billing/checkout') {
      if (body.acceptCgv !== true)
        throw createError({ statusCode: 400, statusMessage: 'Veuillez accepter les conditions générales et la renonciation au droit de rétractation pour le contenu numérique avant de payer.' })
      cgvVersion = Number((await getPublishedLegalPage(c, 'cgv')).version) || 0
      if (body.cgvVersion !== undefined && Number(body.cgvVersion) !== cgvVersion)
        throw createError({ statusCode: 409, statusMessage: `Les conditions générales ont changé (version ${cgvVersion} en vigueur) : relisez-les puis acceptez la nouvelle version.` })
    }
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
        await recordLegalAcceptance(c, { userId: ctx.user.id, legalVersion: cgvVersion, planCode, billingPeriod: period, checkoutSessionId: null })
        return { changed: true, dev: true, planCode, period, trialing, trialEndsAt: changed.trialEndsAt ?? null, prorationCents, cgvVersion }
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
      await recordLegalAcceptance(c, { userId: ctx.user.id, legalVersion: cgvVersion, planCode, billingPeriod: period, checkoutSessionId: null })
      return {
        changed: true, planCode, period, trialing, cgvVersion,
        trialEndsAt: toDate(result.subscription.trial_end)?.toISOString() ?? null,
        prorationCents,
      }
    }
    // Essai unique : trial_period_days seulement si le compte n'a jamais
    // consommé d'essai de plan payant (changement de plan inclus).
    const trial = trialState(ctx.user, sub, planRow?.code, isOwner)
    const grantedTrialDays = effectiveTrialDays(pricing.trialDays, trial)
    if (!stripePriceId && !billingDevMode(c))
      throw createError({ statusCode: 503, statusMessage: 'Prix Stripe non sélectionné pour ce plan : le propriétaire doit choisir un prix actif dans Administration → Plans & prix.' })
    const { url, sessionId } = await createCheckoutSession(c, ctx.user, customerId, planCode as any, period,
      { amountCents, planName: priced.name, trialDays: grantedTrialDays, stripePriceId: stripePriceId ?? '' },
      promo?.stripePromotionCodeId ?? null)
    // Preuve d'acceptation : utilisateur, version CGV en vigueur,
    // horodatage, session Checkout (SPEC-84).
    await recordLegalAcceptance(c, { userId: ctx.user.id, legalVersion: cgvVersion,
      planCode, billingPeriod: period, checkoutSessionId: sessionId || null })
    if (billingDevMode(c)) {
      // Double dev local uniquement : simule checkout.session.completed +
      // invoice.paid (jamais en production, aucun faux paiement silencieux).
      const targetPlan = plans.find(p => p.code === planCode)!
      const amount = grantedTrialDays > 0 ? 0 : promo ? promoDiscountedCents(amountCents, promo) : amountCents // remise du code validé (double dev)
      if (promo) await updatePromo(c, promo.id, { timesRedeemed: (promo.timesRedeemed ?? 0) + 1 })
      const newSub = await upsertSubscription(c, ctx.user.id, targetPlan.id, {
        stripeSubscriptionId: `sub_dev_${ctx.user.id}`,
        cancelAt: null, canceledAt: null,
        status: grantedTrialDays > 0 ? 'essai' : 'actif', billingPeriod: period,
        trialEndsAt: grantedTrialDays > 0 ? new Date(Date.now() + grantedTrialDays * 864e5) : null,
        currentPeriodStart: new Date(), currentPeriodEnd: new Date(Date.now() + (period === 'annuel' ? 365 : 30) * 864e5),
      })
      if (grantedTrialDays > 0) await markTrialConsumed(c, ctx.user.id, planCode)
      await recordStripePayment(c, { userId: ctx.user.id, subscriptionId: newSub.id, stripeInvoiceId: `in_dev_${Date.now()}`, amountCents: amount,
        grossCents: amountCents, discountLabel: grantedTrialDays > 0 ? 'Essai offert' : amount < amountCents && promo ? 'Remise promotionnelle' : null,
      })
    }
    return { url, cgvVersion }
  }
  if (path === 'billing/cancel' && method === 'POST') {
    if (isOwner || sub?.billingPeriod === 'interne') throw createError({ statusCode: 403, statusMessage: 'Plan interne.' })
    if (!sub || !['maker', 'classe_pro'].includes(planRow?.code) || !['actif', 'essai', 'impaye'].includes(sub.status)
      || body.confirm !== true || String(body.subscriptionId) !== String(sub.id))
      throw createError({ statusCode: 409, statusMessage: 'Abonnement à résilier non confirmé.' })
    if (!syncLimiter.allow(String(ctx.user.id))) throw createError({ statusCode: 429 })
    if (billingDevMode(c)) {
      const cancelAt = sub.cancelAt ?? (sub.status === 'essai' ? sub.trialEndsAt : sub.currentPeriodEnd)
      if (!cancelAt) throw createError({ statusCode: 409, statusMessage: 'Échéance inconnue.' })
      await upsertSubscription(c, ctx.user.id, sub.planId, { cancelAt: new Date(cancelAt) })
      return { cancelAt }
    }
    if (!stripeConfigured(c)) throw saasUnavailable('Paiement Stripe')
    return scheduleDiscovery(c, ctx.user, sub, plans)
  }
  if (path === 'billing/portal' && method === 'POST') {
    if (isOwner) throw createError({ statusCode: 403, statusMessage: 'Compte propriétaire : aucun abonnement Stripe à gérer.' })
    if (!stripeConfigured(c) && !billingDevMode(c)) throw saasUnavailable('Portail Stripe')
    const customerId = await ensureStripeCustomer(c, ctx.user)
    return { url: await createPortalSession(c, customerId) }
  }
  const pdfMatch = path.match(/^invoices\/(\d+)\/pdf$/)
  if (pdfMatch && method === 'GET') {
    const invoice = await getInvoiceById(c, Number(pdfMatch[1]))
    if (!invoice || invoice.userId !== ctx.user.id) throw createError({ statusCode: 404, statusMessage: 'Facture introuvable.' })
    if (!invoice.abbyInvoiceId) throw createError({ statusCode: 404, statusMessage: 'Facture en cours d’émission.' })

    setHeader(event, 'cache-control', 'private, no-store')
    setHeader(event, 'content-type', 'application/pdf')
    setHeader(event, 'content-disposition', `attachment; filename="facture-${invoice.id}.pdf"`)
    if (!abbyDevMode(c) || !String(invoice.abbyInvoiceId).startsWith('abby_' + invoice.kind + '_dev_')) {
      if (!abbyConfigured(c)) throw saasUnavailable('Facturation Abby')
      return downloadAbbyInvoice(c, invoice.abbyInvoiceId)
    }
    const lines = [
      `ArduinoBlock Studio - Facture de demonstration #${invoice.id}`,
      ...(invoice.discountLabel ? [
        `Sous-total TTC : ${(invoice.grossCents / 100).toFixed(2)} EUR`,
        `${invoice.discountLabel}${invoice.amountCents === 0 ? ' 100 %' : ''} : -${((invoice.grossCents - invoice.amountCents) / 100).toFixed(2)} EUR`,
      ] : []),
      `Total TTC : ${(invoice.amountCents / 100).toFixed(2)} EUR`,
    ]
    const stream = `BT /F1 14 Tf 50 780 Td 24 TL ${lines.map(line => `(${line}) Tj T*`).join(' ')} ET`
    const body = `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length ${stream.length}>>stream\n${stream}\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\n`
    const offsets = Array.from(body.matchAll(/^\d+ 0 obj/gm), m => String(m.index).padStart(10, '0') + ' 00000 n ')
    return `${body}xref\n0 6\n0000000000 65535 f \n${offsets.join('\n')}\ntrailer<</Size 6/Root 1 0 R>>\nstartxref\n${body.length}\n%%EOF`
  }
  if (path === 'invoices' && method === 'GET') return { invoices: (await listInvoices(c, ctx.user.id)).map(clientInvoice) }
  // ---- Classes, sessions à plusieurs, projets par classe (SPEC-81) ----
  // Enseignant : Classe & Pro ou propriétaire uniquement, vérifié
  // serveur à chaque route ; il ne voit que ses propres classes.
  const requireTeacher = () => {
    if (!classesFlagOn)
      throw createError({ statusCode: 403, statusMessage: 'Les classes sont temporairement désactivées par l’administration (feature flag classes_beta).', data: { code: 'FEATURE_FLAG' } })
    if (!plan.classesEnabled)
      throw createError({ statusCode: 403, statusMessage: 'Ma classe et Projets par classe sont réservés au plan Classe & Pro.', data: { code: 'PLAN_CLASSES' } })
  }
  const enrichClass = async (cl: any) => {
    const sessions = await listClassSessions(c, cl.id)
    const latest = sessions[0] ?? null
    const participants = latest ? await listSessionParticipants(c, latest.id) : []
    const classProjects = (await listTeacherClassProjects(c, ctx.user.id)).filter(p => Number(p.classId) === Number(cl.id))
    const { joinCode: _legacy, ...safe } = cl
    return { ...safe, session: latest ? { ...latest, status: classSessionStatus(latest) } : null,
      participants: participants.map(p => ({ id: p.id, displayName: p.displayName, joinedAt: p.joinedAt, leftAt: p.leftAt, projectCount: p.projectCount })),
      projectCount: classProjects.length }
  }
  if (path === 'classes' && method === 'GET') {
    requireTeacher()
    return { classes: await Promise.all((await listClasses(c, ctx.user.id)).map(enrichClass)) }
  }
  if (path === 'classes' && method === 'POST') {
    requireTeacher()
    const name = cleanClassName(body.name)
    if (!name) throw createError({ statusCode: 400, statusMessage: 'Nom de classe requis (2 caractères minimum).' })
    const created = await createClass(c, ctx.user.id, name)
    await audit(c, ctx.user.id, actorRole, 'class.create', 'class', String(created.id), { name })
    return { class: await enrichClass(created) }
  }
  const classMatch = path.match(/^classes\/(\d+)$/)
  if (classMatch && (method === 'PATCH' || method === 'DELETE')) {
    requireTeacher()
    const classId = Number(classMatch[1])
    if (!await getClassForOwner(c, ctx.user.id, classId))
      throw createError({ statusCode: 404, statusMessage: 'Classe introuvable.' })
    if (method === 'DELETE') {
      for (const session of await listClassSessions(c, classId))
        if (session.status === 'active') { await updateClassSession(c, session.id, { status: 'inactive', deactivatedAt: new Date() }); closeVoiceRoom(session.id) }
      await updateClassForOwner(c, ctx.user.id, classId, { deletedAt: new Date() })
      await audit(c, ctx.user.id, actorRole, 'class.delete', 'class', String(classId))
      return { deleted: true }
    }
    const name = cleanClassName(body.name)
    if (!name) throw createError({ statusCode: 400, statusMessage: 'Nom de classe requis (2 caractères minimum).' })
    const updated = await updateClassForOwner(c, ctx.user.id, classId, { name })
    await audit(c, ctx.user.id, actorRole, 'class.rename', 'class', String(classId), { name })
    return { class: await enrichClass(updated) }
  }
  // Génération / rotation du code : l'ancienne session est désactivée,
  // le nouveau code n'est renvoyé qu'ici, une seule fois.
  const sessionCreateMatch = path.match(/^classes\/(\d+)\/session$/)
  if (sessionCreateMatch && method === 'POST') {
    requireTeacher()
    const classId = Number(sessionCreateMatch[1])
    const cl = await getClassForOwner(c, ctx.user.id, classId)
    if (!cl) throw createError({ statusCode: 404, statusMessage: 'Classe introuvable.' })
    const durationHours = classSessionDurationHours(body.durationHours)
    // Rotation : l'ancienne session (et son canal vocal) se ferme.
    for (const old of await listClassSessions(c, classId)) if (old.status === 'active') closeVoiceRoom(old.id)
    const code = generateClassSessionCode()
    const session = await createClassSession(c, classId, ctx.user.id, hashClassSessionCode(code),
      normalizeClassSessionCode(code).slice(-4), new Date(Date.now() + durationHours * 3600_000))
    await audit(c, ctx.user.id, actorRole, 'class.session.create', 'class_session', String(session.id), { classId, durationHours })
    return { code, session: { ...session, status: 'active' }, class: await enrichClass(cl) }
  }
  const sessionToggleMatch = path.match(/^classes\/(\d+)\/session\/(\d+)\/(activate|deactivate)$/)
  if (sessionToggleMatch && method === 'POST') {
    requireTeacher()
    const classId = Number(sessionToggleMatch[1]); const sessionId = Number(sessionToggleMatch[2])
    if (!await getClassForOwner(c, ctx.user.id, classId))
      throw createError({ statusCode: 404, statusMessage: 'Classe introuvable.' })
    const session = await getClassSessionById(c, sessionId)
    if (!session || Number(session.classId) !== classId)
      throw createError({ statusCode: 404, statusMessage: 'Session introuvable.' })
    const activate = sessionToggleMatch[3] === 'activate'
    // Réactivation d'une session expirée : nouvelle échéance, même code.
    const durationHours = classSessionDurationHours(body.durationHours)
    const updated = await updateClassSession(c, sessionId, activate
      ? { status: 'active', activatedAt: new Date(), deactivatedAt: null,
          expiresAt: isClassSessionActive(session) ? new Date(session.expiresAt) : new Date(Date.now() + durationHours * 3600_000) }
      : { status: 'inactive', deactivatedAt: new Date() })
    if (!activate) closeVoiceRoom(sessionId)
    await audit(c, ctx.user.id, actorRole, activate ? 'class.session.activate' : 'class.session.deactivate', 'class_session', String(sessionId), { classId })
    return { session: { ...updated, status: classSessionStatus(updated) } }
  }
  if (path === 'class-projects' && method === 'GET') {
    requireTeacher()
    const [teacherClasses, classProjects] = await Promise.all([listClasses(c, ctx.user.id), listTeacherClassProjects(c, ctx.user.id)])
    return { groups: teacherClasses.map(cl => ({
      class: { id: cl.id, name: cl.name },
      projects: classProjects.filter(p => Number(p.classId) === Number(cl.id)).map(p => ({
        id: p.id, name: p.name, authorDisplayName: p.authorDisplayName, classId: p.classId,
        classSessionId: p.classSessionId, createdAt: p.createdAt, updatedAt: p.updatedAt,
        blockCount: decodeCloudProject(p.blocks, p.name).blocks.length,
      })),
    })) }
  }
  const classProjectMatch = path.match(/^class-projects\/(\d+)$/)
  if (classProjectMatch && method === 'GET') {
    requireTeacher()
    const project = await getTeacherClassProject(c, ctx.user.id, Number(classProjectMatch[1]))
    if (!project) throw createError({ statusCode: 404, statusMessage: 'Projet de classe introuvable.' })
    await audit(c, ctx.user.id, actorRole, 'class.project.view', 'project', String(project.id), { classId: project.classId })
    const { blocks: _blocks, ...safe } = project
    return { project: safe, content: decodeCloudProject(project.blocks, project.name), readOnly: true }
  }
  // Participant : rejoindre / quitter / état de la session à
  // plusieurs. Ouvert à tout compte connecté quel que soit son plan
  // (Découverte, Maker, Classe & Pro, propriétaire — décision
  // Nicolas 2026-12-18) ; le code, son expiration, l'activation et
  // la propre classe sont vérifiés serveur (classSessionJoinDecision).
  // Créer ses classes reste réservé à Classe & Pro (requireTeacher).
  if (path === 'class-session' && method === 'GET') return { participation: publicParticipation }
  if (path === 'class-session/join' && method === 'POST') {
    if (!classesFlagOn)
      throw createError({ statusCode: 403, statusMessage: 'Les sessions de classe sont temporairement désactivées par l’administration (feature flag classes_beta).', data: { code: 'FEATURE_FLAG' } })
    if (!recordJoinAttempt(ctx.user.id))
      throw createError({ statusCode: 429, statusMessage: 'Trop de tentatives de code : réessayez dans quelques minutes.', data: { code: 'CLASS_JOIN_RATE_LIMIT' } })
    if (!isClassSessionCodeFormat(body.code))
      throw createError({ statusCode: 400, statusMessage: 'Code invalide : saisissez les 12 caractères fournis par votre enseignant (ex. ABCD-EFGH-JKLM).', data: { code: 'CLASS_CODE_INVALID' } })
    const session = await getClassSessionByCodeHash(c, hashClassSessionCode(body.code))
    if (!session)
      throw createError({ statusCode: 404, statusMessage: 'Code invalide : aucune session ne correspond à ce code. Vérifiez-le auprès de votre enseignant.', data: { code: 'CLASS_CODE_INVALID' } })
    const joinDecision = classSessionJoinDecision({
      planCode: plan.code, isOwner,
      isOwnClass: Number(session.classOwnerUserId) === Number(ctx.user.id),
      sessionStatus: classSessionStatus(session),
    })
    if (!joinDecision.allowed && joinDecision.reason === 'CLASS_OWN_SESSION')
      throw createError({ statusCode: 409, statusMessage: 'Vous êtes l’enseignant de cette classe : vos élèves rejoignent la session avec ce code.', data: { code: 'CLASS_OWN_SESSION' } })
    if (!joinDecision.allowed && joinDecision.reason === 'CLASS_SESSION_INACTIVE')
      throw createError({ statusCode: 409, statusMessage: 'Cette session est désactivée par l’enseignant. Vos projets existants sont conservés.', data: { code: 'CLASS_SESSION_INACTIVE' } })
    if (!joinDecision.allowed && joinDecision.reason === 'CLASS_SESSION_EXPIRED')
      throw createError({ statusCode: 410, statusMessage: 'Cette session a expiré. Demandez un nouveau code à votre enseignant ; vos projets existants sont conservés.', data: { code: 'CLASS_SESSION_EXPIRED' } })
    await joinClassSession(c, session.id, session.classId, ctx.user.id)
    clearJoinAttempts(ctx.user.id)
    await audit(c, ctx.user.id, actorRole, 'class.session.join', 'class_session', String(session.id), { classId: session.classId })
    const joined = await getCurrentParticipation(c, ctx.user.id)
    return { participation: joined ? { id: joined.id, sessionId: joined.sessionId, classId: joined.classId, className: joined.className, teacherDisplayName: joined.teacherDisplayName, status: 'active', expiresAt: joined.expiresAt, joinedAt: joined.joinedAt, projectCount: joined.projectCount, maxSessionProjects: CLASS_SESSION_MAX_PROJECTS_PER_STUDENT } : null }
  }
  if (path === 'class-session' && method === 'DELETE') {
    const left = await leaveClassSession(c, ctx.user.id)
    if (left) await audit(c, ctx.user.id, actorRole, 'class.session.leave', 'class_session', String(left.sessionId), { classId: left.classId })
    return { left: !!left, participation: null }
  }

  // ---- Canal vocal de classe (SPEC-82 / ADR-0039) ----
  // Strictement optionnel : ces routes ne sont appelées que depuis la
  // fenêtre vocale ouverte explicitement ; rejoindre la session ne
  // demande jamais le micro et quitter le vocal ne quitte pas la
  // session. Accès revérifié serveur à chaque jonction : enseignant
  // de la classe ou élève ayant rejoint, session active uniquement.
  // Le serveur relaie présence + signalisation WebRTC, jamais l'audio,
  // et rien n'est enregistré.
  const voiceRefusal = (reason: string) => {
    const messages: Record<string, [number, string]> = {
      VOICE_NO_SESSION: [403, 'Aucune session de classe active : rejoignez d’abord une session avec le code de votre enseignant, puis ouvrez le canal vocal si vous le souhaitez.'],
      VOICE_NOT_PARTICIPANT: [403, 'Canal vocal réservé à l’enseignant et aux élèves ayant rejoint cette session.'],
      VOICE_SESSION_INACTIVE: [409, 'Cette session est désactivée par l’enseignant : le canal vocal est fermé.'],
      VOICE_SESSION_EXPIRED: [410, 'Cette session a expiré : le canal vocal est fermé. Demandez un nouveau code à votre enseignant.'],
    }
    const [statusCode, statusMessage] = messages[reason] ?? [403, 'Canal vocal indisponible.']
    return createError({ statusCode, statusMessage, data: { code: reason } })
  }
  const resolveVoiceAccess = async (rawSessionId: unknown) => {
    if (!classesFlagOn)
      throw createError({ statusCode: 403, statusMessage: 'Les sessions de classe sont temporairement désactivées par l’administration (feature flag classes_beta).', data: { code: 'FEATURE_FLAG' } })
    const requestedId = Number(rawSessionId) || null
    // Élève : sa participation courante fait foi (jamais un id arbitraire).
    const isJoinedStudent = !!participation && (!requestedId || Number(participation.sessionId) === requestedId)
    const sessionId = requestedId ?? (participation ? Number(participation.sessionId) : null)
    if (!sessionId) throw voiceRefusal('VOICE_NO_SESSION')
    const session = await getClassSessionById(c, sessionId)
    if (!session) throw voiceRefusal('VOICE_NO_SESSION')
    const ownClass = await getClassForOwner(c, ctx.user.id, Number(session.classId))
    const decision = voiceAccessDecision({
      session, isTeacherOfClass: !!ownClass,
      isJoinedStudent: isJoinedStudent && Number(participation!.sessionId) === sessionId,
    })
    if (!decision.allowed) throw voiceRefusal(decision.reason)
    return {
      session, sessionId, role: decision.role,
      classId: Number(session.classId),
      className: ownClass?.name ?? participation?.className ?? 'Classe',
    }
  }
  const iceConfig = { stunUrls: c.voiceStunUrls || undefined, turnUrls: c.voiceTurnUrls, turnUsername: c.voiceTurnUsername, turnCredential: c.voiceTurnCredential }
  if (path === 'class-session/voice/info' && method === 'GET') {
    const access = await resolveVoiceAccess(getQuery(event).sessionId)
    return { className: access.className, turnConfigured: voiceTurnConfigured(iceConfig) }
  }
  if (path === 'class-session/voice/join' && method === 'POST') {
    const access = await resolveVoiceAccess(body.sessionId)
    const joined = joinVoiceRoom({
      sessionId: access.sessionId, classId: access.classId, className: access.className,
      userId: ctx.user.id, displayName: ctx.user.displayName || 'Participant',
      role: access.role, listenOnly: !!body.listenOnly,
    })
    if (!joined.ok)
      throw createError({ statusCode: 409, statusMessage: 'Canal vocal complet pour cette session : réessayez quand un participant l’aura quitté. La session de classe reste ouverte.', data: { code: joined.reason } })
    await audit(c, ctx.user.id, actorRole, 'class.voice.join', 'class_session', String(access.sessionId), { classId: access.classId, role: access.role, listenOnly: !!body.listenOnly })
    return {
      peer: publicVoicePeer(joined.peer), participants: voiceRoster(access.sessionId),
      sessionId: access.sessionId, classId: access.classId, className: access.className,
      role: access.role, iceServers: voiceIceServers(iceConfig), turnConfigured: voiceTurnConfigured(iceConfig),
    }
  }
  // Flux présence + signalisation (SSE, cookies de session same-origin).
  // Le pair doit appartenir au compte connecté ; session revérifiée à
  // chaque battement de cœur, canal fermé si elle se termine.
  if (path === 'class-session/voice/events' && method === 'GET') {
    const peerId = String(getQuery(event).peerId ?? '')
    const peer = getVoicePeer(peerId)
    if (!peer || Number(peer.userId) !== Number(ctx.user.id))
      throw createError({ statusCode: 403, statusMessage: 'Canal vocal : jonction requise avant le flux de présence.', data: { code: 'VOICE_NOT_JOINED' } })
    const stream = createEventStream(event)
    peer.send = (eventName, data) => { stream.push({ event: eventName, data: JSON.stringify(data) }).catch(() => {}) }
    peer.send('welcome', { peer: publicVoicePeer(peer), participants: voiceRoster(peer.sessionId) })
    const heartbeat = setInterval(async () => {
      try {
        const session = await getClassSessionById(c, peer.sessionId)
        if (!session || !isClassSessionActive(session)) { closeVoiceRoom(peer.sessionId); await stream.close(); return }
        peer.lastSeenAt = Date.now()
        peer.send?.('ping', { at: Date.now() })
      } catch { /* le prochain battement réessaiera */ }
    }, 25_000)
    stream.onClosed(() => {
      clearInterval(heartbeat)
      // Fermeture de la fenêtre vocale = départ du vocal uniquement.
      if (getVoicePeer(peerId)?.send === peer.send) leaveVoiceRoom(peerId)
    })
    return stream.send()
  }
  if (path === 'class-session/voice/signal' && method === 'POST') {
    const from = getVoicePeer(String(body.peerId ?? ''))
    if (!from || Number(from.userId) !== Number(ctx.user.id))
      throw createError({ statusCode: 403, statusMessage: 'Canal vocal : pair inconnu ou expiré, rouvrez le canal.', data: { code: 'VOICE_NOT_JOINED' } })
    const signal = cleanVoiceSignal(body)
    if (!signal) throw createError({ statusCode: 400, statusMessage: 'Signal WebRTC invalide.', data: { code: 'VOICE_SIGNAL_INVALID' } })
    const relayed = relayVoiceSignal(from.peerId, String(body.to ?? ''), signal.type, signal.payload)
    return { relayed }
  }
  if (path === 'class-session/voice/state' && method === 'POST') {
    const peer = getVoicePeer(String(body.peerId ?? ''))
    if (!peer || Number(peer.userId) !== Number(ctx.user.id))
      throw createError({ statusCode: 403, statusMessage: 'Canal vocal : pair inconnu ou expiré, rouvrez le canal.', data: { code: 'VOICE_NOT_JOINED' } })
    updateVoicePeerState(peer.peerId, { muted: typeof body.muted === 'boolean' ? body.muted : undefined, speaking: typeof body.speaking === 'boolean' ? body.speaking : undefined })
    return { ok: true }
  }
  if (path === 'class-session/voice/leave' && method === 'POST') {
    const peer = getVoicePeer(String(body.peerId ?? ''))
    if (peer && Number(peer.userId) === Number(ctx.user.id)) {
      leaveVoiceRoom(peer.peerId)
      await audit(c, ctx.user.id, actorRole, 'class.voice.leave', 'class_session', String(peer.sessionId), { classId: peer.classId })
    }
    // Quitter le vocal ne quitte jamais la session de classe.
    return { left: true, participation: publicParticipation }
  }
  if (path === 'export' && method === 'GET') {
    return { exportedAt: new Date().toISOString(), user: ctx.user, projects: await listProjects(c, ctx.user.id), classSession: publicParticipation, subscription: sub, invoices: (await listInvoices(c, ctx.user.id)).map(clientInvoice) }
  }
  throw createError({ statusCode: 404, statusMessage: 'Route dashboard inconnue.' })
})
