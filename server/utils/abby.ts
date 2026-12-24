// Facturation légale Abby (SPEC-77, ADR-0027) : Stripe encaisse, Abby facture.
// Flux idempotent stripe_invoice_id -> abby_invoice_id, file de reprise si
// Abby indisponible ou 402 (offre sans accès API). Double dev local sans clé.
import { createHash } from 'node:crypto'
import { nullableProfileValue } from '#shared/saas/profile'
import { abbyActionFor, billingDisplayName, retryDelayMinutes } from '#shared/saas/billing'
import { planByCode } from '#shared/saas/plans'
import { abbyConfigured, type SaasConfig } from './saasConfig'
import { audit, createInvoice, getInvoiceById, getInvoiceByRefundId, getInvoiceByStripeId, getSubscription, getUserById, listPendingAbbyInvoices, listPlans, updateInvoice, updateUser, withAbbyInvoiceLock, type Row } from './store'

export const abbyDevMode = (c: SaasConfig) => c.authDevMode && !c.stripeSecretKey && !abbyConfigured(c)

export class AbbyError extends Error {
  status: number
  constructor(status: number, message: string) { super(message); this.status = status }
}
async function abbyApi(c: SaasConfig, path: string, method = 'GET', body?: any): Promise<any> {
  const res = await fetch(`${c.abbyBaseUrl.replace(/\/$/, '')}${path}`, {
    method, signal: AbortSignal.timeout(15000),
    headers: { authorization: `Bearer ${c.abbyApiKey}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const json: any = await res.json().catch(() => ({}))
  if (!res.ok) throw new AbbyError(res.status, json?.message ?? `Abby HTTP ${res.status}`)
  return json?.data ?? json
}
async function ensureAbbyContact(c: SaasConfig, user: Row): Promise<string> {
  const vatNumber = nullableProfileValue(user.billingVatNumber)?.replace(/\s/g, '').toUpperCase()
  const abbyVatHash = vatNumber ? createHash('sha256').update(vatNumber).digest('hex') : null
  // Un ancien contact individuel ne peut pas porter la TVA d'une organisation.
  if (user.abbyContactId && (user.abbyVatHash ?? null) === abbyVatHash) return user.abbyContactId
  if (abbyDevMode(c)) {
    const id = `abby_contact_dev_${user.id}`
    await updateUser(c, user.id, { abbyContactId: id, abbyVatHash })
    return id
  }
  const name = billingDisplayName(user).trim()
  const [first, ...rest] = name.split(/\s+/)
  const contact = await abbyApi(c, vatNumber ? '/organization' : '/contact', 'POST', {
    ...(vatNumber ? { name, vatNumber } : { firstname: first, lastname: rest.join(' ') || first }),
    emails: [user.email],
    ...(user.billingAddress && user.billingCity && user.billingPostalCode && { billingAddress: {
      address: user.billingAddress, complement: user.billingAddressLine2 || undefined,
      city: user.billingCity, zipCode: user.billingPostalCode, country: 'FR',
    } }),
  })
  if (!contact.id) throw new Error('Contact Abby non confirmé.')
  const id = String(contact.id)
  await updateUser(c, user.id, { abbyContactId: id, abbyVatHash })
  return id
}
// Émet (ou reprend) la facture/avoir Abby d'une ligne invoices. Idempotent :
// abbyInvoiceId déjà posé = aucun nouvel appel, aucun doublon.
async function issueInvoice(c: SaasConfig, invoice: Row, contactId: string, email: string, label: string) {
  const vatCode = invoice.vatCode || c.abbyVatCode
  if (!vatCode) throw new Error('Code TVA Abby à configurer.')
  if (invoice.currency !== 'EUR') throw new Error('Devise de facturation non prise en charge.')
  let id = invoice.abbyDraftId
  if (!id) {
    const draft = await abbyApi(c, '/v2/billing/invoice/' + encodeURIComponent(contactId), 'POST')
    if (!draft.id) throw new Error('Brouillon Abby non confirmé.')
    id = draft.id
    await updateInvoice(c, invoice.id, { abbyDraftId: id })
  }
  const path = '/v2/billing/' + encodeURIComponent(id)
  const read = () => abbyApi(c, '/v2/billing/invoice/' + encodeURIComponent(id))
  let document = await read()
  if (document.state === 'draft') {
    const reduction = invoice.discountLabel ? invoice.grossCents - invoice.amountCents : 0
    const basisPoints = reduction > 0 ? reduction * 10000 / invoice.grossCents : 0
    const discount = Number.isInteger(basisPoints)
      ? { mode: 'PERCENTAGE', amount: basisPoints, label: `${invoice.discountLabel} ${String(basisPoints / 100).replace('.', ',')} %` }
      : { mode: 'AMOUNT', amount: reduction, label: invoice.discountLabel }
    const euros = (cents: number) => (cents / 100).toFixed(2).replace('.', ',') + ' €'
    await abbyApi(c, path + '/lines', 'PATCH', {
      lines: [{
        designation: invoice.invoiceLabel || label, quantity: 1, quantityUnit: 'unit', type: 'service_delivery',
        unitPrice: reduction > 0 ? invoice.grossCents : invoice.amountCents, isTaxIncluded: true, vatCode,
        ...(reduction > 0 && { description: `Sous-total TTC ${euros(invoice.grossCents)} · ${discount.label} −${euros(reduction)} · Total TTC ${euros(invoice.amountCents)}` }),
      }],
      ...(reduction > 0 && { discount }),
    })
    document = await read()
    if (!document.finalizable || document.total?.amountWithTaxAfterDiscount !== invoice.amountCents)
      throw new Error('Brouillon Abby non finalisable ou montant TTC différent de Stripe.')
    await abbyApi(c, path + '/finalize', 'PATCH')
    document = await read()
  }
  if (!['finalized', 'paid'].includes(document.state) || document.total?.amountWithTaxAfterDiscount !== invoice.amountCents)
    throw new Error('Facture Abby non confirmée.')
  if (invoice.amountCents > 0 && document.state !== 'paid') {
    if (document.total.remainingAmountWithTax !== invoice.amountCents) throw new Error('Solde Abby incohérent.')
    await abbyApi(c, '/v2/accounting-billing/invoice/' + encodeURIComponent(id) + '/reconciliate', 'POST', {
      payments: [{ amount: invoice.amountCents, receivedAt: new Date(invoice.paidAt).toISOString().slice(0, 10), method: 'stripe' }],
    })
  }
  if (!document.lastSendByEmailAt)
    await abbyApi(c, path + '/send-by-email', 'POST', {
      emails: [email], subject: 'Votre facture ArduinoBlock Studio',
      content: '<p>Bonjour, vous trouverez votre facture en pièce jointe.</p>',
    })
  return String(id)
}

// Même projection pour le dashboard et l'export du compte. Les références
// Stripe, erreurs internes et anciennes URL de PDF restent côté administration.
export function clientInvoice(row: Row) {
  const { id, kind, status, amountCents, grossCents, currency, discountLabel, invoiceLabel,
    createdAt, issuedAt, paidAt, creditForInvoiceId, abbyInvoiceId, vatCode } = row
  return { id, kind, status, amountCents, grossCents, currency, discountLabel, invoiceLabel,
    createdAt, issuedAt, paidAt, creditForInvoiceId, abbyInvoiceId, vatCode }
}

export async function downloadAbbyInvoice(c: SaasConfig, id: string) {
  const response = await fetch(c.abbyBaseUrl.replace(/\/$/, '') + '/v2/billing/' + encodeURIComponent(id) + '/download', {
    headers: { authorization: `Bearer ${c.abbyApiKey}` }, redirect: 'error', signal: AbortSignal.timeout(15000),
  })
  const pdf = response.ok ? Buffer.from(await response.arrayBuffer()) : null
  if (pdf?.subarray(0, 5).toString() !== '%PDF-')
    throw createError({ statusCode: 502, statusMessage: 'PDF Abby indisponible.' })
  return pdf
}

const running = new Map<number, Promise<Row | null>>()
export async function processAbbyInvoice(c: SaasConfig, invoiceId: number): Promise<Row | null> {
  const existing = running.get(invoiceId)
  if (existing) return existing
  const task = withAbbyInvoiceLock(c, invoiceId, () => processInvoice(c, invoiceId))
  running.set(invoiceId, task)
  try { return await task } finally { running.delete(invoiceId) }
}
async function processInvoice(c: SaasConfig, invoiceId: number): Promise<Row | null> {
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
    } else if (invoice.kind === 'facture') {
      abbyId = await issueInvoice(c, invoice, contactId, user.email, label)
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
  grossCents?: number, discountLabel?: string | null, invoiceLabel?: string | null,
}): Promise<Row> {
  let invoice = await getInvoiceByStripeId(c, data.stripeInvoiceId)
  if (!invoice) {
    invoice = await createInvoice(c, {
      userId: data.userId, subscriptionId: data.subscriptionId ?? null,
      stripeInvoiceId: data.stripeInvoiceId, stripeChargeId: data.stripeChargeId ?? null,
      kind: 'facture', status: 'en_attente', amountCents: data.amountCents,
      currency: (data.currency ?? 'eur').toUpperCase(), vatCode: c.abbyVatCode || null,
      grossCents: data.grossCents ?? data.amountCents, discountLabel: data.discountLabel ?? null,
      invoiceLabel: data.invoiceLabel ?? null, paidAt: data.amountCents > 0 ? new Date() : null,
    }).catch(async error => {
      if ((error?.cause?.code ?? error?.code) !== 'ER_DUP_ENTRY') throw error
      const concurrent = await getInvoiceByStripeId(c, data.stripeInvoiceId)
      if (!concurrent) throw error
      return concurrent
    })
  }
  if (String(invoice.userId) !== String(data.userId)) throw new Error('Facture déjà liée à un autre compte.')
  if (abbyActionFor(invoice) === 'skip') return invoice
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
