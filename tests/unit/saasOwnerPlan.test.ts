import { describe, expect, it } from 'vitest'
import type { SaasConfig } from '../../server/utils/saasConfig'
import { ensureUser, getSubscription, listPlans, listSubscriptions, upsertSubscription } from '../../server/utils/store'

// UNIT-SAAS-20..22 : propriétaire = plan max interne gratuit, sans limites.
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
})
