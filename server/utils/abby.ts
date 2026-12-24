// Facturation légale Abby (SPEC-77, ADR-0027) : Stripe encaisse, Abby facture.
// Flux idempotent stripe_invoice_id -> abby_invoice_id, file de reprise si
// Abby indisponible ou 402 (offre sans accès API). Double dev local sans clé.
import { abbyActionFor, billingDisplayName, retryDelayMinutes } from '#shared/saas/billing'
import { planByCode } from '#shared/saas/plans'
import { nullableProfileValue } from '#shared/saas/profile'
import { abbyConfigured, type SaasConfig } from './saasConfig'
import { audit, createInvoice, getInvoiceById, getInvoiceByRefundId, getInvoiceByStripeId, getSubscription, getUserById, listPendingAbbyInvoices, listPlans, updateInvoice, updateUser, type Row } from './store'

export const abbyDevMode = (c: SaasConfig) => c.authDevMode && !abbyConfigured(c)

export class AbbyError extends Error {
  status: number
  constructor(status: number, message: string) { super(message); this.status = status }
}
async function abbyApi(c: SaasConfig, path: string, method = 'GET', body?: any): Promise<any> {
  const res = await fetch(`${c.abbyBaseUrl.replace(/\/$/, '')}${path}`, {
    method,
    headers: { authorization: `Bearer ${c.abbyApiKey}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const json: any = await res.json().catch(() => ({}))
  if (!res.ok) throw new AbbyError(res.status, json?.message ?? `Abby HTTP ${res.status}`)
  return json?.data ?? json
}
async function ensureAbbyContact(c: SaasConfig, user: Row): Promise<string> {
  if (user.abbyContactId) return user.abbyContactId
  if (abbyDevMode(c)) {
    const id = `abby_contact_dev_${user.id}`
    await updateUser(c, user.id, { abbyContactId: id })
    return id
  }
  const contact = await abbyApi(c, '/v1/contacts', 'POST', {
    name: billingDisplayName(user),
    email: user.email,
    address: [user.billingAddress, user.billingAddressLine2, [user.billingPostalCode, user.billingCity].filter(Boolean).join(' '),
      user.billingState, user.billingCountry].map(nullableProfileValue).filter(Boolean).join(', ') || undefined,
    vatNumber: nullableProfileValue(user.billingVatNumber) ?? undefined,
  })
  const id = String(contact.id ?? contact._id)
  await updateUser(c, user.id, { abbyContactId: id })
  return id
}
// Émet (ou reprend) la facture/avoir Abby d'une ligne invoices. Idempotent :
// abbyInvoiceId déjà posé = aucun nouvel appel, aucun doublon.
export async function processAbbyInvoice(c: SaasConfig, invoiceId: number): Promise<Row | null> {
  const invoice = await getInvoiceById(c, invoiceId)
  if (!invoice) return null
  if (abbyActionFor(invoice) === 'skip') return invoice
  if (!abbyConfigured(c) && !abbyDevMode(c)) {
    return updateInvoice(c, invoice.id, { status: 'a_reprendre', abbyLastError: 'Clé Abby non configurée (NUXT_ABBY_API_KEY).' })
  }
  const user = await getUserById(c, invoice.userId)
  if (!user) return invoice
  try {
    const contactId = await ensureAbbyContact(c, user)
    const sub = await getSubscription(c, user.id)
    const plans = await listPlans(c)
    const plan = planByCode(plans.find(p => p.id === sub?.planId)?.code)
    const label = invoice.kind === 'avoir'
      ? `Avoir — remboursement abonnement ${plan.name}`
      : `Abonnement ArduinoBlock Studio ${plan.name} (${sub?.billingPeriod ?? 'mensuel'})`
    let abbyId: string
    let pdfUrl: string | null = invoice.pdfUrl ?? null
    if (abbyDevMode(c)) {
      abbyId = `abby_${invoice.kind}_dev_${invoice.id}`
      pdfUrl = `/api/me/invoices/${invoice.id}/pdf`
    } else {
      const draft = await abbyApi(c, '/v1/invoices', 'POST', {
        contactId, type: invoice.kind === 'avoir' ? 'credit_note' : 'invoice',
        ...(invoice.creditForInvoiceId ? { creditForInvoiceId: (await getInvoiceById(c, invoice.creditForInvoiceId))?.abbyInvoiceId } : {}),
      })
      abbyId = String(draft.id ?? draft._id)
      await abbyApi(c, `/v1/invoices/${abbyId}/lines`, 'POST', {
        label, quantity: 1, unitPriceCents: invoice.amountCents,
        currency: invoice.currency, vatCode: c.abbyVatCode || invoice.vatCode || undefined,
      })
      const finalized = await abbyApi(c, `/v1/invoices/${abbyId}/finalize`, 'POST', {})
      pdfUrl = finalized.pdfUrl ?? finalized.pdf_url ?? pdfUrl
      await abbyApi(c, `/v1/invoices/${abbyId}/send`, 'POST', { email: user.email }).catch(() => null)
      await abbyApi(c, `/v1/invoices/${abbyId}/payments`, 'POST', {
        amountCents: invoice.amountCents, method: 'stripe', reference: invoice.stripeInvoiceId ?? invoice.stripeRefundId,
      }).catch(() => null)
      if (!pdfUrl) {
        const pdf = await abbyApi(c, `/v1/invoices/${abbyId}/pdf`).catch(() => null)
        pdfUrl = pdf?.url ?? pdf?.pdfUrl ?? null
      }
    }
    const updated = await updateInvoice(c, invoice.id, {
      abbyInvoiceId: abbyId, pdfUrl, status: 'rapprochee',
      issuedAt: invoice.issuedAt ?? new Date(), abbyLastError: null, nextRetryAt: null,
    })
    await audit(c, user.id, 'systeme', invoice.kind === 'avoir' ? 'abby.credit_note.issued' : 'abby.invoice.issued', 'invoice', String(invoice.id), { abbyInvoiceId: abbyId })
    return updated
  } catch (e: any) {
    const attempts = (invoice.abbyAttempts ?? 0) + 1
    const message = e instanceof AbbyError && e.status === 402
      ? 'Abby 402 : accès API non inclus dans l’offre Abby souscrite.'
      : `Abby indisponible : ${e?.message ?? e}`
    return updateInvoice(c, invoice.id, {
      status: 'a_reprendre', abbyAttempts: attempts, abbyLastError: message,
      nextRetryAt: new Date(Date.now() + retryDelayMinutes(attempts) * 60_000),
    })
  }
}
export async function processPendingAbby(c: SaasConfig): Promise<{ processed: number, issued: number }> {
  const pending = await listPendingAbbyInvoices(c)
  let issued = 0
  for (const invoice of pending) {
    const result = await processAbbyInvoice(c, invoice.id)
    if (result?.status === 'rapprochee') issued++
  }
  return { processed: pending.length, issued }
}
// Enregistre un paiement Stripe puis émet la facture Abby (idempotent par
// stripe_invoice_id : un webhook rejoué retrouve la ligne existante).
export async function recordStripePayment(c: SaasConfig, data: {
  userId: number, subscriptionId?: number | null, stripeInvoiceId: string,
  stripeChargeId?: string | null, amountCents: number, currency?: string,
}): Promise<Row> {
  let invoice = await getInvoiceByStripeId(c, data.stripeInvoiceId)
  if (!invoice) {
    invoice = await createInvoice(c, {
      userId: data.userId, subscriptionId: data.subscriptionId ?? null,
      stripeInvoiceId: data.stripeInvoiceId, stripeChargeId: data.stripeChargeId ?? null,
      kind: 'facture', status: 'en_attente', amountCents: data.amountCents,
      currency: (data.currency ?? 'eur').toUpperCase(), vatCode: c.abbyVatCode || null,
      paidAt: new Date(),
    })
  }
  return (await processAbbyInvoice(c, invoice.id)) ?? invoice
}
export async function recordStripeRefund(c: SaasConfig, data: {
  userId: number, stripeRefundId: string, stripeChargeId?: string | null, amountCents: number, currency?: string,
}): Promise<Row> {
  let credit = await getInvoiceByRefundId(c, data.stripeRefundId)
  if (!credit) {
    credit = await createInvoice(c, {
      userId: data.userId, kind: 'avoir', status: 'en_attente',
      stripeRefundId: data.stripeRefundId, stripeChargeId: data.stripeChargeId ?? null,
      amountCents: data.amountCents, currency: (data.currency ?? 'eur').toUpperCase(),
      vatCode: c.abbyVatCode || null, paidAt: new Date(),
    })
  }
  return (await processAbbyInvoice(c, credit.id)) ?? credit
}
