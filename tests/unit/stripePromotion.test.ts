import { promoUseDecision, promoStatus } from '../../shared/saas/promoCode'
import { createPromo, getPromoById } from '../../server/utils/store'
import { checkPromoUsage, listPromosWithUsage, syncCheckoutPromos } from '../../server/utils/stripePromoUsage'
import { afterEach, expect, it, vi } from 'vitest'
import { createStripePromotion } from '../../server/utils/stripe'
import type { SaasConfig } from '../../server/utils/saasConfig'

afterEach(() => { vi.unstubAllGlobals() })

it('UNIT-SAAS-PROMO-05: création Stripe d’un code assigné ou global avec promotion imbriquée', async () => {
  const config = { authDevMode: false, stripeSecretKey: 'factice' } as SaasConfig
  for (const assigned of [true, false]) {
    const api = vi.fn()
      .mockResolvedValueOnce(Response.json({ id: 'coupon_test' }))
      .mockResolvedValueOnce(Response.json({ id: 'promo_test', active: true }))
    vi.stubGlobal('fetch', api)
    const input = assigned
      ? { code: 'GRATUIT100', percentOff: 100, amountOffCents: null, maxRedemptions: 1, expiresAt: null, assignedUserId: 3, customerId: 'cus_test' }
      : { code: 'GLOBAL5', percentOff: null, amountOffCents: 500, maxRedemptions: null, expiresAt: new Date('2030-01-01T00:00:00Z') }
    expect(await createStripePromotion(config, input)).toEqual({ couponId: 'coupon_test', promotionCodeId: 'promo_test', active: true })
    expect(api.mock.calls.map(([url]) => url)).toEqual(['https://api.stripe.com/v1/coupons', 'https://api.stripe.com/v1/promotion_codes'])
    const [coupon, promotion] = api.mock.calls.map(([, options]) => Object.fromEntries(new URLSearchParams(options.body)))
    expect(coupon).toMatchObject(assigned ? { percent_off: '100' } : { amount_off: '500', currency: 'eur' })
    expect(promotion).toEqual({
      'promotion[type]': 'coupon', 'promotion[coupon]': 'coupon_test', code: input.code,
      ...(assigned
        ? { customer: 'cus_test', max_redemptions: '1', 'metadata[assigned_user_id]': '3' }
        : { expires_at: '1893456000', 'metadata[scope]': 'global' }),
    })
  }
})

const config = { authDevMode: true, databaseUrl: '', stripeSecretKey: 'factice' } as SaasConfig

it('UNIT-SAAS-PROMO-06: utilisation dès l’essai et rejeu du paiement sans double comptage', async () => {
  const id = 'promo_trial'
  const promo = await createPromo(config, 1, { code: 'ESSAI', maxRedemptions: 1, stripePromotionCodeId: id, stripeActive: true })
  const api = vi.fn()
  for (const count of [1, 1, 0]) api.mockResolvedValueOnce(Response.json({ id, times_redeemed: count, active: !count }))
  vi.stubGlobal('fetch', api)
  const discounts = [{ promotion_code: id }, { promotion_code: { id } }]
  await syncCheckoutPromos(config, discounts)
  await syncCheckoutPromos(config, discounts)
  await syncCheckoutPromos(config, discounts)
  expect(api).toHaveBeenCalledTimes(3)
  const row = await getPromoById(config, promo.id)
  expect(row).toMatchObject({ timesRedeemed: 1, stripeActive: false })
  expect(promoStatus(row!)).toBe('epuise')
  expect(promoUseDecision(row, 1)).toMatchObject({ allowed: false, reason: 'PROMO_EXHAUSTED' })
})

it('UNIT-SAAS-PROMO-07: rattrapage paginé des promotions épuisées et conservation en cas de panne', async () => {
  const id = 'promo_history'
  const promo = await createPromo(config, 1, { code: 'HISTO', maxRedemptions: 1, stripePromotionCodeId: id, stripeActive: true })
  const api = vi.fn()
    .mockResolvedValueOnce(Response.json({ data: [{ id: 'promo_other', code: 'HISTO', times_redeemed: 9 }], has_more: true }))
    .mockResolvedValueOnce(Response.json({ data: [{ id, times_redeemed: 1, active: false }], has_more: false }))
    .mockRejectedValueOnce(new Error('offline'))
  vi.stubGlobal('fetch', api)
  const list = async () => (await listPromosWithUsage(config)).find(p => p.id === promo.id)
  expect(await list()).toMatchObject({ timesRedeemed: 1, stripeActive: false })
  expect(api.mock.calls[1][0]).toMatch(/starting_after=promo_other$/)
  expect(await list()).toMatchObject({ timesRedeemed: 1, stripeSyncError: expect.stringContaining('non vérifié') })
})

it('UNIT-SAAS-PROMO-08: contrôle du quota Stripe dès la validation du code', async () => {
  const id = 'promo_check'
  const promo = await createPromo(config, 1, { code: 'QUOTA', maxRedemptions: 2, stripePromotionCodeId: id })
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(Response.json({ id: 'promo_other', times_redeemed: 8, active: false }))
    .mockResolvedValueOnce(Response.json({ id, times_redeemed: 2, active: false })))
  await expect(checkPromoUsage(config, promo)).rejects.toThrow()
  expect(promoUseDecision(await checkPromoUsage(config, promo), 1)).toMatchObject({ reason: 'PROMO_EXHAUSTED' })
})
