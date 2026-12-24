// Stripe Billing (SPEC-77) en REST sans SDK, comme Cognito au lot 2.
// Mode test attendu : clés sk_test_ par variables d'environnement.
// Aucune carte ne transite par l'application (Checkout + portail hébergés).
import { linkStripeCustomer, reserveStripeCustomer } from './store'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { billingDisplayName, buildCheckoutPayload, buildSubscriptionUpdatePayload, estimateProrationCents, type BillingPeriod, type CheckoutPricing, type PriceMap } from '#shared/saas/billing'
import type { PlanCode } from '#shared/saas/plans'
import { normalizeStripePrices, stripeDashboardProductsUrl, stripeModeFromKey, type StripePriceOption } from '#shared/saas/pricing'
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
export async function stripeApi(c: SaasConfig, path: string, data?: Record<string, any>, options?: { idempotencyKey?: string, signal: AbortSignal, method?: 'DELETE' }): Promise<any> {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: options?.method ?? (data ? 'POST' : 'GET'),
    headers: {
      authorization: `Bearer ${c.stripeSecretKey}`, 'content-type': 'application/x-www-form-urlencoded',
      ...(options?.idempotencyKey && { 'Idempotency-Key': options.idempotencyKey }),
    },
    signal: options?.signal,
    body: data ? formEncode(data).join('&') : undefined,
  })
  const json: any = await res.json().catch(() => ({}))
  if (res.status === 402 && data?.payment_behavior === 'error_if_incomplete')
    throw createError({ statusCode: 402, statusMessage: 'Paiement du prorata non confirmé. Le plan reste inchangé. Vérifiez votre carte avant de réessayer.' })
  if (!res.ok) throw createError({ statusCode: 502, statusMessage: `Stripe : ${json?.error?.message ?? res.status}` })
  return json
}
export async function ensureStripeCustomer(c: SaasConfig, user: any): Promise<string> {
  const simulated = `cus_dev_${user.id}`
  if (user.stripeCustomerId && user.stripeCustomerId !== simulated) return user.stripeCustomerId
  if (billingDevMode(c)) return user.stripeCustomerId || linkStripeCustomer(c, user.id, simulated)
  // Même clé pour connexion, paiement, portail et promotion, y compris après un délai dépassé.
  const key = createHash('sha256').update(JSON.stringify([user.cognitoSub, user.id])).digest('hex')
  const reserved = await reserveStripeCustomer(c, user.id, JSON.stringify({
    email: user.email, name: billingDisplayName(user), preferred_locales: ['fr'], address: { country: 'FR' },
    metadata: { user_id: String(user.id), cognito_sub: user.cognitoSub },
  }))
  if (reserved.customerId) return reserved.customerId
  const customer = await stripeApi(c, 'customers', reserved.payload, {
    idempotencyKey: 'abs-customer-' + key, signal: AbortSignal.timeout(5000),
  })
  if (typeof customer?.id !== 'string' || !customer.id.startsWith('cus_'))
    throw new Error('Identifiant client Stripe absent')
  return linkStripeCustomer(c, user.id, customer.id)
}
export async function createCheckoutSession(c: SaasConfig, user: any, customerId: string, plan: PlanCode, period: BillingPeriod, pricing: CheckoutPricing, promotionCodeId?: string | null): Promise<{ url: string, sessionId: string }> {
  const origin = c.appOrigin || 'https://arduino-block-studio.nicolas-choquet.fr'
  if (billingDevMode(c))
    return { url: `/paiement/succes?dev=1&plan=${plan}&period=${period}`, sessionId: `cs_dev_${user.id}_${Date.now()}` }
  // Price ID sélectionné par le propriétaire en administration (ADR-0033),
  // secours environnement tant que rien n'est enregistré en base.
  const session = await stripeApi(c, 'checkout/sessions',
    buildCheckoutPayload({ customerId, userId: user.id, plan, period, pricing, origin, promotionCodeId }))
  return { url: session.url, sessionId: String(session.id ?? '') }
}
// Ne jamais utiliser implicitement le portail par défaut : il peut donner
// accès aux factures Stripe. Conserver la carte et la résiliation à échéance.
async function clientPortalConfig(c: SaasConfig): Promise<string> {
  const marker = 'abs_abby_only_v1'
  const safe = (config: any) => config?.id && config.active === true
    && config.metadata?.abs_portal === marker
    && config.features?.invoice_history?.enabled === false
    && config.features?.subscription_update?.enabled === false
    && config.features?.payment_method_update?.enabled === true
    && config.features?.subscription_cancel?.enabled === true
    && config.features.subscription_cancel.mode === 'at_period_end'
  let after = ''
  do {
    const page = await stripeApi(c, 'billing_portal/configurations?active=true&limit=100' + after)
    const existing = page.data.find(safe)
    if (existing) return existing.id
    after = page.has_more ? '&starting_after=' + encodeURIComponent(page.data.at(-1).id) : ''
  } while (after)
  const config = await stripeApi(c, 'billing_portal/configurations', {
    metadata: { abs_portal: marker },
    business_profile: { headline: 'Gérez votre abonnement ArduinoBlock Studio' },
    features: {
      invoice_history: { enabled: false },
      subscription_update: { enabled: false },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: 'at_period_end' },
    },
  }, { idempotencyKey: marker, signal: AbortSignal.timeout(15000) })
  if (!safe(config)) throw createError({ statusCode: 503, statusMessage: 'Portail de gestion indisponible.' })
  return config.id
}

export async function createPortalSession(c: SaasConfig, customerId: string): Promise<string> {
  const origin = c.appOrigin || 'https://arduino-block-studio.nicolas-choquet.fr'
  if (billingDevMode(c)) return '/dashboard?portail=dev'
  const session = await stripeApi(c, 'billing_portal/sessions', {
    configuration: await clientPortalConfig(c), locale: 'fr', customer: customerId, return_url: `${origin}/dashboard`,
  })
  return session.url
}
// Double Stripe des codes promo (dev uniquement) : état actif,
// restriction client et expiration simulés pour tester la
// synchronisation sans appel réel.
const devPromotions = new Map<string, { active: boolean, customerId: string | null, expiresAt: string | null }>()
export const devPromotionState = (promotionCodeId: string) => devPromotions.get(promotionCodeId) ?? null

export interface StripePromotionInput {
  code: string
  percentOff: number | null
  amountOffCents: number | null
  maxRedemptions: number | null
  expiresAt?: Date | null
  /** Client Stripe de la personne assignée : restriction côté Stripe. */
  customerId?: string | null
  assignedUserId?: number | null
}
export async function createStripePromotion(c: SaasConfig, input: StripePromotionInput) {
  const { code, percentOff, amountOffCents, maxRedemptions, expiresAt, customerId, assignedUserId } = input
  if (billingDevMode(c)) {
    const promotionCodeId = `promo_dev_${code}`
    devPromotions.set(promotionCodeId, { active: true, customerId: customerId ?? null, expiresAt: expiresAt?.toISOString() ?? null })
    return { couponId: `coupon_dev_${code}`, promotionCodeId, active: true }
  }
  const coupon = await stripeApi(c, 'coupons', {
    duration: 'once',
    ...(percentOff ? { percent_off: percentOff } : { amount_off: amountOffCents, currency: 'eur' }),
    ...(expiresAt ? { redeem_by: Math.floor(expiresAt.getTime() / 1000) } : {}),
    metadata: { promo_code: code, ...(assignedUserId ? { assigned_user_id: String(assignedUserId) } : {}) },
  })
  const promo = await stripeApi(c, 'promotion_codes', {
    promotion: { type: 'coupon', coupon: coupon.id }, code,
    ...(maxRedemptions ? { max_redemptions: maxRedemptions } : {}),
    ...(expiresAt ? { expires_at: Math.floor(expiresAt.getTime() / 1000) } : {}),
    ...(customerId ? { customer: customerId } : {}),
    metadata: { ...(assignedUserId ? { assigned_user_id: String(assignedUserId) } : { scope: 'global' }) },
  })
  return { couponId: coupon.id, promotionCodeId: promo.id, active: promo.active !== false }
}
/**
 * Synchronisation Stripe d'une (dés)activation / annulation : corrige
 * le bug « le statut change dans l'app mais pas dans Stripe ». Lève
 * en cas d'échec Stripe : l'appelant ne modifie alors pas la base.
 */
export async function setStripePromotionActive(c: SaasConfig, promotionCodeId: string, active: boolean): Promise<boolean> {
  if (billingDevMode(c)) {
    const current = devPromotions.get(promotionCodeId) ?? { active: true, customerId: null, expiresAt: null }
    devPromotions.set(promotionCodeId, { ...current, active })
    return active
  }
  const promo = await stripeApi(c, `promotion_codes/${encodeURIComponent(promotionCodeId)}`, { active })
  return promo.active !== false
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

// ---- Catalogue prix Stripe (ADR-0033) ----
// Lecture seule : liste des prix actifs récurrents pour les dropdowns
// d'administration. Aucune création/modification de prix depuis l'app.
export interface StripeCatalog {
  configured: boolean
  mode: 'test' | 'live' | 'dev' | null
  dashboardUrl: string
  prices: StripePriceOption[]
  error: string | null
}
// Double de démonstration (AUTH_DEV_MODE sans clé Stripe uniquement,
// jamais en production) : permet de tester dropdowns/sélection/e2e sans
// appel Stripe réel, comme le Checkout dev.
export const DEV_STRIPE_PRICES: StripePriceOption[] = [
  { id: 'price_dev_maker_monthly', productId: 'prod_dev_maker', productName: 'ArduinoBlock Studio Maker', nickname: 'Maker mensuel', amountCents: 900, currency: 'eur', interval: 'month', active: true, taxBehavior: 'inclusive', lookupKey: null },
  { id: 'price_dev_maker_monthly_1200', productId: 'prod_dev_maker', productName: 'ArduinoBlock Studio Maker', nickname: 'Maker mensuel 2027', amountCents: 1200, currency: 'eur', interval: 'month', active: true, taxBehavior: 'inclusive', lookupKey: null },
  { id: 'price_dev_maker_yearly', productId: 'prod_dev_maker', productName: 'ArduinoBlock Studio Maker', nickname: 'Maker annuel', amountCents: 8640, currency: 'eur', interval: 'year', active: true, taxBehavior: 'inclusive', lookupKey: null },
  { id: 'price_dev_maker_yearly_11520', productId: 'prod_dev_maker', productName: 'ArduinoBlock Studio Maker', nickname: 'Maker annuel 2027', amountCents: 11520, currency: 'eur', interval: 'year', active: true, taxBehavior: 'inclusive', lookupKey: null },
  { id: 'price_dev_classe_monthly', productId: 'prod_dev_classe', productName: 'ArduinoBlock Studio Classe & Pro', nickname: 'Classe & Pro mensuel', amountCents: 1900, currency: 'eur', interval: 'month', active: true, taxBehavior: 'inclusive', lookupKey: null },
  { id: 'price_dev_classe_yearly', productId: 'prod_dev_classe', productName: 'ArduinoBlock Studio Classe & Pro', nickname: 'Classe & Pro annuel', amountCents: 18240, currency: 'eur', interval: 'year', active: true, taxBehavior: 'inclusive', lookupKey: null },
]
export async function listStripePrices(c: SaasConfig): Promise<StripeCatalog> {
  if (billingDevMode(c))
    return { configured: true, mode: 'dev', dashboardUrl: stripeDashboardProductsUrl('dev'), prices: DEV_STRIPE_PRICES, error: null }
  const mode = stripeModeFromKey(c.stripeSecretKey)
  if (!stripeConfigured(c))
    return { configured: false, mode: null, dashboardUrl: stripeDashboardProductsUrl(null), prices: [],
      error: 'Stripe non configuré (NUXT_STRIPE_SECRET_KEY absente) : impossible de lister les prix. Les derniers prix connus restent affichés publiquement.' }
  try {
    const prices: StripePriceOption[] = []
    let startingAfter = ''
    for (let page = 0; page < 10; page++) {
      const q = new URLSearchParams({ active: 'true', limit: '100', 'expand[]': 'data.product' })
      if (startingAfter) q.set('starting_after', startingAfter)
      const json = await stripeApi(c, `prices?${q.toString()}`)
      prices.push(...normalizeStripePrices(json))
      if (!json?.has_more || !json?.data?.length) break
      startingAfter = String(json.data[json.data.length - 1].id)
    }
    return { configured: true, mode, dashboardUrl: stripeDashboardProductsUrl(mode), prices, error: null }
  } catch (e: any) {
    return { configured: true, mode, dashboardUrl: stripeDashboardProductsUrl(mode), prices: [],
      error: `Stripe injoignable (${e?.statusMessage ?? e?.message ?? 'erreur réseau'}) : les derniers prix connus restent affichés publiquement, réessayez plus tard.` }
  }
}

// ---- Changement de plan sur l'abonnement existant (ADR-0036) ----
// Jamais de second abonnement : on relit l'abonnement Stripe courant
// (item + prix réellement souscrit), on vérifie qu'il appartient bien au
// client, puis on remplace le prix de l'item avec prorata immédiat.
// Le webhook customer.subscription.updated resynchronise la base ;
// l'appelant synchronise aussi depuis la réponse pour l'affichage
// immédiat. En double dev, l'appelant simule en base (aucun appel réel).
export interface PlanChangeResult {
  subscription: any
  invoice: any | null
  previousPriceId: string
}
export async function fetchStripeSubscription(c: SaasConfig, stripeSubscriptionId: string): Promise<any> {
  return stripeApi(c, `subscriptions/${encodeURIComponent(stripeSubscriptionId)}`)
}
const subItem = (subscription: any) => subscription?.items?.data?.[0] ?? null
export const subscriptionPeriod = (subscription: any) => ({
  start: subItem(subscription)?.current_period_start ?? subscription?.current_period_start ?? null,
  end: subItem(subscription)?.current_period_end ?? subscription?.current_period_end ?? null,
})
export async function changeSubscriptionPlan(c: SaasConfig, args: {
  stripeSubscriptionId: string, customerId: string, priceId: string,
  userId: number, plan: PlanCode, period: BillingPeriod, trialing: boolean,
}): Promise<PlanChangeResult> {
  const current = await fetchStripeSubscription(c, args.stripeSubscriptionId)
  if (args.customerId && current.customer && String(current.customer) !== args.customerId)
    throw createError({ statusCode: 409, statusMessage: 'Abonnement Stripe incohérent avec votre compte : contactez le support.' })
  const item = subItem(current)
  if (!item?.id)
    throw createError({ statusCode: 502, statusMessage: 'Abonnement Stripe illisible (aucun item) : réessayez ou contactez le support.' })
  if (item.price?.id === args.priceId)
    throw createError({ statusCode: 409, statusMessage: 'Ce plan est déjà votre plan actuel (même période).' })
  const updated = await stripeApi(c, `subscriptions/${encodeURIComponent(args.stripeSubscriptionId)}`,
    buildSubscriptionUpdatePayload({ itemId: item.id, priceId: args.priceId, userId: args.userId, plan: args.plan, period: args.period, trialing: args.trialing }))
  const invoice = updated?.latest_invoice && typeof updated.latest_invoice === 'object' ? updated.latest_invoice : null
  return { subscription: updated, invoice, previousPriceId: String(item.price?.id ?? '') }
}
// Estimation de prorata avant confirmation, depuis le prix réellement
// souscrit et la période Stripe en cours (jamais un chiffre inventé :
// null si changement d'intervalle ou données inexploitables).
export async function previewSubscriptionChange(c: SaasConfig, args: {
  stripeSubscriptionId: string, targetAmountCents: number, sameInterval: boolean,
}): Promise<number | null> {
  const current = await fetchStripeSubscription(c, args.stripeSubscriptionId)
  const item = subItem(current)
  const amount = Number(item?.price?.unit_amount)
  if (!Number.isFinite(amount)) return null
  const { start, end } = subscriptionPeriod(current)
  return estimateProrationCents({
    currentAmountCents: amount, targetAmountCents: args.targetAmountCents,
    periodStart: start ? Number(start) * 1000 : null,
    periodEnd: end ? Number(end) * 1000 : null,
    sameInterval: args.sameInterval,
  })
}
