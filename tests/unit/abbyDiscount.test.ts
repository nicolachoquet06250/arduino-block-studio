import mysql from 'mysql2/promise'
import { afterEach, expect, it, vi } from 'vitest'
import type { SaasConfig } from '../../server/utils/saasConfig'
import { clientInvoice, downloadAbbyInvoice } from '../../server/utils/abby'
import { createPortalSession } from '../../server/utils/stripe'
import { createInvoice, ensureUserWithStatus, listInvoices, updateUser, withAbbyInvoiceLock } from '../../server/utils/store'
import { recordPaidInvoice } from '../../server/utils/stripeInvoice'

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

it('UNIT-SAAS-ABBY-01: remise intégrale sur facture Abby sans paiement ni doublon', async () => {
  const c = { authDevMode: true, databaseUrl: '', ownerEmail: '', abbyApiKey: 'factice', abbyVatCode: 'FR_2000', abbyBaseUrl: 'https://abby.invalid' } as SaasConfig
  const { user } = await ensureUserWithStatus(c, 'discount', 'discount@exemple.fr', 'Test Remise')
  const stripe = {
    id: 'in_discount', subtotal: 18240, total: 0, amount_paid: 0, total_discount_amounts: [{ amount: 18240 }],
    parent: { subscription_details: { metadata: { plan_code: 'classe_pro', billing_period: 'annuel' } } },
  }
  const doc = { state: 'draft', finalizable: true, total: { amountWithTaxAfterDiscount: 0 } }
  const api = vi.fn()
    .mockResolvedValueOnce(Response.json({ id: 'client' }))
    .mockResolvedValueOnce(Response.json({ id: 'facture' }))
    .mockResolvedValueOnce(Response.json(doc))
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(Response.json(doc))
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(Response.json({ ...doc, state: 'finalized' }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', api)
  await recordPaidInvoice(c, user.id, null, stripe)
  await recordPaidInvoice(c, user.id, null, stripe)
  expect(api).toHaveBeenCalledTimes(8)
  const [url, options] = api.mock.calls[3]!
  expect(url).toBe('https://abby.invalid/v2/billing/facture/lines')
  expect(options.method).toBe('PATCH')
  expect(JSON.parse(options.body)).toMatchObject({
    lines: [{ designation: 'Abonnement ArduinoBlock Studio Classe & Pro (annuel)', unitPrice: 18240, isTaxIncluded: true }],
    discount: { mode: 'PERCENTAGE', amount: 10000, label: 'Remise promotionnelle 100 %' },
  })
  expect(api.mock.calls.some(([path]) => /reconciliate|payments/.test(path))).toBe(false)
  expect(await listInvoices(c, user.id)).toMatchObject([{ abbyInvoiceId: 'facture', grossCents: 18240, amountCents: 0, paidAt: null }])
})

it('UNIT-SAAS-ABBY-02: seuls les PDF Abby sont accessibles au client', async () => {
  const c = { abbyApiKey: 'test', abbyBaseUrl: 'https://abby.invalid' } as SaasConfig
  const projected = clientInvoice({
    id: 8, abbyInvoiceId: 'abby_8', pdfUrl: 'https://invoice.stripe.com/test',
    stripeInvoiceId: 'in_8', abbyLastError: 'interne',
  })
  expect(projected.abbyInvoiceId).toBe('abby_8')
  expect(projected).not.toHaveProperty('pdfUrl')
  expect(projected).not.toHaveProperty('stripeInvoiceId')
  expect(projected).not.toHaveProperty('abbyLastError')
  vi.stubGlobal('createError', (args: object) => args)
  const api = vi.fn().mockResolvedValueOnce(new Response('%PDF-1.4'))
    .mockResolvedValueOnce(Response.redirect('https://invoice.stripe.com/test'))
    .mockResolvedValueOnce(new Response('<html>erreur</html>'))
  vi.stubGlobal('fetch', api)
  expect(await downloadAbbyInvoice(c, projected.abbyInvoiceId)).toEqual(Buffer.from('%PDF-1.4'))
  for (let i = 0; i < 2; i++)
    await expect(downloadAbbyInvoice(c, 'abby_8')).rejects.toMatchObject({ statusCode: 502 })
  expect(api.mock.calls).toHaveLength(3)
  for (const [url, options] of api.mock.calls) {
    expect(url).toBe('https://abby.invalid/v2/billing/abby_8/download')
    expect(options.redirect).toBe('error')
  }
})

it('UNIT-SAAS-ABBY-03: portail client sans historique Stripe ni repli sur le portail par défaut', async () => {
  const c = { stripeSecretKey: 'test' } as SaasConfig
  const config = {
    id: 'bpc_safe', active: true, metadata: { abs_portal: 'abs_abby_only_v1' },
    features: {
      invoice_history: { enabled: false }, subscription_update: { enabled: false },
      payment_method_update: { enabled: true }, subscription_cancel: { enabled: true, mode: 'at_period_end' },
    },
  }
  const unsafe = { ...config, id: 'bpc_unsafe', features: { ...config.features, invoice_history: { enabled: true } } }
  vi.stubGlobal('createError', (args: object) => args)
  const api = vi.fn().mockResolvedValueOnce(Response.json({ data: [unsafe] }))
    .mockResolvedValueOnce(Response.json(config)).mockResolvedValueOnce(Response.json({ url: 'https://portal.invalid' }))
    .mockResolvedValueOnce(Response.json({ data: [unsafe] })).mockResolvedValueOnce(Response.json(unsafe))
  vi.stubGlobal('fetch', api)
  await expect(createPortalSession(c, 'cus_test')).resolves.toBe('https://portal.invalid')
  expect(new URLSearchParams(api.mock.calls[1]![1].body).get('features[invoice_history][enabled]')).toBe('false')
  expect(new URLSearchParams(api.mock.calls[2]![1].body).get('configuration')).toBe('bpc_safe')
  await expect(createPortalSession(c, 'cus_test')).rejects.toMatchObject({ statusCode: 503 })
  expect(api).toHaveBeenCalledTimes(5)
})

it('UNIT-SAAS-ABBY-04: sous-total, remise partielle et total payé transmis à Abby', async () => {
  const c = { authDevMode: true, databaseUrl: '', ownerEmail: '', stripeSecretKey: 'test', abbyApiKey: 'test', abbyVatCode: 'FR_2000', abbyBaseUrl: 'https://abby.invalid' } as SaasConfig
  const { user } = await ensureUserWithStatus(c, 'partial', 'partial@exemple.fr', 'Test Remise')
  const stripe = { id: 'in_partial', amount_paid: 1440, total: 1440, subtotal: 1800, total_discount_amounts: [{ amount: 360 }] }
  const doc = { state: 'draft', finalizable: true, total: { amountWithTaxAfterDiscount: 1440, remainingAmountWithTax: 1440 } }
  const api = vi.fn()
  for (const body of [{ id: 'client' }, { id: 'partial' }, doc, {}, doc, {}, { ...doc, state: 'finalized' }, {}, {}])
    api.mockResolvedValueOnce(Response.json(body))
  vi.stubGlobal('fetch', api)
  const row = await recordPaidInvoice(c, user.id, null, stripe)
  expect(row).toMatchObject({ abbyInvoiceId: 'partial', grossCents: 1800, amountCents: 1440 })
  expect(JSON.parse(api.mock.calls[3]![1].body)).toMatchObject({
    lines: [{ unitPrice: 1800, description: 'Sous-total TTC 18,00 € · Remise promotionnelle 20 % −3,60 € · Total TTC 14,40 €' }],
    discount: { mode: 'PERCENTAGE', amount: 2000, label: 'Remise promotionnelle 20 %' },
  })
  expect(JSON.parse(api.mock.calls[7]![1].body).payments[0].amount).toBe(1440)
  const pending = await recordPaidInvoice({ ...c, abbyApiKey: '' }, user.id, null, { ...stripe, id: 'in_pending' })
  expect(pending?.status).toBe('a_reprendre')
  expect(pending?.abbyInvoiceId).toBeFalsy()
  expect(api).toHaveBeenCalledTimes(9)
})

it('UNIT-SAAS-ABBY-05: organisation Abby avec numéro de TVA et réutilisation du client', async () => {
  const c = { authDevMode: true, databaseUrl: '', ownerEmail: '', abbyApiKey: 'test', abbyVatCode: 'FR_2000', abbyBaseUrl: 'https://abby.invalid' } as SaasConfig
  const { user } = await ensureUserWithStatus(c, 'pro', 'pro@exemple.fr', 'Nom personnel')
  await updateUser(c, user.id, {
    abbyContactId: 'ancien_particulier', billingName: 'École Test', billingVatNumber: 'fr 12345678901',
    billingAddress: '1 rue du Port', billingCity: 'Lille', billingPostalCode: '59000',
  })
  const api = vi.fn().mockResolvedValueOnce(Response.json({ id: 'org_1' }))
  const doc = { state: 'finalized', lastSendByEmailAt: '2026-12-01', total: { amountWithTaxAfterDiscount: 0 } }
  for (const id of ['doc_1', 'doc_2']) {
    api.mockResolvedValueOnce(Response.json({ id })).mockResolvedValueOnce(Response.json(doc))
  }
  vi.stubGlobal('fetch', api)
  for (const id of ['in_pro_1', 'in_pro_2'])
    await recordPaidInvoice(c, user.id, null, { id, amount_paid: 0, total: 0 })
  expect(api.mock.calls.map(([url]) => url)).toEqual([
    'https://abby.invalid/organization',
    'https://abby.invalid/v2/billing/invoice/org_1', 'https://abby.invalid/v2/billing/invoice/doc_1',
    'https://abby.invalid/v2/billing/invoice/org_1', 'https://abby.invalid/v2/billing/invoice/doc_2',
  ])
  expect(JSON.parse(api.mock.calls[0]![1].body)).toEqual({
    name: 'École Test', vatNumber: 'FR12345678901', emails: [user.email],
    billingAddress: { address: '1 rue du Port', city: 'Lille', zipCode: '59000', country: 'FR' },
  })
})

it('UNIT-SAAS-ABBY-06: reprise concurrente d’une facture en attente sans deuxième émission', async () => {
  const c = { authDevMode: true, databaseUrl: '', ownerEmail: '', abbyApiKey: 'test', abbyVatCode: 'FR_2000', abbyBaseUrl: 'https://abby.invalid' } as SaasConfig
  const { user } = await ensureUserWithStatus(c, 'replay', 'replay@exemple.fr', 'Test Reprise')
  await updateUser(c, user.id, { abbyContactId: 'client_1' })
  const stripe = { id: 'in_replay', amount_paid: 0, total: 0 }
  await createInvoice(c, { userId: user.id, stripeInvoiceId: stripe.id, status: 'en_attente', amountCents: 0 })
  const doc = { state: 'draft', finalizable: true, total: { amountWithTaxAfterDiscount: 0 } }
  const api = vi.fn()
  for (const body of [{ id: 'unique' }, doc, {}, doc, {}, { ...doc, state: 'finalized' }, {}])
    api.mockResolvedValueOnce(Response.json(body))
  vi.stubGlobal('fetch', api)
  const replay = () => recordPaidInvoice(c, user.id, null, stripe)
  const results = await Promise.all([replay(), replay()])
  expect(results.map(row => row?.abbyInvoiceId)).toEqual(['unique', 'unique'])
  await replay()
  expect(api).toHaveBeenCalledTimes(7)
  expect(await listInvoices(c, user.id)).toMatchObject([{ abbyInvoiceId: 'unique', status: 'rapprochee' }])
})

it('UNIT-SAAS-ABBY-07: verrou MySQL occupé puis libéré après interruption', async () => {
  const c = { databaseUrl: 'mysql://test.invalid/test' } as SaasConfig
  const query = vi.fn().mockResolvedValueOnce([[{ acquired: 0 }]]).mockResolvedValueOnce([[{ acquired: 1 }]])
  const end = vi.fn()
  vi.spyOn(mysql, 'createConnection').mockResolvedValue({ query, end } as unknown as mysql.Connection)
  vi.stubGlobal('createError', (args: object) => args)
  const issue = vi.fn().mockRejectedValue(new Error('interruption'))
  await expect(withAbbyInvoiceLock(c, 17, issue)).rejects.toMatchObject({ statusCode: 503 })
  expect(issue).not.toHaveBeenCalled()
  await expect(withAbbyInvoiceLock(c, 17, issue)).rejects.toThrow('interruption')
  expect(query).toHaveBeenCalledWith(expect.stringContaining('GET_LOCK'), [17])
  expect(issue).toHaveBeenCalledTimes(1)
  expect(end).toHaveBeenCalledTimes(2)
})
