import { shouldRecordStripePayment } from '#shared/saas/billing'
import { planByCode } from '#shared/saas/plans'
import { recordStripePayment } from './abby'
import type { SaasConfig } from './saasConfig'
import type { Row } from './store'

// Les factures d'essai Stripe ont un sous-total nul, même si le premier
// prélèvement futur bénéficie d'un coupon. Ne pas consommer ce coupon ici.
export async function recordPaidInvoice(c: SaasConfig, userId: number, sub: Row | null, invoice: Row, fallback: Row = {}) {
  const net = invoice.amount_paid ?? invoice.total
  if (!invoice.id || !shouldRecordStripePayment(net) || invoice.total < 0) return null
  const meta = invoice.parent?.subscription_details?.metadata ?? invoice.subscription_details?.metadata ?? fallback
  const discount = (invoice.total_discount_amounts ?? []).reduce((sum: number, d: Row) => sum + d.amount, 0)
  const trial = net === 0 && invoice.subtotal === 0 && invoice.billing_reason === 'subscription_create'
    && Number(meta.trial_days) > 0 && Number(meta.price_cents_ttc) > 0
  // Le solde client et les crédits de prorata ne sont pas des promotions.
  const promo = Number.isSafeInteger(discount) && discount > 0 && invoice.total === net
    && invoice.subtotal === net + discount
  const gross = trial ? Number(meta.price_cents_ttc) : promo ? invoice.subtotal : net
  const label = ['maker', 'classe_pro'].includes(meta.plan_code) && ['mensuel', 'annuel'].includes(meta.billing_period)
    ? `Abonnement ArduinoBlock Studio ${planByCode(meta.plan_code).name} (${meta.billing_period})` : null
  return recordStripePayment(c, {
    userId, subscriptionId: sub?.id ?? null, stripeInvoiceId: invoice.id, currency: invoice.currency,
    stripeChargeId: invoice.charge ?? null, amountCents: net, invoiceLabel: label,
    grossCents: Number.isSafeInteger(gross) ? gross : net,
    discountLabel: trial ? 'Essai offert' : promo ? 'Remise promotionnelle' : null,
  })
}
