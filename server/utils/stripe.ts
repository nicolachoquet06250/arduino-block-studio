// Stripe Billing (SPEC-77) en REST sans SDK, comme Cognito au lot 2.
// Mode test attendu : clés sk_test_ par variables d'environnement.
// Aucune carte ne transite par l'application (Checkout + portail hébergés).
import { createHmac, timingSafeEqual } from 'node:crypto'
import { billingDisplayName, priceIdFor, type BillingPeriod, type PriceMap } from '#shared/saas/billing'
import type { PlanCode } from '#shared/saas/plans'
import { stripeConfigured, type SaasConfig } from './saasConfig'

export const priceMap = (c: SaasConfig): PriceMap => ({
  makerMonthly: c.stripePriceMakerMonthly, makerYearly: c.stripePriceMakerYearly,
  classeMonthly: c.stripePriceClasseMonthly, classeYearly: c.stripePriceClasseYearly,
})
export const billingDevMode = (c: SaasConfig) => c.authDevMode && !stripeConfigured(c)

function formEncode(data: Record<string, any>, prefix = ''): string[] {
  const out: string[] = []
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined || v === null) continue
    const key = prefix ? `${prefix}[${k}]` : k
    if (Array.isArray(v)) v.forEach((item, i) => out.push(...formEncode({ [String(i)]: item }, key)))
    else if (typeof v === 'object') out.push(...formEncode(v, key))
    else out.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`)
  }
  return out
}
export async function stripeApi(c: SaasConfig, path: string, data?: Record<string, any>): Promise<any> {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: data ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${c.stripeSecretKey}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: data ? formEncode(data).join('&') : undefined,
  })
  const json: any = await res.json().catch(() => ({}))
  if (!res.ok) throw createError({ statusCode: 502, statusMessage: `Stripe : ${json?.error?.message ?? res.status}` })
  return json
}
export async function ensureStripeCustomer(c: SaasConfig, user: any): Promise<string> {
  if (user.stripeCustomerId) return user.stripeCustomerId
  if (billingDevMode(c)) return `cus_dev_${user.id}`
  const customer = await stripeApi(c, 'customers', {
    email: user.email, name: billingDisplayName(user),
    metadata: { user_id: String(user.id), cognito_sub: user.cognitoSub },
  })
  return customer.id
}
export async function createCheckoutSession(c: SaasConfig, user: any, customerId: string, plan: PlanCode, period: BillingPeriod): Promise<string> {
  const origin = c.appOrigin || 'https://arduino-block-studio.nicolas-choquet.fr'
  if (billingDevMode(c))
    return `/paiement/succes?dev=1&plan=${plan}&period=${period}`
  const price = priceIdFor(priceMap(c), plan, period)
  const session = await stripeApi(c, 'checkout/sessions', {
    mode: 'subscription', customer: customerId,
    line_items: [{ price, quantity: 1 }],
    allow_promotion_codes: true,
    subscription_data: {
      ...(c.stripeTrialDays > 0 ? { trial_period_days: c.stripeTrialDays } : {}),
      metadata: { user_id: String(user.id), plan_code: plan, billing_period: period },
    },
    metadata: { user_id: String(user.id), plan_code: plan, billing_period: period },
    success_url: `${origin}/paiement/succes?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/paiement/annule`,
  })
  return session.url
}
export async function createPortalSession(c: SaasConfig, customerId: string): Promise<string> {
  const origin = c.appOrigin || 'https://arduino-block-studio.nicolas-choquet.fr'
  if (billingDevMode(c)) return '/dashboard?portail=dev'
  const session = await stripeApi(c, 'billing_portal/sessions', {
    customer: customerId, return_url: `${origin}/dashboard`,
  })
  return session.url
}
export async function createStripePromotion(c: SaasConfig, code: string, percentOff: number | null, amountOffCents: number | null, maxRedemptions: number | null) {
  if (billingDevMode(c)) return { couponId: `coupon_dev_${code}`, promotionCodeId: `promo_dev_${code}` }
  const coupon = await stripeApi(c, 'coupons', {
    duration: 'once',
    ...(percentOff ? { percent_off: percentOff } : { amount_off: amountOffCents, currency: 'eur' }),
  })
  const promo = await stripeApi(c, 'promotion_codes', {
    coupon: coupon.id, code, ...(maxRedemptions ? { max_redemptions: maxRedemptions } : {}),
  })
  return { couponId: coupon.id, promotionCodeId: promo.id }
}
// Vérification de signature webhook Stripe (t=...,v1=...) en HMAC SHA-256,
// tolérance 5 minutes, comparaison en temps constant.
export function verifyStripeSignature(payload: string, header: string, secret: string, toleranceSec = 300, nowSec = Math.floor(Date.now() / 1000)): boolean {
  if (!payload || !header || !secret) return false
  const parts = Object.fromEntries(header.split(',').map(p => p.split('=', 2) as [string, string]))
  const timestamp = Number(parts.t)
  if (!timestamp || Math.abs(nowSec - timestamp) > toleranceSec) return false
  const expected = createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest('hex')
  const given = parts.v1 ?? ''
  if (given.length !== expected.length) return false
  return timingSafeEqual(Buffer.from(given), Buffer.from(expected))
}
export function signStripePayloadForTest(payload: string, secret: string, timestamp: number): string {
  return `t=${timestamp},v1=${createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest('hex')}`
}
