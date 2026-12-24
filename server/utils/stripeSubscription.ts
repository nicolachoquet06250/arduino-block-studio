import { recordPaidInvoice } from './stripeInvoice'
import { mapStripeSubscriptionStatus, planFromPriceId, priceMapFromPlans } from '#shared/saas/billing'
import { stripeTrialConsumed } from '#shared/saas/trial'
import { getInvoiceByStripeId, getSubscription, listPlans, markTrialConsumed, upsertSubscription, type Row } from './store'
import { priceMap, stripeApi } from './stripe'
import type { SaasConfig } from './saasConfig'

const date = (sec: any) => sec ? new Date(Number(sec) * 1000) : null

export async function syncSubscription(c: SaasConfig, plans: Row[], subscription: Row, user: Row) {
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

// Ne jamais déduire un droit de la seule URL de retour. Stripe fournit
// le client, le statut courant et le prix. Une facture à zéro manquante peut être récupérée.
export async function reconcileSubscription(c: SaasConfig, user: Row, sessionId?: string) {
  const customer = user.stripeCustomerId
  const unavailable = () => createError({ statusCode: 409, statusMessage: 'Activation non confirmée. Vérifiez votre compte ou réessayez sans repayer.' })
  if (!customer || !customer.startsWith('cus_') || customer.startsWith('cus_dev_')) throw unavailable()
  const options = { signal: AbortSignal.timeout(8000) }
  let subscription: Row
  if (sessionId !== undefined) {
    if (typeof sessionId !== 'string' || !/^cs_(test|live)_[a-zA-Z0-9]{1,240}$/.test(sessionId)) throw unavailable()
    const session = await stripeApi(c, `checkout/sessions/${sessionId}?expand[0]=subscription.latest_invoice`, undefined, options)
    if (session.customer !== customer || session.metadata?.user_id !== String(user.id)
      || session.status !== 'complete' || session.mode !== 'subscription') throw unavailable()
    subscription = session.subscription
  } else {
    const result = await stripeApi(c, `subscriptions?customer=${encodeURIComponent(customer)}&limit=10&expand[0]=data.latest_invoice`, undefined, options)
    const candidates = result.data.filter((s: Row) => ['active', 'trialing'].includes(s.status) && s.metadata?.user_id === String(user.id))
    if (result.has_more || candidates.length !== 1) throw unavailable()
    subscription = candidates[0]
  }
  if (!subscription?.id || subscription.customer !== customer || subscription.metadata?.user_id !== String(user.id)
    || !['active', 'trialing'].includes(subscription.status)) throw unavailable()
  const plans = await listPlans(c)
  const price = subscription.items?.data?.[0]?.price?.id
  const mapped = planFromPriceId(priceMapFromPlans(plans, priceMap(c)), price)
  if (!mapped || !plans.some(p => p.code === mapped.plan)) throw unavailable()
  const current = await getSubscription(c, user.id)
  if (current?.stripeSubscriptionId && current.stripeSubscriptionId !== subscription.id && current.status !== 'annule') throw unavailable()
  // Le webhook signé peut avoir inséré le même abonnement entre la lecture et l’écriture.
  const saved = await syncSubscription(c, plans, subscription, user).catch(async error => {
    if ((error?.cause?.code ?? error?.code) !== 'ER_DUP_ENTRY') throw error
    return getSubscription(c, user.id)
  })
  if (!saved || saved.billingPeriod !== mapped.period || !plans.some(p => p.code === mapped.plan && String(p.id) === String(saved.planId))
    || saved.stripeSubscriptionId !== subscription.id || saved.status !== mapStripeSubscriptionStatus(subscription.status)) throw unavailable()
  const latest = subscription.latest_invoice
  let invoice = latest?.id ? await getInvoiceByStripeId(c, latest.id) : null
  if (!invoice && latest?.status === 'paid' && latest.amount_paid === 0 && latest.customer === customer)
    invoice = await recordPaidInvoice(c, user.id, saved, latest, subscription.metadata)
  return {
    free: latest?.amount_paid === 0 && latest.status === 'paid',
    discountLabel: invoice?.discountLabel,
    grossCents: invoice?.grossCents,
    plan: plans.find(p => p.code === mapped.plan)!.name, period: mapped.period, trial: saved.status === 'essai',
    invoice: invoice?.abbyInvoiceId ? 'issued' : invoice?.status === 'a_reprendre' ? 'retry' : 'pending',
  }
}
