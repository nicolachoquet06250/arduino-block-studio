import { completeFrenchAddress } from './frenchAddress'
import { randomUUID } from 'node:crypto'
import { billingDisplayName } from '#shared/saas/billing'
import { ADDRESS_FIELDS, nullableProfileValue, BILLING_FIELDS, profilePatch } from '#shared/saas/profile'
import { stripeConfigured, type SaasConfig } from './saasConfig'
import { ensureStripeCustomer, stripeApi } from './stripe'
import { finishBillingSync, getUserById, updateUser, type Row } from './store'

const stripeKeys = {
  billingAddress: 'line1', billingAddressLine2: 'line2', billingPostalCode: 'postal_code',
  billingCity: 'city', billingState: 'state', billingCountry: 'country',
} as const

// Une valeur vide ne retire que les champs précédemment gérés par l’application.
function stripeAddress(user: Row) {
  const managed = new Set((user.stripeAddressFields ?? '').split(','))
  if (user.stripeAddressManaged) managed.add('line1')
  const address: Record<string, string> = {}
  for (const field of ADDRESS_FIELDS) {
    const key = stripeKeys[field]
    const value = nullableProfileValue(user[field])
    if (value || managed.has(key)) address[key] = value ?? ''
  }
  address.country = 'FR'
  return address
}

const vatValue = (value: unknown) => nullableProfileValue(value)?.replace(/\s/g, '').toUpperCase() ?? ''

async function syncVat(c: SaasConfig, user: Row, path: string, signal: AbortSignal) {
  const vat = vatValue(user.billingVatNumber)
  const previous: string[] = typeof user.stripeTaxIds === 'string'
    ? JSON.parse(user.stripeTaxIds) : user.stripeTaxIds ?? []
  if (!vat && !previous.length) return
  const list = await stripeApi(c, path + '?limit=100', undefined, { signal })
  if (!Array.isArray(list.data) || list.has_more) throw new Error('Liste fiscale incomplète')
  const existing = vat && list.data.find((tax: Row) => tax.type === 'eu_vat' && vatValue(tax.value) === vat)
  // Les références ajoutées directement dans Stripe restent sous contrôle externe.
  let keep = existing?.id
  if (vat && !existing) {
    const tax = await stripeApi(c, path, { type: 'eu_vat', value: vat }, {
      signal, idempotencyKey: 'abs-vat-' + user.stripeBillingRevision,
    })
    if (!tax?.id?.startsWith('txi_')) throw new Error('Identifiant fiscal absent')
    keep = tax.id
    // Conserver les deux références tant que le retrait de l’ancienne TVA peut échouer.
    await updateUser(c, user.id, { stripeTaxIds: [...previous, tax.id] })
  }
  for (const id of previous) {
    if (id === keep || !list.data.some((tax: Row) => tax.id === id && tax.type === 'eu_vat')) continue
    const removed = await stripeApi(c, path + '/' + encodeURIComponent(id), undefined, { signal, method: 'DELETE' })
    if (!removed?.deleted) throw new Error('Suppression fiscale non confirmée')
  }
  if (previous.some(id => id !== keep)) {
    const owned = keep && (!existing || previous.includes(keep))
    await updateUser(c, user.id, { stripeTaxIds: owned ? [keep] : [] })
  }
}

// Sérialiser les enregistrements successifs et relire le profil après chaque attente.
const running = new Map<number, Promise<boolean>>()
export async function syncBillingProfile(c: SaasConfig, id: number): Promise<boolean> {
  if (!stripeConfigured(c)) return false
  const task = (running.get(id) ?? Promise.resolve()).then(async () => {
    const user = await getUserById(c, id)
    if (!user?.stripeBillingRevision) return true
    const customer = await ensureStripeCustomer(c, user)
    const path = 'customers/' + encodeURIComponent(customer)
    const signal = AbortSignal.timeout(5000)
    const address = stripeAddress(user)
    const result = await stripeApi(c, path, {
      email: user.email, name: billingDisplayName(user), preferred_locales: ['fr'],
      address,
    }, { signal })
    if (result?.id !== customer) throw new Error('Client non confirmé')
    for (const [key, expected] of Object.entries(address)) {
      if ((result.address?.[key] ?? '') !== expected) throw new Error('Adresse Stripe non confirmée')
    }
    await syncVat(c, user, path + '/tax_ids', signal)
    await finishBillingSync(c, id, user.stripeBillingRevision, Object.keys(address).filter(key => address[key]))
    return true
  }).catch(() => {
    console.warn(JSON.stringify({ event: 'saas.stripe.billing_sync_failed', userId: id }))
    return false
  })
  running.set(id, task)
  try { return await task } finally { if (running.get(id) === task) running.delete(id) }
}

export async function saveBillingProfile(c: SaasConfig, id: number, body: Row) {
  const patch = profilePatch(body)
  for (const [key, limit] of Object.entries({ billingAddressLine2: 190, billingPostalCode: 20, billingCity: 100, billingState: 100 })) {
    if (patch[key]?.length > limit) throw createError({ statusCode: 400, statusMessage: 'Champ d’adresse trop long.' })
  }
  const billing = BILLING_FIELDS.some(field => field in patch) || 'displayName' in patch
  // Même écriture que les coordonnées, pour permettre la reprise après redémarrage.
  if (billing) {
    patch.stripeBillingRevision = randomUUID()
    patch.billingCountry = 'FR'
    const current = await getUserById(c, id)
    if (current && ['billingAddress', 'billingPostalCode', 'billingCity'].some(field => field in patch))
      await completeFrenchAddress(id, patch, current, c.geminiApiKey)
    const provided = ADDRESS_FIELDS.filter(field => patch[field]).map(field => stripeKeys[field])
    const previous = current?.stripeAddressFields?.split(',') ?? []
    patch.stripeAddressFields = [...new Set([...previous, ...provided])].join(',')
  }
  const user = await updateUser(c, id, patch)
  if (!user || !billing) return { user }
  if (!stripeConfigured(c)) return { user, billingSyncPending: !c.authDevMode }
  const synced = await syncBillingProfile(c, id)
  return { user: await getUserById(c, id), billingSyncPending: !synced }
}
