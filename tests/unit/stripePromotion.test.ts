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
