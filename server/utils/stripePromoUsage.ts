import { stripeConfigured, type SaasConfig } from './saasConfig'
import { stripeApi } from './stripe'
import { getPromoById, listPromos, recordPromoUsage, type Row } from './store'

function linked(row: Row) {
  return row.stripePromotionCodeId && !row.stripePromotionCodeId.startsWith('promo_dev_')
}

async function applyUsage(c: SaasConfig, remote: Row) {
  if (!Number.isSafeInteger(remote.times_redeemed) || remote.times_redeemed < 0 || typeof remote.active !== 'boolean')
    throw new Error('Compteur Stripe invalide')
  await recordPromoUsage(c, remote.id, remote.times_redeemed, remote.active)
}

async function refreshUsage(c: SaasConfig, id: string) {
  const remote = await stripeApi(c, 'promotion_codes/' + encodeURIComponent(id), undefined, { signal: AbortSignal.timeout(4000) })
  if (remote?.id !== id) throw new Error('Identifiant Stripe inattendu')
  await applyUsage(c, remote)
  return remote.active as boolean
}

export async function checkPromoUsage(c: SaasConfig, promo: Row) {
  if (!stripeConfigured(c) || !linked(promo)) return promo
  const active = await refreshUsage(c, promo.stripePromotionCodeId)
  const current = await getPromoById(c, promo.id)
  return current && !active ? { ...current, isActive: false } : current
}

// Une remise peut être acquise dès le début de l’essai, avant toute facture payante.
export async function syncCheckoutPromos(c: SaasConfig, discounts: Row[]) {
  if (!stripeConfigured(c)) return
  const ids = new Set(discounts.map(d => d?.promotion_code?.id ?? d?.promotion_code))
  for (const id of ids) {
    if (typeof id === 'string' && id) await refreshUsage(c, id)
  }
}

// Rattrape les anciens achats et les webhooks manqués, y compris les codes inactifs.
export async function listPromosWithUsage(c: SaasConfig) {
  const rows = await listPromos(c)
  if (!stripeConfigured(c)) return rows
  const pending = new Map(rows.filter(linked).map(p => [p.stripePromotionCodeId, p]))
  if (!pending.size) return rows
  const signal = AbortSignal.timeout(4000)
  let after = ''
  try {
    while (pending.size) {
      const page = await stripeApi(c, 'promotion_codes?limit=100' + after, undefined, { signal })
      for (const remote of page.data) {
        const row = pending.get(remote.id)
        if (!row) continue
        if (remote.times_redeemed > row.timesRedeemed) await applyUsage(c, remote)
        pending.delete(remote.id)
      }
      const last = page.data.at(-1)?.id
      if (!page.has_more || !last) break
      after = '&starting_after=' + encodeURIComponent(last)
    }
  } catch {
    // Conserver les valeurs connues et signaler les compteurs non vérifiés.
  }
  return (await listPromos(c)).map(row => pending.has(row.stripePromotionCodeId)
    ? { ...row, stripeSyncError: row.stripeSyncError || 'Nombre d’utilisations Stripe non vérifié.' }
    : row)
}
