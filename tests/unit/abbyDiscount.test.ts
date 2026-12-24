import { afterEach, expect, it, vi } from 'vitest'
import type { SaasConfig } from '../../server/utils/saasConfig'
import { ensureUserWithStatus, listInvoices } from '../../server/utils/store'
import { recordPaidInvoice } from '../../server/utils/stripeInvoice'

afterEach(() => { vi.unstubAllGlobals() })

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
