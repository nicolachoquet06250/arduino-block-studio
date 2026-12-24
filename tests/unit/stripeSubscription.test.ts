import { afterEach, expect, it, vi } from 'vitest'
import type { SaasConfig } from '../../server/utils/saasConfig'
import { ensureUserWithStatus, getSubscription, getUserById, listInvoices, listPlans } from '../../server/utils/store'
import { reconcileSubscription, scheduleDiscovery, syncSubscription } from '../../server/utils/stripeSubscription'

afterEach(() => vi.unstubAllGlobals())

it('UNIT-SAAS-SYNC-01: restaurer un essai annuel Stripe avec une seule facture à zéro', async () => {
  const c = { authDevMode: true, databaseUrl: '', ownerEmail: '', stripePriceClasseYearly: 'price_annuel' } as SaasConfig
  const { user } = await ensureUserWithStatus(c, 'sync-test', 'sync@exemple.fr', 'Test')
  user.stripeCustomerId = 'cus_test'
  const metadata = { user_id: String(user.id), trial_days: '14', price_cents_ttc: '18240', billing_period: 'annuel', plan_code: 'classe_pro' }
  const subscription = {
    id: 'sub_test', customer: 'cus_test', metadata, status: 'trialing', trial_end: 1900000000,
    items: { data: [{ price: { id: 'price_annuel' } }] },
    latest_invoice: { id: 'in_test', customer: 'cus_test', status: 'paid', amount_paid: 0, subtotal: 0, total: 0, billing_reason: 'subscription_create' },
  }
  const session = { customer: 'cus_test', mode: 'subscription', status: 'complete', metadata, subscription }
  const api = vi.fn()
  vi.stubGlobal('fetch', api)
  vi.stubGlobal('createError', (options: object) => Object.assign(new Error(), options))
  const before = await getSubscription(c, user.id)
  for (const invalid of [
    { ...session, customer: 'cus_other' }, { ...session, status: 'open' },
    { ...session, subscription: { ...subscription, status: 'incomplete' } },
    { ...session, subscription: { ...subscription, metadata: { user_id: 'other' } } },
    { ...session, subscription: { ...subscription, items: { data: [] } } },
  ]) {
    api.mockResolvedValueOnce(Response.json(invalid))
    await expect(reconcileSubscription(c, user, 'cs_test_example')).rejects.toMatchObject({ statusCode: 409 })
  }
  expect(await getSubscription(c, user.id)).toEqual(before)
  api.mockResolvedValueOnce(Response.json(session))
  const result = await reconcileSubscription(c, user, 'cs_test_example')
  expect(result).toMatchObject({ period: 'annuel', trial: true, invoice: 'issued', free: true, grossCents: 18240, discountLabel: 'Essai offert' })
  const sub = await getSubscription(c, user.id)
  expect(sub).toMatchObject({ status: 'essai', billingPeriod: 'annuel', planId: (await listPlans(c)).find(p => p.code === 'classe_pro')!.id })
  expect((await getUserById(c, user.id))?.trialConsumedAt).toBeTruthy()
  api.mockResolvedValueOnce(Response.json({ data: [subscription] }))
  expect(await reconcileSubscription(c, user)).toEqual(result)
  expect((await getSubscription(c, user.id))?.id).toBe(sub?.id)
  expect(await listInvoices(c, user.id)).toMatchObject([{ grossCents: 18240, amountCents: 0, paidAt: null, discountLabel: 'Essai offert' }])
  expect(api.mock.calls.every(([, options]) => options.method === 'GET')).toBe(true)
})

it('UNIT-SAAS-SYNC-02: conserver les droits jusqu’à échéance puis revenir à Découverte', async () => {
  const c = { authDevMode: true, databaseUrl: '', ownerEmail: '', stripePriceClasseYearly: 'price_annuel' } as SaasConfig
  const plans = await listPlans(c)
  const free = plans.find(p => p.code === 'decouverte')!.id
  const paid = plans.find(p => p.code === 'classe_pro')!.id
  const api = vi.fn()
  vi.stubGlobal('fetch', api)
  vi.stubGlobal('createError', (args: object) => args)
  for (const status of ['active', 'trialing']) {
    const { user } = await ensureUserWithStatus(c, status, status + '@exemple.fr', 'Test')
    user.stripeCustomerId = 'cus_' + status
    const end = Math.floor(Date.now() / 1000) + 3600
    const live = {
      id: 'sub_' + status, customer: user.stripeCustomerId, status, metadata: { user_id: String(user.id) },
      trial_end: status === 'trialing' ? end : null,
      items: { data: [{ price: { id: 'price_annuel' }, current_period_end: status === 'active' ? end : end + 100 }] },
    }
    const sub = await syncSubscription(c, plans, live, user)
    api.mockResolvedValueOnce(Response.json({ ...live, customer: 'cus_other' }))
    await expect(scheduleDiscovery(c, user, sub, plans)).rejects.toMatchObject({ statusCode: 409 })
    expect((await getSubscription(c, user.id))?.cancelAt).toBeNull()
    const scheduled = { ...live, cancel_at_period_end: true, canceled_at: end - 3600 }
    api.mockResolvedValueOnce(Response.json(live)).mockResolvedValueOnce(Response.json(scheduled))
    await scheduleDiscovery(c, user, sub, plans)
    expect(api.mock.calls.at(-1)![1]).toMatchObject({ method: 'POST', body: 'cancel_at_period_end=true' })
    expect(await getSubscription(c, user.id)).toMatchObject({ planId: paid, cancelAt: new Date(end * 1000).toISOString() })
    vi.useFakeTimers()
    try {
      vi.setSystemTime(end * 1000)
      expect(await getSubscription(c, user.id)).toMatchObject({ planId: free, status: 'annule' })
    } finally { vi.useRealTimers() }
    const ended = { ...live, status: 'canceled' }
    api.mockResolvedValueOnce(Response.json({ data: [] })).mockResolvedValueOnce(Response.json(ended))
    expect(await reconcileSubscription(c, user)).toMatchObject({ plan: 'Découverte' })
    await syncSubscription(c, plans, live, user)
    expect(await getSubscription(c, user.id)).toMatchObject({ planId: free, status: 'annule' })
    if (status === 'trialing') expect((await getUserById(c, user.id))?.trialConsumedAt).toBeTruthy()
    await syncSubscription(c, plans, { ...live, id: live.id + '_new' }, user)
    await syncSubscription(c, plans, ended, user)
    expect(await getSubscription(c, user.id)).toMatchObject({ planId: paid, stripeSubscriptionId: live.id + '_new' })
  }
})
