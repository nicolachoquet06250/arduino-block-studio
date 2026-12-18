// Webhook Stripe (SPEC-77) : signature HMAC vérifiée sur le corps brut,
// événements non signés ou hors tolérance rejetés. Synchronise abonnement,
// plan et facturation Abby idempotente. URL publique à déclarer dans Stripe :
// https://arduino-block-studio.nicolas-choquet.fr/api/stripe/webhook
import { mapStripeSubscriptionStatus, planFromPriceId, priceMapFromPlans, shouldRecordStripePayment } from '#shared/saas/billing'
import { stripeTrialConsumed } from '#shared/saas/trial'
import { recordStripePayment, recordStripeRefund } from '../../utils/abby'
import { saasConfig, saasUnavailable } from '../../utils/saasConfig'
import { getSubscription, getUserById, getUserByStripeCustomer, listPlans, markTrialConsumed, upsertSubscription } from '../../utils/store'
import { priceMap, verifyStripeSignature } from '../../utils/stripe'

const date = (sec: any) => sec ? new Date(Number(sec) * 1000) : null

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
    const userId = Number(obj.metadata?.user_id ?? obj.subscription_details?.metadata?.user_id ?? 0)
    if (userId) return getUserById(c, userId)
    if (obj.customer) return getUserByStripeCustomer(c, String(obj.customer))
    return null
  }
  async function syncSubscription(subscription: any, user: any) {
    const priceId = subscription?.items?.data?.[0]?.price?.id ?? ''
    const mapped = planFromPriceId(priceMapFromPlans(plans, priceMap(c)), priceId)
    const planCode = mapped?.plan ?? subscription?.metadata?.plan_code ?? 'decouverte'
    const planRow = plans.find(p => p.code === planCode) ?? plans[0]!
    // Essai unique : dès qu'un abonnement Stripe porte un essai
    // (trialing, trial_start/end), la consommation est persistée sur le
    // compte, quel que soit le statut ultérieur (actif, annulé…).
    if (stripeTrialConsumed(subscription) && planCode !== 'decouverte')
      await markTrialConsumed(c, user.id, planCode,
        subscription.trial_start ? new Date(Number(subscription.trial_start) * 1000) : new Date())
    return upsertSubscription(c, user.id, planRow.id, {
      stripeSubscriptionId: subscription.id,
      status: mapStripeSubscriptionStatus(subscription.status),
      billingPeriod: mapped?.period ?? subscription?.metadata?.billing_period ?? 'mensuel',
      trialEndsAt: date(subscription.trial_end),
      // Période au niveau item (API Stripe récente) ou abonnement.
      currentPeriodStart: date(subscription?.items?.data?.[0]?.current_period_start ?? subscription.current_period_start),
      currentPeriodEnd: date(subscription?.items?.data?.[0]?.current_period_end ?? subscription.current_period_end),
      cancelAt: date(subscription.cancel_at),
      canceledAt: date(subscription.canceled_at),
    })
  }

  switch (payload.type) {
    case 'checkout.session.completed': {
      const user = await resolveUser()
      if (user && obj.subscription) {
        const { stripeApi } = await import('../../utils/stripe')
        const subscription = await stripeApi(c, `subscriptions/${obj.subscription}`)
        await syncSubscription(subscription, user)
      }
      break
    }
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const user = await resolveUser()
      if (user) await syncSubscription(obj, user)
      break
    }
    case 'invoice.paid': {
      // Prorata créditeur (downgrade, total négatif/nul) ou facture
      // d'essai à 0 € : aucun encaissement, aucune facture Abby
      // négative/à zéro (ADR-0036). Le crédit Stripe réduira la
      // prochaine facture encaissée, reflétée par Abby. Les factures
      // de prorata positives passent par le flux idempotent ci-dessous.
      if (!shouldRecordStripePayment(Number(obj.amount_paid ?? obj.total ?? 0))) break
      const user = await resolveUser()
      if (user) {
        const sub = await getSubscription(c, user.id)
        await recordStripePayment(c, {
          userId: user.id, subscriptionId: sub?.id ?? null,
          stripeInvoiceId: String(obj.id), stripeChargeId: obj.charge ?? null,
          amountCents: Number(obj.amount_paid ?? obj.total ?? 0), currency: obj.currency,
        })
      }
      break
    }
    case 'invoice.payment_failed': {
      const user = await resolveUser()
      if (user) {
        const sub = await getSubscription(c, user.id)
        if (sub) await upsertSubscription(c, user.id, sub.planId, { stripeSubscriptionId: sub.stripeSubscriptionId, status: 'impaye', billingPeriod: sub.billingPeriod })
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
