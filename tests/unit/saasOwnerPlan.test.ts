import { describe, expect, it } from 'vitest'
import type { SaasConfig } from '../../server/utils/saasConfig'
import { ensureUser, getSubscription, isOwnerAdminRow, listPlans, listSubscriptions, upsertSubscription } from '../../server/utils/store'
import { dbBoolean, effectivePlan, planAllowsClasses, planByCode } from '../../shared/saas/plans'

// UNIT-SAAS-20..26 : propriétaire = plan max interne gratuit, sans limites.
const config = (ownerEmail: string) => ({ authDevMode: true, databaseUrl: '', ownerEmail } as SaasConfig)

describe('plan propriétaire interne gratuit', () => {
  it('le propriétaire reçoit Classe & Pro interne gratuit, idempotent', async () => {
    const c = config('boss@exemple.fr')
    const user = await ensureUser(c, 'sub-boss', 'Boss@exemple.fr', 'Boss')
    const plans = await listPlans(c)
    const sub = await getSubscription(c, user.id)
    expect(plans.find(p => p.id === sub?.planId)?.code).toBe('classe_pro')
    expect(sub?.billingPeriod).toBe('interne')
    expect(sub?.stripeSubscriptionId ?? null).toBeNull()
    await ensureUser(c, 'sub-boss', 'boss@exemple.fr', 'Boss')
    const subs = (await listSubscriptions(c)).filter(s => s.userId === user.id)
    expect(subs).toHaveLength(1)
    expect(subs[0]!.billingPeriod).toBe('interne')
  })
  it('un non-propriétaire ne reçoit pas le plan interne', async () => {
    const c = config('boss@exemple.fr')
    const user = await ensureUser(c, 'sub-client', 'client@exemple.fr', 'Client')
    const sub = await getSubscription(c, user.id)
    expect(sub?.billingPeriod).not.toBe('interne')
  })
  it('un abonnement Stripe existant du propriétaire n’est pas écrasé', async () => {
    const c = config('boss2@exemple.fr')
    const user = await ensureUser(c, 'sub-boss2', 'boss2@exemple.fr', 'Boss2')
    const plans = await listPlans(c)
    const maker = plans.find(p => p.code === 'maker')!
    await upsertSubscription(c, user.id, maker.id, { stripeSubscriptionId: 'sub_test_owner', status: 'actif', billingPeriod: 'mensuel' })
    await ensureUser(c, 'sub-boss2', 'boss2@exemple.fr', 'Boss2')
    const sub = await getSubscription(c, user.id)
    expect(sub?.stripeSubscriptionId).toBe('sub_test_owner')
    expect(sub?.planId).toBe(maker.id)
  })

  it('propriétaire déjà en Découverte en base : bascule en Classe & Pro interne à la connexion suivante', async () => {
    // Compte créé avant reconnaissance propriétaire (secret absent/différent) :
    // abonnement Découverte actif, comme en production MySQL.
    const before = config('')
    const user = await ensureUser(before, 'sub-boss3', 'boss3@exemple.fr', 'Boss3')
    const plans = await listPlans(before)
    const decouverte = plans.find(p => p.code === 'decouverte')!
    await upsertSubscription(before, user.id, decouverte.id, { status: 'actif', billingPeriod: null, stripeSubscriptionId: null })
    expect((await getSubscription(before, user.id))?.planId).toBe(decouverte.id)
    // Connexion suivante, secret avec espaces et casse différente : bascule.
    const after = config('  Boss3@Exemple.fr\n')
    await ensureUser(after, 'sub-boss3', 'boss3@exemple.fr', 'Boss3')
    const sub = await getSubscription(after, user.id)
    expect(plans.find(p => p.id === sub?.planId)?.code).toBe('classe_pro')
    expect(sub?.billingPeriod).toBe('interne')
    expect((await listSubscriptions(after)).filter(x => x.userId === user.id)).toHaveLength(1)
  })
  it('propriétaire déjà désigné en base (isOwner) : plan interne même si le secret email diffère', async () => {
    const c = config('autre@exemple.fr')
    const user = await ensureUser(c, 'dev-nicolas', 'nicolas@exemple.fr', 'Nicolas Choquet')
    const plans = await listPlans(c)
    const sub = await getSubscription(c, user.id)
    expect(plans.find(p => p.id === sub?.planId)?.code).toBe('classe_pro')
    expect(sub?.billingPeriod).toBe('interne')
  })
  it('non-propriétaire déjà en Découverte : inchangé', async () => {
    const c = config('boss@exemple.fr')
    const user = await ensureUser(c, 'sub-client2', 'client2@exemple.fr', 'Client2')
    const plans = await listPlans(c)
    const decouverte = plans.find(p => p.code === 'decouverte')!
    await upsertSubscription(c, user.id, decouverte.id, { status: 'actif', billingPeriod: null, stripeSubscriptionId: null })
    await ensureUser(c, 'sub-client2', 'client2@exemple.fr', 'Client2')
    const sub = await getSubscription(c, user.id)
    expect(sub?.planId).toBe(decouverte.id)
    expect(sub?.billingPeriod).not.toBe('interne')
  })

  it('onglet Ma classe : Découverte et Maker sans, Classe & Pro et propriétaire avec', () => {
    expect(planAllowsClasses(planByCode('decouverte'))).toBe(false)
    expect(planAllowsClasses(planByCode('maker'))).toBe(false)
    expect(planAllowsClasses(planByCode('classe_pro'))).toBe(true)
    // Plan propriétaire interne servi par /api/me (classesEnabled forcé).
    expect(planAllowsClasses({ ...planByCode('classe_pro'), classesEnabled: true })).toBe(true)
    expect(planAllowsClasses(null)).toBe(false)
    expect(planAllowsClasses(undefined)).toBe(false)
    // Type driver MySQL : 1 / '1' valent vrai, 0 / '0' faux.
    expect(planAllowsClasses({ classesEnabled: 1 })).toBe(true)
    expect(planAllowsClasses({ classesEnabled: '1' })).toBe(true)
    expect(planAllowsClasses({ classesEnabled: 0 })).toBe(false)
  })

  it('reconnaissance propriétaire indépendante du type driver de is_owner', () => {
    // Ligne production : role proprietaire, is_owner=1, revoked_at NULL.
    expect(isOwnerAdminRow({ role: 'proprietaire', isOwner: 1, revokedAt: null })).toBe(true)
    expect(isOwnerAdminRow({ role: 'proprietaire', isOwner: '1', revokedAt: null })).toBe(true)
    expect(isOwnerAdminRow({ role: 'proprietaire', isOwner: Buffer.from([1]), revokedAt: null })).toBe(true)
    expect(isOwnerAdminRow({ role: 'super_admin', isOwner: true, revokedAt: null })).toBe(true)
    expect(isOwnerAdminRow({ role: 'super_admin', isOwner: 0, revokedAt: null })).toBe(false)
    expect(isOwnerAdminRow({ role: 'proprietaire', isOwner: 1, revokedAt: new Date() })).toBe(false)
    expect(isOwnerAdminRow(null)).toBe(false)
    expect(dbBoolean(1n)).toBe(true)
    expect(dbBoolean('0')).toBe(false)
  })

  it('plan de session : propriétaire en Classe & Pro même si abonnement brut Découverte', async () => {
    const c = config('boss@exemple.fr')
    const plans = await listPlans(c)
    const decouverte = plans.find(p => p.code === 'decouverte')!
    // Sous-titre dashboard (session.plan.name) : jamais Découverte pour lui.
    expect(effectivePlan(plans, { planId: decouverte.id }, true)).toEqual({ code: 'classe_pro', name: 'Classe & Pro' })
    expect(effectivePlan(plans, { planId: String(decouverte.id) }, false).code).toBe('decouverte')
    expect(effectivePlan(plans, null, false).code).toBe('decouverte')
  })

  it('propriétaire en Découverte avec identifiant Stripe résiduel : bascule interne', async () => {
    const c = config('boss4@exemple.fr')
    const user = await ensureUser(c, 'sub-boss4', 'boss4@exemple.fr', 'Boss4')
    const plans = await listPlans(c)
    const decouverte = plans.find(p => p.code === 'decouverte')!
    await upsertSubscription(c, user.id, decouverte.id, { status: 'actif', billingPeriod: 'mensuel', stripeSubscriptionId: 'sub_residuel' })
    await ensureUser(c, 'sub-boss4', 'boss4@exemple.fr', 'Boss4')
    const sub = await getSubscription(c, user.id)
    expect(plans.find(p => p.id === sub?.planId)?.code).toBe('classe_pro')
    expect(sub?.billingPeriod).toBe('interne')
    expect(sub?.stripeSubscriptionId ?? null).toBeNull()
  })
})
