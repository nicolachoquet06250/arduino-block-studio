import { syncCheckoutPromos } from '../../utils/stripePromoUsage'
// Webhook Stripe (SPEC-77) : signature HMAC vérifiée sur le corps brut,
// événements non signés ou hors tolérance rejetés. Synchronise abonnement,
// plan et facturation Abby idempotente. URL publique à déclarer dans Stripe :
// https://arduino-block-studio.nicolas-choquet.fr/api/stripe/webhook
import { recordPaidInvoice } from '../../utils/stripeInvoice'
import { syncSubscription } from '../../utils/stripeSubscription'
import { recordStripeRefund } from '../../utils/abby'
import { saasConfig, saasUnavailable } from '../../utils/saasConfig'
import { getSubscription, getUserById, getUserByStripeCustomer, listPlans, upsertSubscription } from '../../utils/store'
import { verifyStripeSignature } from '../../utils/stripe'

export default defineEventHandler(async (event) => {
  const c = saasConfig(event)
  if (!c.stripeWebhookSecret) throw saasUnavailable('Webhook Stripe')
  const raw = await readRawBody(event, 'utf8')
  const signature = getHeader(event, 'stripe-signature') ?? ''
  if (!raw || !verifyStripeSignature(raw, signature, c.stripeWebhookSecret))
    throw createError({ statusCode: 400, statusMessage: 'Signature webhook Stripe invalide.' })
  const payload = JSON.parse(raw)
  const obj = payload?.data?.object ?? {}
  const plans = await listPlans(c)

  async function resolveUser(): Promise<any | null> {
    const userId = Number(obj.metadata?.user_id ?? obj.parent?.subscription_details?.metadata?.user_id ?? obj.subscription_details?.metadata?.user_id ?? 0)
    if (userId) return getUserById(c, userId)
    if (obj.customer) return getUserByStripeCustomer(c, String(obj.customer))
    return null
  }
  switch (payload.type) {
    case 'checkout.session.completed': {
      const user = await resolveUser()
      if (user && obj.subscription) {
        const { stripeApi } = await import('../../utils/stripe')
        const subscription = await stripeApi(c, `subscriptions/${obj.subscription}?expand[0]=discounts`)
        await syncSubscription(c, plans, subscription, user)
        await syncCheckoutPromos(c, [...(obj.discounts ?? []), ...(subscription.discounts ?? [])])
      }
      break
    }
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const user = await resolveUser()
      if (user) await syncSubscription(c, plans, obj, user)
      break
    }
    case 'invoice.paid': {
      const user = await resolveUser()
      if (user) await recordPaidInvoice(c, user.id, await getSubscription(c, user.id), obj)
      break
    }
    case 'invoice.payment_failed': {
      const user = await resolveUser()
      if (user) {
        const sub = await getSubscription(c, user.id)
        const subscriptionId = obj.parent?.subscription_details?.subscription ?? obj.subscription
        if (sub && sub.status !== 'annule' && (!subscriptionId || subscriptionId === sub.stripeSubscriptionId))
          await upsertSubscription(c, user.id, sub.planId, { stripeSubscriptionId: sub.stripeSubscriptionId, status: 'impaye', billingPeriod: sub.billingPeriod })
      }
      break
    }
    case 'charge.refunded': {
      const user = await resolveUser()
      const refund = obj.refunds?.data?.[0]
      if (user && refund)
        await recordStripeRefund(c, {
          userId: user.id, stripeRefundId: String(refund.id), stripeChargeId: String(obj.id),
          amountCents: Number(refund.amount ?? obj.amount_refunded ?? 0), currency: obj.currency,
        })
      break
    }
    default:
      break // événement ignoré proprement
  }
  return { received: true, type: payload.type }
})
